import { motion } from 'framer-motion'

export default function Architecture(){
  const items = [
    'Monitoring Agents',
    'Service Proxies',
    'Circuit Breaker Manager',
    'Metrics Collector',
    'Config Store'
  ]

  return (
    <div className="panel">
      <h4>Architecture</h4>
      <p className="muted">High-level components and interactions.</p>
      <div style={{display:'flex',gap:12,marginTop:12,flexWrap:'wrap'}}>
        {items.map((it, i) => (
          <motion.div key={i} className="card" initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:i*0.06}} style={{minWidth:140}}>
            <strong>{it}</strong>
            <p style={{marginTop:6,color:'#9aa4b2',fontSize:13}}>Role summary and how it fits into the system.</p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
