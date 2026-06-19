import { motion } from 'framer-motion'
import { CheckCircle, Target, Layers, Cpu, Rocket, BookOpen } from 'lucide-react'

const OBJECTIVES = [
  'Design a scalable distributed circuit breaker system for microservice architectures',
  'Implement failure detection using sliding-window analysis (FailureAnalyzer)',
  'Build distributed state consistency across Mumbai, Singapore, and Frankfurt regions',
  'Demonstrate CLOSED → OPEN → HALF_OPEN → CLOSED recovery lifecycle',
  'Store all telemetry in MongoDB with 5 purpose-built collections',
  'Support multi-AZ monitoring via independent MonitoringAgents per availability zone',
]

const FEATURES_IMPL = [
  { label: 'circuit_breaker.py',    desc: 'Full state machine with configurable failure_threshold, recovery_timeout, half_open_max_calls' },
  { label: 'service_proxy.py',      desc: 'Routes any number of registered services through independent circuit breakers' },
  { label: 'failure_analyzer.py',   desc: 'Deque-based sliding window: failure_rate, consecutive_failures, recommended actions' },
  { label: 'distributed_state.py',  desc: 'Redis-backed store with in-memory fallback + 300s TTL per state record' },
  { label: 'event_broker.py',       desc: 'Kafka-inspired pub/sub: 4 topics, 500-event replay buffer, async fan-out' },
  { label: 'monitoring_agent.py',   desc: 'Per-AZ polling agent + AgentRegistry for global health aggregation' },
  { label: 'database.py',           desc: 'MongoRepository: 5 collections, index strategy, graceful in-memory fallback' },
  { label: 'api.py',               desc: 'FastAPI REST layer: 16 endpoints exposing all backend functionality to React UI' },
]

const TECH_TABLE = [
  { tech: 'Python 3.13',  purpose: 'Backend runtime', why: 'asyncio-friendly, rich ecosystem for system simulation' },
  { tech: 'FastAPI',      purpose: 'REST API layer',  why: 'Pydantic models, auto OpenAPI docs, async support' },
  { tech: 'MongoDB',      purpose: 'Persistent store', why: 'Schema flexibility, time-series workload, sharding' },
  { tech: 'Redis',        purpose: 'Distributed state', why: 'Sub-millisecond latency, TTL support, cluster-ready' },
  { tech: 'React 18',     purpose: 'Frontend',         why: 'Component model, hooks, concurrent features' },
  { tech: 'React Flow',   purpose: 'Architecture viz', why: 'Draggable node graphs with animated edges' },
  { tech: 'Recharts',     purpose: 'Metric charts',    why: 'SVG-based, composable, responsive' },
  { tech: 'Framer Motion',purpose: 'Animations',       why: 'Spring physics, AnimatePresence for page transitions' },
]

const ACHIEVEMENTS = [
  'Full state machine implemented and tested with 3 states, 5 transitions',
  'Multi-region state consistency via DistributedStateStore (Redis + fallback)',
  'Real-time failure analysis with configurable sliding window',
  'Event-driven architecture: 4 topics, decoupled producers and consumers',
  'MongoDB schema with 5 collections and 7 indexes for production-ready performance',
  'Complete REST API with 16 endpoints — zero placeholder responses',
  'Interactive 10-page React frontend with live data and animations',
  'Demo data layer ensures app is never empty in offline environments',
]

const FUTURE = [
  'gRPC transport layer replacing REST for sub-millisecond inter-service calls',
  'Machine learning failure predictor replacing static thresholds',
  'Kubernetes deployment with Helm chart and Prometheus metrics export',
  'Apache Kafka replacing in-process EventBroker for cross-process event streaming',
  'OpenTelemetry distributed tracing integration (spans across proxy → breaker → service)',
  'Grafana dashboard connected to MongoDB time-series collections',
]

