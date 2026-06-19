export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export interface CircuitStatus {
  circuit_state: CircuitState
  failure_count: number
  success_count: number
  failure_threshold: number
  recovery_timeout: number
  half_open_max_calls: number
  last_failure_time: string | null
  summary: {
    total_requests: number
    success_count: number
    failure_count: number
    failure_rate: number
    avg_latency: number
  }
  failure_analysis: {
    failure_rate: number
    consecutive_failures: number
    sample_count: number
  }
  recommended_action: 'HEALTHY' | 'WATCH' | 'ALERT_OPS' | 'OPEN_CIRCUIT'
}

export interface MetricRecord {
  service_name: string
  latency: number
  success: boolean
  timestamp: string
  circuit_state: CircuitState
  retry_count: number
  request_id: string
  message: string
}

export interface StateRecord {
  service_name: string
  state: CircuitState
  failure_count: number
  updated_at: string
}

export interface RetryLog {
  request_id: string
  retry_count: number
  status: string
  timestamp: string
}

export interface RegionState {
  state: CircuitState
  failure_count: number
  updated_at: string
  region: string
}

export interface DistributedView {
  regions: Record<string, RegionState>
  global_view: any[]
  redis_connected: boolean
}

export interface FailureAnalysis {
  windows: Record<string, { failure_rate: number; consecutive_failures: number; sample_count: number }>
  recent_reports: any[]
  current_analysis: {
    service_name: string
    failure_rate: number
    consecutive_failures: number
    sample_count: number
    recommended_action: string
    timestamp: string
  }
  thresholds: { open_circuit: number; alert_ops: number; consecutive_open: number }
}

export interface SimulateResult {
  request_id: string
  success: boolean
  state: CircuitState
  message: string
  latency_ms: number
  fallback: boolean
}

export interface ServiceConfig {
  service_name: string
  failure_threshold: number
  recovery_timeout: number
  half_open_max_calls: number
  retry_limit: number
  failure_probability: number
  timeout_probability: number
  min_latency_ms: number
  max_latency_ms: number
}
