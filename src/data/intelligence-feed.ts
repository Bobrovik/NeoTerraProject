import {
  dedupeIntelligenceItems,
  mergeIntelligenceItems,
  parseIntelligenceFeed,
  parseWorldBankNews,
  sortIntelligenceItems,
  type IntelligenceItem,
} from '../domain/intelligence-feed'
import { intelligenceSourceById, intelligenceSources } from '../domain/intelligence-sources'
import type { IntelligenceFeedFile } from './intelligence-feed-storage'

export type IntelligenceSourceResult = {
  sourceId: string
  ok: boolean
  error?: string
  items: IntelligenceItem[]
}

export async function fetchIntelligenceSources(fetchImpl: typeof fetch = fetch): Promise<{
  items: IntelligenceItem[]
  sources: IntelligenceFeedFile['sources']
}> {
  const results = await Promise.all(intelligenceSources.map((source) => loadSource(source.id, source.name, fetchImpl)))
  const merged = sortIntelligenceItems(dedupeIntelligenceItems(results.flatMap((result) => result.items)))
  const sources: IntelligenceFeedFile['sources'] = {}
  const retrievedAt = new Date().toISOString()
  for (const result of results) {
    sources[result.sourceId] = {
      retrievedAt,
      ok: result.ok,
      ...(result.error ? { error: result.error } : {}),
    }
  }
  return { items: merged, sources }
}

async function loadSource(sourceId: string, sourceName: string, fetchImpl: typeof fetch): Promise<IntelligenceSourceResult> {
  const source = intelligenceSourceById(sourceId)
  const kind = source?.kind ?? 'rss'
  try {
    const response = await fetchImpl(`/intelligence-feed/${sourceId}`)
    if (!response.ok) {
      return { sourceId, ok: false, error: `HTTP ${response.status}`, items: [] }
    }
    const parsed =
      kind === 'json'
        ? parseWorldBankNews((await response.json()) as Parameters<typeof parseWorldBankNews>[0])
        : parseIntelligenceFeed(await response.text())
    if (parsed.length === 0) {
      return { sourceId, ok: false, error: 'No items in feed', items: [] }
    }
    return { sourceId, ok: true, items: mergeIntelligenceItems(sourceId, sourceName, parsed) }
  } catch (error) {
    return { sourceId, ok: false, error: error instanceof Error ? error.message : String(error), items: [] }
  }
}