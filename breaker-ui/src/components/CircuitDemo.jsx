import { useState } from 'react'
import { motion } from 'framer-motion'

export default function CircuitDemo(){
  const [state, setState] = useState('CLOSED')
  const [threshold, setThreshold] = useState(50)
  const [failureRate, setFailureRate] = useState(30)

  function simulate(){
    const rand = Math.random()*100
    const failed = rand < failureRate
    if(failed){
      if(state === 'CLOSED') setState('OPEN')
      else if(state === 'HALF-OPEN') setState('OPEN')
    } else {
      if(state === 'OPEN') setState('HALF-OPEN')
      else setState('CLOSED')
    }
  }

  return (
    <div className="panel">
      <h4>Interactive Circuit Demo</h4>
      <p className="muted">Adjust failure rate and threshold, then simulate requests.</p>

      <div style={{display:'flex',gap:12,alignItems:'center',marginTop:12}}>
        <div style={{flex:1}}>
          <label>Failure rate: {failureRate}%</label>
          <input type="range" min={0} max={100} value={failureRate} onChange={e=>setFailureRate(+e.target.value)} />
          <label>Open threshold: {threshold}%</label>
          <input type="range" min={10} max={90} value={threshold} onChange={e=>setThreshold(+e.target.value)} />
        </div>
        <div style={{width:110,textAlign:'center'}}>
          <motion.div className={`circuit-dot ${state==='CLOSED'? 'closed' : state==='OPEN'? 'open' : 'half'}`} animate={{scale: [1,1.2,1]}} transition={{repeat:Infinity,duration:2}} />
          <div style={{marginTop:8,fontWeight:700}}>{state}</div>
          <button className="copy-btn" onClick={simulate} style={{marginTop:8}}>Simulate</button>
        </div>
      </div>
    </div>
  )
}
