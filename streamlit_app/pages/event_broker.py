import streamlit as st


def render(services):
    st.header("Event Broker Dashboard")
    st.write("Monitor published, consumed and failed events.")

    # Use retry_logs as a proxy for event activity in this simplified app
    logs = services.repo.get_retry_logs(limit=500)
    st.metric("Recent Retry Logs", len(logs))
    st.dataframe(logs[:200])

    st.subheader("Event Queue Stats")
    st.write("Placeholder for real broker metrics; using stored retry logs as sample data.")
