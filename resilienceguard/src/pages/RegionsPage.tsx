import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Globe, Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { api } from '../services/api'
import { CircuitBadge } from '../components/shared/CircuitBadge'
import { DEMO_REGION_DATA } from '../data/demo'
import type { CircuitState } from '../types'

const REGION_META = {
  mumbai:    { label: 'Mumbai',    flag: '🇮🇳', x: 62, y: 44, color: '#2563eb' },
  singapore: { label: 'Singapore', flag: '🇸🇬', x: 78, y: 54, color: '#7c3aed' },
  frankfurt: { label: 'Frankfurt', flag: '🇩🇪', x: 48, y: 30, color: '#dc2626' },
}

const STATE_COLORS: Record<CircuitState, string> = {
  CLOSED: '#16a34a', OPEN: '#dc2626', HALF_OPEN: '#d97706',
}

export function RegionsPage() {
  const [regions, setRegions] = useState(DEMO_REGION_DATA)
  const [redisConnected, setRedisConnected] = useState(false)
  const [pulse, setPulse] = useState(0)

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.getDistributed()
        const mapped: any = {}
        for (const [k, v] of Object.entries(data.regions)) {
          mapped[k] = {
            state: v.state,
            failure_count: v.failure_count,
            latency: DEMO_REGION_DATA[k as keyof typeof DEMO_REGION_DATA]?.latency ?? 60,
            health: v.state === 'CLOSED' ? 98 : v.state === 'HALF_OPEN' ? 60 : 10,
          }
        }
        setRegions(mapped)
        setRedisConnected(data.redis_connected)
      } catch {}
    }
    load()
    const id = setInterval(load, 3000)
    return () => clearInterval(id)
  }, [])

  // Pulse animation for connections
  useEffect(() => {
    const id = setInterval(() => setPulse(p => (p + 1) % 100), 50)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Q6 — Distributed State Management</p>
            <h1 className="text-2xl font-bold text-slate-900">Distributed Regions</h1>
            <p className="text-sm text-slate-400 mt-1">Multi-region circuit state consistency via DistributedStateStore</p>
          </div>
          <div className="flex items-center gap-2">
            {redisConnected ? <Wifi className="w-4 h-4 text-emerald-500" /> : <WifiOff className="w-4 h-4 text-amber-500" />}
            <span className="text-xs text-slate-400">{redisConnected ? 'Redis Connected' : 'In-Memory Fallback'}</span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Region cards */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          {Object.entries(regions).map(([key, r], i) => {
            const meta = REGION_META[key as keyof typeof REGION_META]
            const stateColor = STATE_COLORS[r.state]
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white border border-slate-100 rounded-2xl p-6 relative overflow-hidden"
              >
                {/* Background glow */}
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-5" style={{ background: stateColor, transform: 'translate(30%, -30%)' }} />

                <div className="flex items-start justify-between mb-5">
                  <div>
                    <p className="text-2xl mb-1">{meta.flag}</p>
                    <h3 className="font-bold text-slate-900">{meta.label}</h3>
                    <p className="text-xs text-slate-400 font-mono">region-{key}-01</p>
                  </div>
                  <CircuitBadge state={r.state} size="md" />
                </div>

                {/* Health bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-500">Service Health</span>
                    <span className="font-semibold text-slate-700">{r.health}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: stateColor }}
                      initial={{ width: 0 }}
                      animate={{ width: `${r.health}%` }}
                      transition={{ duration: 0.8, delay: i * 0.1 }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Failures', value: r.failure_count },
                    { label: 'Latency', value: r.state === 'OPEN' ? 'N/A' : `${r.latency}ms` },
                    { label: 'Sync', value: r.state === 'CLOSED' ? '✓ OK' : '⚠ Lag' },
                  ].map(m => (
                    <div key={m.label} className="text-center p-2 bg-slate-50 rounded-xl">
                      <p className="text-sm font-semibold text-slate-800">{m.value}</p>
                      <p className="text-xs text-slate-400">{m.label}</p>
                    </div>
                  ))}
                </div>

                {/* Pulse indicator */}
                {r.state === 'CLOSED' && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600">
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                      animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    />
                    Replicating state
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>

        {/* Consistency explanation */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 rounded-2xl p-6">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">CAP Theorem Tradeoff</p>
            <div className="space-y-4">
              {[
                { label: 'Consistency', status: 'AP', desc: 'ResilienceGuard chooses Availability + Partition Tolerance. Circuit states may briefly diverge between regions during network partitions.' },
                { label: 'Redis TTL', status: 'Active', desc: 'State records carry a 300s TTL. Stale entries expire automatically — preventing ghost OPEN states from blocking recovered services forever.' },
                { label: 'In-Memory Fallback', status: 'Ready', desc: 'When Redis is unreachable, each instance maintains its own state dictionary. No single point of failure in state management.' },
              ].map(item => (
                <div key={item.label} className="flex gap-3">
                  <span className="px-2 py-0.5 bg-blue-900 text-blue-300 rounded text-xs font-mono font-bold shrink-0 h-fit mt-0.5">{item.status}</span>
                  <div>
                    <p className="text-white text-sm font-semibold">{item.label}</p>
                    <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-6">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Redis Key Schema</p>
            <div className="space-y-3">
              {[
                { key: 'circuit:mumbai:inventory-service',    state: regions.mumbai?.state ?? 'CLOSED' },
                { key: 'circuit:singapore:inventory-service', state: regions.singapore?.state ?? 'HALF_OPEN' },
                { key: 'circuit:frankfurt:inventory-service', state: regions.frankfurt?.state ?? 'OPEN' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl">
                  <code className="text-xs text-slate-600 font-mono truncate">{item.key}</code>
                  <CircuitBadge state={item.state as CircuitState} size="sm" />
                </div>
              ))}
              <p className="text-xs text-slate-400 mt-2">Key schema: <code className="font-mono">circuit:&lt;region&gt;:&lt;service_name&gt;</code> · TTL: 300s</p>
            </div>

            <div className="mt-5 pt-5 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Real-World Comparison</p>
              <div className="space-y-2 text-xs text-slate-500">
                <p><strong className="text-slate-700">Netflix Turbine</strong> — aggregates Hystrix streams across instances, similar to our CircuitBreakerManager.global_view()</p>
                <p><strong className="text-slate-700">AWS Resilience Hub</strong> — centralized resilience policies like our DistributedStateStore config_store</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
