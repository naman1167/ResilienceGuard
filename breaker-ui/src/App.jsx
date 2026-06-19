import { useState } from 'react'
import { motion } from 'framer-motion'
import { FaBolt, FaDatabase, FaProjectDiagram, FaCogs, FaServer, FaProjectDiagram as FaFlow } from 'react-icons/fa'
import Hero from './components/Hero'
import FeatureCard from './components/FeatureCard'
import Architecture from './components/Architecture'
import CircuitDemo from './components/CircuitDemo'
import DBPanel from './components/DBPanel'
import CodePanel from './components/CodePanel'
import './App.css'

const FEATURES = [
  {
    icon: FaBolt,
    title: 'Requirements & SLAs',
    desc: 'Functional + non-functional requirements with latency and resilience goals (RTO/RPO, expected RPS).',
  },
  {
    icon: FaProjectDiagram,
    title: 'Architecture',
    desc: 'High-level components: agents, proxies, brokers, collectors and config stores.',
  },
  {
    icon: FaCogs,
    title: 'Detection & Recovery',
    desc: 'Failure detection, circuit open/close logic, and automated recovery workflows.',
  },
  {
    icon: FaDatabase,
    title: 'Database Design',
    desc: 'Storage for metrics, histories, states and configs (SQL/NoSQL tradeoffs).',
  },
  {
    icon: FaServer,
    title: 'Algorithm & Implementation',
    desc: 'Python-based circuit breaker + retry strategy and simplified example.',
  },
  {
    icon: FaFlow,
    title: 'Scalability',
    desc: 'How system scales across regions, metrics, and inconsistent circuit states.',
  },
]

export default function App() {
  const [query, setQuery] = useState('')

  const filtered = FEATURES.filter(f => (
    f.title.toLowerCase().includes(query.toLowerCase()) || f.desc.toLowerCase().includes(query.toLowerCase())
  ))

  return (
    <div className="app-root">
      <Hero />

      <motion.div className="controls" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} transition={{delay:0.2}}>
        <input
          className="search"
          placeholder="Search sections (e.g. database, recovery)"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </motion.div>

      <div className="layout">
        <main>
          <motion.section className="feature-grid" initial="hidden" animate="visible" variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.12 } }
          }}>
            {filtered.map((f, i) => (
              <FeatureCard key={i} icon={f.icon} title={f.title} desc={f.desc} index={i} />
            ))}
          </motion.section>
        </main>

        <aside className="side-panel">
          <Architecture />
          <CircuitDemo />
          <DBPanel />
          <CodePanel />
        </aside>
      </div>

      <footer className="footer">
        <motion.p initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.5}}>Built for the ResilienceGuard case study — interactive summary of Q1–Q6.</motion.p>
      </footer>
    </div>
  )
}
