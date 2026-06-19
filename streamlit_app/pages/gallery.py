import streamlit as st
from streamlit_app.components import page_header


def render(services):
    page_header("Architecture Gallery", "Diagrams and explanations")
    st.image("https://upload.wikimedia.org/wikipedia/commons/3/3b/Diagram.png", width=900)
    st.write("State and workflow diagrams are shown above with annotations.")
