import React from 'react'
import { motion } from 'framer-motion'

const nodes = [
  'Client',
  'Service Proxy',
  'Circuit Breaker',
  'Monitoring Agent',
  'Event Broker',
  'Failure Analyzer',
  'MongoDB',
]

const ArchitecturePreview: React.FC = () => {
  return (
    <section id="architecture" className="mt-12">
      <h3 className="text-2xl font-semibold">Architecture Preview</h3>
      <p className="mt-2 text-gray-600 max-w-2xl">A simplified view of components in the ResilienceGuard ecosystem. Click any component in the full explorer to learn more.</p>

      <motion.div className="mt-6 card" initial={{opacity:0}} animate={{opacity:1}}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {nodes.map((n, idx) => (
            <motion.button key={n} whileHover={{scale:1.03}} whileTap={{scale:0.98}} className="p-4 rounded-lg border border-gray-100 bg-white text-left" onClick={()=>alert(`${n} — open Architecture Explorer for details`)}>
              <div className="text-sm text-gray-500">Component</div>
              <div className="mt-2 font-medium text-gray-900">{n}</div>
              <div className="mt-2 text-xs text-gray-500">Inputs • Outputs • Relationships</div>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </section>
  )
}

export default ArchitecturePreview
