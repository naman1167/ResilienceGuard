import streamlit as st
from distributed_state import CircuitStateRecord


def render(services):
    st.header("Architecture Explorer")
    st.write("Visual guide to system components and workflow diagrams.")

    st.subheader("Components")
    st.write("Circuit Breaker Manager, Service Proxy, Monitoring Agents, Event Broker, Distributed State Manager, Storage")

    st.subheader("Topology (Regions)")
    records = services.manager.global_view()
    st.dataframe(records)

    st.subheader("State Diagram")
    st.write("CLOSED → OPEN → HALF_OPEN → CLOSED (illustrative)")

    st.subheader("Database Diagram")
    st.write("MongoDB collections: service_metrics, circuit_states, retry_logs, monitoring_logs, config_store")
