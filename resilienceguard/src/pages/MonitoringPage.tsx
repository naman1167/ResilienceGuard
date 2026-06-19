import { AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { useMetrics } from '../hooks/useMetrics'
import { useStatus } from '../hooks/useStatus'
import { CircuitBadge } from '../components/shared/CircuitBadge'
import { Activity, TrendingDown, Clock, CheckCircle } from 'lucide-react'

export function MonitoringPage() {
  const { failureTrend, latencyTrend, requestTrend } = useMetrics()
  const { status } = useStatus(2000)

  const summary = status.summary

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Live System Telemetry</p>
          <h1 className="text-2xl font-bold text-slate-900">Monitoring Experience</h1>
          <p className="text-sm text-slate-400 mt-1">Real-time request trends, failure patterns, and latency distribution</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Requests', value: summary.total_requests, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Success Rate',   value: `${summary.total_requests > 0 ? (100 - summary.failure_rate).toFixed(1) : 100}%`, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Failure Rate',   value: `${summary.failure_rate}%`, icon: TrendingDown, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'Avg Latency',    value: `${summary.avg_latency}ms`, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          ].map(k => (
            <div key={k.label} className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.bg}`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{k.value}</p>
                <p className="text-xs text-slate-400">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Request Trend */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold text-slate-800">Request Trend</h2>
              <p className="text-xs text-slate-400 mt-0.5">Success vs failure count over time</p>
            </div>
            <CircuitBadge state={status.circuit_state} />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={failureTrend}>
              <defs>
                <linearGradient id="successGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="failureGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3,3" stroke="#f1f5f9" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="success" name="Success" stroke="#16a34a" strokeWidth={2} fill="url(#successGrad)" />
              <Area type="monotone" dataKey="failure" name="Failure" stroke="#dc2626" strokeWidth={2} fill="url(#failureGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Latency Trend */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6">
            <h2 className="font-semibold text-slate-800 mb-1">Latency Distribution</h2>
            <p className="text-xs text-slate-400 mb-5">P50 and P95 latency over time (ms)</p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={latencyTrend}>
                <CartesianGrid strokeDasharray="3,3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} unit="ms" />
                <Tooltip contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="latency" name="P50" stroke="#2563eb" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="p95" name="P95" stroke="#7c3aed" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Failure breakdown */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6">
            <h2 className="font-semibold text-slate-800 mb-1">Failure Analysis Window</h2>
            <p className="text-xs text-slate-400 mb-5">FailureAnalyzer sliding window (last 20 requests)</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={failureTrend.slice(-10)}>
                <CartesianGrid strokeDasharray="3,3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="success" name="Success" fill="#86efac" radius={[3, 3, 0, 0]} />
                <Bar dataKey="failure" name="Failure" fill="#fca5a5" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Failure analyzer thresholds */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6">
          <h2 className="font-semibold text-slate-800 mb-5">FailureAnalyzer Decision Matrix</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'HEALTHY',      condition: 'failure_rate = 0%',    color: 'bg-emerald-50 border-emerald-100 text-emerald-700' },
              { label: 'WATCH',        condition: '0% < rate < 30%',      color: 'bg-blue-50 border-blue-100 text-blue-700' },
              { label: 'ALERT_OPS',   condition: 'rate ≥ 30%',           color: 'bg-amber-50 border-amber-100 text-amber-700' },
              { label: 'OPEN_CIRCUIT', condition: 'rate ≥ 50% OR consec ≥ 5', color: 'bg-red-50 border-red-100 text-red-700' },
            ].map(item => (
              <div key={item.label} className={`rounded-xl border p-4 ${item.color}`}>
                <p className="font-bold text-sm">{item.label}</p>
                <p className="text-xs mt-1 opacity-80">{item.condition}</p>
                {status.recommended_action === item.label && (
                  <div className="mt-2 text-xs font-bold flex items-center gap-1">
                    ← Current
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
