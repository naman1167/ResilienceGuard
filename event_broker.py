from __future__ import annotations

import logging
import queue
import threading
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Callable

logger = logging.getLogger(__name__)


@dataclass
class Event:
    """A single event published to the broker."""

    topic: str
    payload: dict[str, Any]
    timestamp: datetime = field(default_factory=datetime.utcnow)
    event_id: str = field(default_factory=lambda: str(__import__("uuid").uuid4()))


# ---------------------------------------------------------------------------
# Topics used across the system
# ---------------------------------------------------------------------------
TOPIC_REQUEST_COMPLETED = "request.completed"
TOPIC_CIRCUIT_STATE_CHANGED = "circuit.state_changed"
TOPIC_SERVICE_HEALTH = "service.health"
TOPIC_FAILURE_ALERT = "failure.alert"


class EventBroker:
    """
    In-process event streaming broker (Kafka-inspired design).

    In production this would be backed by Apache Kafka or AWS Kinesis so that
    events survive process crashes and can be consumed by independent services
    (failure analyzers, alerting pipelines, audit loggers, etc.).

    This implementation provides:
    - Topic-based publish/subscribe
    - Asynchronous consumer delivery via a background thread
    - Replay of recent events for late subscribers
    - Thread-safe publish from multiple producers
    """

    def __init__(self, replay_buffer_size: int = 500):
        self._subscribers: dict[str, list[Callable[[Event], None]]] = {}
        self._replay_buffer: list[Event] = []
        self._replay_limit = replay_buffer_size
        self._queue: queue.Queue[Event | None] = queue.Queue()
        self._lock = threading.Lock()
        self._running = False
        self._worker: threading.Thread | None = None

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def start(self) -> None:
        """Start the background dispatcher thread."""
        if self._running:
            return
        self._running = True
        self._worker = threading.Thread(target=self._dispatch_loop, daemon=True, name="EventBroker-dispatcher")
        self._worker.start()
        logger.info("EventBroker started.")

    def stop(self) -> None:
        """Gracefully shut down the dispatcher."""
        if not self._running:
            return
        self._running = False
        self._queue.put(None)  # sentinel
        if self._worker:
            self._worker.join(timeout=3)
        logger.info("EventBroker stopped.")

    # ------------------------------------------------------------------
    # Publisher API
    # ------------------------------------------------------------------

    def publish(self, topic: str, payload: dict[str, Any]) -> Event:
        """Publish an event to a topic (non-blocking)."""
        event = Event(topic=topic, payload=payload)
        with self._lock:
            self._replay_buffer.append(event)
            if len(self._replay_buffer) > self._replay_limit:
                self._replay_buffer.pop(0)
        self._queue.put(event)
        return event

    # ------------------------------------------------------------------
    # Subscriber API
    # ------------------------------------------------------------------

    def subscribe(self, topic: str, handler: Callable[[Event], None], replay: bool = False) -> None:
        """Register a handler for a topic.

        replay=True replays recent buffered events so late subscribers
        can catch up — useful for dashboard cold-start and audit trails.
        """
        with self._lock:
            self._subscribers.setdefault(topic, []).append(handler)
            buffered = [e for e in self._replay_buffer if e.topic == topic] if replay else []

        for event in buffered:
            self._safe_call(handler, event)

        logger.info("EventBroker: subscribed to topic '%s'", topic)

    def recent_events(self, topic: str | None = None, limit: int = 100) -> list[Event]:
        """Return recent events, optionally filtered by topic."""
        with self._lock:
            events = [e for e in self._replay_buffer if topic is None or e.topic == topic]
        return events[-limit:]

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _dispatch_loop(self) -> None:
        """Background thread: fan-out events to subscribers."""
        while True:
            event = self._queue.get()
            if event is None:
                break
            with self._lock:
                handlers = list(self._subscribers.get(event.topic, []))
            for handler in handlers:
                self._safe_call(handler, event)

    @staticmethod
    def _safe_call(handler: Callable[[Event], None], event: Event) -> None:
        try:
            handler(event)
        except Exception:
            logger.exception("EventBroker: handler raised an exception for topic '%s'", event.topic)
