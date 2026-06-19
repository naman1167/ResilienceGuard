# High-Level Architecture

```mermaid
flowchart LR
    U[User / Operator] --> D[Streamlit Dashboard]
    D --> C[Circuit Breaker]
    C --> S[Service Simulator]
    C --> M[Metrics Collector]
    M --> DB[(MongoDB)]
    D --> DB
    A[Console App] --> C
    A --> S
    A --> M
```


