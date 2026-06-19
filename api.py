"""
ResilienceGuard FastAPI Backend
Wraps all existing Python modules and exposes REST endpoints for the React frontend.
No existing files were modified.
"""
from __future__ import annotations

import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import random
from datetime import datetime, timedelta

from circuit_breaker import CircuitBreaker
from config import get_config, AppConfig
from database import MongoRepository
from distributed_state import DistributedStateStore, CircuitBreakerManager
from event_broker import EventBroker, TOPIC_REQUEST_COMPLETED, TOPIC_CIRCUIT_STATE_CHANGED
from failure_analyzer import FailureAnalyzer
from metrics import MetricsCollector
from monitoring_agent import MonitoringAgent, AgentRegistry
from service_proxy import ServiceProxy
from service_simulator import ServiceSimulator

# ---------------------------------------------------------------------------
# App bootstrap (singleton system built once at startup)
# ---------------------------------------------------------------------------

app = FastAPI(title="ResilienceGuard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global system state
_config = get_config()
_repository = MongoRepository(_config.mongodb_uri, _config.mongodb_db_name)
_collector = MetricsCollector(_repository)
_breaker = CircuitBreaker(
    failure_threshold=_config.failure_threshold,
    recovery_timeout=_config.recovery_timeout,
    half_open_max_calls=_config.half_open_max_calls,
)
_simulator = ServiceSimulator(_config)
_broker = EventBroker()
_broker.start()
_analyzer = FailureAnalyzer(_broker)
_state_store = DistributedStateStore()
_state_manager = CircuitBreakerManager(_state_store, region="mumbai")

_repository.upsert_service_config(_config.service_name, {
    "failure_threshold": _config.failure_threshold,
    "recovery_timeout": _config.recovery_timeout,
    "half_open_max_calls": _config.half_open_max_calls,
    "retry_limit": _config.retry_limit,
    "failure_probability": _config.failure_probability,
})

# Multi-region state managers
_regions = {
    "mumbai": CircuitBreakerManager(_state_store, region="mumbai"),
    "singapore": CircuitBreakerManager(_state_store, region="singapore"),
    "frankfurt": CircuitBreakerManager(_state_store, region="frankfurt"),
}

# Seed initial state for all regions
for region_name, mgr in _regions.items():
    mgr.sync_state(_config.service_name, "CLOSED", 0)

# Monitoring agents
def _probe_az1():
    return {"healthy": random.random() > _config.failure_probability}

def _probe_az2():
    return {"healthy": random.random() > _config.failure_probability * 0.8}

_agent_az1 = MonitoringAgent("agent-mumbai-az1", _config.service_name, "mumbai", _broker, _probe_az1, 5.0)
_agent_az2 = MonitoringAgent("agent-singapore-az1", _config.service_name, "singapore", _broker, _probe_az2, 5.0)
_registry = AgentRegistry()
_registry.register(_agent_az1)
_registry.register(_agent_az2)
_registry.start_all()

# Service proxy
_proxy = ServiceProxy()
_proxy.register_service(
    _config.service_name,
    lambda req: _simulator.execute("random"),
    failure_threshold=_config.failure_threshold,
    recovery_timeout=_config.recovery_timeout,
    half_open_max_calls=_config.half_open_max_calls,
)

from uuid import uuid4

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class SimulateRequest(BaseModel):
    outcome: str = "random"  # success | failure | timeout | random

class ConfigUpdateRequest(BaseModel):
    failure_threshold: Optional[int] = None
    recovery_timeout: Optional[int] = None
    half_open_max_calls: Optional[int] = None
    failure_probability: Optional[float] = None

# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _run_request(outcome: str) -> dict:
    request_id = str(uuid4())
    result = _breaker.call(lambda: _simulator.execute(outcome))
    latency = int(result.data.get("latency_ms", 0)) if result.data else 0

    _collector.record_request(
        service_name=_config.service_name,
        latency_ms=latency,
        success=result.success,
        circuit_state=result.state,
        retry_count=0,
        request_id=request_id,
        message=result.message,
    )
    _collector.record_state(_config.service_name, _breaker.state.value, _breaker.failure_count)

    # Sync to all three regions
    for mgr in _regions.values():
        mgr.sync_state(_config.service_name, _breaker.state.value, _breaker.failure_count)

    _broker.publish(TOPIC_REQUEST_COMPLETED, {
        "service_name": _config.service_name,
        "request_id": request_id,
        "success": result.success,
        "circuit_state": result.state,
        "latency_ms": latency,
    })

    return {
        "request_id": request_id,
        "success": result.success,
        "state": result.state,
        "message": result.message,
        "latency_ms": latency,
        "fallback": result.fallback,
    }

# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/status")
def get_status():
    """Circuit breaker status + summary metrics."""
    summary = _collector.summary()
    analysis = _analyzer.all_windows()
    svc_analysis = analysis.get(_config.service_name, {
        "failure_rate": 0, "consecutive_failures": 0, "sample_count": 0
    })
    return {
        "circuit_state": _breaker.state.value,
        "failure_count": _breaker.failure_count,
        "success_count": _breaker.success_count,
        "failure_threshold": _config.failure_threshold,
        "recovery_timeout": _config.recovery_timeout,
        "half_open_max_calls": _config.half_open_max_calls,
        "last_failure_time": _breaker.last_failure_time.isoformat() if _breaker.last_failure_time else None,
        "summary": summary,
        "failure_analysis": svc_analysis,
        "recommended_action": _analyzer.analyze(_config.service_name).recommended_action if _analyzer._windows else "HEALTHY",
    }

@app.post("/api/simulate")
def simulate(req: SimulateRequest):
    """Fire a request through the circuit breaker."""
    if req.outcome not in ("success", "failure", "timeout", "random"):
        raise HTTPException(400, "outcome must be success | failure | timeout | random")
    return _run_request(req.outcome)

@app.post("/api/reset")
def reset_circuit():
    """Reset the circuit breaker to CLOSED state."""
    _breaker.reset()
    _collector.record_state(_config.service_name, _breaker.state.value, _breaker.failure_count)
    for mgr in _regions.values():
        mgr.sync_state(_config.service_name, "CLOSED", 0)
    return {"state": "CLOSED", "message": "Circuit breaker reset successfully."}

@app.get("/api/metrics")
def get_metrics(limit: int = 200):
    """Recent request metrics time-series."""
    records = _repository.get_recent_metrics(limit=limit)
    return {"metrics": records, "count": len(records)}

@app.get("/api/states")
def get_states(limit: int = 200):
    """Circuit state transition history."""
    states = _repository.get_recent_states(limit=limit)
    return {"states": states, "count": len(states)}

@app.get("/api/retry-logs")
def get_retry_logs(limit: int = 200):
    """Retry log entries."""
    logs = _repository.get_retry_logs(limit=limit)
    return {"retry_logs": logs, "count": len(logs)}

@app.get("/api/monitoring")
def get_monitoring(limit: int = 200):
    """Agent health reports + global health snapshot."""
    logs = _repository.get_monitoring_logs(limit=limit)
    global_health = _registry.global_health()
    return {
        "monitoring_logs": logs,
        "agent_health": global_health,
        "unhealthy_services": _registry.unhealthy_services(),
    }

@app.get("/api/config")
def get_config_endpoint():
    """Active circuit breaker configuration."""
    cfg = _repository.get_service_config(_config.service_name)
    return cfg or {
        "service_name": _config.service_name,
        "failure_threshold": _config.failure_threshold,
        "recovery_timeout": _config.recovery_timeout,
        "half_open_max_calls": _config.half_open_max_calls,
        "retry_limit": _config.retry_limit,
        "failure_probability": _config.failure_probability,
        "timeout_probability": _config.timeout_probability,
        "min_latency_ms": _config.min_latency_ms,
        "max_latency_ms": _config.max_latency_ms,
    }

@app.post("/api/config")
def update_config(req: ConfigUpdateRequest):
    """Update circuit breaker configuration at runtime."""
    if req.failure_threshold is not None:
        _config.failure_threshold = req.failure_threshold
        _breaker.failure_threshold = req.failure_threshold
    if req.recovery_timeout is not None:
        _config.recovery_timeout = req.recovery_timeout
        _breaker.recovery_timeout = req.recovery_timeout
    if req.half_open_max_calls is not None:
        _config.half_open_max_calls = req.half_open_max_calls
        _breaker.half_open_max_calls = req.half_open_max_calls
    if req.failure_probability is not None:
        _config.failure_probability = req.failure_probability

    _repository.upsert_service_config(_config.service_name, {
        "failure_threshold": _config.failure_threshold,
        "recovery_timeout": _config.recovery_timeout,
        "half_open_max_calls": _config.half_open_max_calls,
        "retry_limit": _config.retry_limit,
        "failure_probability": _config.failure_probability,
    })
    return {"message": "Configuration updated.", "config": {
        "failure_threshold": _config.failure_threshold,
        "recovery_timeout": _config.recovery_timeout,
        "half_open_max_calls": _config.half_open_max_calls,
        "failure_probability": _config.failure_probability,
    }}

@app.get("/api/distributed")
def get_distributed():
    """Multi-region circuit state view (Mumbai, Singapore, Frankfurt)."""
    global_view = _state_manager.global_view()

    region_states = {}
    for region in ["mumbai", "singapore", "frankfurt"]:
        record = _state_store.get_state(_config.service_name, region)
        if record:
            region_states[region] = {
                "state": record.state,
                "failure_count": record.failure_count,
                "updated_at": record.updated_at,
                "region": region,
            }
        else:
            region_states[region] = {
                "state": "CLOSED",
                "failure_count": 0,
                "updated_at": datetime.utcnow().isoformat(),
                "region": region,
            }

    return {
        "regions": region_states,
        "global_view": global_view,
        "redis_connected": _state_store.is_connected(),
    }

@app.get("/api/failure-analysis")
def get_failure_analysis():
    """FailureAnalyzer windows and recent reports."""
    windows = _analyzer.all_windows()
    reports = _analyzer.recent_reports(limit=50)
    report = _analyzer.analyze(_config.service_name)
    return {
        "windows": windows,
        "recent_reports": reports,
        "current_analysis": report.to_dict(),
        "thresholds": _analyzer.THRESHOLDS,
    }

@app.get("/api/db/{collection}")
def get_collection(collection: str, limit: int = 50):
    """Raw MongoDB collection documents for the Database Explorer page."""
    valid = ["service_metrics", "circuit_states", "retry_logs", "monitoring_logs", "config_store"]
    if collection not in valid:
        raise HTTPException(400, f"Collection must be one of: {valid}")
    if collection == "service_metrics":
        docs = _repository.get_recent_metrics(limit=limit)
    elif collection == "circuit_states":
        docs = _repository.get_recent_states(limit=limit)
    elif collection == "retry_logs":
        docs = _repository.get_retry_logs(limit=limit)
    elif collection == "monitoring_logs":
        docs = _repository.get_monitoring_logs(limit=limit)
    else:
        docs = _repository.get_all_configs()
    return {"collection": collection, "documents": docs, "count": len(docs)}

@app.get("/api/events")
def get_events(topic: str | None = None, limit: int = 100):
    """Recent events from the EventBroker replay buffer."""
    events = _broker.recent_events(topic=topic, limit=limit)
    return {
        "events": [
            {
                "event_id": e.event_id,
                "topic": e.topic,
                "payload": e.payload,
                "timestamp": e.timestamp.isoformat(),
            }
            for e in events
        ],
        "count": len(events),
    }

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "ResilienceGuard API", "timestamp": datetime.utcnow().isoformat()}

