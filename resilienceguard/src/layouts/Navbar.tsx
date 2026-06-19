import { NavLink, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { Shield, Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStatus } from '../hooks/useStatus'
import { CircuitBadge } from '../components/shared/CircuitBadge'

const LINKS = [
  { to: '/',             label: 'Home'         },
  { to: '/architecture', label: 'Architecture' },
  { to: '/simulator',    label: 'Simulator'    },
  { to: '/journey',      label: 'Journey'      },
  { to: '/laboratory',   label: 'Lab'          },
  { to: '/regions',      label: 'Regions'      },
  { to: '/monitoring',   label: 'Monitoring'   },
  { to: '/database',     label: 'Database'     },
]

export function Navbar() {
  const { status, backendOnline } = useStatus()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 bg-white/75 backdrop-blur-xl border-b border-zinc-100">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-6">
        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-sm shadow-violet-200">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-zinc-900 text-sm tracking-tight">ResilienceGuard</span>
        </NavLink>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-0.5 flex-1">
          {LINKS.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive ? 'text-violet-700' : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute inset-0 bg-violet-50 rounded-lg -z-10"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Status pill */}
        <div className="hidden sm:flex items-center gap-2 ml-auto">
          <motion.div
            className={`w-1.5 h-1.5 rounded-full ${backendOnline ? 'bg-emerald-500' : 'bg-amber-400'}`}
            animate={{ scale: [1, 1.4, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
          />
          <span className="text-xs text-zinc-400">{backendOnline ? 'Live' : 'Demo'}</span>
          <CircuitBadge state={status.circuit_state} size="sm" />
        </div>

        {/* Mobile */}
        <button
          className="lg:hidden ml-auto p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100"
          onClick={() => setOpen(o => !o)}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-zinc-100 bg-white"
          >
            <nav className="flex flex-col p-3 gap-1">
              {LINKS.map(l => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-violet-50 text-violet-700' : 'text-zinc-600 hover:bg-zinc-50'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
