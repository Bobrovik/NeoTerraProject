import {
  metricFromSeries,
  planetaryIndicatorDefs,
  staticUnknownMetric,
  type PlanetaryMetric,
  type PlanetaryStatusSnapshot,
  type WorldBankWorldSeries,
} from '../domain/planetary-indicators'
import { fetchNoaaCo2Series } from './noaa-co2'
import { fetchWorldBankWorld } from './world-bank-world'

const worldBankDefs = planetaryIndicatorDefs.filter((def) => def.worldBankCode)

export async function fetchPlanetaryStatus(fetchImpl: typeof fetch = fetch): Promise<PlanetaryStatusSnapshot> {
  const retrievedAt = new Date().toISOString()
  const seriesByCode = await loadWorldBankSeries(fetchImpl)
  const metrics: PlanetaryMetric[] = []

  for (const def of planetaryIndicatorDefs) {
    if (!def.worldBankCode) {
      if (def.id === 'atmospheric-co2') {
        metrics.push(await loadCo2Metric(fetchImpl, retrievedAt))
        continue
      }
      metrics.push(staticUnknownMetric(def))
      continue
    }
    const series = seriesByCode.get(def.worldBankCode)
    metrics.push(metricFromSeries(def, series, retrievedAt))
  }

  const sourceUpdated = [...seriesByCode.values()].map((series) => series.sourceUpdated).sort().at(-1)

  return {
    metrics,
    retrievedAt,
    ...(sourceUpdated ? { sourceUpdated } : {}),
  }
}

async function loadWorldBankSeries(fetchImpl: typeof fetch) {
  const entries = await Promise.all(
    worldBankDefs.map(async (def) => {
      const code = def.worldBankCode
      if (!code) {
        return null
      }
      try {
        const series = await fetchWorldBankWorld(code, fetchImpl, def.historyPoints ?? 8)
        return [code, series] as const
      } catch {
        return [code, undefined] as const
      }
    }),
  )
  const map = new Map<string, WorldBankWorldSeries>()
  for (const entry of entries) {
    if (!entry) {
      continue
    }
    const [code, series] = entry
    if (series) {
      map.set(code, series)
    }
  }
  return map
}

async function loadCo2Metric(fetchImpl: typeof fetch, retrievedAt: string): Promise<PlanetaryMetric> {
  const def = planetaryIndicatorDefs.find((entry) => entry.id === 'atmospheric-co2')
  if (!def) {
    throw new Error('Atmospheric CO₂ indicator is not configured.')
  }
  try {
    const series = await fetchNoaaCo2Series(fetchImpl)
    const latest = series.points.at(-1)
    return {
      id: def.id,
      group: def.group,
      label: def.label,
      value: latest?.value ?? null,
      unit: def.unit,
      observationYear: latest?.year ?? null,
      source: series.source,
      sourceUrl: series.sourceUrl,
      retrievedAt,
      history: series.points.slice(-12),
      critical: false,
      unknown: latest === undefined,
    }
  } catch {
    return staticUnknownMetric(def)
  }
}