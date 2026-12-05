import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import type { MapCountry } from '../../3d/borders'
import { countries } from '../../3d/borders'
import { conflictPrecisionColor, type ConflictEvent, type ConflictFeed } from '../../domain/conflict-events'
import { populationCountryShades } from '../../domain/country-shade'
import { matchingCountryRecord, type PopulationRecord } from '../../domain/planet-feed'
import {
  formatPlanetaryValue,
  groupLabels,
  planetaryIndicatorDefs,
  type PlanetaryGroupId,
  type PlanetaryMetric,
} from '../../domain/planetary-indicators'
import { conflictOverview } from '../../domain/planet-status'
import { precisionLabels, StatusMap } from './StatusMap'
import styles from './PlanetPage.module.css'

const countFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })

export function StatusDetail({
  group,
  rows,
  conflictFeed,
  populationRecords,
  retrievedAt,
  canvasRoot,
  onClose,
}: {
  group: PlanetaryGroupId
  rows: PlanetaryMetric[]
  conflictFeed: ConflictFeed | undefined
  populationRecords: readonly PopulationRecord[]
  retrievedAt?: string
  canvasRoot: HTMLElement | null
  onClose: () => void
}) {
  const [country, setCountry] = useState<MapCountry | null>(null)
  const [event, setEvent] = useState<ConflictEvent | null>(null)
  const conflictView = useMemo(() => conflictOverview(conflictFeed?.events ?? []), [conflictFeed])
  const populationShade = useMemo(() => populationCountryShades(populationRecords, countries), [populationRecords])
  const selectedRecord = country
    ? matchingCountryRecord(populationRecords, { iso: country.iso, name: country.name }, countries.filter((item) => item.iso === country.iso).length)
    : undefined

  useEffect(() => {
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!canvasRoot) {
    return null
  }

  const mapMode = group === 'population' ? 'population' : group === 'conflicts' ? 'conflicts' : null

  return createPortal(
    <div className={styles.newsModalLayer} onClick={onClose}>
      <article className={styles.statusDetail} role="dialog" aria-modal="true" aria-labelledby="status-detail-title" onClick={(click) => click.stopPropagation()}>
        <header className={styles.statusDetailHeader}>
          <h2 id="status-detail-title" className={styles.newsModalTitle}>{groupLabels[group]}</h2>
          <button type="button" className={styles.newsModalClose} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <p className={styles.meta}>{retrievedAt ? `Retrieved ${formatStamp(retrievedAt)}` : 'Awaiting retrieval'}</p>
        <div className={styles.statusDetailBody}>
          <ul className={styles.statusDetailMetrics}>
            {rows.map((metric) => (
              <MetricBlock key={metric.id} metric={metric} />
            ))}
          </ul>
          {group === 'conflicts' && conflictView.regions.length > 0 ? (
            <div>
              <h3 className={styles.statusDetailSub}>Recorded events by region</h3>
              <ul className={styles.statusDetailList}>
                {conflictView.regions.map((region) => (
                  <li key={region.name}>
                    {region.name}: {region.count}
                  </li>
                ))}
              </ul>
              {conflictView.periodStart && conflictView.periodEnd ? (
                <p className={styles.meta}>
                  Event dates {conflictView.periodStart} – {conflictView.periodEnd}
                </p>
              ) : null}
            </div>
          ) : null}
          {mapMode ? (
            <StatusMap
              mode={mapMode}
              shades={populationShade.shades}
              events={conflictFeed?.events ?? []}
              onSelectCountry={setCountry}
              onSelectEvent={setEvent}
            />
          ) : null}
          {mapMode === 'population' ? (
            <p className={styles.meta}>
              {populationShade.basis === 'density'
                ? `Color is national density, ${populationShade.lowLabel} to ${populationShade.highLabel}, ${populationShade.yearLabel}. Gray has no density figure.`
                : populationShade.basis === 'total'
                  ? `Color is the national population total, ${populationShade.lowLabel} to ${populationShade.highLabel}, ${populationShade.yearLabel}. It is not a count of people inside the shape.`
                  : 'Country population figures are not available yet.'}
            </p>
          ) : null}
          {mapMode === 'conflicts' ? (
            <ul className={styles.statusDetailLegend}>
              {(Object.keys(precisionLabels) as Array<keyof typeof precisionLabels>).map((precision) => (
                <li key={precision}>
                  <i style={{ background: conflictPrecisionColor[precision] }} />
                  {precisionLabels[precision]}
                </li>
              ))}
            </ul>
          ) : null}
          {country ? <CountryNote country={country} record={selectedRecord} /> : null}
          {event ? <EventNote event={event} /> : null}
        </div>
      </article>
    </div>,
    canvasRoot,
  )
}

function MetricBlock({ metric }: { metric: PlanetaryMetric }) {
  const def = planetaryIndicatorDefs.find((entry) => entry.id === metric.id)
  const value = metric.unknown || metric.value === null ? 'UNKNOWN' : formatPlanetaryValue(metric.value, def?.format)
  const change = comparableChange(metric.history)
  return (
    <li>
      <div className={styles.statusMetricMain}>
        <span className={styles.statusDetailLabel}>{metric.label}</span>
        <span className={styles.statusDetailValue} data-critical={metric.critical ? 'true' : 'false'}>{value}</span>
      </div>
      <p className={styles.newsModalBodyText}>
        {metric.unknown
          ? 'No observation was returned for this indicator.'
          : `${metric.unit || 'Published value'}. Observation year ${metric.observationYear ?? '—'}.`}
        {metric.sourceUpdated ? ` Source file ${metric.sourceUpdated}.` : ''}
        {` ${metric.source}.`}
      </p>
      {change ? <p className={styles.meta}>{change}</p> : null}
      {metric.history.length > 1 ? <HistorySpark points={metric.history} critical={metric.critical} /> : null}
      {def?.sourceUrl ? (
        <a className={styles.intelligenceSourceLink} href={def.sourceUrl} target="_blank" rel="noreferrer">
          Source
        </a>
      ) : null}
    </li>
  )
}

function CountryNote({ country, record }: { country: MapCountry; record: PopulationRecord | undefined }) {
  return (
    <div>
      <h3 className={styles.statusDetailSub}>{country.name}</h3>
      {record ? (
        <p className={styles.newsModalBodyText}>
          {countFormat.format(record.population)} people in {record.year} ({record.kind}).
          {record.densityPerKm2 !== undefined ? ` Density ${countFormat.format(record.densityPerKm2)} per km²${record.densityYear ? ` (${record.densityYear})` : ''}.` : ''}
          {record.growthPercent !== undefined ? ` Growth ${countFormat.format(record.growthPercent)}%${record.growthYear ? ` (${record.growthYear})` : ''}.` : ''}
        </p>
      ) : (
        <p className={styles.newsModalBodyText}>No World Bank population row is matched to this shape.</p>
      )}
    </div>
  )
}

function EventNote({ event }: { event: ConflictEvent }) {
  return (
    <div>
      <h3 className={styles.statusDetailSub}>{event.name}</h3>
      <p className={styles.newsModalBodyText}>
        {event.country || 'Country not recorded'}. {event.violence}. Precision {precisionLabels[event.precision]}.
        {event.deathsBest !== undefined ? ` Best death estimate ${countFormat.format(event.deathsBest)}.` : ' No death estimate on this row.'}
        {` ${event.dateStart} – ${event.dateEnd}.`}
      </p>
    </div>
  )
}

function comparableChange(history: { year: number; value: number }[]): string | null {
  if (history.length < 2) {
    return null
  }
  const latest = history[history.length - 1]
  const previous = history[history.length - 2]
  if (!latest || !previous || latest.year === previous.year || previous.value === 0) {
    return null
  }
  const percent = ((latest.value - previous.value) / Math.abs(previous.value)) * 100
  return `${percent >= 0 ? '+' : ''}${percent.toFixed(1)}% from ${previous.year} to ${latest.year}`
}

function HistorySpark({ points, critical }: { points: { year: number; value: number }[]; critical: boolean }) {
  const width = 220
  const height = 36
  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const polyline = points
    .map((point, index) => {
      const x = (index / Math.max(1, points.length - 1)) * width
      const y = 2 + (1 - (point.value - min) / range) * (height - 4)
      return `${x},${y}`
    })
    .join(' ')
  return (
    <svg className={styles.statusSpark} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-critical={critical ? 'true' : 'false'}>
      <polyline points={polyline} />
    </svg>
  )
}

function formatStamp(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) {
    return iso
  }
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
