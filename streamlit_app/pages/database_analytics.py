import streamlit as st
import pandas as pd


def render(services):
    st.header("Database Analytics")
    st.write("Inspect stored metrics, retry logs and circuit states in MongoDB (or in-memory fallback).")

    st.subheader("Service Metrics")
    metrics = services.repo.get_recent_metrics(limit=500)
    st.dataframe(pd.DataFrame(metrics).head(200), use_container_width=True)

    st.subheader("Circuit States")
    states = services.repo.get_recent_states(limit=500)
    st.dataframe(pd.DataFrame(states).head(200), use_container_width=True)

    st.subheader("Retry Logs")
    logs = services.repo.get_retry_logs(limit=500)
    st.dataframe(pd.DataFrame(logs).head(200), use_container_width=True)
