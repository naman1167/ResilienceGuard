// Realistic demo data — used when backend returns empty collections
// so the app is NEVER visually empty.

import type { MetricRecord, StateRecord, CircuitStatus } from '../types'

const now = Date.now()
const t = (offsetMs: number) => new Date(now - offsetMs).toISOString()

export const DEMO_METRICS: MetricRecord[] = Array.from({ length: 120 }, (_, i) => {
  const isFailure = i % 4 === 0 || (i >= 40 && i <= 55)
  const isOpen = i >= 42 && i <= 55
  return {
    service_name: 'inventory-service',
    latency: isFailure ? 0 : Math.floor(Math.random() * 200 + 30),
    success: !isFailure,
    timestamp: t((120 - i) * 3000),
    circuit_state: isOpen ? 'OPEN' : isFailure ? 'CLOSED' : 'CLOSED',
    retry_count: isFailure ? Math.floor(Math.random() * 3) : 0,
    request_id: `req-${(i + 1).toString().padStart(3, '0')}`,
    message: isFailure ? 'Simulated service failure.' : 'Request completed successfully.',
  }
})

export const DEMO_STATES: StateRecord[] = [
  { service_name: 'inventory-service', state: 'CLOSED', failure_count: 0, updated_at: t(360000) },
  { service_name: 'inventory-service', state: 'CLOSED', failure_count: 1, updated_at: t(300000) },
  { service_name: 'inventory-service', state: 'CLOSED', failure_count: 2, updated_at: t(240000) },
  { service_name: 'inventory-service', state: 'OPEN',   failure_count: 3, updated_at: t(180000) },
  { service_name: 'inventory-service', state: 'OPEN',   failure_count: 3, updated_at: t(120000) },
  { service_name: 'inventory-service', state: 'HALF_OPEN', failure_count: 3, updated_at: t(60000) },
  { service_name: 'inventory-service', state: 'CLOSED', failure_count: 0, updated_at: t(10000) },
]

export const DEMO_STATUS: CircuitStatus = {
  circuit_state: 'CLOSED',
  failure_count: 0,
  success_count: 87,
  failure_threshold: 3,
  recovery_timeout: 10,
  half_open_max_calls: 2,
  last_failure_time: null,
  summary: {
    total_requests: 120,
    success_count: 87,
    failure_count: 33,
    failure_rate: 27.5,
    avg_latency: 112.4,
  },
  failure_analysis: {
    failure_rate: 27.5,
    consecutive_failures: 0,
    sample_count: 120,
  },
  recommended_action: 'WATCH',
}

export const DEMO_JOURNEY_STEPS = [
  {
    id: 'request',
    label: 'Incoming Request',
    description: 'Client sends a request to the Service Proxy, which routes it through the circuit breaker.',
    state: 'CLOSED',
    icon: 'ArrowRight',
    color: '#2563eb',
    detail: 'The circuit is CLOSED — traffic flows normally. The proxy forwards the request to the downstream inventory-service.',
  },
  {
    id: 'failure',
    label: 'Service Failure',
    description: 'The downstream service throws a RuntimeError. The circuit breaker catches the exception and increments failure_count.',
    state: 'CLOSED',
    icon: 'AlertTriangle',
    color: '#d97706',
    detail: 'failure_count: 1 of 3. The breaker stays CLOSED — a single failure does not trigger isolation.',
  },
  {
    id: 'threshold',
    label: 'Threshold Reached',
    description: 'Three consecutive failures push failure_count ≥ failure_threshold (3). The FailureAnalyzer fires OPEN_CIRCUIT.',
    state: 'CLOSED',
    icon: 'TrendingDown',
    color: '#dc2626',
    detail: 'FailureAnalyzer sliding window: failure_rate = 100% ≥ 50%. Recommended action: OPEN_CIRCUIT published to EventBroker.',
  },
  {
    id: 'open',
    label: 'Circuit Opens',
    description: 'CircuitBreaker transitions to OPEN state. All subsequent requests are immediately blocked with a fallback response.',
    state: 'OPEN',
    icon: 'ShieldOff',
    color: '#dc2626',
    detail: 'state = OPEN. last_failure_time recorded. New requests return CircuitResult(success=False, fallback=True) instantly — zero load on the failing service.',
  },
  {
    id: 'recovery',
    label: 'Recovery Attempt',
    description: 'After recovery_timeout (10s), the breaker transitions to HALF_OPEN and allows a limited test request through.',
    state: 'HALF_OPEN',
    icon: 'RefreshCw',
    color: '#d97706',
    detail: 'state = HALF_OPEN. half_open_max_calls = 2. Up to 2 test requests are forwarded. If they succeed → CLOSED. If any fail → back to OPEN.',
  },
  {
    id: 'closed',
    label: 'Circuit Closes',
    description: 'Test requests succeed. The circuit resets to CLOSED. Normal traffic resumes. failure_count resets to 0.',
    state: 'CLOSED',
    icon: 'CheckCircle',
    color: '#16a34a',
    detail: 'state = CLOSED. All counters reset. DistributedStateStore updated across Mumbai, Singapore, and Frankfurt regions.',
  },
]

