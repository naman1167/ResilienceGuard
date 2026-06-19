import streamlit as st
from streamlit_app.components import page_header


def render(services):
    page_header("Failure Recovery Journey", "Step-through timeline of a failing request and recovery")
    # Build a sample timeline
    timeline = [
        ("Request Sent", "The client sends a request to the proxy."),
        ("Failure Detected", "Monitoring agent observes repeated errors."),
        ("Threshold Reached", "Breaker failure count passes threshold."),
        ("Circuit Opened", "Circuit opens; requests are short-circuited."),
        ("Recovery Started", "Half-open trials begin after timeout."),
        ("Circuit Closed", "Successful trials restore normal flow."),
    ]
    for step,title in enumerate(timeline, start=1):
        st.markdown(f"**{step}. {title[0]}** - {title[1]}")
    st.markdown("---")
    st.write("Use the Simulator to trigger these transitions and watch the Journey update.")
