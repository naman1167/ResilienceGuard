import streamlit as st
import pandas as pd


def render(services):
    st.header("Live Service Monitoring")
    st.write("Real-time view of request volume, error rate and latency per service.")

    df = services.collector.as_dataframe()
    if df.empty:
        st.info("No metrics yet. Use the Simulation Lab to generate traffic.")
        return

    df['timestamp'] = pd.to_datetime(df['timestamp'])
    grouped = df.groupby('service_name')
    for svc, g in grouped:
        with st.expander(f"Service: {svc}"):
            st.metric("Requests", len(g))
            st.metric("Errors", len(g[g['success']==False]))
            st.line_chart(g.set_index('timestamp')['latency'].resample('1s').mean().fillna(0))
