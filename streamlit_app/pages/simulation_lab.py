import streamlit as st


def render(services):
    st.header("Simulation Lab")
    st.write("Trigger simulations that affect the system and persist metrics.")

    cols = st.columns(5)
    if cols[0].button("Simulate Normal Traffic"):
        for _ in range(10):
            services.simulate_request(services.services[0], 'success')
        st.success("Simulated normal traffic")
    if cols[1].button("Simulate Heavy Load"):
        for _ in range(100):
            services.simulate_request(services.services[0], 'random')
        st.success("Simulated heavy load")
    if cols[2].button("Simulate Service Crash"):
        for _ in range(10):
            services.simulate_request(services.services[0], 'failure')
        st.error("Simulated service crash")
    if cols[3].button("Simulate Timeout Storm"):
        for _ in range(30):
            services.simulate_request(services.services[0], 'timeout')
        st.error("Simulated timeout storm")
    if cols[4].button("Simulate Recovery"):
        services.control_circuit(services.services[0], 'reset')
        st.success("Forced recovery")

    st.markdown("---")
    st.subheader("Recent Metrics")
    st.dataframe(services.collector.as_dataframe().head(50), use_container_width=True)
