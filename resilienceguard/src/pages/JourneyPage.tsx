import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, CheckCircle, AlertTriangle, ShieldOff, RefreshCw, TrendingDown, Shield } from 'lucide-react'
import { DEMO_JOURNEY_STEPS } from '../data/demo'
import { CircuitBadge } from '../components/shared/CircuitBadge'
import type { CircuitState } from '../types'

const ICON_MAP: Record<string, React.ElementType> = {
  ArrowRight, CheckCircle, AlertTriangle, ShieldOff, RefreshCw, TrendingDown, Shield,
}

export function JourneyPage() {
  const [active, setActive] = useState(0)

  const step = DEMO_JOURNEY_STEPS[active]
  const Icon = ICON_MAP[step.icon] ?? Shield

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Q3 — Failure Detection & Recovery Workflow</p>
          <h1 className="text-2xl font-bold text-slate-900">Failure Journey</h1>
          <p className="text-sm text-slate-400 mt-1">Follow a request from arrival to circuit open and back to health</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-5 gap-12">

          {/* Timeline */}
          <div className="lg:col-span-2">
            <div className="relative">
              {/* Connecting line */}
              <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-slate-100" />
              <div
                className="absolute left-5 top-6 w-0.5 bg-blue-300 transition-all duration-500"
                style={{ height: `${(active / (DEMO_JOURNEY_STEPS.length - 1)) * 100}%` }}
              />

              <div className="flex flex-col gap-3">
                {DEMO_JOURNEY_STEPS.map((s, i) => {
                  const SIcon = ICON_MAP[s.icon] ?? Shield
                  return (
                    <button
                      key={s.id}
                      onClick={() => setActive(i)}
                      className={`relative flex items-center gap-4 p-3 rounded-xl transition-all text-left ${
                        active === i ? 'bg-blue-50 border border-blue-100' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                          i <= active
                            ? 'border-blue-400 text-white'
                            : 'border-slate-200 text-slate-400 bg-white'
                        }`}
                        style={i <= active ? { background: s.color } : {}}
                      >
                        <SIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className={`text-sm font-semibold ${active === i ? 'text-slate-900' : 'text-slate-500'}`}>{s.label}</p>
                        <CircuitBadge state={s.state as CircuitState} size="sm" />
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex gap-3 mt-8">
              <button
                disabled={active === 0}
                onClick={() => setActive(a => a - 1)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                ← Previous
              </button>
              <button
                disabled={active === DEMO_JOURNEY_STEPS.length - 1}
                onClick={() => setActive(a => a + 1)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          </div>

          {/* Detail panel */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
                {/* Icon header */}
                <div
                  className="rounded-2xl p-8 mb-6 flex items-center gap-6"
                  style={{ background: step.color + '10', border: `1px solid ${step.color}30` }}
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: step.color + '20' }}
                  >
                    <Icon className="w-8 h-8" style={{ color: step.color }} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: step.color }}>
                      Step {active + 1} of {DEMO_JOURNEY_STEPS.length}
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900">{step.label}</h2>
                    <CircuitBadge state={step.state as CircuitState} size="md" />
                  </div>
                </div>

                {/* Description */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 mb-4">
                  <p className="text-slate-600 leading-relaxed text-base">{step.description}</p>
                </div>

                {/* Technical detail */}
                <div className="bg-slate-900 rounded-2xl p-6">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Technical Detail</p>
                  <p className="text-slate-300 text-sm leading-relaxed font-mono">{step.detail}</p>
                </div>

                {/* Flow indicator */}
                <div className="mt-6 flex items-center gap-2 flex-wrap">
                  {DEMO_JOURNEY_STEPS.map((s, i) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full transition-all ${i <= active ? 'scale-125' : 'opacity-30'}`}
                        style={{ background: i <= active ? s.color : '#cbd5e1' }}
                      />
                      {i < DEMO_JOURNEY_STEPS.length - 1 && (
                        <div className={`h-0.5 w-6 transition-colors ${i < active ? 'bg-blue-300' : 'bg-slate-100'}`} />
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
