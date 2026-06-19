import streamlit as st
from streamlit_app.components import kpi_card
import pandas as pd


def render(services):
    st.header("Executive Dashboard")
    st.subheader("System Overview & Key Metrics")

    summary = services.collector.summary()
    # KPI row
    cols = st.columns(6)
    cols[0].metric("Total Requests", summary.get("total_requests", 0))
    cols[1].metric("Success Count", summary.get("success_count", 0))
    cols[2].metric("Failure Count", summary.get("failure_count", 0))
    cols[3].metric("Failure Rate", f"{summary.get('failure_rate',0)}%")
    cols[4].metric("Avg Latency", f"{summary.get('avg_latency',0)} ms")
    cols[5].metric("Open Circuits", len([s for s in services.manager.open_services()]))

    # Global banner
    if summary.get("failure_rate", 0) > 30:
        st.error("Global status: critical — high failure rate detected")
    else:
        st.success("Global status: nominal")

    # trends
    df = services.collector.as_dataframe()
    if not df.empty:
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        df_min = df.set_index('timestamp').resample('1min').agg({'success': 'sum', 'latency': 'mean'})
        st.plotly_chart(None, use_container_width=True)
        st.subheader("Request Trends (last 1000)")
        st.line_chart(df_min['latency'])
        st.subheader("Success / Failure count")
        outcome = df.assign(outcome=df['success'].map({True:'success', False:'failure'}))
        st.area_chart(outcome['outcome'].value_counts())

    st.markdown("---")
    st.subheader("Recent Metrics")
    st.dataframe(df.head(50), use_container_width=True)
