import { motion } from 'framer-motion'

export default function FeatureCard({icon: Icon, title, desc, index}){
  return (
    <motion.article className="card" whileHover={{scale:1.03}} initial={{opacity:0, y:8}} animate={{opacity:1, y:0}} transition={{delay: index * 0.08}}>
      <div className="card-icon"><Icon size={28} /></div>
      <div className="card-body">
        <h3>{title}</h3>
        <p>{desc}</p>
      </div>
    </motion.article>
  )
}
