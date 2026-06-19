import streamlit as st
import plotly.express as px

# Light product-style components

def page_header(title: str, subtitle: str = None):
    st.markdown(f"<h1 style='font-size:28px;margin-bottom:4px'>{title}</h1>", unsafe_allow_html=True)
    if subtitle:
        st.markdown(f"<p style='color:#666;margin-top:0'>{subtitle}</p>", unsafe_allow_html=True)


def feature_card(title: str, text: str, width='stretch'):
    st.markdown(f"<div style='border:1px solid #eee;border-radius:10px;padding:16px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04)'><h3 style='margin:0 0 6px'>{title}</h3><p style='margin:0;color:#555'>{text}</p></div>", unsafe_allow_html=True)


def time_series(df, x, y, color=None, title=None):
    if df is None or df.empty:
        st.info("No data")
        return
    fig = px.line(df, x=x, y=y, color=color, title=title)
    st.plotly_chart(fig, use_container_width=True, theme="plotly_white")


def small_button(label):
    return st.button(label)
