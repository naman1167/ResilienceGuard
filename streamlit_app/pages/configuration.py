import streamlit as st


def render(services):
    st.header("Configuration Center")
    st.write("Edit failure thresholds, retry counts and recovery timeouts.")

    cfg = services.cfg
    with st.form("config_form"):
        ft = st.number_input("Failure threshold", value=cfg.failure_threshold, min_value=1)
        rt = st.number_input("Recovery timeout (s)", value=cfg.recovery_timeout, min_value=1)
        ho = st.number_input("Half-open max calls", value=cfg.half_open_max_calls, min_value=1)
        fp = st.slider("Failure probability", 0.0, 1.0, float(cfg.failure_probability))
        submitted = st.form_submit_button("Apply")
        if submitted:
            services.update_config(failure_threshold=ft, recovery_timeout=rt, half_open_max_calls=ho, failure_probability=fp)
            st.success("Configuration applied")
