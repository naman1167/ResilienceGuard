import streamlit as st
from services import init_services
from importlib import import_module

# Light-themed product-style app entry
PAGES = [
    ("Welcome", "welcome"),
    ("Architecture Explorer", "architecture"),
    ("Circuit Simulator", "simulator"),
    ("Failure Journey", "recovery"),
    ("Live Service Lab", "live_lab"),
    ("Regions", "regions"),
    ("Monitoring Center", "monitoring"),
    ("Database Explorer", "db_explorer"),
    ("Architecture Gallery", "gallery"),
    ("Project Summary", "summary"),
]

st.set_page_config(page_title="ResilienceGuard", layout="wide")

# Initialize backend services and session_state
services = init_services()

# Top navigation bar (clean product-like)
st.markdown("<style>body{background:#ffffff;color:#111}</style>", unsafe_allow_html=True)
cols = st.columns([1,3,1])
with cols[0]:
    # spacer / optional logo — avoid passing empty path to st.image
    st.write("")
with cols[1]:
    st.title("ResilienceGuard")
    st.markdown("<small>Interactive educational platform for distributed circuit breakers</small>", unsafe_allow_html=True)
with cols[2]:
    st.markdown("<div style='text-align:right'><em>v1.0 — Demo</em></div>", unsafe_allow_html=True)

# Navigation
choice = st.sidebar.radio("Navigate", [p[0] for p in PAGES], index=0)
page_map = {p[0]: p[1] for p in PAGES}
module_name = f"streamlit_app.pages.{page_map[choice]}"

# Render page
try:
    page = import_module(module_name)
    page.render(services)
except Exception as exc:
    st.error(f"Failed to load page {choice}: {exc}")
    st.exception(exc)
