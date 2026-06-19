from dataclasses import dataclass


@dataclass
class AppConfig:
    """Application-wide configuration values."""

    service_name: str = "inventory-service"
    failure_threshold: int = 3
    recovery_timeout: int = 10
    half_open_max_calls: int = 2
    retry_limit: int = 2
    failure_probability: float = 0.30
    timeout_probability: float = 0.10
    min_latency_ms: int = 20
    max_latency_ms: int = 250

    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "resilience_guard"

    sample_iterations: int = 20


def get_config() -> AppConfig:
    """Return a default configuration object."""
    return AppConfig()
