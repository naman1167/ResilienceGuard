# Failure Detection Workflow

```mermaid
flowchart TD
    A[Incoming Request] --> B{Circuit State?}

    B -->|CLOSED| C[Forward to Service]
    B -->|OPEN| D[Return Fallback]
    B -->|HALF_OPEN| E[Allow Limited Test Call]

    C --> F{Success?}
    F -->|Yes| G[Record Success]
    F -->|No| H[Record Failure]
    H --> I[Increase Failure Count]
    I --> J{Threshold Exceeded?}
    J -->|Yes| K[Open Circuit]
    J -->|No| C

    K --> L[Wait Recovery Timeout]
    L --> M[Move to HALF_OPEN]
    E --> N{Test Success?}
    N -->|Yes| O[Close Circuit]
    N -->|No| K
```
