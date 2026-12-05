import { useEffect, useRef, useState } from 'react'
import { fetchOpenSkyStates } from '../../data/opensky-feed'
import { mergeAircraft, openskyPollMs, parseOpenSkyStates, type AircraftState } from '../../domain/aircraft'

export type AircraftFeed = {
  status: 'idle' | 'loading' | 'updated' | 'limited' | 'error'
  aircraft: AircraftState[]
  retrievedAt: number | null
  sourceTimeMs: number | null
  message: string | null
}

const idle: AircraftFeed = { status: 'idle', aircraft: [], retrievedAt: null, sourceTimeMs: null, message: null }

export function useAircraft(enabled: boolean, trailWindowMs: number): AircraftFeed {
  const previous = useRef<AircraftState[]>([])
  const trailWindow = useRef(trailWindowMs)
  trailWindow.current = trailWindowMs
  const [feed, setFeed] = useState<AircraftFeed>(idle)

  useEffect(() => {
    if (!enabled) {
      previous.current = []
      setFeed(idle)
      return
    }
    let cancelled = false
    let timer = 0
    const load = async () => {
      setFeed((current) => current.status === 'updated' || current.status === 'limited' ? current : { ...current, status: 'loading' })
      try {
        const result = await fetchOpenSkyStates()
        if (cancelled) {
          return
        }
        if (result.status === 429) {
          const wait = result.retryAfterSeconds && result.retryAfterSeconds > 0 ? result.retryAfterSeconds * 1000 : 60_000
          setFeed((current) => ({ ...current, status: 'limited', message: 'OpenSky rate limit reached. Reported positions stay until they expire.' }))
          timer = window.setTimeout(() => void load(), wait)
          return
        }
        if (result.status !== 200 || result.payload === null) {
          throw new Error(`OpenSky responded ${result.status}. The dev server must forward /opensky-feed to https://opensky-network.org.`)
        }
        const now = Date.now()
        const incoming = parseOpenSkyStates(result.payload, now)
        const merged = mergeAircraft(previous.current, incoming, now, trailWindow.current)
        previous.current = merged
        const sourceTime = result.payload && typeof result.payload === 'object' && typeof (result.payload as { time?: unknown }).time === 'number'
          ? (result.payload as { time: number }).time * 1000
          : now
        setFeed({ status: 'updated', aircraft: merged, retrievedAt: now, sourceTimeMs: sourceTime, message: null })
        const delay = result.remaining !== null && result.remaining < 8 ? 5 * 60_000 : openskyPollMs
        timer = window.setTimeout(() => void load(), delay)
      } catch (error) {
        if (cancelled) {
          return
        }
        setFeed((current) => ({
          ...current,
          status: 'error',
          message: error instanceof Error ? error.message : 'OpenSky could not be read.',
        }))
        timer = window.setTimeout(() => void load(), 60_000)
      }
    }
    void load()
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled || previous.current.length === 0) {
      return
    }
    const now = Date.now()
    const trimmed = mergeAircraft([], previous.current, now, trailWindowMs)
    previous.current = trimmed
    setFeed((current) => ({ ...current, aircraft: trimmed }))
  }, [enabled, trailWindowMs])

  return feed
}
