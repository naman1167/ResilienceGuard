import { motion } from 'framer-motion'
import type { CircuitState } from '../../types'

const MAP = {
  CLOSED:    { bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', dot: 'bg-emerald-500' },
  OPEN:      { bg: 'bg-red-50',     text: 'text-red-700',     ring: 'ring-red-200',     dot: 'bg-red-500'     },
  HALF_OPEN: { bg: 'bg-amber-50',   text: 'text-amber-700',   ring: 'ring-amber-200',   dot: 'bg-amber-500'   },
}

export function CircuitBadge({ state, size = 'md' }: { state: CircuitState; size?: 'sm' | 'md' | 'lg' }) {
  const c = MAP[state]
  const text = size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-sm font-bold' : 'text-xs'
  const px   = size === 'sm' ? 'px-2 py-0.5' : size === 'lg' ? 'px-4 py-1.5' : 'px-2.5 py-1'
  const dot  = size === 'sm' ? 'w-1.5 h-1.5' : size === 'lg' ? 'w-2.5 h-2.5' : 'w-2 h-2'

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ${c.bg} ${c.text} ${c.ring} ${px} ${text}`}>
      <motion.span
        className={`rounded-full ${dot} ${c.dot}`}
        animate={{ scale: state !== 'CLOSED' ? [1, 1.4, 1] : 1 }}
        transition={{ repeat: state !== 'CLOSED' ? Infinity : 0, duration: 1.5 }}
      />
      {state}
    </span>
  )
}
