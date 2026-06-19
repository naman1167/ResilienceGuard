import streamlit as st
from streamlit_app.components import page_header, feature_card


def render(services):
    page_header("Distributed Regions", "View replication and sync status across regions")
    regions = ["Mumbai","Singapore","Frankfurt"]
    cols = st.columns(3)
    for i, r in enumerate(regions):
        with cols[i]:
            feature_card(r, "Replication: healthy\nSync: 99%\nLatency: 45ms")
