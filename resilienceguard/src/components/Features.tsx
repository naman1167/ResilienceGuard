import React from 'react'
import { motion } from 'framer-motion'

const features = [
  {
    title: 'Failure Detection',
    desc: 'Intelligent detectors identify failing services and error spikes before they cascade.',
  },
  {
    title: 'Retry Management',
    desc: 'Configurable backoff and jitter policies reduce retry storms and improve recovery.',
  },
  {
    title: 'Monitoring',
    desc: 'Per-service metrics, trends, and health indicators help visualize impact and recovery.',
  },
  {
    title: 'Automated Recovery',
    desc: 'Half-open probes and coordinated recovery attempts restore normal traffic safely.',
  },
]

const Features: React.FC = () => {
  return (
    <section className="mt-12">
      <h3 className="text-2xl font-semibold">Key Features</h3>
      <p className="mt-2 text-gray-600 max-w-2xl">ResilienceGuard combines detection, coordination, and observability to protect microservice ecosystems from cascading outages.</p>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
        {features.map((f, i) => (
          <motion.div key={f.title} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:0.08 + i*0.05}} className="card">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#eef2ff] to-[#f0fff4] flex items-center justify-center text-xl font-semibold text-[#4752ff]">{f.title.charAt(0)}</div>
              <div>
                <h4 className="font-medium text-gray-900">{f.title}</h4>
                <p className="mt-1 text-gray-600">{f.desc}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

export default Features
