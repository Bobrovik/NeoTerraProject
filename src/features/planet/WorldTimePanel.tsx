import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { readWorldClock, worldClockRegions, type WorldClockReading } from '../../domain/world-clock'
import styles from './PlanetPage.module.css'

export function WorldTimeButton({ canvasRoot }: { canvasRoot: HTMLElement | null }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={styles.worldTimeButton} onClick={() => setOpen(true)}>
        WORLD TIME
      </button>
      {open ? <WorldTimeDialog canvasRoot={canvasRoot} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function WorldTimeDialog({ canvasRoot, onClose }: { canvasRoot: HTMLElement | null; onClose: () => void }) {
  const [now, setNow] = useState(() => new Date())
  const [query, setQuery] = useState('')
  const localZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch {
      return undefined
    }
  }, [])
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const readings = useMemo(() => readWorldClock(now, localZone, query), [localZone, now, query])
  const grouped = useMemo(() => worldClockRegions().map((group) => ({
    region: group.region,
    cities: readings.filter((reading) => reading.city.region === group.region),
  })).filter((group) => group.cities.length > 0), [readings])
  if (!canvasRoot) {
    return null
  }
  return createPortal(
    <div className={styles.newsModalLayer} onClick={onClose}>
      <section className={styles.worldTimePanel} role="dialog" aria-modal="true" aria-labelledby="world-time-title" onClick={(event) => event.stopPropagation()}>
        <header className={styles.statusDetailHeader}>
          <h2 id="world-time-title" className={styles.newsModalTitle}>World time</h2>
          <button type="button" className={styles.newsModalClose} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <label className={styles.worldTimeSearch}>
          <span className={styles.srOnly}>Find a city or time zone</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="City or time zone" />
        </label>
        <div className={styles.worldTimeBody}>
          {grouped.length === 0 ? <p className={styles.newsModalBodyText}>No city matches that search.</p> : null}
          {grouped.map((group) => (
            <section key={group.region}>
              <h3 className={styles.statusDetailSub}>{group.region}</h3>
              <ul className={styles.worldTimeList}>
                {group.cities.map((reading) => <ClockRow key={reading.city.timeZone} reading={reading} />)}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </div>,
    canvasRoot,
  )
}

function ClockRow({ reading }: { reading: WorldClockReading }) {
  return (
    <li className={styles.worldClock} data-local={reading.local ? 'true' : 'false'} data-phase={reading.phase}>
      <span className={styles.worldClockCity}>
        {reading.city.city}
        {reading.local ? <em>Local</em> : null}
      </span>
      <span className={styles.worldClockTime}>{reading.time}</span>
      <span>{reading.date}</span>
      <span>{reading.offset}</span>
      <span className={styles.worldClockPhase}>{reading.phase === 'day' ? 'Day' : 'Night'}</span>
    </li>
  )
}
