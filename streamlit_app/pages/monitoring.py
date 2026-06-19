import streamlit as st
from streamlit_app.components import page_header, time_series
import pandas as pd


def render(services):
    page_header("Monitoring Center", "Beautiful metrics and health indicators")
    df = services.collector.as_dataframe()
    if df.empty:
        st.info("No metrics yet. Use the Lab to generate traffic.")
        return
    df['timestamp'] = pd.to_datetime(df['timestamp'])
    agg = df.set_index('timestamp').resample('1min').agg({'latency':'mean','success':'sum'})
    time_series(agg.reset_index(), 'timestamp', 'latency', title='Avg Latency')
    st.subheader('Service Health')
    for svc in services.services:
        s = df[df['service_name']==svc]
        err = len(s[s['success']==False])
        st.write(f"{svc}: failures={err}")
