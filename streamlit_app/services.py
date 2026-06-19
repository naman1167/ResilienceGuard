from typing import Any, Dict, List
import streamlit as st
from config import get_config
from database import MongoRepository
from metrics import MetricsCollector
from circuit_breaker import CircuitBreaker
from service_simulator import ServiceSimulator
from distributed_state import DistributedStateStore, CircuitBreakerManager
import random
from datetime import datetime, timedelta


class Services:
    def __init__(self, cfg):
        self.cfg = cfg
        self.repo = MongoRepository(cfg.mongodb_uri, cfg.mongodb_db_name)
        self.collector = MetricsCollector(self.repo)
        self.simulators: Dict[str, ServiceSimulator] = {}
        # realistic set of services for demo
        self.services = [
            cfg.service_name,
            "auth-service",
            "payments-service",
            "catalog-service",
        ]
        for s in self.services:
            self.simulators[s] = ServiceSimulator(cfg)
        self.breakers: Dict[str, CircuitBreaker] = {s: CircuitBreaker(cfg.failure_threshold, cfg.recovery_timeout, cfg.half_open_max_calls) for s in self.services}
        self.store = DistributedStateStore()
        self.manager = CircuitBreakerManager(self.store)
        # populate sample data so app never looks empty
        self._ensure_sample_data()

    def _ensure_sample_data(self):
        # create 200 sample requests across services spanning last hour
        now = datetime.utcnow()
        for i in range(200):
            svc = random.choice(self.services)
            success = random.random() > 0.25
            latency = random.randint(self.cfg.min_latency_ms, self.cfg.max_latency_ms)
            ts = now - timedelta(seconds=random.randint(0, 3600))
            self.repo.insert_service_metric({
                "service_name": svc,
                "latency": latency,
                "success": success,
                "timestamp": ts,
                "circuit_state": "CLOSED",
                "retry_count": 0,
                "request_id": f"sample-{i}",
                "message": "simulated",
            })
        # initial circuit states
        for s in self.services:
            self.repo.insert_circuit_state({
                "service_name": s,
                "state": "CLOSED",
                "failure_count": 0,
                "updated_at": datetime.utcnow(),
            })

    # Action helpers
    def simulate_request(self, service_name: str, outcome: str = "random"):
        sim = self.simulators.get(service_name)
        breaker = self.breakers.get(service_name)
        collector = self.collector
        cfg = self.cfg
        if not sim or not breaker:
            return {"success": False, "message": "Service not found"}
        rid = f"{service_name}-{datetime.utcnow().timestamp()}"
        try:
            result = breaker.call(lambda: sim.execute(outcome))
            # result.data may contain latency in simulator
            latency = 0
            if hasattr(result, 'data') and isinstance(result.data, dict):
                latency = result.data.get('latency_ms', result.data.get('latency', 0))
            collector.record_request(service_name, latency, result.success, result.state, 0, rid, result.message)
            collector.record_state(service_name, breaker.state.value, breaker.failure_count)
            # sync to distributed store
            self.manager.sync_state(service_name, breaker.state.value, breaker.failure_count)
            return {"success": result.success, "state": result.state, "message": result.message}
        except Exception as exc:
            collector.record_request(service_name, 0, False, breaker.state.value, 0, rid, str(exc))
            collector.record_state(service_name, breaker.state.value, breaker.failure_count)
            self.manager.sync_state(service_name, breaker.state.value, breaker.failure_count)
            return {"success": False, "state": breaker.state.value, "message": str(exc)}

    def control_circuit(self, service_name: str, action: str):
        breaker = self.breakers.get(service_name)
        if not breaker:
            return {"ok": False, "msg": "service not found"}
        if action == "open":
            breaker.open_circuit()
        elif action == "close":
            breaker.close_circuit()
        elif action == "half_open":
            breaker.half_open_circuit()
        elif action == "reset":
            breaker.reset()
        else:
            return {"ok": False, "msg": "unknown action"}
        self.collector.record_state(service_name, breaker.state.value, breaker.failure_count)
        self.manager.sync_state(service_name, breaker.state.value, breaker.failure_count)
        return {"ok": True, "state": breaker.state.value}

    def update_config(self, **kwargs):
        # apply to all breakers and simulators
        if "failure_threshold" in kwargs:
            for b in self.breakers.values():
                b.failure_threshold = int(kwargs["failure_threshold"])
        if "recovery_timeout" in kwargs:
            for b in self.breakers.values():
                b.recovery_timeout = int(kwargs["recovery_timeout"])
        if "half_open_max_calls" in kwargs:
            for b in self.breakers.values():
                b.half_open_max_calls = int(kwargs["half_open_max_calls"])
        if "failure_probability" in kwargs:
            for s in self.simulators.values():
                s.config.failure_probability = float(kwargs["failure_probability"])
        return {"ok": True}


def init_services() -> Services:
    if "services" not in st.session_state:
        cfg = get_config()
        st.session_state.services = Services(cfg)
    return st.session_state.services
