import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Shield, Zap, Globe, BarChart2, Database,
  ArrowRight, CheckCircle, AlertTriangle, RefreshCw, Activity
} from 'lucide-react'

/* ─── helpers ─────────────────────────────────────────────────── */
function useCounter(target: number, duration = 1500) {
  const [val, setVal] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  useEffect(() => {
    if (!inView) return
    let start = 0
    const step = target / (duration / 16)
    const id = setInterval(() => {
      start += step
      if (start >= target) { setVal(target); clearInterval(id) }
      else setVal(Math.floor(start))
    }, 16)
    return () => clearInterval(id)
  }, [inView, target, duration])
  return { val, ref }
}

function Counter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const { val, ref } = useCounter(target)
  return <span ref={ref}>{val}{suffix}</span>
}

const stagger = {
  animate: { transition: { staggerChildren: 0.08 } },
}
const item = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
}

const FEATURES = [
  { icon: Shield,    title: 'Fault Isolation',      desc: 'Isolates failing services instantly — preventing cascading failures across the entire microservice mesh.' },
  { icon: RefreshCw, title: 'Auto Recovery',         desc: 'HALF_OPEN state probes recovery without overwhelming the service. Traffic restored only when healthy.' },
  { icon: Activity,  title: 'Real-time Monitoring', desc: 'MonitoringAgents per AZ poll health every 5s and publish events to the EventBroker asynchronously.' },
  { icon: Globe,     title: 'Multi-Region State',   desc: 'DistributedStateStore (Redis-backed) keeps circuit state consistent across Mumbai, Singapore, Frankfurt.' },
  { icon: BarChart2, title: 'Failure Analysis',     desc: 'Sliding-window FailureAnalyzer computes failure rate and consecutive failures — recommends actions.' },
  { icon: Database,  title: 'MongoDB Storage',       desc: '5 collections with indexes — metrics, states, retries, monitoring logs, and config for fast queries.' },
]

const NFR = [
  { value: 5,    suffix: 'ms',  label: 'Decision Overhead', sub: 'Circuit breaker call overhead' },
  { value: 99,   suffix: '.9%', label: 'Availability',      sub: 'With in-memory fallback' },
  { value: 10,   suffix: 'k',   label: 'RPS / service',     sub: 'Requests per second via proxy' },
  { value: 10,   suffix: 's',   label: 'Recovery Timeout',  sub: 'Default recovery_timeout' },
]

function StatItem({ value, suffix, label, sub, delay }: { value: number; suffix: string; label: string; sub: string; delay: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.5 }}
      className="text-center"
    >
      <p className="text-4xl font-black text-white mb-1">
        <Counter target={value} suffix={suffix} />
      </p>
      <p className="font-semibold text-violet-200 text-sm">{label}</p>
      <p className="text-violet-300 text-xs mt-0.5">{sub}</p>
    </motion.div>
  )
}

const STATES = [
  { s: 'CLOSED',    color: '#16a34a', bg: '#f0fdf4', ring: '#86efac', desc: 'Traffic flows normally' },
  { s: 'OPEN',      color: '#dc2626', bg: '#fef2f2', ring: '#fca5a5', desc: 'All requests blocked' },
  { s: 'HALF_OPEN', color: '#d97706', bg: '#fffbeb', ring: '#fcd34d', desc: 'Testing recovery' },
]