export const DEMO_REGION_DATA = {
  mumbai: { state: 'CLOSED' as const, failure_count: 0, latency: 42, health: 98 },
  singapore: { state: 'HALF_OPEN' as const, failure_count: 2, latency: 87, health: 71 },
  frankfurt: { state: 'OPEN' as const, failure_count: 3, latency: 0, health: 12 },
}

export const DEMO_LATENCY_TREND = Array.from({ length: 30 }, (_, i) => ({
  time: new Date(now - (30 - i) * 10000).toLocaleTimeString(),
  latency: Math.floor(Math.random() * 150 + 40 + (i > 18 && i < 25 ? 300 : 0)),
  p95: Math.floor(Math.random() * 200 + 80 + (i > 18 && i < 25 ? 400 : 0)),
}))

export const DEMO_FAILURE_TREND = Array.from({ length: 30 }, (_, i) => ({
  time: new Date(now - (30 - i) * 10000).toLocaleTimeString(),
  success: i > 18 && i < 25 ? Math.floor(Math.random() * 2) : Math.floor(Math.random() * 8 + 4),
  failure: i > 18 && i < 25 ? Math.floor(Math.random() * 8 + 4) : Math.floor(Math.random() * 2),
}))

export const DB_SAMPLE_DOCS = {
  service_metrics: {
    _collection: 'service_metrics',
    purpose: 'Per-request latency, success flag, circuit state. High write throughput — indexed by timestamp DESC.',
    sample: {
      service_name: 'inventory-service',
      latency: 124,
      success: true,
      timestamp: new Date().toISOString(),
      circuit_state: 'CLOSED',
      retry_count: 0,
      request_id: 'req-a1b2c3d4',
      message: 'Request completed successfully.',
    },
  },
  circuit_states: {
    _collection: 'circuit_states',
    purpose: 'State transition snapshots. Used to reconstruct full state history for audit trails.',
    sample: {
      service_name: 'inventory-service',
      state: 'OPEN',
      failure_count: 3,
      updated_at: new Date().toISOString(),
    },
  },
  retry_logs: {
    _collection: 'retry_logs',
    purpose: 'Retry attempts per request. Enables analysis of retry storm patterns.',
    sample: {
      request_id: 'req-a1b2c3d4',
      retry_count: 2,
      status: 'failed',
      timestamp: new Date().toISOString(),
    },
  },
  monitoring_logs: {
    _collection: 'monitoring_logs',
    purpose: 'Health-check reports from MonitoringAgents per AZ. Drives failure alerting.',
    sample: {
      agent_id: 'agent-mumbai-az1',
      service_name: 'inventory-service',
      region: 'mumbai',
      healthy: true,
      latency_ms: 2.1,
      error_rate: 0.12,
      timestamp: new Date().toISOString(),
    },
  },
  config_store: {
    _collection: 'config_store',
    purpose: 'Per-service circuit breaker configuration. UNIQUE index on service_name — safe to upsert.',
    sample: {
      service_name: 'inventory-service',
      failure_threshold: 3,
      recovery_timeout: 10,
      half_open_max_calls: 2,
      retry_limit: 2,
      failure_probability: 0.3,
      updated_at: new Date().toISOString(),
    },
  },
}
