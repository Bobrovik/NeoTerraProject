import { useMemo, useState } from 'react'
import type { ConflictFeed } from '../../domain/conflict-events'
import {
  conflictDeathsTotal,
  formatPlanetaryValue,
  groupLabels,
  groupPrimaryMetricId,
  planetaryIndicatorDefs,
  staticUnknownMetric,
  type PlanetaryGroupId,
  type PlanetaryMetric,
} from '../../domain/planetary-indicators'
import { conflictOverview } from '../../domain/planet-status'
import { StatusDetail } from './StatusDetail'
import type { PopulationRecord } from '../../domain/planet-feed'
import type { PlanetaryStatusFeed } from './usePlanetaryStatus'
import type { RemoteFeed } from './usePlanetFeeds'
import styles from './PlanetPage.module.css'

const countFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })
const groupOrder: PlanetaryGroupId[] = ['population', 'resources', 'energy', 'food', 'environment', 'conflicts', 'wellbeing']

export function PlanetStatus({
  conflicts,
  status,
  canvasRoot,
  populationRecords,
}: {
  conflicts: RemoteFeed<ConflictFeed>
  status: PlanetaryStatusFeed
  canvasRoot: HTMLElement | null
  populationRecords: readonly PopulationRecord[]
}) {
  const [detailGroup, setDetailGroup] = useState<PlanetaryGroupId | null>(null)
  const conflictFeed = 'data' in conflicts ? conflicts.data : undefined
  const conflictView = useMemo(() => conflictOverview(conflictFeed?.events ?? []), [conflictFeed])
  const snapshot = 'data' in status ? status.data : undefined
  const retrievedAt = 'retrievedAt' in status ? status.retrievedAt : snapshot?.retrievedAt

  const metrics = useMemo(() => {
    const base = snapshot?.metrics ?? planetaryIndicatorDefs.map((def) => staticUnknownMetric(def))
    return applyConflictMetrics(base, conflictFeed, conflictView, conflicts, retrievedAt)
  }, [conflictFeed, conflictView, conflicts, retrievedAt, snapshot?.metrics])

  const byGroup = useMemo(() => {
    const map = new Map<PlanetaryGroupId, PlanetaryMetric[]>()
    for (const group of groupOrder) {
      map.set(group, [])
    }
    for (const metric of metrics) {
      map.get(metric.group)?.push(metric)
    }
    return map
  }, [metrics])

  const statusCaption =
    status.status === 'loading' ? 'Loading…' : retrievedAt ? formatStamp(retrievedAt) : 'Awaiting'

  return (
    <div className={styles.hud} aria-label="Planet status">
      <header className={styles.statusHeaderCompact}>
        <h2>Planetary status</h2>
        <span className={styles.statusHeaderMeta}>{statusCaption}</span>
      </header>
      <div className={styles.statusGrid}>
        {groupOrder.map((group) => {
          const rows = byGroup.get(group) ?? []
          const primary = pickPrimaryMetric(group, rows, conflictView.count)
          const alert = group === 'conflicts' || rows.some((row) => row.critical)
          return (
            <button
              key={group}
              type="button"
              className={styles.statusCell}
              data-alert={alert ? 'true' : 'false'}
              data-critical={primary.critical ? 'true' : 'false'}
              onClick={() => setDetailGroup(group)}
              aria-label={`${groupLabels[group]} details`}
            >
              <span className={styles.statusCellLabel}>
                {group === 'conflicts' ? <i className={styles.lamp} data-alert="true" /> : <i className={styles.lamp} />}
                {shortGroupLabel(group)}
              </span>
              <span className={styles.statusCellValue} data-unknown={primary.unknown ? 'true' : 'false'} data-pulse={retrievedAt}>
                {primary.display}
              </span>
              {primary.spark && primary.spark.length > 1 ? <MetricSparklineMini points={primary.spark} critical={primary.critical} /> : null}
            </button>
          )
        })}
      </div>
      {detailGroup ? (
        <StatusDetail
          group={detailGroup}
          rows={byGroup.get(detailGroup) ?? []}
          conflictFeed={conflictFeed}
          populationRecords={populationRecords}
          retrievedAt={retrievedAt}
          canvasRoot={canvasRoot}
          onClose={() => setDetailGroup(null)}
        />
      ) : null}
    </div>
  )
}

