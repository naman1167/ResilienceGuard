import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface Props {
  label: string
  value: string | number
  sub?: string
  icon?: ReactNode
  accent?: 'blue' | 'green' | 'red' | 'amber' | 'purple'
  delay?: number
}

const accentMap = {
  blue:   'from-blue-50 to-blue-50/0 border-blue-100',
  green:  'from-emerald-50 to-emerald-50/0 border-emerald-100',
  red:    'from-red-50 to-red-50/0 border-red-100',
  amber:  'from-amber-50 to-amber-50/0 border-amber-100',
  purple: 'from-purple-50 to-purple-50/0 border-purple-100',
}

const iconAccentMap = {
  blue:   'bg-blue-100 text-blue-600',
  green:  'bg-emerald-100 text-emerald-600',
  red:    'bg-red-100 text-red-600',
  amber:  'bg-amber-100 text-amber-600',
  purple: 'bg-purple-100 text-purple-600',
}

export function MetricCard({ label, value, sub, icon, accent = 'blue', delay = 0 }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`bg-gradient-to-b ${accentMap[accent]} border rounded-2xl p-5 flex flex-col gap-3`}
    >
      {icon && (
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconAccentMap[accent]}`}>
          {icon}
        </div>
      )}
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  )
}
