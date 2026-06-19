# ResilienceGuard: Distributed Circuit Breaker & Observability System

ResilienceGuard is a distributed-systems-inspired prototype simulating a microservice resilience mesh. It showcases failure containment, real-time circuit state monitoring (CLOSED, OPEN, HALF_OPEN), automated failure analysis, multi-region status synchronization, and operational observability.

The repository contains:
1. A core resilience backend implementing the Circuit Breaker state machine, in-memory event brokering, and background monitoring agents.
2. A FastAPI REST API service exposing controls, configurations, scenarios, and historical metrics.
3. A Streamlit interactive dashboard for rapid python-based metrics plotting.
4. A modern Vite-based React frontend for high-fidelity visual interaction and system simulation.

**GitHub Repository**: [https://github.com/naman1167/ResilienceGuard](https://github.com/naman1167/ResilienceGuard)

---

## Table of Contents
- [Project Overview](#project-overview)
- [Architecture & Design Details](#architecture--design-details)
- [Directory Layout](#directory-layout)
- [Dependencies](#dependencies)
- [Setup Instructions](#setup-instructions)
- [Execution Steps](#execution-steps)
- [Simulation Scenarios](#simulation-scenarios)
- [Database & Storage Fallbacks](#database--storage-fallbacks)

---

## Project Overview

In high-throughput microservice architectures, a failure in a downstream dependency can cascade and trigger resources to exhaustion across the entire network. **ResilienceGuard** implements the **Circuit Breaker Pattern** to intercept outgoing requests, track failure rates, and temporarily fail-fast when thresholds are exceeded. 

### Core Features
- **Three-State State Machine**:
  - **CLOSED**: Requests flow normally. Failures are tracked.
  - **OPEN**: Traffic is short-circuited/blocked, failing fast immediately. Reverts to HALF_OPEN after a configurable recovery timeout.
  - **HALF_OPEN**: Allows a limited number of probe requests. A single failure returns the circuit to `OPEN`, while consecutive successes close it.
- **Failover / Fallback**: Returns cached or graceful default fallback data when the circuit is OPEN.
- **Event-Driven Architecture**: Uses a local pub/sub event broker to dispatch request outcomes and state changes asynchronously.
- **Distributed Simulation**: Synchronizes states across simulated regions (`mumbai`, `singapore`, `frankfurt`) via a state manager.
- **Active Agent Probing**: Multi-region monitoring agents probe availability zones (AZs) and publish reports.
- **Automated Failure Analysis**: Failure analyzer analyzes sliding request windows to identify high failure rates or consecutive timeouts.
- **Dual Visual Frontends**: A Streamlit data-science dashboard and a React/Vite web application.

---

## Architecture & Design Details

The system consists of several specialized components:

```mermaid
graph TD
    Client[Client / UI] -->|REST API| API[FastAPI Backend]
    API -->|Proxies Requests| ServiceProxy[Service Proxy]
    ServiceProxy -->|State Guard| CircuitBreaker[Circuit Breaker]
    CircuitBreaker -->|Execute| ServiceSimulator[Downstream Service Simulator]
    
    CircuitBreaker -->|Publish Events| EventBroker[Event Broker]
    EventBroker -->|Consume| FailureAnalyzer[Failure Analyzer]
    EventBroker -->|Sync| DistributedState[Distributed State Store]
    
    MonitoringAgent1[Agent Mumbai] -->|Probes AZs| EventBroker
    MonitoringAgent2[Agent Singapore] -->|Probes AZs| EventBroker
    
    API -->|Write/Read| DB[(MongoDB / Fallback Storage)]
    Dashboard[Streamlit Dashboard] -->|Visualize| DB
```

### Component Details
1. **`circuit_breaker.py`**: State machine enforcing transitions based on failure thresholds, recovery timeouts, and probe success ratios.
2. **`service_proxy.py`**: Intercepts requests, routes them through the circuit breaker, and falls back gracefully on failures or open circuit states.
3. **`failure_analyzer.py`**: Tracks rolling performance windows, computes success rates, identifies degradation patterns, and recommends operational steps.
4. **`distributed_state.py`**: Implements regional state stores, ensuring simulated global regions maintain synchronized circuit profiles.
5. **`event_broker.py`**: An asynchronous pub/sub event system handling real-time logging and telemetry pipeline distribution.
6. **`monitoring_agent.py`**: Runs concurrent worker threads polling simulated AZ health configurations, logging heartbeat records to the database.

---

## Directory Layout

```
.
├── api.py                      # FastAPI REST Backend
├── app.py                      # CLI Backend Simulation Runner
├── circuit_breaker.py          # State-Machine logic
├── config.py                   # Central Config (MongoDB, Thresholds)
├── dashboard.py                # Streamlit Monitoring Dashboard
├── database.py                 # MongoDB Database Layer & Memory Fallback
├── distributed_state.py        # Regional state replication logic
├── event_broker.py             # Event Broker (Pub/Sub)
├── failure_analyzer.py         # Rolling log/latency analyzer
├── metrics.py                  # Metrics collection helper
├── monitoring_agent.py         # Multi-region background polling agents
├── requirements.txt            # Python dependencies
├── service_proxy.py            # Proxy handler for services
├── service_simulator.py        # Simulates service errors/latencies
├── breaker-ui/                 # React Frontend (Vite)
│   ├── src/                    # App code (React components)
│   ├── package.json            # Node.js dependencies
│   └── vite.config.js          # Vite config
└── diagrams/                   # Mermaid schema documentation
```

---

## Dependencies

### Backend (Python)
- `python >= 3.8`
- `fastapi`: Lightweight, performant Web API framework.
- `uvicorn`: ASGI server for FastAPI execution.
- `pymongo`: MongoDB native Python driver.
- `streamlit`: Dashboard scripting framework.
- `pandas` & `plotly`: Real-time charts and data structuring.
- `pydantic`: Strict data parsing and validation.

### Frontend (Node.js/React)
- `node >= 18`
- `react` & `react-dom`
- `vite`: Build tool and dev server.
- `lucide-react`: Standard icon library.
- `recharts`: Interactive charting library.
- `tailwindcss` / vanilla-css: Modern layouts.

---

## Setup Instructions

### 1. Prerequisites
Ensure you have **Python 3.8+** and **Node.js 18+** installed. A running **MongoDB** instance is optional but recommended.

### 2. Backend Environment Setup
From the project root:
```bash
# Create a virtual environment
python -m venv .venv

# Activate the virtual environment
# On macOS/Linux:
source .venv/bin/activate
# On Windows:
.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Frontend Setup
Navigate to the `breaker-ui` directory and install the packages:
```bash
cd breaker-ui
npm install
cd ..
```

---

## Execution Steps

To run the full stack, you will need three terminal sessions or background jobs running. Ensure your virtual environment is active in the backend terminal sessions.

### Step 1: Start the FastAPI Backend
Exposes REST endpoints on `http://localhost:8000`.
```bash
python api.py
```

### Step 2: Start the React Dashboard (Frontend)
Starts the Vite dev server, typically running at `http://localhost:5173`.
```bash
cd breaker-ui
npm run dev
```

### Step 3: Run the Streamlit Dashboard (Alternative/Data-Science View)
Alternative visualizer running at `http://localhost:8501`.
```bash
streamlit run dashboard.py
```

---

## Simulation Scenarios

The backend API contains automated scenarios to test and showcase the circuit breaker behavior:
- **High Traffic**: Fires 20 requests rapidly to demonstrate normal traffic load handling under current configurations.
- **Service Crash**: Fires 5 consecutive failures to trigger the circuit breaker state change from `CLOSED` to `OPEN`.
- **Latency Spike**: Simulates 10 requests exceeding the timeout limit, showcasing latency failure tracking.
- **Network Failure**: Blends network packet drop failures and timeouts, degrading the system.
- **Recovery**: Resets the breaker and issues success logs, showing the closed circuit transition from `HALF_OPEN`.

---

## Database & Storage Fallbacks

ResilienceGuard is designed to work out-of-the-box without strict database infrastructure.
- **MongoDB Connection**: Configure your connection string in `config.py` (`mongodb_uri`).
- **In-Memory Fallback**: If MongoDB is unavailable (e.g., connection timeout or server not running), the database layer automatically falls back to an **in-memory thread-safe storage system** utilizing Python dictionaries. No crashes will occur, and all features remain functional during simulation.