export function HomePage() {
  const nav = useNavigate()
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroY  = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const heroO  = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  const [activeState, setActiveState] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setActiveState(p => (p + 1) % 3), 2200)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="overflow-x-hidden">

      {/* ─── HERO ──────────────────────────────────────────────── */}
      <section ref={heroRef} className="relative min-h-[92vh] flex flex-col items-center justify-center overflow-hidden bg-white px-6">

        {/* Animated blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            className="absolute top-[-10%] left-[10%] w-[500px] h-[500px] opacity-[0.07]"
            style={{ background: 'radial-gradient(circle, #7c3aed, #4f46e5)' }}
            animate={{ borderRadius: ['60% 40% 30% 70%/60% 30% 70% 40%', '30% 60% 70% 40%/50% 60% 30% 60%', '60% 40% 30% 70%/60% 30% 70% 40%'] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-[-5%] right-[5%] w-[400px] h-[400px] rounded-full opacity-[0.06]"
            animate={{ borderRadius: ['30% 60% 70% 40%/50% 60% 30% 60%', '60% 40% 30% 70%/60% 30% 70% 40%', '30% 60% 70% 40%/50% 60% 30% 60%'] }}
            transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="w-full h-full rounded-full" style={{ background: 'radial-gradient(circle, #4f46e5, #7c3aed)' }} />
          </motion.div>
          {/* Grid overlay */}
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{ backgroundImage: 'linear-gradient(#7c3aed 1px,transparent 1px),linear-gradient(90deg,#7c3aed 1px,transparent 1px)', backgroundSize: '48px 48px' }}
          />
        </div>

        <motion.div style={{ y: heroY, opacity: heroO }} className="relative z-10 text-center max-w-4xl mx-auto">
          <motion.h1
            variants={stagger}
            initial="initial"
            animate="animate"
            className="text-[clamp(3rem,8vw,6rem)] font-black leading-[1.0] tracking-tight text-zinc-900 mb-7"
          >
            <motion.span variants={item} className="block">Distributed</motion.span>
            <motion.span
              variants={item}
              className="block"
              style={{ backgroundImage: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 50%, #6d28d9 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
            >
              Circuit Breaker
            </motion.span>
            <motion.span variants={item} className="block">System</motion.span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="text-xl text-zinc-500 max-w-2xl mx-auto leading-relaxed mb-10"
          >
            ResilienceGuard demonstrates how distributed circuit breakers prevent cascading failures — the same pattern used by <strong className="text-zinc-700">Netflix</strong> and <strong className="text-zinc-700">Amazon</strong>.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="flex items-center justify-center gap-4 flex-wrap"
          >
            <motion.button
              whileHover={{ scale: 1.03, boxShadow: '0 8px 30px rgba(124,58,237,0.35)' }}
              whileTap={{ scale: 0.97 }}
              onClick={() => nav('/simulator')}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-8 py-3.5 rounded-xl font-semibold flex items-center gap-2.5 transition-shadow"
            >
              Open Simulator <ArrowRight className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => nav('/architecture')}
              className="bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 px-8 py-3.5 rounded-xl font-semibold transition-colors"
            >
              Explore Architecture
            </motion.button>
          </motion.div>
        </motion.div>

        {/* Floating state pills */}
        <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-3">
          <AnimatePresence mode="wait">
            {STATES.map((s, i) => (
              <motion.div
                key={s.s}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: activeState === i ? 1 : 0.35, x: 0, scale: activeState === i ? 1.06 : 1 }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-semibold border shadow-sm cursor-default select-none"
                style={{ background: s.bg, borderColor: s.ring, color: s.color }}
              >
                <motion.span
                  className="w-2 h-2 rounded-full"
                  style={{ background: s.color }}
                  animate={activeState === i ? { scale: [1, 1.5, 1] } : { scale: 1 }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                />
                <span>{s.s}</span>
                {activeState === i && (
                  <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="text-[10px] opacity-70">
                    — {s.desc}
                  </motion.span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Scroll cue */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5"
        >
          <span className="text-xs text-zinc-400 tracking-widest uppercase">Scroll</span>
          <motion.div
            className="w-5 h-8 rounded-full border-2 border-zinc-200 flex items-start justify-center pt-1.5"
            animate={{}}
          >
            <motion.div
              className="w-1 h-1.5 rounded-full bg-violet-500"
              animate={{ y: [0, 10, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
            />
          </motion.div>
        </motion.div>
      </section>

      {/* ─── STATS BAR ─────────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 py-10 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6">
          {NFR.map((n, i) => (
            <StatItem key={n.label} {...n} delay={i * 0.1} />
          ))}
        </div>
      </section>

      {/* ─── PROBLEM STATEMENT ─────────────────────────────────── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-xs font-bold text-violet-600 uppercase tracking-widest mb-3">Problem Statement — Q1 Requirements Analysis</p>
            <h2 className="text-4xl font-bold text-zinc-900 mb-6 leading-tight">Why Do Microservices Fail Catastrophically?</h2>
            <p className="text-zinc-500 leading-relaxed mb-5">
              In large-scale distributed systems, hundreds of services communicate through APIs and async messaging. When one service becomes overloaded, repeated requests propagate failures downstream — causing cascading outages.
            </p>
            <p className="text-zinc-500 leading-relaxed">
              ResilienceGuard solves this with the <strong className="text-zinc-800">Circuit Breaker pattern</strong> — used by Netflix (Hystrix) and Amazon (AWS Resilience Hub) to isolate failures before they spread.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: AlertTriangle, color: '#dc2626', bg: '#fef2f2', border: '#fee2e2', title: 'Without Circuit Breaker',
                pts: ['Single failure → cascade', 'Retry storms amplify load', 'Full system outage', 'Manual intervention needed'] },
              { icon: Shield, color: '#7c3aed', bg: '#f5f3ff', border: '#ede9fe', title: 'With Circuit Breaker',
                pts: ['Failure isolated instantly', 'Blocked traffic gets fallback', 'Auto-recovery via HALF_OPEN', 'Zero manual intervention'] },
            ].map((card, ci) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: ci * 0.15, duration: 0.5 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="rounded-2xl border p-5"
                style={{ background: card.bg, borderColor: card.border }}
              >
                <card.icon className="w-5 h-5 mb-3" style={{ color: card.color }} />
                <p className="font-semibold text-zinc-800 text-sm mb-3">{card.title}</p>
                <ul className="space-y-1.5">
                  {card.pts.map((p, pi) => (
                    <motion.li
                      key={p}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: ci * 0.15 + pi * 0.06 }}
                      className="flex items-start gap-1.5 text-xs"
                      style={{ color: card.color }}
                    >
                      <span className="mt-1">•</span>{p}
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ──────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-zinc-50">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <p className="text-xs font-bold text-violet-600 uppercase tracking-widest mb-2">Functional Requirements</p>
            <h2 className="text-4xl font-bold text-zinc-900">Key System Capabilities</h2>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -6, boxShadow: '0 16px 40px rgba(124,58,237,0.1)', transition: { duration: 0.25 } }}
                className="bg-white border border-zinc-100 rounded-2xl p-6 cursor-default group"
              >
                <motion.div
                  className="w-11 h-11 rounded-xl bg-violet-50 group-hover:bg-violet-100 flex items-center justify-center mb-4 transition-colors"
                  whileHover={{ rotate: [0, -8, 8, 0], transition: { duration: 0.4 } }}
                >
                  <f.icon className="w-5 h-5 text-violet-600" />
                </motion.div>
                <h3 className="font-semibold text-zinc-800 mb-2">{f.title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── ARCHITECTURE PREVIEW ──────────────────────────────── */}
      <section className="py-24 px-6 bg-zinc-900 overflow-hidden relative">
        <div className="absolute inset-0 pointer-events-none opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #7c3aed 0%, transparent 50%), radial-gradient(circle at 80% 50%, #4f46e5 0%, transparent 50%)' }} />

        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-10"
          >
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest mb-2">System Architecture — Q2</p>
            <h2 className="text-3xl font-bold text-white">How Components Interact</h2>
          </motion.div>

          <div className="flex flex-wrap items-center gap-3">
            {['Client', 'ServiceProxy', 'CircuitBreaker', 'EventBroker', 'FailureAnalyzer', 'MonitoringAgent', 'MongoDB'].map((comp, i) => (
              <motion.div
                key={comp}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex items-center gap-3"
              >
                <motion.div
                  whileHover={{ scale: 1.05, background: 'rgba(124,58,237,0.2)', borderColor: '#7c3aed' }}
                  className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-200 cursor-default transition-colors"
                >
                  {comp}
                </motion.div>
                {i < 6 && (
                  <motion.div
                    animate={{ x: [0, 4, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                  >
                    <ArrowRight className="w-4 h-4 text-zinc-600" />
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => nav('/architecture')}
            className="mt-10 bg-violet-600 hover:bg-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            Explore Full Architecture <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>
      </section>

      {/* ─── CTA ───────────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="bg-gradient-to-br from-violet-600 via-indigo-600 to-violet-700 rounded-3xl p-14 relative overflow-hidden"
          >
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: 'radial-gradient(circle at 70% 30%, white 0%, transparent 60%)' }} />
            <h2 className="text-3xl font-bold text-white mb-4 relative z-10">See It In Action</h2>
            <p className="text-violet-200 mb-8 relative z-10">Trigger real failures, watch the circuit open, observe automatic recovery.</p>
            <div className="flex gap-4 justify-center flex-wrap relative z-10">
              <motion.button
                whileHover={{ scale: 1.04, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}
                whileTap={{ scale: 0.96 }}
                onClick={() => nav('/simulator')}
                className="bg-white text-violet-700 px-7 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-violet-50 transition-colors"
              >
                <Zap className="w-4 h-4" /> Open Simulator
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => nav('/journey')}
                className="border border-violet-400/50 text-white px-7 py-3 rounded-xl font-semibold hover:bg-white/10 transition-colors"
              >
                View Failure Journey
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
