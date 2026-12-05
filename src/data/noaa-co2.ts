import { type PlanetaryObservation } from '../domain/planetary-indicators'

const co2SeriesPath = '/noaa-co2-feed/webdata/ccgg/trends/co2/co2_ann_mean_mlo.txt'

export async function fetchNoaaCo2Series(fetchImpl: typeof fetch = fetch): Promise<{
  source: 'NOAA GML'
  sourceUrl: string
  points: PlanetaryObservation[]
}> {
  const response = await fetchImpl(co2SeriesPath)
  if (!response.ok) {
    throw new Error(`NOAA CO₂ series responded ${response.status}.`)
  }
  const text = await response.text()
  const points = parseMaunaLoaAnnualMean(text)
  if (points.length === 0) {
    throw new Error('NOAA CO₂ series contained no annual mean values.')
  }
  return {
    source: 'NOAA GML',
    sourceUrl: 'https://gml.noaa.gov/ccgg/trends/',
    points,
  }
}

export function parseMaunaLoaAnnualMean(text: string): PlanetaryObservation[] {
  const points: PlanetaryObservation[] = []
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }
    const parts = trimmed.split(/\s+/)
    if (parts.length < 2) {
      continue
    }
    const year = Number(parts[0])
    const value = Number(parts[1])
    if (!Number.isInteger(year) || !Number.isFinite(value)) {
      continue
    }
    points.push({ year, value })
  }
  return points.sort((left, right) => left.year - right.year)
}