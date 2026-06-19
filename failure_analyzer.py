from __future__ import annotations

import logging
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

from event_broker import EventBroker, Event, TOPIC_REQUEST_COMPLETED, TOPIC_FAILURE_ALERT, TOPIC_CIRCUIT_STATE_CHANGED

logger = logging.getLogger(__name__)


@dataclass
class FailureWindow:
    """Sliding window that tracks recent request outcomes for a service."""

    service_name: str
    window_size: int = 20
    _outcomes: deque = field(default_factory=deque)

    def record(self, success: bool) -> None:
        self._outcomes.append((datetime.utcnow(), success))
        while len(self._outcomes) > self.window_size:
            self._outcomes.popleft()

    def failure_rate(self) -> float:
        if not self._outcomes:
            return 0.0
        failures = sum(1 for _, ok in self._outcomes if not ok)
        return failures / len(self._outcomes)

    def consecutive_failures(self) -> int:
        count = 0
        for _, ok in reversed(self._outcomes):
            if not ok:
                count += 1
            else:
                break
        return count

    def sample_count(self) -> int:
        return len(self._outcomes)


@dataclass
class FailureAnalysisReport:
    """Output of one analysis pass for a single service."""

    service_name: str
    failure_rate: float
    consecutive_failures: int
    sample_count: int
    recommended_action: str
    timestamp: datetime = field(default_factory=datetime.utcnow)

    def to_dict(self) -> dict[str, Any]:
        return {
            "service_name": self.service_name,
            "failure_rate": round(self.failure_rate * 100, 2),
            "consecutive_failures": self.consecutive_failures,
            "sample_count": self.sample_count,
            "recommended_action": self.recommended_action,
            "timestamp": self.timestamp.isoformat(),
        }


class FailureAnalyzer:
    """
    Analyzes incoming request and health events to detect failure patterns.

    Responsibilities:
    - Maintains a sliding window of outcomes per service
    - Computes failure rate and consecutive failure count
    - Recommends actions: OPEN_CIRCUIT, ALERT_OPS, WATCH, or HEALTHY
    - Subscribes to EventBroker topics so it reacts in real time
    - Publishes circuit-state-change recommendations back to the broker

    This mirrors how Netflix Hystrix / Resilience4j compute health snapshots
    to decide when to open a circuit breaker.
    """

    THRESHOLDS = {
        "open_circuit": 0.50,    # open when failure rate >= 50 %
        "alert_ops": 0.30,       # alert ops when failure rate >= 30 %
        "consecutive_open": 5,   # open on 5 consecutive failures regardless of rate
    }

    def __init__(self, broker: EventBroker):
        self.broker = broker
        self._windows: dict[str, FailureWindow] = {}
        self._reports: list[FailureAnalysisReport] = []

        broker.subscribe(TOPIC_REQUEST_COMPLETED, self._on_request_completed)
        broker.subscribe(TOPIC_FAILURE_ALERT, self._on_failure_alert)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def analyze(self, service_name: str) -> FailureAnalysisReport:
        """Run an analysis pass for a service and return the report."""
        window = self._windows.setdefault(service_name, FailureWindow(service_name))
        rate = window.failure_rate()
        consec = window.consecutive_failures()
        count = window.sample_count()

        action = self._recommend(rate, consec)
        report = FailureAnalysisReport(
            service_name=service_name,
            failure_rate=rate,
            consecutive_failures=consec,
            sample_count=count,
            recommended_action=action,
        )
        self._reports.append(report)

        if action in ("OPEN_CIRCUIT", "ALERT_OPS"):
            self.broker.publish(
                TOPIC_CIRCUIT_STATE_CHANGED,
                {"service_name": service_name, "action": action, **report.to_dict()},
            )
            logger.warning("FailureAnalyzer [%s]: action=%s rate=%.0f%%", service_name, action, rate * 100)

        return report

    def record(self, service_name: str, success: bool) -> FailureAnalysisReport:
        """Record a single outcome and immediately run analysis."""
        window = self._windows.setdefault(service_name, FailureWindow(service_name))
        window.record(success)
        return self.analyze(service_name)

    def recent_reports(self, limit: int = 50) -> list[dict[str, Any]]:
        return [r.to_dict() for r in self._reports[-limit:]]

    def all_windows(self) -> dict[str, dict[str, Any]]:
        return {
            name: {
                "failure_rate": round(w.failure_rate() * 100, 2),
                "consecutive_failures": w.consecutive_failures(),
                "sample_count": w.sample_count(),
            }
            for name, w in self._windows.items()
        }

    # ------------------------------------------------------------------
    # Event handlers
    # ------------------------------------------------------------------

    def _on_request_completed(self, event: Event) -> None:
        service = event.payload.get("service_name", "unknown")
        success = event.payload.get("success", False)
        self.record(service, success)

    def _on_failure_alert(self, event: Event) -> None:
        service = event.payload.get("service_name", "unknown")
        logger.warning("FailureAnalyzer received FAILURE_ALERT for service '%s'.", service)
        self.analyze(service)

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _recommend(self, failure_rate: float, consecutive: int) -> str:
        if failure_rate >= self.THRESHOLDS["open_circuit"] or consecutive >= self.THRESHOLDS["consecutive_open"]:
            return "OPEN_CIRCUIT"
        if failure_rate >= self.THRESHOLDS["alert_ops"]:
            return "ALERT_OPS"
        if failure_rate > 0:
            return "WATCH"
        return "HEALTHY"
