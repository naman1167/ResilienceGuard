# Circuit State Flow

```mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> OPEN: failures >= threshold
    OPEN --> HALF_OPEN: recovery timeout reached
    HALF_OPEN --> CLOSED: test requests succeed
    HALF_OPEN --> OPEN: test request fails
    CLOSED --> CLOSED: success
    OPEN --> OPEN: requests blocked
```
