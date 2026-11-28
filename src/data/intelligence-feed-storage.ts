import type { IntelligenceItem } from '../domain/intelligence-feed'

const storageKey = 'future-city.intelligence-feed.v1'

export type IntelligenceFeedFile = {
  version: 1
  retrievedAt: string
  items: IntelligenceItem[]
  sources: Record<string, { retrievedAt: string; ok: boolean; error?: string }>
}

export function readIntelligenceFeed(): IntelligenceFeedFile | undefined {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) {
      return undefined
    }
    const parsed = JSON.parse(raw) as IntelligenceFeedFile
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.items) || typeof parsed.retrievedAt !== 'string') {
      return undefined
    }
    return parsed
  } catch {
    return undefined
  }
}

export function writeIntelligenceFeed(file: IntelligenceFeedFile): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(file))
  } catch {
    // Session results remain if storage is full.
  }
}