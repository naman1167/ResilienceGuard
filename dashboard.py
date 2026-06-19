from __future__ import annotations

from datetime import datetime
from uuid import uuid4

import pandas as pd
import plotly.express as px
import streamlit as st

from circuit_breaker import CircuitBreaker
from config import get_config
from database import MongoRepository
from metrics import MetricsCollector
from service_simulator import ServiceSimulator


def init_state() -> None:
    """Initialize Streamlit session state objects."""
    if "config" not in st.session_state:
        st.session_state.config = get_config()
    if "repository" not in st.session_state:
        cfg = st.session_state.config
        st.session_state.repository = MongoRepository(cfg.mongodb_uri, cfg.mongodb_db_name)
    if "collector" not in st.session_state:
        st.session_state.collector = MetricsCollector(st.session_state.repository)
    if "breaker" not in st.session_state:
        cfg = st.session_state.config
        st.session_state.breaker = CircuitBreaker(
            failure_threshold=cfg.failure_threshold,
            recovery_timeout=cfg.recovery_timeout,
            half_open_max_calls=cfg.half_open_max_calls,
        )
    if "simulator" not in st.session_state:
        st.session_state.simulator = ServiceSimulator(st.session_state.config)


def run_request(outcome: str) -> None:
    """Execute a simulated request and persist the result."""
    cfg = st.session_state.config
    breaker = st.session_state.breaker
    simulator = st.session_state.simulator
    collector = st.session_state.collector

    request_id = str(uuid4())
    result = breaker.call(lambda: simulator.execute(outcome))
    latency = int(result.data.get("latency_ms", 0)) if result.data else 0

    collector.record_request(
        service_name=cfg.service_name,
        latency_ms=latency,
        success=result.success,
        circuit_state=result.state,
        retry_count=0,
        request_id=request_id,
        message=result.message,
    )
    collector.record_state(cfg.service_name, breaker.state.value, breaker.failure_count)

    st.toast(f"{result.state}: {result.message}")


def build_request_trend(df: pd.DataFrame):
    """Create a time-series chart for request success/failure."""
    if df.empty:
        return None
    frame = df.copy()
    frame["timestamp"] = pd.to_datetime(frame["timestamp"])
    frame["outcome"] = frame["success"].map({True: "Success", False: "Failure"})
    trend = frame.groupby([pd.Grouper(key="timestamp", freq="min"), "outcome"]).size().reset_index(name="count")
    return px.line(trend, x="timestamp", y="count", color="outcome", title="Request Trend")


def build_failure_trend(df: pd.DataFrame):
    """Create a line chart for failure count over time."""
    if df.empty:
        return None
    frame = df.copy()
    frame["timestamp"] = pd.to_datetime(frame["timestamp"])
    frame["failure"] = (~frame["success"]).astype(int)
    trend = frame.set_index("timestamp").resample("min")["failure"].sum().reset_index()
    return px.line(trend, x="timestamp", y="failure", title="Failure Trend")


def build_state_history(df: pd.DataFrame):
    """Create a chart for state transition history."""
    if df.empty:
        return None
    frame = df.copy()
    frame["updated_at"] = pd.to_datetime(frame["updated_at"])
    state_map = {"CLOSED": 0, "HALF_OPEN": 1, "OPEN": 2}
    frame["state_value"] = frame["state"].map(state_map).fillna(0)
    return px.scatter(
        frame,
        x="updated_at",
        y="state_value",
        color="state",
        title="State Transition History",
        labels={"state_value": "State"},
    )


def main() -> None:
    """Render the dashboard."""
    st.set_page_config(page_title="ResilienceGuard", layout="wide")
    init_state()

    cfg = st.session_state.config
    collector = st.session_state.collector
    breaker = st.session_state.breaker

    st.title("ResilienceGuard: Distributed Circuit Breaker System")
    st.caption("Monitoring dashboard for circuit state, retries, failures, and latency.")

    summary = collector.summary()

    col1, col2, col3, col4, col5, col6 = st.columns(6)
    col1.metric("Current State", breaker.state.value)
    col2.metric("Total Requests", summary["total_requests"])
    col3.metric("Success Count", summary["success_count"])
    col4.metric("Failure Count", summary["failure_count"])
    col5.metric("Failure Rate", f'{summary["failure_rate"]}%')
    col6.metric("Avg Latency", f'{summary["avg_latency"]} ms')

    controls = st.columns(3)
    if controls[0].button("Simulate Success"):
        run_request("success")
        st.rerun()
    if controls[1].button("Simulate Failure"):
        run_request("failure")
        st.rerun()
    if controls[2].button("Reset Circuit"):
        breaker.reset()
        collector.record_state(cfg.service_name, breaker.state.value, breaker.failure_count)
        st.rerun()

    request_df = collector.as_dataframe()
    state_df = pd.DataFrame(st.session_state.repository.get_recent_states(limit=1000))

    chart_col1, chart_col2 = st.columns(2)
    with chart_col1:
        fig = build_request_trend(request_df)
        if fig is not None:
            st.plotly_chart(fig, use_container_width=True)
    with chart_col2:
        fig = build_failure_trend(request_df)
        if fig is not None:
            st.plotly_chart(fig, use_container_width=True)

    fig = build_state_history(state_df)
    if fig is not None:
        st.plotly_chart(fig, use_container_width=True)

    with st.expander("Recent Metrics"):
        st.dataframe(request_df.head(25), use_container_width=True)

    with st.expander("Circuit State Log"):
        st.dataframe(state_df.head(25), use_container_width=True)

    st.caption(f"Service: {cfg.service_name} | Last refreshed: {datetime.utcnow().isoformat()}")


if __name__ == "__main__":
    main()
