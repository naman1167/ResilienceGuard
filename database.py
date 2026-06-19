from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

try:
    from pymongo import MongoClient, ASCENDING, DESCENDING
except ImportError:  # pragma: no cover
    MongoClient = None
    ASCENDING = 1
    DESCENDING = -1

logger = logging.getLogger(__name__)


class MongoRepository:
    """
    Persistent storage layer backed by MongoDB with an in-memory fallback.

    Collections and their purpose:
    ┌──────────────────────┬──────────────────────────────────────────────────┐
    │ Collection           │ Purpose                                          │
    ├──────────────────────┼──────────────────────────────────────────────────┤
    │ service_metrics      │ Per-request latency, success flag, circuit state │
    │ circuit_states       │ State transition snapshots (CLOSED/OPEN/HALF_OPEN│
    │ retry_logs           │ Retry attempts per request                       │
    │ monitoring_logs      │ Health-check reports from monitoring agents       │
    │ config_store         │ Per-service circuit breaker configuration        │
    └──────────────────────┴──────────────────────────────────────────────────┘

    Index strategy:
    - service_metrics.timestamp DESC  → fast time-range queries for dashboards
    - service_metrics.service_name    → filter by service without collection scans
    - circuit_states.updated_at DESC  → latest-state lookups
    - monitoring_logs.agent_id        → per-agent report retrieval
    - config_store.service_name UNIQUE→ one config doc per service, upsert-safe

    MongoDB is chosen for this system because:
    1. Schema flexibility — metric shapes evolve without migrations
    2. Time-series workload — high write throughput suits document stores
    3. Horizontal sharding via shard key (service_name) for multi-region scale
    4. TTL indexes (not shown) can auto-expire old metrics to control storage
    """

    _COLLECTIONS = ["service_metrics", "circuit_states", "retry_logs", "monitoring_logs", "config_store"]

    def __init__(self, uri: str, db_name: str):
        self.uri = uri
        self.db_name = db_name
        self._memory_store: dict[str, list[dict[str, Any]]] = {c: [] for c in self._COLLECTIONS}
        self.client = None
        self.db = None
        self.is_connected = False
        self._connect()

    def _connect(self) -> None:
        """Try to connect to MongoDB; otherwise use in-memory storage."""
        if MongoClient is None:
            logger.warning("pymongo is unavailable; using in-memory storage.")
            return

        try:
            self.client = MongoClient(self.uri, serverSelectionTimeoutMS=1000)
            self.client.admin.command("ping")
            self.db = self.client[self.db_name]
            self.is_connected = True
            self._ensure_indexes()
            logger.info("Connected to MongoDB at %s", self.uri)
        except Exception as exc:  # pragma: no cover
            logger.warning("MongoDB connection failed, using memory store: %s", exc)
            self.client = None
            self.db = None
            self.is_connected = False

    def _ensure_indexes(self) -> None:
        """Create indexes on first connect if they do not already exist."""
        if self.db is None:
            return
        try:
            self.db["service_metrics"].create_index([("timestamp", DESCENDING)])
            self.db["service_metrics"].create_index([("service_name", ASCENDING)])
            self.db["circuit_states"].create_index([("updated_at", DESCENDING)])
            self.db["circuit_states"].create_index([("service_name", ASCENDING)])
            self.db["monitoring_logs"].create_index([("agent_id", ASCENDING)])
            self.db["monitoring_logs"].create_index([("timestamp", DESCENDING)])
            self.db["config_store"].create_index([("service_name", ASCENDING)], unique=True)
            logger.info("MongoDB indexes ensured.")
        except Exception as exc:
            logger.warning("Could not create indexes: %s", exc)

    # ------------------------------------------------------------------
    # service_metrics
    # ------------------------------------------------------------------

    def insert_service_metric(self, document: dict[str, Any]) -> None:
        """Insert a request-level metric record."""
        self._insert("service_metrics", document)

    def get_recent_metrics(self, limit: int = 200) -> list[dict[str, Any]]:
        """Return recent request metrics ordered by newest first."""
        return self._get_recent("service_metrics", limit)

    def get_metrics_by_service(self, service_name: str, limit: int = 200) -> list[dict[str, Any]]:
        """Return metrics filtered to a specific service."""
        return self._get_filtered("service_metrics", {"service_name": service_name}, limit)

    # ------------------------------------------------------------------
    # circuit_states
    # ------------------------------------------------------------------

    def insert_circuit_state(self, document: dict[str, Any]) -> None:
        """Insert a circuit state transition snapshot."""
        self._insert("circuit_states", document)

    def get_recent_states(self, limit: int = 200) -> list[dict[str, Any]]:
        """Return recent circuit states ordered by newest first."""
        return self._get_recent("circuit_states", limit)

    # ------------------------------------------------------------------
    # retry_logs
    # ------------------------------------------------------------------

    def insert_retry_log(self, document: dict[str, Any]) -> None:
        """Insert a retry log entry."""
        self._insert("retry_logs", document)

    def get_retry_logs(self, limit: int = 200) -> list[dict[str, Any]]:
        """Return recent retry logs ordered by newest first."""
        return self._get_recent("retry_logs", limit)

    # ------------------------------------------------------------------
    # monitoring_logs  (NEW — Q4 requirement)
    # ------------------------------------------------------------------

    def insert_monitoring_log(self, document: dict[str, Any]) -> None:
        """Insert a health-check report from a monitoring agent."""
        self._insert("monitoring_logs", document)

    def get_monitoring_logs(self, agent_id: str | None = None, limit: int = 200) -> list[dict[str, Any]]:
        """Return monitoring logs, optionally filtered by agent_id."""
        if agent_id:
            return self._get_filtered("monitoring_logs", {"agent_id": agent_id}, limit)
        return self._get_recent("monitoring_logs", limit)

    # ------------------------------------------------------------------
    # config_store  (NEW — Q4 requirement)
    # ------------------------------------------------------------------

    def upsert_service_config(self, service_name: str, config: dict[str, Any]) -> None:
        """Store or update circuit breaker configuration for a service."""
        document = {
            "service_name": service_name,
            "updated_at": datetime.utcnow(),
            **config,
        }
        if self.is_connected and self.db is not None:
            self.db["config_store"].update_one(
                {"service_name": service_name},
                {"$set": document},
                upsert=True,
            )
        else:
            existing = next(
                (d for d in self._memory_store["config_store"] if d.get("service_name") == service_name),
                None,
            )
            if existing:
                existing.update(document)
            else:
                self._memory_store["config_store"].append(document)

    def get_service_config(self, service_name: str) -> dict[str, Any] | None:
        """Retrieve configuration for a specific service."""
        if self.is_connected and self.db is not None:
            doc = self.db["config_store"].find_one({"service_name": service_name})
            return self._normalize(doc) if doc else None
        return next(
            (self._normalize(d) for d in self._memory_store["config_store"] if d.get("service_name") == service_name),
            None,
        )

    def get_all_configs(self) -> list[dict[str, Any]]:
        """Return configuration records for all services."""
        return self._get_recent("config_store", limit=500)

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _insert(self, collection: str, document: dict[str, Any]) -> None:
        payload = dict(document)
        payload.setdefault("timestamp", datetime.utcnow())
        if self.is_connected and self.db is not None:
            self.db[collection].insert_one(payload)
        else:
            self._memory_store[collection].append(payload)

    def _get_recent(self, collection: str, limit: int) -> list[dict[str, Any]]:
        if self.is_connected and self.db is not None:
            sort_field = "updated_at" if collection in ("circuit_states", "config_store") else "timestamp"
            cursor = self.db[collection].find().sort(sort_field, DESCENDING).limit(limit)
            return [self._normalize(doc) for doc in cursor]

        sort_key = "updated_at" if collection in ("circuit_states", "config_store") else "timestamp"
        items = sorted(
            self._memory_store[collection],
            key=lambda item: item.get(sort_key, datetime.utcnow()),
            reverse=True,
        )
        return [self._normalize(doc) for doc in items[:limit]]

    def _get_filtered(self, collection: str, query: dict[str, Any], limit: int) -> list[dict[str, Any]]:
        if self.is_connected and self.db is not None:
            cursor = self.db[collection].find(query).sort("timestamp", DESCENDING).limit(limit)
            return [self._normalize(doc) for doc in cursor]
        items = [
            item for item in self._memory_store[collection]
            if all(item.get(k) == v for k, v in query.items())
        ]
        items.sort(key=lambda item: item.get("timestamp", datetime.utcnow()), reverse=True)
        return [self._normalize(doc) for doc in items[:limit]]

    @staticmethod
    def _normalize(document: dict[str, Any]) -> dict[str, Any]:
        """Convert non-serializable fields to JSON-safe values."""
        data = dict(document)
        data.pop("_id", None)
        for key in ("timestamp", "updated_at", "last_failure_time"):
            if isinstance(data.get(key), datetime):
                data[key] = data[key].isoformat()
        return data
