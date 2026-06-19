# Database Schema

```mermaid
erDiagram
    SERVICE_METRICS {
        string service_name
        number latency
        boolean success
        datetime timestamp
    }

    CIRCUIT_STATES {
        string service_name
        string state
        number failure_count
        datetime updated_at
    }

    RETRY_LOGS {
        string request_id
        number retry_count
        string status
    }
```