const Q_ANSWERS = [
  { q: 'Q1', label: 'Requirements Analysis',           page: 'Home → NFR section + Feature cards', covered: true },
  { q: 'Q2', label: 'System Architecture Design',      page: 'Architecture Explorer (React Flow)', covered: true },
  { q: 'Q3', label: 'Failure Detection & Recovery',    page: 'Simulator + Journey + Gallery/Workflow', covered: true },
  { q: 'Q4', label: 'Database Design',                 page: 'Database Explorer + Gallery/Schema',  covered: true },
  { q: 'Q5', label: 'Algorithm & Implementation',      page: 'Simulator (live code) + Gallery/State', covered: true },
  { q: 'Q6', label: 'Scalability & Fault Tolerance',  page: 'Regions + Laboratory + Home/NFR',     covered: true },
]

const fade = (d = 0) => ({ initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { delay: d, duration: 0.4 } })

export function ShowcasePage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 px-6 py-16 text-center">
        <motion.p {...fade()} className="text-blue-400 text-xs font-bold uppercase tracking-widest mb-3">
          ITM Skills University · B.Tech CSE 2024–28 · Semester IV · System Design
        </motion.p>
        <motion.h1 {...fade(0.1)} className="text-5xl font-black text-white mb-4">ResilienceGuard</motion.h1>
        <motion.p {...fade(0.2)} className="text-blue-200 text-xl">Distributed Circuit Breaker System</motion.p>
        <motion.div {...fade(0.3)} className="mt-6 inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-white text-sm">
          Case Study: Designing a Distributed Circuit Breaker System — 100% Problem Statement Coverage
        </motion.div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12 space-y-12">

        {/* Q-Coverage table */}
        <motion.div {...fade()}>
          <div className="flex items-center gap-3 mb-5">
            <Target className="w-5 h-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Problem Statement Coverage</h2>
          </div>
          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase">Question</th>
                  <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase">Topic</th>
                  <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase">Where Covered</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {Q_ANSWERS.map(q => (
                  <tr key={q.q} className="hover:bg-slate-50/50">
                    <td className="p-4 font-bold text-blue-600 font-mono">{q.q}</td>
                    <td className="p-4 text-sm font-medium text-slate-800">{q.label}</td>
                    <td className="p-4 text-sm text-slate-500">{q.page}</td>
                    <td className="p-4 text-center">
                      <CheckCircle className="w-5 h-5 text-emerald-500 mx-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Objectives */}
        <motion.div {...fade()}>
          <div className="flex items-center gap-3 mb-5">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Objectives</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {OBJECTIVES.map((o, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-slate-50 rounded-xl">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700">{o}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Implementation files */}
        <motion.div {...fade()}>
          <div className="flex items-center gap-3 mb-5">
            <Layers className="w-5 h-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Implementation</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {FEATURES_IMPL.map(f => (
              <div key={f.label} className="bg-white border border-slate-100 rounded-xl p-4">
                <code className="text-xs font-mono font-bold text-blue-600">{f.label}</code>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Tech table */}
        <motion.div {...fade()}>
          <div className="flex items-center gap-3 mb-5">
            <Cpu className="w-5 h-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Technologies</h2>
          </div>
          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase">Technology</th>
                  <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase">Purpose</th>
                  <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase">Justification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm">
                {TECH_TABLE.map(t => (
                  <tr key={t.tech} className="hover:bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-800">{t.tech}</td>
                    <td className="p-4 text-slate-600">{t.purpose}</td>
                    <td className="p-4 text-slate-500">{t.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Achievements */}
        <motion.div {...fade()}>
          <div className="flex items-center gap-3 mb-5">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <h2 className="text-2xl font-bold text-slate-900">Achievements</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((a, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
                <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-xs flex items-center justify-center shrink-0 font-bold">{i + 1}</span>
                <p className="text-sm text-emerald-800">{a}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Future Scope */}
        <motion.div {...fade()}>
          <div className="flex items-center gap-3 mb-5">
            <Rocket className="w-5 h-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Future Scope</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {FUTURE.map((f, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                <span className="text-blue-400 font-bold shrink-0">→</span>
                <p className="text-sm text-blue-800">{f}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="text-center pt-6 pb-12 border-t border-slate-100">
          <p className="text-slate-400 text-sm">ResilienceGuard · B.Tech CSE 2024–28 · System Design · Semester IV</p>
          <p className="text-slate-300 text-xs mt-1">ITM Skills University</p>
        </div>
      </div>
    </div>
  )
}
