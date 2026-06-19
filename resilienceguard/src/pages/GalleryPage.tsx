import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const DIAGRAMS = [
  {
    id: 'architecture',
    title: 'System Architecture',
    subtitle: 'Q2 — Component interaction diagram',
    description: 'Shows how Client, ServiceProxy, CircuitBreaker, EventBroker, FailureAnalyzer, MonitoringAgents, and MongoDB are wired together. Every request flows left to right; events flow asynchronously via the broker.',
    diagram: `
┌──────────┐     ┌──────────────┐     ┌──────────────────┐
│  Client  │────▶│ ServiceProxy │────▶│ CircuitBreaker   │
└──────────┘     └──────┬───────┘     └────────┬─────────┘
                        │                       │ publish
                        │ persist               ▼
                        │              ┌──────────────────┐
                        │              │   EventBroker    │
                        │              └────────┬─────────┘
                        │                       │ subscribe
                        ▼              ┌────────┴─────────┐
                 ┌─────────────┐       │ FailureAnalyzer  │
                 │   MongoDB   │◀──────│ MonitoringAgent  │
                 └─────────────┘       └──────────────────┘
`,
    color: '#2563eb',
  },
  {
    id: 'state',
    title: 'Circuit State Machine',
    subtitle: 'Q3 & Q5 — State transition diagram',
    description: 'The three-state machine at the heart of the system. Transitions are driven by failure_count vs failure_threshold, recovery_timeout elapsed time, and test request outcomes in HALF_OPEN.',
    diagram: `
                    ┌─────────────────────────────────┐
                    │                                 │
                    ▼          success                │
              ╔══════════╗ ─────────────────────────▶│
              ║  CLOSED  ║                           │
              ╚══════════╝                           │
                    │                                │
                    │  failures ≥ threshold          │
                    ▼                                │
              ╔══════════╗                           │
              ║   OPEN   ║                           │
              ╚══════════╝                           │
                    │                                │
                    │  recovery_timeout elapsed      │
                    ▼                                │
            ╔═════════════╗                          │
            ║  HALF_OPEN  ║ ─── test succeeds ──────┘
            ╚═════════════╝
                    │
                    └─── test fails ──▶ OPEN
`,
    color: '#dc2626',
  },
  {
    id: 'workflow',
    title: 'Failure Detection Workflow',
    subtitle: 'Q3 — Request processing flowchart',
    description: 'Detailed flow of a single request through the system. Shows branching on circuit state, success/failure handling, retry logic, and threshold evaluation.',
    diagram: `
  Incoming Request
        │
        ▼
  ┌─────────────┐
  │ Circuit     │ OPEN? ──────────────▶ Return Fallback
  │ State Check │
  └──────┬──────┘
         │ CLOSED / HALF_OPEN
         ▼
  ┌─────────────────┐
  │ Forward to      │
  │ ServiceSimulator│
  └────────┬────────┘
           │
      ┌────┴────┐
   Success?   Failure/Timeout
      │             │
      ▼             ▼
  Reset         failure_count++
  failure_count    │
      │         ┌──┴──────────┐
      │         │ ≥ threshold?│
      │         └──┬──────────┘
      │         Yes│  No
      │            ▼   ▼
      │         OPEN  Retry?
      │                │
      └────────────────┘
`,
    color: '#d97706',
  },
  {
    id: 'database',
    title: 'Database Schema',
    subtitle: 'Q4 — MongoDB ER diagram',
    description: 'Five collections with their fields, types, and relationships. service_metrics is the highest-volume collection. config_store has a UNIQUE index on service_name for safe upserts.',
    diagram: `
service_metrics          circuit_states
─────────────────        ──────────────────
service_name  string     service_name  string
latency       number     state         enum
success       boolean    failure_count number
timestamp     datetime   updated_at    datetime
circuit_state enum
retry_count   number
request_id    string


retry_logs               monitoring_logs
──────────────           ─────────────────────
request_id   string      agent_id    string
retry_count  number      service_name string
status       string      region      string
timestamp    datetime    healthy     boolean
                         latency_ms  number
                         error_rate  number

config_store
────────────────────
service_name         ← UNIQUE INDEX
failure_threshold
recovery_timeout
half_open_max_calls
retry_limit
failure_probability
updated_at
`,
    color: '#059669',
  },
]

export function GalleryPage() {
  const [active, setActive] = useState('architecture')
  const diagram = DIAGRAMS.find(d => d.id === active)!

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-slate-900">Diagram Gallery</h1>
          <p className="text-sm text-slate-400 mt-1">Architecture, state machine, workflow, and database schema diagrams with explanations</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-2 flex-wrap mb-8">
          {DIAGRAMS.map(d => (
            <button
              key={d.id}
              onClick={() => setActive(d.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                active === d.id ? 'text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
              style={active === d.id ? { background: d.color } : {}}
            >
              {d.title}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="grid lg:grid-cols-5 gap-6"
          >
            {/* Diagram */}
            <div className="lg:col-span-3">
              <div className="bg-slate-900 rounded-2xl overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-700 flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                  </div>
                  <span className="text-xs text-slate-400 font-mono">{diagram.id}.diagram</span>
                </div>
                <pre className="p-6 text-xs text-slate-300 font-mono leading-relaxed overflow-x-auto whitespace-pre">
                  {diagram.diagram}
                </pre>
              </div>
            </div>

            {/* Explanation */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: diagram.color }}>
                  {diagram.subtitle}
                </span>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">{diagram.title}</h2>
              </div>
              <p className="text-slate-600 leading-relaxed">{diagram.description}</p>

              {/* Related Q */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Answers</p>
                {diagram.id === 'architecture' && (
                  <p className="text-sm text-slate-600">Q2 — System Architecture Design: shows all 7 required components (monitoring agents, circuit breaker manager, service proxies, metrics collectors, event broker, failure analyzer, database) and their interactions.</p>
                )}
                {diagram.id === 'state' && (
                  <p className="text-sm text-slate-600">Q3 & Q5 — State machine drives both the failure detection (CLOSED→OPEN) and recovery workflow (OPEN→HALF_OPEN→CLOSED). Python implementation is in circuit_breaker.py.</p>
                )}
                {diagram.id === 'workflow' && (
                  <p className="text-sm text-slate-600">Q3 — Complete request lifecycle from arrival through circuit check, service call, failure handling, retry logic, threshold evaluation, and state transition.</p>
                )}
                {diagram.id === 'database' && (
                  <p className="text-sm text-slate-600">Q4 — MongoDB NoSQL design for all 5 data entities. Justification: schema flexibility, time-series write throughput, horizontal sharding via service_name.</p>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
