import type { ConflictEvent } from './conflict-events'
import type { ForestRecord, FreshwaterRecord, PopulationRecord } from './planet-feed'

/** National rows are not a world aggregate. The panel must not sum them into a planet total. */
export function populationOverview(records: readonly PopulationRecord[], countryIsos: ReadonlySet<string>): {
  countries: number
  withDensity: number
  yearLabel: string
} {
  const rows = geographicRows(records, countryIsos)
  const years = rows.map((record) => record.year).filter((year) => Number.isInteger(year))
  const densityYears = rows.flatMap((record) => (record.densityYear !== undefined ? [record.densityYear] : []))
  return {
    countries: rows.length,
    withDensity: rows.filter((record) => record.densityPerKm2 !== undefined && Number.isFinite(record.densityPerKm2)).length,
    yearLabel: yearLabel(densityYears.length > 0 ? densityYears : years),
  }
}

/** Sum of national forest-area figures that are present. Missing countries and regional aggregates stay out of the sum. */
export function recordedForestArea(records: readonly ForestRecord[], countryIsos: ReadonlySet<string>): { areaKm2: number; countries: number; yearLabel: string } | null {
  const areas = geographicRows(records, countryIsos).flatMap((record) => {
    const area = record.areaKm2
    return area && Number.isFinite(area.value) && area.value >= 0 ? [area] : []
  })
  if (areas.length === 0) {
    return null
  }
  return {
    areaKm2: areas.reduce((sum, area) => sum + area.value, 0),
    countries: areas.length,
    yearLabel: yearLabel(areas.map((area) => area.year)),
  }
}

/** Per-person freshwater figures are not a volume and are not added together. */
export function freshwaterCoverage(records: readonly FreshwaterRecord[], countryIsos: ReadonlySet<string>): { countries: number; yearLabel: string } | null {
  const usable = geographicRows(records, countryIsos).filter((record) => Number.isFinite(record.cubicMetersPerPerson))
  if (usable.length === 0) {
    return null
  }
  return { countries: usable.length, yearLabel: yearLabel(usable.map((record) => record.year)) }
}

export function conflictOverview(events: readonly ConflictEvent[]): {
  count: number
  periodStart?: string
  periodEnd?: string
  regions: { name: string; count: number }[]
} {
  const starts = events.flatMap((event) => {
    const day = dayOf(event.dateStart)
    return day ? [day] : []
  })
  const ends = events.flatMap((event) => {
    const day = dayOf(event.dateEnd)
    return day ? [day] : []
  })
  const counts = new Map<string, number>()
  for (const event of events) {
    const name = event.region.trim()
    if (!name) {
      continue
    }
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const regions = [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
    .slice(0, 5)
  return {
    count: events.length,
    ...(starts.length > 0 ? { periodStart: [...starts].sort()[0] } : {}),
    ...(ends.length > 0 ? { periodEnd: [...ends].sort().at(-1) } : {}),
    regions,
  }
}

export const pollutionTopics = ['Air pollution', 'Water pollution', 'Soil contamination', 'Toxic emissions'] as const

function yearLabel(years: readonly number[]): string {
  if (years.length === 0) {
    return ''
  }
  const low = Math.min(...years)
  const high = Math.max(...years)
  return low === high ? String(low) : `${low}–${high}`
}

function dayOf(value: string): string | undefined {
  return /^(\d{4}-\d{2}-\d{2})/.exec(value)?.[1]
}

function geographicRows<T extends { iso2: string }>(records: readonly T[], countryIsos: ReadonlySet<string>): T[] {
  const seen = new Set<string>()
  return records.filter((record) => {
    if (!countryIsos.has(record.iso2) || seen.has(record.iso2)) {
      return false
    }
    seen.add(record.iso2)
    return true
  })
}
