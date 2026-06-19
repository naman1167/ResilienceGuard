import streamlit as st
from streamlit_app.components import page_header


def render(services):
    page_header("Database Explorer", "Visualize stored collections and sample documents")
    st.subheader("Collections")
    cols = st.columns(4)
    cols[0].button("Metrics")
    cols[1].button("Retry Logs")
    cols[2].button("Circuit States")
    cols[3].button("Configs")
    st.write("Sample metrics:")
    st.dataframe(services.repo.get_recent_metrics(limit=50))
