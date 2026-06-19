import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

type State = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

type HistoryEntry = {
  id: string
  state: State
  note: string
  ts: number
}

const RECOVERY_SECONDS = 10
const FAILURE_THRESHOLD = 3

const Chip: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${className}`}>{children}</div>
)

const formatTime = (ts: number) => new Date(ts).toLocaleTimeString()

export default function CircuitSimulatorPage(): JSX.Element {
  const [state, setState] = useState<State>('CLOSED')
  const [failureCount, setFailureCount] = useState(0)
  const [retryCount, setRetryCount] = useState(0)
  const [recoveryTimer, setRecoveryTimer] = useState(0)
  const [history, setHistory] = useState<HistoryEntry[]>(() => [
    { id: String(Date.now()), state: 'CLOSED', note: 'Initialized', ts: Date.now() },
  ])

  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    // When circuit opens, start countdown
    if (state === 'OPEN') {
      setRecoveryTimer(RECOVERY_SECONDS)
      timerRef.current = window.setInterval(() => {
        setRecoveryTimer((s) => {
          if (s <= 1) {
            window.clearInterval(timerRef.current ?? 0)
            timerRef.current = null
            setState('HALF_OPEN')
            pushHistory('HALF_OPEN', 'Recovery window: transitioning to HALF_OPEN')
            return 0
          }
          return s - 1
        })
      }, 1000)
    }

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  function pushHistory(s: State, note: string) {
    setHistory((h) => [{ id: String(Date.now()) + Math.random().toString(36).slice(2, 6), state: s, note, ts: Date.now() }, ...h].slice(0, 50))
  }

  function handleSuccess() {
    pushHistory(state, 'Generated success')
    if (state === 'HALF_OPEN') {
      // success during probe: close circuit
      setState('CLOSED')
      setFailureCount(0)
      setRetryCount((r) => r + 1)
      pushHistory('CLOSED', 'Probe success → CLOSED')
    } else {
      // in CLOSED or OPEN, success reduces failure count
      setFailureCount((f) => Math.max(0, f - 1))
    }
  }

  function handleFailure() {
    pushHistory(state, 'Generated failure')
    if (state === 'HALF_OPEN') {
      // probe failed -> open again
      setState('OPEN')
      setRetryCount((r) => r + 1)
      setFailureCount((f) => f + 1)
      pushHistory('OPEN', 'Probe failed → OPEN')
    } else {
      setFailureCount((f) => {
        const next = f + 1
        if (next >= FAILURE_THRESHOLD) {
          setState('OPEN')
          pushHistory('OPEN', `Failure threshold reached (${next}) → OPEN`)
        }
        return next
      })
    }
  }

  function handleTimeout() {
    pushHistory(state, 'Generated timeout (treated as failure)')
    // timeout treated similar to failure but more severe
    if (state === 'HALF_OPEN') {
      setState('OPEN')
      setRetryCount((r) => r + 1)
      setFailureCount((f) => f + 1)
      pushHistory('OPEN', 'Probe timeout → OPEN')
    } else {
      setFailureCount((f) => {
        const next = f + 2
        if (next >= FAILURE_THRESHOLD) {
          setState('OPEN')
          pushHistory('OPEN', `Failure threshold reached (${next}) → OPEN`)
        }
        return next
      })
    }
  }

  function handleReset() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    setState('CLOSED')
    setFailureCount(0)
    setRetryCount(0)
    setRecoveryTimer(0)
    pushHistory('CLOSED', 'Manual reset')
  }

  const stateColor = state === 'CLOSED' ? 'bg-green-50 text-green-700 border-green-100' : state === 'OPEN' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-yellow-50 text-yellow-800 border-yellow-100'

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <h2 className="text-3xl font-semibold">Circuit Breaker Simulator</h2>
      <p className="mt-2 text-gray-600 max-w-2xl">Interactive simulator that demonstrates CLOSED → OPEN → HALF_OPEN transitions and recovery behavior.</p>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-2">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Current State</div>
                <motion.div layout initial={{opacity:0, y:6}} animate={{opacity:1,y:0}} transition={{type:'spring', stiffness:140}} className={`mt-3 inline-flex items-center gap-3 px-4 py-2 border rounded-lg ${stateColor}`}>
                  <div className="w-3 h-3 rounded-full" style={{background: state === 'CLOSED' ? '#16a34a' : state === 'OPEN' ? '#dc2626' : '#d97706'}} />
                  <div className="font-semibold tracking-wide">{state}</div>
                </motion.div>

                <div className="mt-6 grid grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-500">Failure Count</div>
                    <div className="mt-2 text-2xl font-semibold text-gray-900">{failureCount}</div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-500">Retry Count</div>
                    <div className="mt-2 text-2xl font-semibold text-gray-900">{retryCount}</div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-500">Recovery Timer</div>
                    <div className="mt-2 text-2xl font-semibold text-gray-900">{recoveryTimer > 0 ? `${recoveryTimer}s` : '-'}</div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <button onClick={handleSuccess} className="px-4 py-2 rounded-lg bg-white border border-gray-200 hover:shadow">Generate Success</button>
                  <button onClick={handleFailure} className="px-4 py-2 rounded-lg bg-white border border-gray-200 hover:shadow">Generate Failure</button>
                  <button onClick={handleTimeout} className="px-4 py-2 rounded-lg bg-white border border-gray-200 hover:shadow">Generate Timeout</button>
                  <button onClick={handleReset} className="ml-4 px-4 py-2 rounded-lg bg-gradient-to-r from-gray-100 to-white border border-gray-200 hover:shadow">Reset Circuit</button>
                </div>

                <div className="mt-6">
                  <div className="text-sm text-gray-500">State Transition Flow</div>
                  <div className="mt-3 flex items-center gap-4">
                    <StateStep label="CLOSED" active={state === 'CLOSED'} />
                    <Arrow />
                    <StateStep label="OPEN" active={state === 'OPEN'} />
                    <Arrow />
                    <StateStep label="HALF_OPEN" active={state === 'HALF_OPEN'} />
                  </div>
                </div>
              </div>

              <div className="hidden md:block w-1/3">
                <div className="p-4 bg-white border border-gray-100 rounded-lg h-full flex flex-col">
                  <div className="text-sm text-gray-500">Live Probe</div>
                  <div className="mt-4 flex-1 flex items-center justify-center">
                    <MachineVisualization state={state} />
                  </div>
                  <div className="mt-4 text-xs text-gray-500">Animations show how the circuit behaves under load during each state.</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 card">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">State Transition History</div>
                <div className="mt-2 text-sm text-gray-600">Recent actions and automatic transitions are recorded below.</div>
              </div>
            </div>

            <div className="mt-4 max-h-64 overflow-auto">
              <ul className="space-y-3">
                {history.map((h) => (
                  <li key={h.id} className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${h.state === 'CLOSED' ? 'bg-green-50 text-green-700' : h.state === 'OPEN' ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-yellow-800'}`}>
                      <div className="text-sm font-semibold">{h.state.charAt(0)}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">{h.note}</div>
                      <div className="text-xs text-gray-500 mt-1">{h.state} • {formatTime(h.ts)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div>
          <div className="card">
            <div className="text-sm text-gray-500">Quick Controls</div>
            <div className="mt-4 flex flex-col gap-3">
              <button onClick={handleSuccess} className="w-full px-3 py-2 rounded-md bg-green-50 border border-green-100 text-green-700">Generate Success</button>
              <button onClick={handleFailure} className="w-full px-3 py-2 rounded-md bg-red-50 border border-red-100 text-red-700">Generate Failure</button>
              <button onClick={handleTimeout} className="w-full px-3 py-2 rounded-md bg-yellow-50 border border-yellow-100 text-yellow-800">Generate Timeout</button>
              <button onClick={handleReset} className="w-full px-3 py-2 rounded-md bg-white border border-gray-100">Reset Circuit</button>
            </div>
          </div>

          <div className="mt-6 card">
            <div className="text-sm text-gray-500">Configuration</div>
            <div className="mt-3 text-sm text-gray-700">Failure threshold: <span className="font-medium">{FAILURE_THRESHOLD}</span></div>
            <div className="mt-2 text-sm text-gray-700">Recovery window: <span className="font-medium">{RECOVERY_SECONDS}s</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StateStep({ label, active }: { label: string; active: boolean }) {
  return (
    <div className={`px-4 py-2 rounded-lg border ${active ? 'border-gray-300 bg-white shadow' : 'border-gray-100 bg-gray-50'} text-sm font-medium`}>
      {label}
    </div>
  )
}

function Arrow() {
  return (
    <div className="text-gray-300">→</div>
  )
}

function MachineVisualization({ state }: { state: State }) {
  return (
    <div className="w-full h-36 flex items-center justify-center">
      <AnimatePresence mode="popLayout">
        {state === 'CLOSED' && (
          <motion.div key="closed" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-40 h-24 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center">
            <div className="text-green-700 font-semibold">Traffic flowing</div>
          </motion.div>
        )}

        {state === 'OPEN' && (
          <motion.div key="open" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-40 h-24 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center">
            <div className="text-red-700 font-semibold">Circuit Open — blocking</div>
          </motion.div>
        )}

        {state === 'HALF_OPEN' && (
          <motion.div key="half" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="w-40 h-24 rounded-lg bg-yellow-50 border border-yellow-100 flex items-center justify-center">
            <div className="text-yellow-800 font-semibold">Half‑open probe</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
