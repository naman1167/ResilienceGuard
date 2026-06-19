import streamlit as st
from streamlit_app.components import page_header, feature_card


def render(services):
    page_header("System Architecture Explorer", "Click components to learn more")
    cols = st.columns(3)
    comps = [
        ("Service Proxy", "Handles routing and attaches breakers"),
        ("Circuit Breaker", "Monitors failures and opens/closes to protect the system"),
        ("Monitoring Agent", "Collects health and metrics"),
        ("Event Broker", "Streams events between components"),
        ("Failure Analyzer", "Aggregates logs and suggests root causes"),
        ("MongoDB", "Stores metrics, states and retry logs"),
    ]
    for i,(t,d) in enumerate(comps):
        with cols[i%3]:
            if st.button(t):
                st.info(f"{t}: {d}")
            else:
                feature_card(t,d)
