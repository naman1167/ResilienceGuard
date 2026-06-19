import streamlit as st
import pandas as pd


def render(services):
    st.header("Circuit Breaker Control Center")
    st.write("View and manage circuit states across services and regions.")

    # Build state table from distributed manager
    global_view = services.manager.global_view()
    df = pd.DataFrame(global_view)
    if df.empty:
        st.info("No state records yet.")
    else:
        st.dataframe(df, use_container_width=True)

    st.markdown("### Controls")
    # For each known service show controls
    services_list = services.services
    for svc in services_list:
        with st.expander(f"Service: {svc}"):
            cols = st.columns(4)
            if cols[0].button(f"Open Circuit - {svc}"):
                res = services.control_circuit(svc, 'open')
                st.success(f"{svc} set to {res.get('state')}")
            if cols[1].button(f"Close Circuit - {svc}"):
                res = services.control_circuit(svc, 'close')
                st.success(f"{svc} set to {res.get('state')}")
            if cols[2].button(f"Half-Open - {svc}"):
                res = services.control_circuit(svc, 'half_open')
                st.success(f"{svc} set to {res.get('state')}")
            if cols[3].button(f"Reset - {svc}"):
                res = services.control_circuit(svc, 'reset')
                st.success(f"{svc} reset")

    st.markdown("---")
    st.subheader("State History")
    states = services.repo.get_recent_states(limit=500)
    st.dataframe(pd.DataFrame(states), use_container_width=True)
