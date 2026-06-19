import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion'
import { Zap, AlertTriangle, Clock, RotateCcw, CheckCircle, XCircle, Shield, Activity } from 'lucide-react'
import { api } from '../services/api'
import { useStatus } from '../hooks/useStatus'
import { CircuitBadge } from '../components/shared/CircuitBadge'
import type { SimulateResult, CircuitState } from '../types'

const STATE_CFG = {
  CLOSED:    { color: '#16a34a', ring: '#86efac', bg: '#f0fdf4', label: 'Traffic Flowing',  glow: '0 0 60px rgba(22,163,74,0.25)' },
  OPEN:      { color: '#dc2626', ring: '#fca5a5', bg: '#fef2f2', label: 'Traffic Blocked',  glow: '0 0 60px rgba(220,38,38,0.25)'  },
  HALF_OPEN: { color: '#d97706', ring: '#fcd34d', bg: '#fffbeb', label: 'Testing Recovery', glow: '0 0 60px rgba(217,119,6,0.25)'  },
}

interface LogEntry {
  id: string; outcome: string; state: CircuitState
  latency: number; success: boolean; ts: string; message: string
}

export function SimulatorPage() {
  const { status, refresh, backendOnline } = useStatus(1000)
  const [log, setLog]       = useState<LogEntry[]>([])
  const [running, setRunning] = useState(false)
  const [recovery, setRecovery] = useState(0)
  const [flash, setFlash]   = useState<'success' | 'failure' | null>(null)
  const logRef = useRef<HTMLDivElement>(null)

  // Spring for failure count progress
  const rawPct = status.failure_threshold > 0
    ? Math.min(1, status.failure_count / status.failure_threshold) : 0
  const springPct = useSpring(rawPct, { stiffness: 80, damping: 18 })
  const barWidth  = useTransform(springPct, v => `${v * 100}%`)
  const barColor  = useTransform(springPct, [0, 0.5, 0.9, 1], ['#16a34a', '#d97706', '#dc2626', '#dc2626'])

  useEffect(() => { springPct.set(rawPct) }, [rawPct])

  // Recovery countdown
  useEffect(() => {
    if (status.circuit_state !== 'OPEN' || !status.last_failure_time) { setRecovery(0); return }
    const tick = () => {
      const elapsed = (Date.now() - new Date(status.last_failure_time!).getTime()) / 1000
      setRecovery(Math.max(0, Math.ceil(status.recovery_timeout - elapsed)))
    }
    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [status.circuit_state, status.last_failure_time, status.recovery_timeout])

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }) }, [log])

  async function fire(outcome: 'success' | 'failure' | 'timeout') {
    if (running) return
    setRunning(true)
    try {
      const result: SimulateResult = await api.simulate(outcome)
      setLog(prev => [...prev.slice(-49), {
        id: result.request_id, outcome, state: result.state,
        latency: result.latency_ms, success: result.success,
        ts: new Date().toLocaleTimeString(), message: result.message,
      }])
      setFlash(result.success ? 'success' : 'failure')
      setTimeout(() => setFlash(null), 600)
      refresh()
    } catch {
      setLog(prev => [...prev.slice(-49), {
        id: Math.random().toString(36).slice(2), outcome, state: status.circuit_state,
        latency: outcome === 'success' ? Math.floor(Math.random() * 150 + 30) : 0,
        success: outcome === 'success', ts: new Date().toLocaleTimeString(),
        message: outcome === 'success' ? 'Request completed successfully.' : 'Simulated (demo mode).',
      }])
    } finally { setRunning(false) }
  }

  async function handleReset() {
    try { await api.reset() } catch {}
    setLog([])
    refresh()
  }

  const cfg = STATE_CFG[status.circuit_state]

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Header */}
      <div className="bg-white border-b border-zinc-100 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Circuit Breaker Simulator</h1>
            <p className="text-sm text-zinc-400">Q3 & Q5 — Failure Detection, Recovery Workflow & Python Implementation</p>
          </div>
          <div className="flex items-center gap-2">
            <motion.div
              className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-emerald-500' : 'bg-amber-400'}`}
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <span className="text-xs text-zinc-400">{backendOnline ? 'Live Backend' : 'Demo Mode'}</span>
          </div>
        </div>
      </div>

      {/* Flash overlay */}
      <AnimatePresence>
        {flash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none z-50"
            style={{ background: flash === 'success' ? 'rgba(22,163,74,0.06)' : 'rgba(220,38,38,0.06)' }}
          />
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto px-6 py-8 grid lg:grid-cols-3 gap-6">

        {/* ── LEFT ── */}
        <div className="lg:col-span-2 flex flex-col gap-5">

          {/* CIRCUIT DISPLAY */}
          <div className="bg-white rounded-2xl border border-zinc-100 p-8 flex flex-col items-center gap-6 relative overflow-hidden">
            {/* Background glow */}
            <motion.div
              key={status.circuit_state}
              className="absolute inset-0 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              style={{ background: `radial-gradient(circle at 50% 50%, ${cfg.ring}40 0%, transparent 70%)` }}
            />

            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest relative z-10">Current Circuit State</p>

            {/* Animated rings */}
            <div className="relative flex items-center justify-center" style={{ width: 200, height: 200 }}>
              {/* Outer pulse */}
              <motion.div
                key={`outer-${status.circuit_state}`}
                className="absolute inset-0 rounded-full"
                style={{ border: `3px solid ${cfg.ring}` }}
                animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.15, 0.6] }}
                transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              />
              {/* Middle ring */}
              <motion.div
                key={`mid-${status.circuit_state}`}
                className="absolute inset-5 rounded-full"
                style={{ border: `2px solid ${cfg.ring}` }}
                animate={{ scale: [1, 1.08, 1], opacity: [0.8, 0.3, 0.8] }}
                transition={{ repeat: Infinity, duration: 2.5, delay: 0.3, ease: 'easeInOut' }}
              />
              {/* Inner circle */}
              <motion.div
                key={`inner-${status.circuit_state}`}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                className="absolute inset-10 rounded-full flex flex-col items-center justify-center"
                style={{ background: cfg.bg, boxShadow: cfg.glow }}
              >
                <Shield className="w-8 h-8 mb-1" style={{ color: cfg.color }} />
                <span className="text-[11px] font-black tracking-widest" style={{ color: cfg.color }}>
                  {status.circuit_state}
                </span>
              </motion.div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={status.circuit_state}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-center relative z-10"
              >
                <p className="font-bold text-zinc-800 text-lg">{cfg.label}</p>
                {status.circuit_state === 'OPEN' && recovery > 0 && (
                  <motion.p
                    className="text-sm text-red-500 mt-1 font-mono"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                  >
                    Recovery in {recovery}s
                  </motion.p>
                )}
              </motion.div>
            </AnimatePresence>

            {/* State rail */}
            <div className="flex items-center gap-3 w-full max-w-xs relative z-10">
              {(['CLOSED', 'OPEN', 'HALF_OPEN'] as CircuitState[]).map(s => (
                <div key={s} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full h-1.5 rounded-full overflow-hidden bg-zinc-100">
                    {status.circuit_state === s && (
                      <motion.div
                        layoutId="state-fill"
                        className="h-full w-full rounded-full"
                        style={{ background: STATE_CFG[s].color }}
                        transition={{ type: 'spring', bounce: 0.3 }}
                      />
                    )}
                  </div>
                  <span className={`text-[10px] font-semibold ${status.circuit_state === s ? 'text-zinc-700' : 'text-zinc-300'}`}>
                    {s}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Failure Count', value: `${status.failure_count}/${status.failure_threshold}`, color: status.failure_count >= status.failure_threshold ? 'text-red-600' : 'text-zinc-800' },
              { label: 'Success Count', value: status.success_count, color: 'text-emerald-600' },
              { label: 'Failure Rate',  value: `${status.summary.failure_rate ?? 0}%`, color: 'text-zinc-800' },
              { label: 'Avg Latency',   value: `${status.summary.avg_latency ?? 0}ms`, color: 'text-zinc-800' },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.06 }}
                className="bg-white border border-zinc-100 rounded-2xl p-4 text-center"
              >
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-zinc-400 mt-1">{s.label}</p>
              </motion.div>
            ))}
          </div>

          {/* FAILURE PROGRESS */}
          <div className="bg-white border border-zinc-100 rounded-2xl p-5">
            <div className="flex justify-between items-center mb-3">
              <p className="text-sm font-semibold text-zinc-700">Failure Threshold Progress</p>
              <span className="text-xs text-zinc-400 font-mono">{status.failure_count} / {status.failure_threshold}</span>
            </div>
            <div className="h-3 bg-zinc-100 rounded-full overflow-hidden">
              <motion.div className="h-full rounded-full" style={{ width: barWidth, background: barColor }} />
            </div>
            <p className="text-xs text-zinc-400 mt-2">Circuit opens when failure_count ≥ failure_threshold ({status.failure_threshold})</p>
          </div>

          {/* REQUEST LOG */}
          <div className="bg-white border border-zinc-100 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-zinc-400" />
              <p className="text-sm font-semibold text-zinc-700">Request Log</p>
              {log.length > 0 && (
                <span className="ml-auto text-xs text-zinc-400">{log.length} entries</span>
              )}
            </div>
            <div ref={logRef} className="h-52 overflow-y-auto flex flex-col gap-1.5 pr-1">
              <AnimatePresence initial={false}>
                {log.length === 0 && (
                  <p className="text-xs text-zinc-400 text-center py-10">Fire a request to see logs here</p>
                )}
                {log.map(entry => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -16, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: 'auto' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    className="flex items-center gap-2.5 text-xs py-2 px-3 rounded-xl bg-zinc-50 border border-zinc-100"
                  >
                    {entry.success
                      ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      : <XCircle    className="w-3.5 h-3.5 text-red-500 shrink-0"     />
                    }
                    <span className="font-mono text-zinc-400">{entry.ts}</span>
                    <span className={`font-semibold uppercase ${
                      entry.outcome === 'success' ? 'text-emerald-600' :
                      entry.outcome === 'timeout' ? 'text-amber-600' : 'text-red-600'
                    }`}>{entry.outcome}</span>
                    <CircuitBadge state={entry.state} size="sm" />
                    {entry.latency > 0 && <span className="text-zinc-400 ml-auto">{entry.latency}ms</span>}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ── RIGHT ── */}
        <div className="flex flex-col gap-4">
          {/* Controls */}
          <div className="bg-white border border-zinc-100 rounded-2xl p-5">
            <p className="text-sm font-bold text-zinc-700 mb-4">Controls</p>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Generate Success', icon: CheckCircle, color: 'bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-200', fn: () => fire('success') },
                { label: 'Generate Failure', icon: AlertTriangle, color: 'bg-red-600 hover:bg-red-700 shadow-sm shadow-red-200', fn: () => fire('failure') },
                { label: 'Generate Timeout', icon: Clock, color: 'bg-amber-500 hover:bg-amber-600 shadow-sm shadow-amber-200', fn: () => fire('timeout') },
              ].map(b => (
                <motion.button
                  key={b.label}
                  onClick={b.fn}
                  disabled={running}
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className={`w-full ${b.color} disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors`}
                >
                  <b.icon className="w-4 h-4" /> {b.label}
                </motion.button>
              ))}
              <div className="h-px bg-zinc-100 my-1" />
              <motion.button
                onClick={handleReset}
                disabled={running}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="w-full bg-zinc-100 hover:bg-zinc-200 disabled:opacity-50 text-zinc-700 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" /> Reset Circuit
              </motion.button>
            </div>
          </div>

          {/* Config */}
          <div className="bg-white border border-zinc-100 rounded-2xl p-5">
            <p className="text-sm font-bold text-zinc-700 mb-4">Configuration</p>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Failure Threshold',   value: status.failure_threshold },
                { label: 'Recovery Timeout',    value: `${status.recovery_timeout}s` },
                { label: 'Half-Open Max Calls', value: status.half_open_max_calls },
              ].map(c => (
                <div key={c.label} className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">{c.label}</span>
                  <span className="text-xs font-mono font-bold text-zinc-800 bg-zinc-100 px-2.5 py-1 rounded-lg">{c.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* How it works */}
          <div className="bg-violet-50 border border-violet-100 rounded-2xl p-5">
            <p className="text-sm font-bold text-violet-800 mb-3">How It Works</p>
            <ol className="space-y-2.5">
              {[
                `Fire ${status.failure_threshold} failures → circuit OPENS`,
                `All traffic blocked for ${status.recovery_timeout}s (fallback returned)`,
                `HALF_OPEN: ${status.half_open_max_calls} test request(s) allowed`,
                'Success → CLOSED. Failure → stays OPEN.',
              ].map((s, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-2.5 text-xs text-violet-700"
                >
                  <span className="w-5 h-5 rounded-full bg-violet-200 text-violet-700 font-bold flex items-center justify-center shrink-0 text-[10px]">
                    {i + 1}
                  </span>
                  {s}
                </motion.li>
              ))}
            </ol>
          </div>

          {/* Failure analysis */}
          <div className="bg-white border border-zinc-100 rounded-2xl p-5">
            <p className="text-sm font-bold text-zinc-700 mb-3">Failure Analysis</p>
            <div className="flex flex-col gap-2.5">
              {[
                { label: 'Window failure rate', val: `${status.failure_analysis.failure_rate ?? 0}%`,
                  color: (status.failure_analysis.failure_rate ?? 0) >= 50 ? 'text-red-600' : 'text-zinc-700' },
                { label: 'Consecutive failures', val: `${status.failure_analysis.consecutive_failures ?? 0}`, color: 'text-zinc-700' },
                { label: 'Recommended action', val: status.recommended_action,
                  color: status.recommended_action === 'OPEN_CIRCUIT' ? 'text-red-600' :
                         status.recommended_action === 'ALERT_OPS'   ? 'text-amber-600' :
                         status.recommended_action === 'WATCH'        ? 'text-violet-600' : 'text-emerald-600' },
              ].map(r => (
                <div key={r.label} className="flex justify-between text-xs">
                  <span className="text-zinc-500">{r.label}</span>
                  <span className={`font-semibold ${r.color}`}>{r.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