# ---------------------------------------------------------------------------
# Scenario endpoints for Service Laboratory (Page 5)
# ---------------------------------------------------------------------------

@app.post("/api/scenario/high-traffic")
def scenario_high_traffic():
    """Simulate burst of 20 random requests."""
    results = [_run_request("random") for _ in range(20)]
    successes = sum(1 for r in results if r["success"])
    return {"scenario": "high_traffic", "total": 20, "successes": successes, "failures": 20 - successes, "final_state": _breaker.state.value}

@app.post("/api/scenario/service-crash")
def scenario_service_crash():
    """Force 5 consecutive failures to crash open the circuit."""
    results = [_run_request("failure") for _ in range(5)]
    return {"scenario": "service_crash", "total": 5, "final_state": _breaker.state.value, "results": results}

@app.post("/api/scenario/latency-spike")
def scenario_latency_spike():
    """Simulate 10 timeout requests (latency spike)."""
    results = [_run_request("timeout") for _ in range(10)]
    return {"scenario": "latency_spike", "total": 10, "final_state": _breaker.state.value, "results": results}

@app.post("/api/scenario/network-failure")
def scenario_network_failure():
    """Mix of failures and timeouts to simulate network degradation."""
    results = []
    for _ in range(8):
        outcome = random.choice(["failure", "timeout"])
        results.append(_run_request(outcome))
    return {"scenario": "network_failure", "total": 8, "final_state": _breaker.state.value}

@app.post("/api/scenario/recovery")
def scenario_recovery():
    """Reset and fire successes to show recovery path."""
    _breaker.reset()
    results = [_run_request("success") for _ in range(5)]
    return {"scenario": "recovery", "total": 5, "final_state": _breaker.state.value, "results": results}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
