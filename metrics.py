from __future__ import annotations

from datetime import datetime
from typing import Any

import pandas as pd

from database import MongoRepository


class MetricsCollector:
    """Aggregates request-level metrics and writes them to storage."""

    def __init__(self, repository: MongoRepository):
        self.repository = repository

    def record_request(
        self,
        service_name: str,
        latency_ms: int,
        success: bool,
        circuit_state: str,
        retry_count: int = 0,
        request_id: str | None = None,
        message: str | None = None,
    ) -> None:
        """Store a single request observation."""
        timestamp = datetime.utcnow()
        self.repository.insert_service_metric(
            {
                "service_name": service_name,
                "latency": latency_ms,
                "success": success,
                "timestamp": timestamp,
                "circuit_state": circuit_state,
                "retry_count": retry_count,
                "request_id": request_id,
                "message": message,
            }
        )

    def record_state(self, service_name: str, state: str, failure_count: int) -> None:
        """Store a circuit state snapshot."""
        self.repository.insert_circuit_state(
            {
                "service_name": service_name,
                "state": state,
                "failure_count": failure_count,
                "updated_at": datetime.utcnow(),
            }
        )

    def record_retry(self, request_id: str, retry_count: int, status: str) -> None:
        """Store retry attempts for monitoring."""
        self.repository.insert_retry_log(
            {
                "request_id": request_id,
                "retry_count": retry_count,
                "status": status,
            }
        )

    def summary(self) -> dict[str, Any]:
        """Compute operational summary metrics."""
        records = self.repository.get_recent_metrics(limit=1000)
        if not records:
            return {
                "total_requests": 0,
                "success_count": 0,
                "failure_count": 0,
                "failure_rate": 0.0,
                "avg_latency": 0.0,
            }

        total_requests = len(records)
        success_count = sum(1 for item in records if item.get("success"))
        failure_count = total_requests - success_count
        avg_latency = sum(float(item.get("latency", 0)) for item in records) / total_requests

        return {
            "total_requests": total_requests,
            "success_count": success_count,
            "failure_count": failure_count,
            "failure_rate": round((failure_count / total_requests) * 100, 2),
            "avg_latency": round(avg_latency, 2),
        }

    def as_dataframe(self) -> pd.DataFrame:
        """Return request metrics as a pandas DataFrame."""
        records = self.repository.get_recent_metrics(limit=1000)
        if not records:
            return pd.DataFrame(
                columns=[
                    "service_name",
                    "latency",
                    "success",
                    "timestamp",
                    "circuit_state",
                    "retry_count",
                    "request_id",
                    "message",
                ]
            )
        return pd.DataFrame(records)
