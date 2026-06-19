import { motion } from 'framer-motion'

export default function Hero(){
  return (
    <header className="hero-wrap">
      <motion.div className="hero-inner" initial={{opacity:0, y:20}} animate={{opacity:1, y:0}} transition={{duration:0.6}}>
        <h1 className="hero-title">ResilienceGuard — Distributed Circuit Breaker UI</h1>
        <p className="hero-sub">Visualize requirements, architecture, detection & recovery, DB design, implementation, and scalability.</p>
        <div className="hero-cta">
          <motion.a whileHover={{scale:1.03}} whileTap={{scale:0.97}} className="btn" href="#">Explore the design</motion.a>
        </div>
      </motion.div>
    </header>
  )
}
