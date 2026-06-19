import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'

type SamplePoint = {
  ts: number
  label: string
  requests: number
  failures: number
  latency: number // ms avg
}

function generateSampleData(points = 30): SamplePoint[] {
  const now = Date.now()
  const hour = 60 * 60 * 1000
  const data: SamplePoint[] = []
  let baseReq = 1200
  let baseLatency = 85

  for (let i = points - 1; i >= 0; i--) {
    // simulate diurnal pattern + noise
    const ts = now - i * hour
    const hourOfDay = new Date(ts).getHours()
    const diurnal = 1 + Math.sin((hourOfDay / 24) * Math.PI * 2) * 0.35

    const requests = Math.max(60, Math.round((baseReq * diurnal) * (0.8 + Math.random() * 0.6)))
    // failures ~ 2-8% with occasional spikes
    const failureRate = 0.02 + Math.random() * 0.06 + (Math.random() < 0.06 ? 0.1 * Math.random() : 0)
    const failures = Math.round(requests * failureRate)

    // latency influenced by failures
    const latency = Math.round(baseLatency * (0.9 + Math.random() * 0.6) * (1 + failures / Math.max(1, requests) * 1.5))

    data.push({ ts, label: new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), requests, failures, latency })
  }

  return data
}

export default function MonitoringCenter(): JSX.Element {
  const data = useMemo(() => generateSampleData(30), [])

  const totals = useMemo(() => {
    const totalRequests = data.reduce((s, p) => s + p.requests, 0)
    const totalFailures = data.reduce((s, p) => s + p.failures, 0)
    const avgLatency = Math.round(data.reduce((s, p) => s + p.latency, 0) / data.length)
    const successRate = totalRequests > 0 ? Math.round(((totalRequests - totalFailures) / totalRequests) * 1000) / 10 : 100
    const failureRate = Math.round((totalFailures / Math.max(1, totalRequests)) * 1000) / 10
    return { totalRequests, totalFailures, avgLatency, successRate, failureRate }
  }, [data])

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h2 className="text-3xl font-semibold">Monitoring Center</h2>
          <p className="mt-2 text-gray-600 max-w-2xl">High-level observability for ResilienceGuard — clean trends, key metrics and latency insights for teaching and evaluation.</p>
        </div>
        <div className="hidden sm:flex items-center gap-3">
          <button className="px-4 py-2 rounded-lg border border-gray-100 bg-white text-sm text-gray-700">Export CSV</button>
          <button className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#5060ff] to-[#2dd4bf] text-white text-sm">Open Alerts</button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <motion.div initial={{opacity:0, y:6}} animate={{opacity:1, y:0}} className="card lg:col-span-1">
          <div className="text-sm text-gray-500">Total Requests</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{totals.totalRequests.toLocaleString()}</div>
          <div className="mt-2 text-xs text-gray-500">Across last {data.length} hours</div>
        </motion.div>

        <motion.div initial={{opacity:0, y:6}} animate={{opacity:1, y:0}} transition={{delay:0.04}} className="card">
          <div className="text-sm text-gray-500">Success Rate</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{totals.successRate}%</div>
          <div className="mt-2 text-xs text-gray-500">Higher is better — indicates successful responses</div>
        </motion.div>

        <motion.div initial={{opacity:0, y:6}} animate={{opacity:1, y:0}} transition={{delay:0.08}} className="card">
          <div className="text-sm text-gray-500">Failure Rate</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{totals.failureRate}%</div>
          <div className="mt-2 text-xs text-gray-500">Failures observed in the measured period</div>
        </motion.div>

        <motion.div initial={{opacity:0, y:6}} animate={{opacity:1, y:0}} transition={{delay:0.12}} className="card">
          <div className="text-sm text-gray-500">Average Latency</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{totals.avgLatency} ms</div>
          <div className="mt-2 text-xs text-gray-500">Average response time across samples</div>
        </motion.div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Request Trend</div>
              <div className="mt-1 text-sm text-gray-700">Requests per hour</div>
            </div>
          </div>

          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="requests" stroke="#4752ff" strokeWidth={2} dot={false} />
                <AreaChart data={data} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-4">
          <div className="text-sm text-gray-500">Failure Trend</div>
          <div className="mt-2 text-sm text-gray-700">Number of failed requests</div>

          <div className="mt-4 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 6, right: 6, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="failures" stroke="#ef4444" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 card p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Latency Trend</div>
              <div className="mt-1 text-sm text-gray-700">Average response time (ms)</div>
            </div>
            <div className="text-sm text-gray-500">Window: last {data.length} hours</div>
          </div>

          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="latency" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

    </div>
  )
}
