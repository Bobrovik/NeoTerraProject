import { useEffect, useState } from 'react'
import { fetchPlanetaryStatus } from '../../data/planetary-status-feed'
import { readPlanetFeed, writePlanetFeed } from '../../data/planet-cache'
import type { FeedSnapshot } from '../../domain/planet-feed'
import type { PlanetaryStatusSnapshot } from '../../domain/planetary-indicators'
import { hudRefreshMs, startRefreshCycle } from './refresh-cycle'

export type PlanetaryStatusFeed = FeedSnapshot<PlanetaryStatusSnapshot> | { status: 'idle' | 'loading' | 'unavailable'; current: false; error?: string }

const cacheId = 'planetary-status'

function acceptPlanetaryStatus(payload: unknown): PlanetaryStatusSnapshot | undefined {
  if (!payload || typeof payload !== 'object') {
    return undefined
  }
  const snapshot = payload as PlanetaryStatusSnapshot
  if (typeof snapshot.retrievedAt !== 'string' || !Array.isArray(snapshot.metrics)) {
    return undefined
  }
  if (!snapshot.metrics.every((metric) => metric && typeof metric.id === 'string' && typeof metric.label === 'string' && Array.isArray(metric.history))) {
    return undefined
  }
  return snapshot
}

export function usePlanetaryStatus() {
  const [feed, setFeed] = useState<PlanetaryStatusFeed>({ status: 'loading', current: false })

  useEffect(() => {
    const cached = readPlanetFeed(cacheId, acceptPlanetaryStatus)
    if (cached) {
      setFeed({
        status: 'cache',
        data: cached.payload,
        retrievedAt: cached.retrievedAt,
        sourceUpdated: cached.sourceUpdated,
        current: false,
      })
    }
    let controller: AbortController | null = null
    const stop = startRefreshCycle(async () => {
      controller?.abort()
      const active = new AbortController()
      controller = active
      try {
        const payload = await fetchPlanetaryStatus((input, init) => fetch(input, { ...init, signal: active.signal }))
        if (active.signal.aborted) {
          return
        }
        writePlanetFeed(cacheId, {
          retrievedAt: payload.retrievedAt,
          ...(payload.sourceUpdated ? { sourceUpdated: payload.sourceUpdated } : {}),
          payload,
        })
        setFeed({
          status: 'updated',
          data: payload,
          retrievedAt: payload.retrievedAt,
          sourceUpdated: payload.sourceUpdated,
          current: true,
        })
      } catch (error) {
        if (active.signal.aborted) {
          return
        }
        const message = error instanceof Error ? error.message : 'The update failed.'
        setFeed((current) => {
          if ('data' in current && current.data) {
            return { status: 'error', data: current.data, retrievedAt: current.retrievedAt, sourceUpdated: current.sourceUpdated, error: message, current: false }
          }
          const disk = readPlanetFeed(cacheId, acceptPlanetaryStatus)
          if (disk) {
            return { status: 'error', data: disk.payload, retrievedAt: disk.retrievedAt, sourceUpdated: disk.sourceUpdated, error: message, current: false }
          }
          return { status: 'unavailable', current: false, error: message }
        })
      } finally {
        if (controller === active) {
          controller = null
        }
      }
    }, hudRefreshMs)
    return () => {
      stop()
      controller?.abort()
    }
  }, [])

  return feed
}