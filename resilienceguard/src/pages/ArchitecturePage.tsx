import { useState, useCallback } from 'react'
import { ReactFlow, Background, Controls, MiniMap, addEdge, type Node, type Edge, type Connection } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ArrowRight } from 'lucide-react'

const NODE_INFO: Record<string, { title: string; color: string; responsibilities: string[]; inputs: string[]; outputs: string[]; file: string }> = {
  client: {
    title: 'Client',
    color: '#6366f1',
    file: 'app.py',
    responsibilities: ['Originates service requests', 'Triggers request_id generation', 'Observes circuit breaker outcomes'],
    inputs: ['User-initiated simulation', 'API call from FastAPI endpoint'],
    outputs: ['Request to ServiceProxy', 'Retry attempts on failure'],
  },
  proxy: {
    title: 'Service Proxy',
    color: '#0284c7',
    file: 'service_proxy.py',
    responsibilities: ['Routes requests to registered downstream services', 'Enforces circuit breaker policy per service', 'Collects per-request latency and state metadata', 'Emits ProxyResponse events to listeners'],
    inputs: ['ProxyRequest from client', 'Service registration (name + handler)'],
    outputs: ['ProxyResponse with circuit_state, latency, fallback_used', 'Events via registered listeners'],
  },
  breaker: {
    title: 'Circuit Breaker',
    color: '#dc2626',
    file: 'circuit_breaker.py',
    responsibilities: ['Implements CLOSED → OPEN → HALF_OPEN state machine', 'Tracks failure_count and last_failure_time', 'Blocks requests when OPEN', 'Allows test calls in HALF_OPEN', 'Returns CircuitResult on every call'],
    inputs: ['Callable function (downstream request)', 'Optional fallback callable'],
    outputs: ['CircuitResult(success, state, message, data, fallback)', 'State transitions: open_circuit(), close_circuit(), half_open_circuit()'],
  },
  monitoring: {
    title: 'Monitoring Agent',
    color: '#059669',
    file: 'monitoring_agent.py',
    responsibilities: ['Polls service health at configurable interval (default 5s)', 'Runs in daemon thread per AZ', 'Fires TOPIC_FAILURE_ALERT when error_rate ≥ 50%', 'Maintains sliding window of HealthReports'],
    inputs: ['Probe function (returns {"healthy": bool})', 'poll_interval_s, alert_error_rate'],
    outputs: ['TOPIC_SERVICE_HEALTH events to EventBroker', 'TOPIC_FAILURE_ALERT when threshold exceeded'],
  },
  broker: {
    title: 'Event Broker',
    color: '#7c3aed',
    file: 'event_broker.py',
    responsibilities: ['In-process Kafka-inspired pub/sub', 'Background dispatcher thread for fan-out', 'Replay buffer (500 events) for late subscribers', 'Thread-safe publish from multiple producers'],
    inputs: ['Published events: request.completed, circuit.state_changed, service.health, failure.alert'],
    outputs: ['Events delivered to all topic subscribers asynchronously'],
  },
  analyzer: {
    title: 'Failure Analyzer',
    color: '#d97706',
    file: 'failure_analyzer.py',
    responsibilities: ['Subscribes to request.completed and failure.alert topics', 'Maintains per-service sliding window (deque, size=20)', 'Computes failure_rate and consecutive_failures', 'Recommends: HEALTHY / WATCH / ALERT_OPS / OPEN_CIRCUIT', 'Publishes circuit.state_changed on threshold breach'],
    inputs: ['TOPIC_REQUEST_COMPLETED events', 'TOPIC_FAILURE_ALERT events'],
    outputs: ['FailureAnalysisReport per service', 'TOPIC_CIRCUIT_STATE_CHANGED when action needed'],
  },
  mongodb: {
    title: 'MongoDB',
    color: '#16a34a',
    file: 'database.py',
    responsibilities: ['Persistent storage for all system data', 'Graceful in-memory fallback when MongoDB unavailable', 'TTL index strategy for metric expiry', 'Horizontal sharding via service_name shard key'],
    inputs: ['service_metrics inserts from MetricsCollector', 'circuit_states snapshots', 'retry_logs, monitoring_logs, config_store upserts'],
    outputs: ['Queried by FastAPI endpoints', 'Feeds Dashboard charts'],
  },
}

