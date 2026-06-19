from __future__ import annotations

import json
import logging
import threading
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime
from typing import Any

logger = logging.getLogger(__name__)

try:
    import redis as redis_lib
    _REDIS_AVAILABLE = True
except ImportError:
    _REDIS_AVAILABLE = False


@dataclass
class CircuitStateRecord:
    """Serializable state record stored in the distributed store."""

    service_name: str
    state: str                      # CLOSED | OPEN | HALF_OPEN
    failure_count: int
    region: str
    updated_at: str = field(default_factory=lambda: datetime.utcnow().isoformat())
    ttl_seconds: int = 300

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class DistributedStateStore:
    """
    Manages circuit breaker state across multiple service instances and regions.

    Design rationale (mirrors Netflix Turbine + Redis pattern):
    - A circuit breaker that stores state only in process memory cannot be
      shared between horizontally-scaled replicas, causing split-brain:
      one replica thinks the circuit is OPEN while another still forwards
      traffic and amplifies the failure.
    - This store uses Redis as a shared, low-latency key-value backend.
      Each state record has a TTL so stale entries expire automatically.
    - Falls back to an in-process dictionary when Redis is unavailable so
      the system degrades gracefully during local development.

    Key schema: "circuit:<region>:<service_name>"  → JSON blob

    In production:
    - Redis Cluster handles sharding and replication automatically.
    - A Redis Sentinel setup provides automatic failover.
    - Read replicas in each region reduce cross-region latency.
    """

    def __init__(self, redis_url: str = "redis://localhost:6379/0"):
        self._redis_url = redis_url
        self._client = None
        self._is_connected = False
        self._memory: dict[str, str] = {}
        self._lock = threading.Lock()
        self._connect()

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def _connect(self) -> None:
        if not _REDIS_AVAILABLE:
            logger.warning("redis-py not installed — using in-memory fallback for distributed state.")
            return
        try:
            client = redis_lib.from_url(self._redis_url, socket_connect_timeout=1, decode_responses=True)
            client.ping()
            self._client = client
            self._is_connected = True
            logger.info("DistributedStateStore connected to Redis at %s", self._redis_url)
        except Exception as exc:
            logger.warning("Redis unavailable (%s) — using in-memory fallback.", exc)

    # ------------------------------------------------------------------
    # Write / Read API
    # ------------------------------------------------------------------

    def set_state(self, record: CircuitStateRecord) -> None:
        """Persist a circuit state record with a TTL."""
        key = self._key(record.region, record.service_name)
        value = json.dumps(record.to_dict())
        if self._is_connected and self._client:
            self._client.setex(key, record.ttl_seconds, value)
        else:
            with self._lock:
                self._memory[key] = value
        logger.debug("DistributedStateStore: set %s = %s", key, record.state)

    def get_state(self, service_name: str, region: str) -> CircuitStateRecord | None:
        """Retrieve the latest state for a service in a region."""
        key = self._key(region, service_name)
        raw = self._redis_get(key) if self._is_connected else self._memory_get(key)
        if raw is None:
            return None
        data = json.loads(raw)
        return CircuitStateRecord(**{k: v for k, v in data.items() if k in CircuitStateRecord.__dataclass_fields__})

    def get_all_states(self) -> list[CircuitStateRecord]:
        """Return all known circuit state records."""
        records = []
        if self._is_connected and self._client:
            keys = self._client.keys("circuit:*")
            for key in keys:
                raw = self._client.get(key)
                if raw:
                    data = json.loads(raw)
                    records.append(CircuitStateRecord(**{k: v for k, v in data.items() if k in CircuitStateRecord.__dataclass_fields__}))
        else:
            with self._lock:
                for raw in self._memory.values():
                    data = json.loads(raw)
                    records.append(CircuitStateRecord(**{k: v for k, v in data.items() if k in CircuitStateRecord.__dataclass_fields__}))
        return records

    def delete_state(self, service_name: str, region: str) -> None:
        key = self._key(region, service_name)
        if self._is_connected and self._client:
            self._client.delete(key)
        else:
            with self._lock:
                self._memory.pop(key, None)

    def is_connected(self) -> bool:
        return self._is_connected

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _key(region: str, service_name: str) -> str:
        return f"circuit:{region}:{service_name}"

    def _redis_get(self, key: str) -> str | None:
        return self._client.get(key) if self._client else None

    def _memory_get(self, key: str) -> str | None:
        with self._lock:
            return self._memory.get(key)


class CircuitBreakerManager:
    """
    Coordinates circuit breaker state across a fleet of services.

    Responsibilities:
    - Reads/writes state via DistributedStateStore so all replicas agree
    - Reconciles local breaker state with the distributed store
    - Provides a unified health view for the operations dashboard
    - Supports multi-region topology: each region tracks its own state
      while a global view is assembled by reading all regions

    Usage:
        manager = CircuitBreakerManager(store, region="us-east-1")
        manager.sync_state("payments-service", local_breaker)
    """

    def __init__(self, store: DistributedStateStore, region: str = "us-east-1"):
        self.store = store
        self.region = region

    def sync_state(self, service_name: str, state: str, failure_count: int) -> None:
        """Push the current local state into the distributed store."""
        record = CircuitStateRecord(
            service_name=service_name,
            state=state,
            failure_count=failure_count,
            region=self.region,
        )
        self.store.set_state(record)

    def fetch_state(self, service_name: str) -> CircuitStateRecord | None:
        """Pull the stored state for a service in the current region."""
        return self.store.get_state(service_name, self.region)

    def global_view(self) -> list[dict[str, Any]]:
        """Return a consolidated view of all service states across regions."""
        return [r.to_dict() for r in self.store.get_all_states()]

    def open_services(self) -> list[str]:
        """List services whose circuit is currently OPEN in this region."""
        return [
            r.service_name
            for r in self.store.get_all_states()
            if r.region == self.region and r.state == "OPEN"
        ]
