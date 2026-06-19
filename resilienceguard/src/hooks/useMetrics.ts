import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { DEMO_METRICS, DEMO_STATES, DEMO_FAILURE_TREND, DEMO_LATENCY_TREND } from '../data/demo'

export function useMetrics() {
  const [metrics, setMetrics] = useState(DEMO_METRICS)
  const [states, setStates] = useState(DEMO_STATES)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getMetrics(), api.getStates()])
      .then(([m, s]) => {
        if (m.metrics.length > 0) setMetrics(m.metrics as any)
        if (s.states.length > 0) setStates(s.states as any)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  // Build chart-ready trends from metrics
  const requestTrend = metrics.slice(0, 30).reverse().map((m, i) => ({
    time: new Date(m.timestamp).toLocaleTimeString(),
    success: m.success ? 1 : 0,
    failure: m.success ? 0 : 1,
    latency: m.latency,
  }))

  const failureTrend = DEMO_FAILURE_TREND
  const latencyTrend = DEMO_LATENCY_TREND

  return { metrics, states, requestTrend, failureTrend, latencyTrend, loading }
}
