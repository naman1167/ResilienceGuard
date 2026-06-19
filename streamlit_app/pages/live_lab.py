import streamlit as st
from streamlit_app.components import page_header, time_series
import pandas as pd


def render(services):
    page_header("Live Service Lab", "Experiment with traffic, latency and outages")
    svc = st.selectbox("Service to experiment", services.services)
    scale = st.slider("Traffic multiplier", 1, 10, 2)
    if st.button("Apply Load"):
        for _ in range(20 * scale):
            services.simulate_request(svc, 'random')
        st.success("Load applied")
    df = services.collector.as_dataframe()
    if not df.empty:
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        df = df[df['service_name']==svc]
        st.subheader("Latency over time")
        time_series(df, 'timestamp', 'latency', title=f"{svc} latency")
