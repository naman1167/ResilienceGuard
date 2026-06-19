import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import type { CircuitStatus } from '../types'
import { DEMO_STATUS } from '../data/demo'

export function useStatus(pollMs = 2000) {
  const [status, setStatus] = useState<CircuitStatus>(DEMO_STATUS)
  const [loading, setLoading] = useState(true)
  const [backendOnline, setBackendOnline] = useState(false)

  const fetch = useCallback(async () => {
    try {
      const data = await api.getStatus()
      setStatus(data)
      setBackendOnline(true)
    } catch {
      setBackendOnline(false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, pollMs)
    return () => clearInterval(id)
  }, [fetch, pollMs])

  return { status, loading, backendOnline, refresh: fetch }
}
