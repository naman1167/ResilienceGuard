import type { CircuitStatus, DistributedView, FailureAnalysis, SimulateResult, ServiceConfig } from '../types'

const BASE = '/api'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`)
  return res.json()
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`)
  return res.json()
}

export const api = {
  getStatus: () => get<CircuitStatus>('/status'),
  simulate: (outcome: 'success' | 'failure' | 'timeout' | 'random') =>
    post<SimulateResult>('/simulate', { outcome }),
  reset: () => post<{ state: string; message: string }>('/reset'),
  getMetrics: (limit = 200) => get<{ metrics: any[]; count: number }>(`/metrics?limit=${limit}`),
  getStates: (limit = 200) => get<{ states: any[]; count: number }>(`/states?limit=${limit}`),
  getRetryLogs: (limit = 200) => get<{ retry_logs: any[]; count: number }>(`/retry-logs?limit=${limit}`),
  getMonitoring: () => get<{ monitoring_logs: any[]; agent_health: any; unhealthy_services: string[] }>('/monitoring'),
  getConfig: () => get<ServiceConfig>('/config'),
  updateConfig: (cfg: Partial<ServiceConfig>) => post<any>('/config', cfg),
  getDistributed: () => get<DistributedView>('/distributed'),
  getFailureAnalysis: () => get<FailureAnalysis>('/failure-analysis'),
  getCollection: (name: string, limit = 50) => get<{ collection: string; documents: any[]; count: number }>(`/db/${name}?limit=${limit}`),
  getEvents: (topic?: string, limit = 100) => get<{ events: any[]; count: number }>(`/events${topic ? `?topic=${topic}` : ''}${limit ? `${topic ? '&' : '?'}limit=${limit}` : ''}`),
  scenarioHighTraffic: () => post<any>('/scenario/high-traffic'),
  scenarioCrash: () => post<any>('/scenario/service-crash'),
  scenarioLatency: () => post<any>('/scenario/latency-spike'),
  scenarioNetwork: () => post<any>('/scenario/network-failure'),
  scenarioRecovery: () => post<any>('/scenario/recovery'),
  health: () => get<{ status: string }>('/health'),
}
