import { aircraftCategoryLabel, type AircraftCategory, type AircraftState } from '../../domain/aircraft'
import type { AircraftFeed } from './useAircraft'
import styles from './PlanetPage.module.css'
import controls from '../../shared/ui/controls.module.css'

const categories: Array<AircraftCategory | 'all'> = ['all', 'light', 'small', 'large', 'heavy', 'rotorcraft', 'glider', 'other']

export function AirTrafficPanel({
  feed,
  showTrails,
  trailMinutes,
  category,
  selected,
  onShowTrails,
  onTrailMinutes,
  onCategory,
}: {
  feed: AircraftFeed
  showTrails: boolean
  trailMinutes: number
  category: AircraftCategory | 'all'
  selected: AircraftState | null
  onShowTrails: (value: boolean) => void
  onTrailMinutes: (minutes: number) => void
  onCategory: (category: AircraftCategory | 'all') => void
}) {
  return (
    <section className={styles.card}>
      <h3>Air traffic</h3>
      <p className={controls.muted}>{statusText(feed)}</p>
      <p className={controls.muted}>{feed.aircraft.length.toLocaleString('en')} aircraft with a reported position</p>
      {historyAccumulating(feed, trailMinutes) ? <p className={controls.muted}>Flight history is still accumulating from new snapshots.</p> : null}
      {feed.sourceTimeMs ? <p className={controls.muted}>OpenSky time {new Date(feed.sourceTimeMs).toISOString().slice(0, 19)}Z</p> : null}
      <label>
        <input type="checkbox" checked={showTrails} onChange={(event) => onShowTrails(event.target.checked)} />
        Flight trails
      </label>
      <label>
        Trail window
        <select value={trailMinutes} onChange={(event) => onTrailMinutes(Number(event.target.value))}>
          <option value={5}>5 minutes</option>
          <option value={15}>15 minutes</option>
          <option value={30}>30 minutes</option>
        </select>
      </label>
      <label>
        Category
        <select value={category} onChange={(event) => onCategory(event.target.value as AircraftCategory | 'all')}>
          {categories.map((item) => <option key={item} value={item}>{item === 'all' ? 'All reported categories' : aircraftCategoryLabel(item)}</option>)}
        </select>
      </label>
      <p className={controls.muted}>OpenSky state vectors do not identify military aircraft. A callsign is not treated as a military classification. Passenger and cargo flights are not separated unless the feed reports a category.</p>
      <p className={controls.muted}>
        Source <a href="https://opensky-network.org/" target="_blank" rel="noreferrer">OpenSky Network</a>. Anonymous global snapshots are limited to 400 credits a day, and one worldwide request costs 4 credits. ADS-B Exchange has no free worldwide feed. adsb.fi public queries are limited to a 250 nautical mile radius.
      </p>
      {selected ? <AircraftCard aircraft={selected} /> : null}
    </section>
  )
}

function AircraftCard({ aircraft }: { aircraft: AircraftState }) {
  return (
    <div>
      <h2>{aircraft.callsign ?? aircraft.id}</h2>
      <p>ICAO {aircraft.id}</p>
      <p>Altitude {aircraft.altitudeMeters === null ? '—' : `${Math.round(aircraft.altitudeMeters).toLocaleString('en')} m`}</p>
      <p>Ground speed {aircraft.groundSpeedMps === null ? '—' : `${Math.round(aircraft.groundSpeedMps).toLocaleString('en')} m/s`}</p>
      <p>Heading {aircraft.headingDegrees === null ? '—' : `${Math.round(aircraft.headingDegrees)}°`}</p>
      <p>Category {aircraftCategoryLabel(aircraft.category) ?? '—'}</p>
      <p>Registration country {aircraft.originCountry ?? '—'}</p>
      <p>{aircraft.onGround ? 'Surface position report' : 'Airborne report'}</p>
      <p className={controls.muted}>{aircraft.source}</p>
    </div>
  )
}

function historyAccumulating(feed: AircraftFeed, trailMinutes: number): boolean {
  if (feed.status !== 'updated' && feed.status !== 'limited') {
    return false
  }
  let longest = 0
  for (const aircraft of feed.aircraft) {
    const first = aircraft.fixes[0]?.timeMs
    const last = aircraft.fixes.at(-1)?.timeMs
    if (first !== undefined && last !== undefined) {
      longest = Math.max(longest, last - first)
    }
  }
  return longest < trailMinutes * 60_000 - 30_000
}

function statusText(feed: AircraftFeed): string {
  if (feed.status === 'loading') {
    return 'Requesting OpenSky'
  }
  if (feed.status === 'limited') {
    return feed.message ?? 'OpenSky rate limit reached'
  }
  if (feed.status === 'error') {
    return feed.message ?? 'OpenSky could not be read'
  }
  if (feed.status === 'updated') {
    return 'OpenSky snapshot received'
  }
  return 'Air traffic is off'
}
