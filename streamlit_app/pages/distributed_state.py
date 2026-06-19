import streamlit as st
import pandas as pd


def render(services):
    st.header("Distributed State Manager")
    st.write("Visualization of per-region circuit state synchronization and consistency.")

    records = services.manager.global_view()
    df = pd.DataFrame(records)
    if df.empty:
        st.info("No distributed state records available yet.")
        return

    st.subheader("Region overview")
    st.dataframe(df)

    st.subheader("Replication / Sync Status")
    st.write("Redis connected:" , services.store.is_connected())
