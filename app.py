from __future__ import annotations

import logging
import random
import time
from datetime import datetime
from uuid import uuid4

from circuit_breaker import CircuitBreaker
from config import get_config
from database import MongoRepository
from distributed_state import DistributedStateStore, CircuitBreakerManager, CircuitStateRecord
from event_broker import EventBroker, TOPIC_REQUEST_COMPLETED, TOPIC_CIRCUIT_STATE_CHANGED
from failure_analyzer import FailureAnalyzer
from metrics import MetricsCollector
from monitoring_agent import MonitoringAgent, AgentRegistry
from service_proxy import ServiceProxy
from service_simulator import ServiceSimulator

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Request processing
# ---------------------------------------------------------------------------

def process_request(
    breaker: CircuitBreaker,
    simulator: ServiceSimulator,
    collector: MetricsCollector,
    service_name: str,
    request_id: str,
    retry_limit: int,
    broker: EventBroker,
    state_manager: CircuitBreakerManager,
    forced_outcome: str = "random",
) -> None:
    """Process one request through the circuit breaker with retry handling."""
    retry_count = 0
    while True:
        result = breaker.call(lambda: simulator.execute(forced_outcome))
        latency = int(result.data.get("latency_ms", 0)) if result.data else 0

        collector.record_request(
            service_name=service_name,
            latency_ms=latency,
            success=result.success,
            circuit_state=result.state,
            retry_count=retry_count,
            request_id=request_id,
            message=result.message,
        )
        collector.record_state(service_name=service_name, state=breaker.state.value, failure_count=breaker.failure_count)

        # Sync state to distributed store so all replicas see the same view
        state_manager.sync_state(service_name, breaker.state.value, breaker.failure_count)

        # Publish event so the failure analyzer and dashboard can react
        broker.publish(TOPIC_REQUEST_COMPLETED, {
            "service_name": service_name,
            "request_id": request_id,
            "success": result.success,
            "circuit_state": result.state,
            "latency_ms": latency,
        })

        if result.success:
            logger.info("Request %s succeeded (state=%s)", request_id, result.state)
            return

        if retry_count >= retry_limit or result.state == "OPEN":
            collector.record_retry(request_id=request_id, retry_count=retry_count, status="failed")
            logger.warning("Request %s exhausted retries.", request_id)
            return

        retry_count += 1
        collector.record_retry(request_id=request_id, retry_count=retry_count, status="retrying")


# ---------------------------------------------------------------------------
# System bootstrap
# ---------------------------------------------------------------------------

def build_system(config=None):
    """Construct and wire all system components."""
    config = config or get_config()

    # Storage
    repository = MongoRepository(config.mongodb_uri, config.mongodb_db_name)

    # Persist service configuration to config_store (Q4)
    repository.upsert_service_config(config.service_name, {
        "failure_threshold": config.failure_threshold,
        "recovery_timeout": config.recovery_timeout,
        "half_open_max_calls": config.half_open_max_calls,
        "retry_limit": config.retry_limit,
        "failure_probability": config.failure_probability,
    })

    # Metrics
    collector = MetricsCollector(repository)

    # Circuit breaker + distributed state
    breaker = CircuitBreaker(
        failure_threshold=config.failure_threshold,
        recovery_timeout=config.recovery_timeout,
        half_open_max_calls=config.half_open_max_calls,
    )
    state_store = DistributedStateStore()
    state_manager = CircuitBreakerManager(state_store, region="us-east-1")

    # Event broker (async event streaming)
    broker = EventBroker()
    broker.start()

    # Failure analyzer — subscribes to broker events automatically
    analyzer = FailureAnalyzer(broker)

    # Monitoring agents — simulate two agents in different AZs
    simulator = ServiceSimulator(config)

    def health_probe_az1():
        roll = random.random()
        return {"healthy": roll > config.failure_probability}

    def health_probe_az2():
        roll = random.random()
        return {"healthy": roll > config.failure_probability * 0.8}

    agent_az1 = MonitoringAgent(
        agent_id="agent-us-east-1a",
        service_name=config.service_name,
        region="us-east-1a",
        broker=broker,
        probe=health_probe_az1,
        poll_interval_s=2.0,
    )
    agent_az2 = MonitoringAgent(
        agent_id="agent-us-east-1b",
        service_name=config.service_name,
        region="us-east-1b",
        broker=broker,
        probe=health_probe_az2,
        poll_interval_s=2.0,
    )

    registry = AgentRegistry()
    registry.register(agent_az1)
    registry.register(agent_az2)

    # Service proxy (intercepts and routes all requests)
    proxy = ServiceProxy()
    proxy.register_service(
        config.service_name,
        lambda req: simulator.execute("random"),
        failure_threshold=config.failure_threshold,
        recovery_timeout=config.recovery_timeout,
        half_open_max_calls=config.half_open_max_calls,
    )

    return {
        "config": config,
        "repository": repository,
        "collector": collector,
        "breaker": breaker,
        "simulator": simulator,
        "broker": broker,
        "analyzer": analyzer,
        "state_store": state_store,
        "state_manager": state_manager,
        "proxy": proxy,
        "registry": registry,
    }


# ---------------------------------------------------------------------------
# Entry point — end-to-end simulation
# ---------------------------------------------------------------------------

def main() -> None:
    """Run a full end-to-end simulation demonstrating all system components."""
    config = get_config()
    system = build_system(config)

    config = system["config"]
    collector = system["collector"]
    breaker = system["breaker"]
    simulator = system["simulator"]
    broker = system["broker"]
    state_manager = system["state_manager"]
    registry = system["registry"]
    analyzer = system["analyzer"]

    # Start monitoring agents
    registry.start_all()

    logger.info("ResilienceGuard simulation starting at %s", datetime.utcnow().isoformat())

    for index in range(config.sample_iterations):
        request_id = str(uuid4())
        process_request(
            breaker=breaker,
            simulator=simulator,
            collector=collector,
            service_name=config.service_name,
            request_id=request_id,
            retry_limit=config.retry_limit,
            broker=broker,
            state_manager=state_manager,
        )
        time.sleep(0.05)  # brief pause so monitoring agents can fire

    # Allow agents a moment to emit their last health report
    time.sleep(1)

    registry.stop_all()
    broker.stop()

    summary = collector.summary()
    logger.info("Simulation complete: %s", summary)

    analysis = analyzer.all_windows()
    logger.info("Failure analysis: %s", analysis)

    global_state = state_manager.global_view()
    logger.info("Distributed state: %s", global_state)

    print("\n=== SIMULATION SUMMARY ===")
    for key, value in summary.items():
        print(f"  {key}: {value}")

    print("\n=== FAILURE ANALYSIS ===")
    for svc, data in analysis.items():
        print(f"  {svc}: failure_rate={data['failure_rate']}%  consecutive={data['consecutive_failures']}")

    print("\n=== DISTRIBUTED STATE ===")
    for record in global_state:
        print(f"  [{record.get('region')}] {record.get('service_name')}: {record.get('state')}")


if __name__ == "__main__":
    main()