function shortGroupLabel(group: PlanetaryGroupId): string {
  switch (group) {
    case 'wellbeing':
      return 'Wellbeing'
    case 'resources':
      return 'Resources'
    case 'environment':
      return 'Environment'
    default:
      return groupLabels[group]
  }
}

function pickPrimaryMetric(
  group: PlanetaryGroupId,
  rows: PlanetaryMetric[],
  conflictCount: number,
): { display: string; unknown: boolean; critical: boolean; spark?: { year: number; value: number }[] } {
  if (group === 'conflicts') {
    const deaths = rows.find((row) => row.id === 'conflict-deaths')
    const primary = rows.find((row) => row.id === 'conflict-events')
    const critical = conflictCount > 0 || (deaths?.critical ?? false)
    if (!primary || primary.unknown) {
      return { display: 'UNKNOWN', unknown: true, critical }
    }
    return {
      display: countFormat.format(conflictCount),
      unknown: false,
      critical,
    }
  }
  const primaryId = groupPrimaryMetricId[group]
  const metric = rows.find((row) => row.id === primaryId) ?? rows.find((row) => !row.unknown) ?? rows[0]
  if (!metric || metric.unknown || metric.value === null) {
    return { display: 'UNKNOWN', unknown: true, critical: false, spark: metric?.history }
  }
  const def = planetaryIndicatorDefs.find((entry) => entry.id === metric.id)
  return {
    display: formatPlanetaryValue(metric.value, def?.format),
    unknown: false,
    critical: metric.critical,
    spark: metric.history,
  }
}

function MetricSparklineMini({ points, critical }: { points: { year: number; value: number }[]; critical: boolean }) {
  const width = 72
  const height = 12
  const padding = 1
  const values = points.slice(-8).map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const slice = points.slice(-8)
  const polyline = slice
    .map((point, index) => {
      const x = padding + (index / Math.max(1, slice.length - 1)) * (width - padding * 2)
      const y = padding + (1 - (point.value - min) / range) * (height - padding * 2)
      return `${x},${y}`
    })
    .join(' ')
  return (
    <svg className={styles.statusSparkMini} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-critical={critical ? 'true' : 'false'}>
      <polyline points={polyline} />
    </svg>
  )
}

function applyConflictMetrics(
  metrics: PlanetaryMetric[],
  conflictFeed: ConflictFeed | undefined,
  conflictView: ReturnType<typeof conflictOverview>,
  conflicts: RemoteFeed<ConflictFeed>,
  retrievedAt?: string,
): PlanetaryMetric[] {
  return metrics.map((metric) => {
    if (metric.id === 'conflict-events') {
      if (!conflictFeed) {
        return { ...metric, value: null, unknown: true, observationYear: null, source: 'UCDP', sourceUrl: 'https://ucdp.uu.se/' }
      }
      const year = conflictView.periodEnd ? Number(conflictView.periodEnd.slice(0, 4)) : null
      return {
        ...metric,
        value: conflictView.count,
        unknown: false,
        observationYear: Number.isInteger(year) ? year : null,
        source: 'UCDP',
        retrievedAt: ('retrievedAt' in conflicts ? conflicts.retrievedAt : undefined) ?? retrievedAt,
        critical: conflictView.count > 0,
      }
    }
    if (metric.id === 'conflict-deaths') {
      const deaths = conflictFeed ? conflictDeathsTotal(conflictFeed.events) : null
      return {
        ...metric,
        value: deaths,
        unknown: deaths === null,
        observationYear: conflictView.periodEnd ? Number(conflictView.periodEnd.slice(0, 4)) : null,
        source: 'UCDP',
        retrievedAt: ('retrievedAt' in conflicts ? conflicts.retrievedAt : undefined) ?? retrievedAt,
        critical: deaths !== null && deaths > 0,
      }
    }
    return metric
  })
}

function formatStamp(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) {
    return iso
  }
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

