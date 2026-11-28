import { parseWorldBankWorld, planetaryHistoryPoints, type WorldBankWorldSeries } from '../domain/planetary-indicators'
import { worldBankRequestUrl } from './world-bank'

export async function fetchWorldBankWorld(
  indicator: string,
  fetchImpl: typeof fetch = fetch,
  mrv = planetaryHistoryPoints,
): Promise<WorldBankWorldSeries> {
  const url = worldBankRequestUrl(`country/WLD/indicator/${encodeURIComponent(indicator)}?format=json&mrnev=${mrv}&per_page=${mrv}`)
  const response = await fetchImpl(url)
  if (!response.ok) {
    throw new Error(`World Bank ${indicator} responded ${response.status}.`)
  }
  const payload = await response.json()
  const parsed = parseWorldBankWorld(payload, indicator)
  if ('error' in parsed) {
    throw new Error(parsed.error)
  }
  if (parsed.points.length === 0) {
    throw new Error(`World Bank ${indicator} returned no world observations.`)
  }
  return parsed
}