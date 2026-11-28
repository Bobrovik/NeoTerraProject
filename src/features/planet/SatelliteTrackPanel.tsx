import { formatSatelliteVelocity, satelliteById } from '../../domain/satellite-tracking'
import styles from './PlanetPage.module.css'

export function SatelliteTrackPanel({ satelliteId, onClose }: { satelliteId: string; onClose: () => void }) {
  const satellite = satelliteById(satelliteId)
  if (!satellite) {
    return null
  }
  return (
    <aside className={styles.satellitePanel} aria-label="Satellite tracking">
      <header>
        <h2>{satellite.id}</h2>
        <button type="button" onClick={onClose} aria-label="Close satellite tracking">
          ×
        </button>
      </header>
      <dl>
        <div>
          <dt>Orbit</dt>
          <dd>{satellite.orbitClass}</dd>
        </div>
        <div>
          <dt>Altitude</dt>
          <dd>{satellite.altitudeKm.toLocaleString('en')} km</dd>
        </div>
        <div>
          <dt>Velocity</dt>
          <dd>{formatSatelliteVelocity(satellite)}</dd>
        </div>
        <div>
          <dt>Inclination</dt>
          <dd>{satellite.inclinationDeg.toFixed(1)}°</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{satellite.status}</dd>
        </div>
      </dl>
      <p className={styles.caption}>Illustrative orbital model — not live tracking.</p>
    </aside>
  )
}