const INIT_NODES: Node[] = [
  { id: 'client',    position: { x: 60,  y: 200 }, data: { label: 'Client' },           style: { background: '#eff6ff', border: '2px solid #6366f1', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
  { id: 'proxy',     position: { x: 240, y: 200 }, data: { label: 'Service Proxy' },     style: { background: '#f0f9ff', border: '2px solid #0284c7', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
  { id: 'breaker',   position: { x: 440, y: 200 }, data: { label: 'Circuit Breaker' },   style: { background: '#fef2f2', border: '2px solid #dc2626', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
  { id: 'monitoring',position: { x: 440, y: 60  }, data: { label: 'Monitoring Agent' },  style: { background: '#f0fdf4', border: '2px solid #059669', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
  { id: 'broker',    position: { x: 640, y: 130 }, data: { label: 'Event Broker' },      style: { background: '#faf5ff', border: '2px solid #7c3aed', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
  { id: 'analyzer',  position: { x: 640, y: 270 }, data: { label: 'Failure Analyzer' },  style: { background: '#fffbeb', border: '2px solid #d97706', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
  { id: 'mongodb',   position: { x: 860, y: 200 }, data: { label: 'MongoDB' },           style: { background: '#f0fdf4', border: '2px solid #16a34a', borderRadius: 12, padding: '10px 18px', fontWeight: 600, color: '#1e293b', fontSize: 13 } },
]

const INIT_EDGES: Edge[] = [
  { id: 'c-p',  source: 'client',    target: 'proxy',     animated: true, label: 'request',          style: { stroke: '#94a3b8' }, labelStyle: { fontSize: 10, fill: '#64748b' } },
  { id: 'p-b',  source: 'proxy',     target: 'breaker',   animated: true, label: 'call()',            style: { stroke: '#94a3b8' }, labelStyle: { fontSize: 10, fill: '#64748b' } },
  { id: 'b-br', source: 'breaker',   target: 'broker',    animated: true, label: 'publish events',   style: { stroke: '#94a3b8' }, labelStyle: { fontSize: 10, fill: '#64748b' } },
  { id: 'm-br', source: 'monitoring',target: 'broker',    animated: true, label: 'health events',    style: { stroke: '#94a3b8' }, labelStyle: { fontSize: 10, fill: '#64748b' } },
  { id: 'br-a', source: 'broker',    target: 'analyzer',  animated: true, label: 'subscribe',        style: { stroke: '#94a3b8' }, labelStyle: { fontSize: 10, fill: '#64748b' } },
  { id: 'a-db', source: 'analyzer',  target: 'mongodb',   animated: false,                            style: { stroke: '#cbd5e1' } },
  { id: 'p-db', source: 'proxy',     target: 'mongodb',   animated: false,                            style: { stroke: '#cbd5e1', strokeDasharray: '4,4' } },
]

export function ArchitecturePage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [nodes, setNodes] = useState(INIT_NODES)
  const [edges, setEdges] = useState(INIT_EDGES)

  const onConnect = useCallback((c: Connection) => setEdges(e => addEdge(c, e)), [])

  const info = selected ? NODE_INFO[selected] : null

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Flow canvas */}
      <div className="flex-1">
        <div className="p-4 border-b border-slate-100 bg-white flex items-center justify-between">
          <div>
            <h1 className="font-bold text-slate-900">Architecture Explorer</h1>
            <p className="text-xs text-slate-400 mt-0.5">Click any node to inspect its responsibilities, inputs, and outputs</p>
          </div>
          <span className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-medium border border-blue-100">Q2 — System Architecture Design</span>
        </div>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={() => {}}
          onEdgesChange={() => {}}
          onConnect={onConnect}
          onNodeClick={(_, node) => setSelected(node.id)}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background color="#f1f5f9" gap={20} />
          <Controls />
          <MiniMap nodeColor={n => NODE_INFO[n.id]?.color ?? '#94a3b8'} />
        </ReactFlow>
      </div>

      {/* Side panel */}
      <AnimatePresence>
        {info && selected && (
          <motion.div
            key={selected}
            initial={{ x: 360, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 360, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="w-80 bg-white border-l border-slate-100 overflow-y-auto flex flex-col"
          >
            <div className="p-5 border-b border-slate-100 flex items-start justify-between">
              <div>
                <div className="w-8 h-8 rounded-lg mb-3" style={{ background: info.color + '20', border: `2px solid ${info.color}` }} />
                <h2 className="font-bold text-slate-900 text-lg">{info.title}</h2>
                <code className="text-xs text-slate-400 font-mono">{info.file}</code>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-5">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Responsibilities</p>
                <ul className="space-y-1.5">
                  {info.responsibilities.map(r => (
                    <li key={r} className="flex items-start gap-2 text-sm text-slate-600">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Inputs</p>
                <ul className="space-y-1.5">
                  {info.inputs.map(r => (
                    <li key={r} className="flex items-start gap-2 text-sm text-slate-600">
                      <ArrowRight className="w-3 h-3 mt-1 text-emerald-500 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Outputs</p>
                <ul className="space-y-1.5">
                  {info.outputs.map(r => (
                    <li key={r} className="flex items-start gap-2 text-sm text-slate-600">
                      <ArrowRight className="w-3 h-3 mt-1 text-blue-500 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
