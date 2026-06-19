from __future__ import annotations

import random
import time
from dataclasses import dataclass
from typing import Any

from config import AppConfig


@dataclass
class ServiceResponse:
    """Normalized response returned by the simulator."""

    success: bool
    latency_ms: int
    message: str
    payload: dict[str, Any] | None = None


class ServiceSimulator:
    """Simulates a downstream microservice with randomized outcomes."""

    def __init__(self, config: AppConfig):
        self.config = config

    def execute(self, outcome: str = "random") -> ServiceResponse:
        """Execute a simulated request.

        outcome:
            - random: choose based on configured probabilities
            - success: force success
            - failure: force failure
            - timeout: force timeout
        """
        selected = self._resolve_outcome(outcome)
        latency_ms = random.randint(self.config.min_latency_ms, self.config.max_latency_ms)
        time.sleep(min(latency_ms / 1000.0, 0.05))

        if selected == "success":
            return ServiceResponse(
                success=True,
                latency_ms=latency_ms,
                message="Request completed successfully.",
                payload={"result": "ok"},
            )

        if selected == "timeout":
            raise TimeoutError("Simulated timeout from downstream service.")

        raise RuntimeError("Simulated service failure.")

    def _resolve_outcome(self, outcome: str) -> str:
        """Resolve the final outcome for the current request."""
        if outcome in {"success", "failure", "timeout"}:
            return outcome

        roll = random.random()
        if roll < self.config.failure_probability:
            return "failure"
        if roll < self.config.failure_probability + self.config.timeout_probability:
            return "timeout"
        return "success"
