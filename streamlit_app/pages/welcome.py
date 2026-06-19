import streamlit as st
from streamlit_app.components import page_header, feature_card


def render(services):
    page_header("Welcome to ResilienceGuard", "Interactive demo that explains circuit breakers in distributed systems")

    st.markdown("### Project overview")
    st.write("ResilienceGuard simulates circuit breakers, monitoring agents, and distributed state to teach failure isolation and recovery.")

    st.markdown("### Why circuit breakers?")
    st.write("They prevent cascading failures by stopping requests to unhealthy services, allowing systems to recover." )

    st.markdown("### Animated preview")
    col1, col2 = st.columns([2,1])
    with col1:
        st.image("https://user-images.githubusercontent.com/5652865/plotly-logo.png", width=560)
    with col2:
        feature_card("Try the Simulator","Open the Circuit Simulator to see state transitions in action.")
        feature_card("Explore Architecture","Interactive diagrams explain component responsibilities.")

    st.markdown("---")
    st.write("Use the left navigation to explore the system. Sample data has been auto-generated so pages are never empty.")
