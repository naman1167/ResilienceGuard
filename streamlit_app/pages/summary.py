import streamlit as st
from streamlit_app.components import page_header


def render(services):
    page_header("Project Summary", "ResilienceGuard — what we built and why")
    st.markdown("**Objectives achieved**\n- Interactive simulator\n- Distributed state demo\n- Educational workflows")
    st.markdown("**Technologies**\n- Python, Streamlit, MongoDB (fallback in-memory)\n- Plotly for charts")
    st.markdown("**Next steps**\n- Improve visuals, add exportable slides, deploy to demo server")
