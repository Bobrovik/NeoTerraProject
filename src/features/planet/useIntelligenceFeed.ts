import { useEffect, useState } from 'react'
import type { FeedSnapshot } from '../../domain/planet-feed'
import { fetchIntelligenceSources } from '../../data/intelligence-feed'
import { readIntelligenceFeed, writeIntelligenceFeed, type IntelligenceFeedFile } from '../../data/intelligence-feed-storage'
import type { IntelligenceItem } from '../../domain/intelligence-feed'
import { hudRefreshMs, startRefreshCycle } from './refresh-cycle'

export type IntelligenceSnapshot = {
  items: IntelligenceItem[]
  retrievedAt?: string
  sourceCount: number
  sourceErrors: number
}

type IntelligenceRemoteFeed =
  | FeedSnapshot<IntelligenceSnapshot>
  | { status: 'idle' | 'loading' | 'unavailable'; current: false; error?: string }

export function useIntelligenceFeed() {
  const [feed, setFeed] = useState<IntelligenceRemoteFeed>({ status: 'loading', current: false })

  useEffect(() => {
    const cached = readIntelligenceFeed()
    if (cached) {
      setFeed({ status: 'cache', data: snapshotFromFile(cached), retrievedAt: cached.retrievedAt, current: true })
    }
    let controller: AbortController | null = null
    const stop = startRefreshCycle(async () => {
      controller?.abort()
      const active = new AbortController()
      controller = active
      try {
        const fresh = await fetchIntelligenceSources((input, init) => fetch(input, { ...init, signal: active.signal }))
        if (active.signal.aborted) {
          return
        }
        const sourcesFailed = Object.values(fresh.sources).every((source) => !source.ok)
        if (fresh.items.length === 0 && sourcesFailed) {
          const message = 'Every intelligence source was unavailable.'
          setFeed((current) => {
            if ('data' in current && current.data && current.data.items.length > 0) {
              return { status: 'error', data: current.data, retrievedAt: current.retrievedAt, error: message, current: false }
            }
            const disk = readIntelligenceFeed()
            if (disk && disk.items.length > 0) {
              return { status: 'error', data: snapshotFromFile(disk), retrievedAt: disk.retrievedAt, error: message, current: false }
            }
            return { status: 'unavailable', current: false, error: message }
          })
          return
        }
        const retrievedAt = new Date().toISOString()
        const file: IntelligenceFeedFile = { version: 1, retrievedAt, items: fresh.items, sources: fresh.sources }
        writeIntelligenceFeed(file)
        setFeed({
          status: 'updated',
          data: snapshotFromFile(file),
          retrievedAt,
          current: true,
        })
      } catch (error) {
        if (active.signal.aborted) {
          return
        }
        const message = error instanceof Error ? error.message : String(error)
        setFeed((current) => {
          if ('data' in current && current.data && current.data.items.length > 0) {
            return { status: 'error', data: current.data, retrievedAt: current.retrievedAt, error: message, current: false }
          }
          const disk = readIntelligenceFeed()
          if (disk && disk.items.length > 0) {
            return { status: 'error', data: snapshotFromFile(disk), retrievedAt: disk.retrievedAt, error: message, current: false }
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

function snapshotFromFile(file: IntelligenceFeedFile): IntelligenceSnapshot {
  return {
    items: file.items,
    retrievedAt: file.retrievedAt,
    sourceCount: Object.keys(file.sources).length,
    sourceErrors: Object.values(file.sources).filter((source) => !source.ok).length,
  }
}