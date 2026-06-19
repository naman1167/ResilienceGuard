from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import Enum

logger = logging.getLogger(__name__)


class CircuitState(str, Enum):
    """Circuit breaker states."""

    CLOSED = "CLOSED"
    OPEN = "OPEN"
    HALF_OPEN = "HALF_OPEN"


@dataclass
class CircuitResult:
    """Standardized wrapper for circuit breaker responses."""

    success: bool
    state: str
    message: str
    data: dict | None = None
    fallback: bool = False


class CircuitBreaker:
    """Implements the circuit breaker state machine and recovery logic."""

    def __init__(
        self,
        failure_threshold: int = 3,
        recovery_timeout: int = 10,
        half_open_max_calls: int = 2,
    ):
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.success_count = 0
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.half_open_max_calls = half_open_max_calls
        self.last_failure_time: datetime | None = None
        self._half_open_attempts = 0

    def call(self, func, fallback=None) -> CircuitResult:
        """Execute a request through the circuit breaker."""
        if not self._is_request_allowed():
            return self._fallback("Circuit is OPEN; request blocked.", fallback)

        try:
            result = func()
            self.success_count += 1

            if self.state == CircuitState.HALF_OPEN:
                self._half_open_attempts += 1
                if self._half_open_attempts >= self.half_open_max_calls:
                    self.close_circuit()
            else:
                self.failure_count = 0

            return CircuitResult(
                success=True,
                state=self.state.value,
                message="Request succeeded.",
                data=result if isinstance(result, dict) else {"response": result},
            )
        except Exception as exc:
            self.failure_count += 1
            self.last_failure_time = datetime.utcnow()
            logger.exception("Request failed: %s", exc)

            if self.state == CircuitState.HALF_OPEN or self.failure_count >= self.failure_threshold:
                self.open_circuit()

            return self._fallback(str(exc), fallback)

    def open_circuit(self) -> None:
        """Move the circuit into OPEN state."""
        self.state = CircuitState.OPEN
        self._half_open_attempts = 0
        self.last_failure_time = datetime.utcnow()
        logger.warning("Circuit transitioned to OPEN.")

    def close_circuit(self) -> None:
        """Move the circuit into CLOSED state."""
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self._half_open_attempts = 0
        logger.info("Circuit transitioned to CLOSED.")

    def half_open_circuit(self) -> None:
        """Move the circuit into HALF_OPEN state."""
        self.state = CircuitState.HALF_OPEN
        self._half_open_attempts = 0
        logger.info("Circuit transitioned to HALF_OPEN.")

    def reset(self) -> None:
        """Reset the breaker to its initial healthy state."""
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.success_count = 0
        self.last_failure_time = None
        self._half_open_attempts = 0
        logger.info("Circuit breaker reset.")

    def _is_request_allowed(self) -> bool:
        """Decide whether a request may proceed."""
        if self.state == CircuitState.CLOSED:
            return True

        if self.state == CircuitState.OPEN:
            if self.last_failure_time is None:
                return False

            elapsed = datetime.utcnow() - self.last_failure_time
            if elapsed >= timedelta(seconds=self.recovery_timeout):
                self.half_open_circuit()
                return True
            return False

        if self.state == CircuitState.HALF_OPEN:
            return self._half_open_attempts < self.half_open_max_calls

        return False

    def _fallback(self, reason: str, fallback) -> CircuitResult:
        """Build a fallback response when execution is blocked or fails."""
        if callable(fallback):
            fallback_data = fallback()
        elif fallback is not None:
            fallback_data = fallback
        else:
            fallback_data = {"message": "Fallback response returned."}

        return CircuitResult(
            success=False,
            state=self.state.value,
            message=reason,
            data=fallback_data if isinstance(fallback_data, dict) else {"response": fallback_data},
            fallback=True,
        )
