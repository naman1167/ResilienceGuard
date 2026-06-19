import React from 'react'
import { motion } from 'framer-motion'

const Hero: React.FC = () => {
  return (
    <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
      <div className="max-w-2xl">
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:0.05}}>
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-lg font-semibold">RG</div>
            <span className="text-sm text-gray-500">ResilienceGuard</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight text-gray-900">
            Distributed Circuit Breakers for Reliable Microservices
          </h1>

          <p className="mt-6 text-gray-600 text-lg">Prevent cascading failures, visualize recovery flows, and explore distributed state management with an interactive product demo designed for teaching and evaluation.</p>

          <div className="mt-8 flex items-center gap-3">
            <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} className="px-5 py-3 rounded-lg bg-gradient-to-r from-[#5060ff] to-[#2dd4bf] text-white font-medium shadow">Try the Simulator</motion.button>
            <motion.a whileHover={{y:-2}} href="#architecture" className="px-4 py-3 rounded-lg border border-gray-200 text-gray-700">Explore Architecture</motion.a>
          </div>
        </motion.div>
      </div>

      <motion.div initial={{opacity:0,scale:0.98}} animate={{opacity:1,scale:1}} transition={{delay:0.12}} className="hidden md:flex flex-1 justify-end">
        <div className="card w-[520px]">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Live Demo Preview</div>
              <div className="mt-2 font-medium text-gray-900">Circuit Breaker Simulator</div>
            </div>
            <div className="text-right text-sm text-gray-500">Status: <span className="font-medium text-green-600">Healthy</span></div>
          </div>

          <div className="mt-4">
            <div className="w-full h-36 bg-gradient-to-r from-gray-50 to-white rounded-md border border-gray-100 flex items-center justify-center text-gray-400">Animated simulator preview</div>
          </div>
        </div>
      </motion.div>
    </header>
  )
}

export default Hero
