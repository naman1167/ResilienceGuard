import streamlit as st
from streamlit_app.components import page_header


def render(services):
    page_header("Circuit Breaker Simulator", "Generate traffic and observe state transitions")
    svc = st.selectbox("Service", services.services)
    cols = st.columns(4)
    if cols[0].button("Generate Success"):
        services.simulate_request(svc, 'success')
        st.success("Generated success request")
    if cols[1].button("Generate Failure"):
        services.simulate_request(svc, 'failure')
        st.error("Generated failure")
    if cols[2].button("Trigger Timeout"):
        services.simulate_request(svc, 'timeout')
        st.warning("Generated timeout")
    if cols[3].button("Reset Circuit"):
        services.control_circuit(svc, 'reset')
        st.success("Circuit reset")

    st.markdown("### State Visualization")
    states = services.repo.get_recent_states(limit=50)
    st.write(states[:6])

    st.markdown("### Recent Requests")
    st.dataframe(services.collector.as_dataframe().head(50))
