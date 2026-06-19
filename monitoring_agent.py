from __future__ import annotations

import logging
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Callable

from event_broker import EventBroker, TOPIC_SERVICE_HEALTH, TOPIC_FAILURE_ALERT

logger = logging.getLogger(__name__)


@dataclass
class HealthReport:
    """Point-in-time health snapshot emitted by a monitoring agent."""

    agent_id: str
    service_name: str
    region: str
    healthy: bool
    latency_ms: float
    error_rate: float
    timestamp: datetime = field(default_factory=datetime.utcnow)

    def to_dict(self) -> dict[str, Any]:
        return {
            "agent_id": self.agent_id,
            "service_name": self.service_name,
            "region": self.region,
            "healthy": self.healthy,
            "latency_ms": self.latency_ms,
            "error_rate": self.error_rate,
            "timestamp": self.timestamp.isoformat(),
        }


class MonitoringAgent:
    """
    Lightweight health-check agent deployed alongside each service instance.

    Design (mirrors Netflix Eureka / AWS Route 53 health checks):
    - Each agent runs its own polling loop in a daemon thread
    - Calls a user-supplied health-check probe at a configurable interval
    - Publishes HealthReport events to the EventBroker so any consumer
      (failure analyzer, alerting, dashboard) can react without coupling
    - Fires a TOPIC_FAILURE_ALERT when the error rate exceeds the threshold

    In a multi-region deployment one agent runs per availability zone,
    and a separate aggregator service reconciles their reports.
    """

    def __init__(
        self,
        agent_id: str,
        service_name: str,
        region: str,
        broker: EventBroker,
        probe: Callable[[], dict[str, Any]],
        poll_interval_s: float = 5.0,
        alert_error_rate: float = 0.50,
    ):
        self.agent_id = agent_id
        self.service_name = service_name
        self.region = region
        self.broker = broker
        self.probe = probe
        self.poll_interval_s = poll_interval_s
        self.alert_error_rate = alert_error_rate

        self._running = False
        self._thread: threading.Thread | None = None
        self._reports: list[HealthReport] = []
        self._lock = threading.Lock()

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def start(self) -> None:
        """Begin health polling in a background daemon thread."""
        if self._running:
            return
        self._running = True
        self._thread = threading.Thread(
            target=self._poll_loop,
            daemon=True,
            name=f"MonitoringAgent-{self.agent_id}",
        )
        self._thread.start()
        logger.info("MonitoringAgent '%s' started for service '%s' in region '%s'.", self.agent_id, self.service_name, self.region)

    def stop(self) -> None:
        """Stop the polling loop."""
        self._running = False
        logger.info("MonitoringAgent '%s' stopped.", self.agent_id)

    # ------------------------------------------------------------------
    # Query API
    # ------------------------------------------------------------------

    def latest_report(self) -> HealthReport | None:
        """Return the most recent health report."""
        with self._lock:
            return self._reports[-1] if self._reports else None

    def all_reports(self) -> list[HealthReport]:
        with self._lock:
            return list(self._reports)

    def current_error_rate(self, window: int = 10) -> float:
        """Compute error rate over the last *window* samples."""
        with self._lock:
            recent = self._reports[-window:]
        if not recent:
            return 0.0
        failures = sum(1 for r in recent if not r.healthy)
        return failures / len(recent)

    # ------------------------------------------------------------------
    # Internal
    # ------------------------------------------------------------------

    def _poll_loop(self) -> None:
        while self._running:
            report = self._run_probe()
            with self._lock:
                self._reports.append(report)
                if len(self._reports) > 1000:
                    self._reports.pop(0)

            self.broker.publish(TOPIC_SERVICE_HEALTH, report.to_dict())

            error_rate = self.current_error_rate()
            if error_rate >= self.alert_error_rate:
                self.broker.publish(
                    TOPIC_FAILURE_ALERT,
                    {
                        "agent_id": self.agent_id,
                        "service_name": self.service_name,
                        "region": self.region,
                        "error_rate": error_rate,
                        "timestamp": datetime.utcnow().isoformat(),
                    },
                )
                logger.warning(
                    "ALERT: service '%s' error rate %.0f%% >= threshold %.0f%%",
                    self.service_name,
                    error_rate * 100,
                    self.alert_error_rate * 100,
                )

            time.sleep(self.poll_interval_s)

    def _run_probe(self) -> HealthReport:
        t0 = time.perf_counter()
        try:
            result = self.probe()
            latency_ms = (time.perf_counter() - t0) * 1000
            return HealthReport(
                agent_id=self.agent_id,
                service_name=self.service_name,
                region=self.region,
                healthy=result.get("healthy", True),
                latency_ms=round(latency_ms, 2),
                error_rate=self.current_error_rate(),
            )
        except Exception as exc:
            latency_ms = (time.perf_counter() - t0) * 1000
            logger.warning("MonitoringAgent '%s' probe failed: %s", self.agent_id, exc)
            return HealthReport(
                agent_id=self.agent_id,
                service_name=self.service_name,
                region=self.region,
                healthy=False,
                latency_ms=round(latency_ms, 2),
                error_rate=self.current_error_rate(),
            )


class AgentRegistry:
    """
    Central registry that tracks all monitoring agents across regions.

    Aggregates health reports and provides a unified view for the
    failure analyzer and circuit breaker manager.
    """

    def __init__(self):
        self._agents: dict[str, MonitoringAgent] = {}

    def register(self, agent: MonitoringAgent) -> None:
        self._agents[agent.agent_id] = agent
        logger.info("AgentRegistry: registered agent '%s'.", agent.agent_id)

    def start_all(self) -> None:
        for agent in self._agents.values():
            agent.start()

    def stop_all(self) -> None:
        for agent in self._agents.values():
            agent.stop()

    def global_health(self) -> dict[str, Any]:
        """Return a per-agent health snapshot across all regions."""
        snapshot: dict[str, Any] = {}
        for agent_id, agent in self._agents.items():
            report = agent.latest_report()
            snapshot[agent_id] = report.to_dict() if report else {"status": "no data yet"}
        return snapshot

    def unhealthy_services(self) -> list[str]:
        """Return service names where any agent reports unhealthy."""
        unhealthy = []
        for agent in self._agents.values():
            report = agent.latest_report()
            if report and not report.healthy:
                unhealthy.append(agent.service_name)
        return list(set(unhealthy))
