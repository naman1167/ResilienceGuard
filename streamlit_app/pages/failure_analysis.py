import streamlit as st
import pandas as pd


def render(services):
    st.header("Failure Analysis Center")
    st.write("Investigate recent failures and root cause indicators.")

    df = services.collector.as_dataframe()
    if df.empty:
        st.info("No metrics yet.")
        return

    df['timestamp'] = pd.to_datetime(df['timestamp'])
    failures = df[df['success']==False]
    st.subheader("Recent Failures")
    st.dataframe(failures.head(100))

    st.subheader("Failure Timeline")
    timeline = failures.set_index('timestamp').resample('1min').size()
    st.line_chart(timeline)

    st.subheader("Top failing services")
    st.bar_chart(failures['service_name'].value_counts().head(10))
