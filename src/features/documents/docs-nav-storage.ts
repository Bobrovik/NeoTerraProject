export const docsNavStorageKey = 'future-city.docs-nav.v1'

export function readExpandedCategories(store: Pick<Storage, 'getItem'>): string[] | undefined {
  let raw: string | null
  try {
    raw = store.getItem(docsNavStorageKey)
  } catch {
    return undefined
  }
  if (raw === null) {
    return undefined
  }
  try {
    const parsed = JSON.parse(raw) as { version?: unknown; expanded?: unknown }
    if (parsed.version !== 1 || !Array.isArray(parsed.expanded)) {
      return undefined
    }
    const expanded = parsed.expanded.filter((item): item is string => typeof item === 'string')
    return expanded
  } catch {
    return undefined
  }
}

export function writeExpandedCategories(store: Pick<Storage, 'setItem'>, expanded: readonly string[]): void {
  store.setItem(docsNavStorageKey, JSON.stringify({ version: 1, expanded }))
}
