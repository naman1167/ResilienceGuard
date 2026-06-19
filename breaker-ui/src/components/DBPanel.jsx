import { motion } from 'framer-motion'

export default function DBPanel(){
  const options = [
    {name:'TimescaleDB (SQL)', desc:'Time-series for metrics + complex queries.'},
    {name:'MongoDB (NoSQL)', desc:'Flexible document model for configs and histories.'},
    {name:'Redis (KV)', desc:'Fast state store for circuit states and rate counters.'}
  ]

  return (
    <div className="panel">
      <h4>Database & Storage</h4>
      <p className="muted">Recommended stores for metrics, states and configs.</p>
      <div style={{display:'grid',gap:10,marginTop:12}}>
        {options.map((o,i)=> (
          <motion.div key={i} className="card" initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}>
            <strong>{o.name}</strong>
            <p style={{marginTop:6,color:'#9aa4b2',fontSize:13}}>{o.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
