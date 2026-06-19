import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, ChevronRight } from 'lucide-react'
import { api } from '../services/api'
import { DB_SAMPLE_DOCS } from '../data/demo'

const COLLECTIONS = ['service_metrics', 'circuit_states', 'retry_logs', 'monitoring_logs', 'config_store'] as const
type CollectionName = typeof COLLECTIONS[number]

const COLLECTION_META: Record<CollectionName, { color: string; bg: string; indexInfo: string }> = {
  service_metrics:  { color: '#2563eb', bg: '#eff6ff', indexInfo: 'Indexes: timestamp DESC, service_name ASC' },
  circuit_states:   { color: '#dc2626', bg: '#fef2f2', indexInfo: 'Indexes: updated_at DESC, service_name ASC' },
  retry_logs:       { color: '#d97706', bg: '#fffbeb', indexInfo: 'Indexes: timestamp DESC' },
  monitoring_logs:  { color: '#059669', bg: '#f0fdf4', indexInfo: 'Indexes: agent_id ASC, timestamp DESC' },
  config_store:     { color: '#7c3aed', bg: '#faf5ff', indexInfo: 'Indexes: service_name ASC (UNIQUE)' },
}

function JsonViewer({ data }: { data: unknown }) {
  if (typeof data !== 'object' || data === null) return <span className="text-emerald-400">{JSON.stringify(data)}</span>
  return (
    <span>
      {'{'}
      {Object.entries(data as Record<string, unknown>).map(([k, v], i, arr) => (
        <span key={k}>
          <br />
          <span className="pl-4">
            <span className="text-blue-400">"{k}"</span>
            <span className="text-slate-400">: </span>
            {typeof v === 'string'
              ? <span className="text-amber-300">"{v}"</span>
              : typeof v === 'boolean'
              ? <span className="text-purple-400">{String(v)}</span>
              : typeof v === 'number'
              ? <span className="text-emerald-400">{v}</span>
              : <span className="text-slate-300">{JSON.stringify(v)}</span>
            }
            {i < arr.length - 1 && <span className="text-slate-500">,</span>}
          </span>
        </span>
      ))}
      <br />
      {'}'}
    </span>
  )
}

export function DatabasePage() {
  const [active, setActive] = useState<CollectionName>('service_metrics')
  const [docs, setDocs] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<number>(0)

  useEffect(() => {
    setLoading(true)
    setDocs([])
    api.getCollection(active, 20)
      .then(r => { if (r.documents.length > 0) setDocs(r.documents) })
      .catch(() => {})
      .finally(() => setLoading(false))
    setSelectedDoc(0)
  }, [active])

  const displayDocs = docs.length > 0 ? docs : [DB_SAMPLE_DOCS[active].sample]
  const meta = COLLECTION_META[active]

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Q4 — Database Design</p>
          <h1 className="text-2xl font-bold text-slate-900">Database Explorer</h1>
          <p className="text-sm text-slate-400 mt-1">MongoDB collections with schema, indexes, and live documents</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 grid lg:grid-cols-4 gap-6">
        {/* Collection list */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Collections</p>
          {COLLECTIONS.map(c => {
            const m = COLLECTION_META[c]
            return (
              <button
                key={c}
                onClick={() => setActive(c)}
                className={`flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                  active === c ? 'border-2 shadow-sm' : 'bg-white border border-slate-100 hover:border-slate-200'
                }`}
                style={active === c ? { borderColor: m.color, background: m.bg } : {}}
              >
                <Database className="w-4 h-4 shrink-0" style={{ color: m.color }} />
                <span className="text-xs font-medium text-slate-700">{c}</span>
                {active === c && <ChevronRight className="w-3 h-3 ml-auto" style={{ color: m.color }} />}
              </button>
            )
          })}
        </div>

        {/* Main content */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Collection header */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-bold text-slate-900 font-mono">{active}</h2>
                <p className="text-sm text-slate-500 mt-1">{DB_SAMPLE_DOCS[active].purpose}</p>
              </div>
              <span className="text-xs px-3 py-1 rounded-full font-medium" style={{ background: meta.bg, color: meta.color }}>
                {displayDocs.length} docs
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-slate-400 font-mono bg-slate-50 border border-slate-100 px-2 py-1 rounded">{meta.indexInfo}</span>
            </div>
          </div>

          <div className="grid lg:grid-cols-5 gap-4">
            {/* Document list */}
            <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl overflow-hidden">
              <div className="p-3 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wide">
                Documents
              </div>
              <div className="divide-y divide-slate-50 max-h-96 overflow-y-auto">
                {displayDocs.map((doc, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedDoc(i)}
                    className={`w-full text-left p-3 text-xs transition-colors ${selectedDoc === i ? 'bg-slate-50' : 'hover:bg-slate-50/50'}`}
                  >
                    <p className="font-mono text-slate-600 truncate">
                      {doc.request_id ?? doc.service_name ?? doc.agent_id ?? `doc_${i + 1}`}
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      {doc.timestamp ? new Date(doc.timestamp).toLocaleTimeString() : doc.updated_at ? new Date(doc.updated_at).toLocaleTimeString() : '—'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Document viewer */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${active}-${selectedDoc}`}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="lg:col-span-3 bg-slate-900 rounded-2xl overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-700 flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                  </div>
                  <span className="text-xs text-slate-400 font-mono ml-2">{active} → document[{selectedDoc}]</span>
                </div>
                <div className="p-5 font-mono text-sm overflow-auto max-h-72">
                  <span className="text-slate-300">
                    <JsonViewer data={displayDocs[selectedDoc] ?? DB_SAMPLE_DOCS[active].sample} />
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Schema rationale */}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
            <p className="text-xs font-bold text-blue-700 uppercase tracking-widest mb-2">Why MongoDB?</p>
            <div className="grid sm:grid-cols-3 gap-4 text-xs text-blue-800">
              <div><strong>Schema Flexibility</strong><br />Metric shapes evolve without migrations — new fields added per-document.</div>
              <div><strong>Time-Series Workload</strong><br />High write throughput suits document stores. TTL indexes auto-expire old metrics.</div>
              <div><strong>Horizontal Sharding</strong><br />Shard key = service_name enables multi-region horizontal partitioning.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
