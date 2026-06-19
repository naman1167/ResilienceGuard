from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Callable
from uuid import uuid4

from circuit_breaker import CircuitBreaker, CircuitResult

logger = logging.getLogger(__name__)


@dataclass
class ProxyRequest:
    """Represents an inbound request routed through the proxy."""

    request_id: str = field(default_factory=lambda: str(uuid4()))
    service_name: str = ""
    payload: dict[str, Any] = field(default_factory=dict)
    timestamp: datetime = field(default_factory=datetime.utcnow)


@dataclass
class ProxyResponse:
    """Represents the proxy's outbound response."""

    request_id: str
    service_name: str
    success: bool
    latency_ms: float
    circuit_state: str
    message: str
    data: dict[str, Any] | None = None
    fallback_used: bool = False


class ServiceProxy:
    """
    Acts as the entry point for all inter-service communication.

    Responsibilities:
    - Route requests to registered downstream services
    - Enforce circuit breaker policies per service
    - Collect per-request latency, success, and state metadata
    - Publish request events to the event broker for async monitoring

    In a production deployment each microservice would have a sidecar proxy
    (similar to Envoy in Istio) running this logic transparently.
    """

    def __init__(self):
        self._services: dict[str, Callable] = {}
        self._breakers: dict[str, CircuitBreaker] = {}
        self._event_listeners: list[Callable[[ProxyResponse], None]] = []

    # ------------------------------------------------------------------
    # Registration API
    # ------------------------------------------------------------------

    def register_service(
        self,
        name: str,
        handler: Callable,
        failure_threshold: int = 3,
        recovery_timeout: int = 10,
        half_open_max_calls: int = 2,
    ) -> None:
        """Register a downstream service with its own circuit breaker."""
        self._services[name] = handler
        self._breakers[name] = CircuitBreaker(
            failure_threshold=failure_threshold,
            recovery_timeout=recovery_timeout,
            half_open_max_calls=half_open_max_calls,
        )
        logger.info("ServiceProxy: registered service '%s'", name)

    def add_event_listener(self, listener: Callable[[ProxyResponse], None]) -> None:
        """Attach an observer that receives every completed ProxyResponse."""
        self._event_listeners.append(listener)

    # ------------------------------------------------------------------
    # Request handling
    # ------------------------------------------------------------------

    def call(self, service_name: str, payload: dict[str, Any] | None = None) -> ProxyResponse:
        """Route a request through the circuit breaker for the named service."""
        if service_name not in self._services:
            raise KeyError(f"Unknown service: {service_name}")

        request = ProxyRequest(service_name=service_name, payload=payload or {})
        breaker = self._breakers[service_name]
        handler = self._services[service_name]

        t0 = time.perf_counter()
        result: CircuitResult = breaker.call(lambda: handler(request))
        latency_ms = (time.perf_counter() - t0) * 1000

        response = ProxyResponse(
            request_id=request.request_id,
            service_name=service_name,
            success=result.success,
            latency_ms=round(latency_ms, 2),
            circuit_state=result.state,
            message=result.message,
            data=result.data,
            fallback_used=result.fallback,
        )

        self._emit(response)
        return response

    def get_breaker(self, service_name: str) -> CircuitBreaker | None:
        """Return the circuit breaker for a given service."""
        return self._breakers.get(service_name)

    def list_services(self) -> list[str]:
        """Return names of all registered services."""
        return list(self._services.keys())

    def health_summary(self) -> dict[str, str]:
        """Return a state snapshot for every registered service."""
        return {name: breaker.state.value for name, breaker in self._breakers.items()}

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _emit(self, response: ProxyResponse) -> None:
        """Notify all registered event listeners."""
        for listener in self._event_listeners:
            try:
                listener(response)
            except Exception:
                logger.exception("Event listener raised an exception.")
