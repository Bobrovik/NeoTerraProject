export type IntelligenceCategory =
  | 'ENERGY'
  | 'RESOURCES'
  | 'ENVIRONMENT'
  | 'HUMANITY'
  | 'CONFLICTS'
  | 'SCIENCE'
  | 'FUTURE CITIES'

export const intelligenceCategories: IntelligenceCategory[] = [
  'ENERGY',
  'RESOURCES',
  'ENVIRONMENT',
  'HUMANITY',
  'CONFLICTS',
  'SCIENCE',
  'FUTURE CITIES',
]

export type IntelligenceItem = {
  id: string
  title: string
  summary: string
  link: string
  sourceId: string
  sourceName: string
  publishedAt: string | null
  imageUrl: string | null
  category: IntelligenceCategory
  critical: boolean
}

export type ParsedFeedItem = {
  title: string
  summary: string
  link: string
  publishedAt: string | null
  imageUrl: string | null
}

export const intelligencePollMs = 60_000
export const intelligenceCacheMaxAgeMs = 24 * 60 * 60 * 1000

type WorldBankNewsDocument = {
  url?: string
  title?: { 'cdata!'?: string }
  descr?: { 'cdata!'?: string }
  content?: { 'cdata!'?: string }
  lnchdt?: string
}

type WorldBankNewsResponse = {
  documents?: Record<string, WorldBankNewsDocument>
}

export function parseWorldBankNews(payload: WorldBankNewsResponse): ParsedFeedItem[] {
  const documents = payload.documents
  if (!documents) {
    return []
  }
  const items: ParsedFeedItem[] = []
  for (const doc of Object.values(documents)) {
    const title = doc.title?.['cdata!']?.trim() ?? ''
    const link = doc.url?.trim() ?? ''
    if (!title || !link) {
      continue
    }
    items.push({
      title,
      summary: cleanText(doc.descr?.['cdata!'] ?? doc.content?.['cdata!'] ?? ''),
      link,
      publishedAt: doc.lnchdt ? parseDate(doc.lnchdt) : null,
      imageUrl: null,
    })
  }
  return items
}

export function parseIntelligenceFeed(xml: string): ParsedFeedItem[] {
  const normalized = xml.replace(/^\uFEFF/, '').trim()
  if (!normalized) {
    return []
  }
  if (/<rss[\s>]/i.test(normalized) || /<item[\s>]/i.test(normalized)) {
    return parseRssItems(normalized)
  }
  return parseAtomEntries(normalized)
}

function parseRssItems(xml: string): ParsedFeedItem[] {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? []
  return blocks.map((block) => ({
    title: pickTag(block, 'title'),
    summary: cleanText(pickTag(block, 'description') || pickTag(block, 'content:encoded')),
    link: pickLink(block),
    publishedAt: parseDate(pickTag(block, 'pubDate') || pickTag(block, 'dc:date')),
    imageUrl: pickImage(block),
  })).filter((item) => item.title && item.link)
}

function parseAtomEntries(xml: string): ParsedFeedItem[] {
  const blocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []
  return blocks.map((block) => ({
    title: pickTag(block, 'title'),
    summary: cleanText(pickTag(block, 'summary') || pickTag(block, 'content')),
    link: pickAtomLink(block),
    publishedAt: parseDate(pickTag(block, 'published') || pickTag(block, 'updated')),
    imageUrl: pickImage(block),
  })).filter((item) => item.title && item.link)
}

function pickTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  if (!match) {
    return ''
  }
  return stripTags(decodeEntities(match[1].trim()))
}

function pickLink(block: string): string {
  const direct = pickTag(block, 'link')
  if (direct.startsWith('http')) {
    return direct
  }
  const href = block.match(/<link\b[^>]*href=["']([^"']+)["']/i)
  return href ? href[1].trim() : direct
}

function pickAtomLink(block: string): string {
  const alt = block.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i)
  if (alt) {
    return alt[1].trim()
  }
  return pickLink(block)
}

function pickImage(block: string): string | null {
  const candidates: { url: string; width: number }[] = []
  for (const match of block.matchAll(/<(?:media:content|media:thumbnail|enclosure)\b([^>]*)\/?>/gi)) {
    const attrs = match[1] ?? ''
    const url = attrs.match(/\burl=["']([^"']+)["']/i)?.[1]
    if (!url || !/^https?:/i.test(url)) {
      continue
    }
    const type = attrs.match(/\btype=["']([^"']+)["']/i)?.[1] ?? ''
    const tag = match[0]
    if (!/image|jpg|jpeg|png|webp|gif/i.test(`${type} ${url}`) && !/media:/i.test(tag)) {
      continue
    }
    const declared = Number(attrs.match(/\bwidth=["'](\d+)["']/i)?.[1])
    const width = Number.isFinite(declared) && declared > 0 ? declared : /thumbnail/i.test(tag) ? 1 : 2
    candidates.push({ url, width })
  }
  candidates.sort((left, right) => right.width - left.width)
  return candidates[0]?.url ?? null
}

function parseDate(value: string): string | null {
  if (!value) {
    return null
  }
  const stamp = Date.parse(value)
  return Number.isFinite(stamp) ? new Date(stamp).toISOString() : null
}

function stripTags(value: string): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function cleanText(value: string): string {
  return decodeEntities(stripTags(value)).slice(0, 8_000)
}

export function classifyIntelligenceCategory(title: string, summary: string): IntelligenceCategory {
  const text = `${title} ${summary}`.toLowerCase()
  if (/\b(war|conflict|attack|ceasefire|military|hostilities|displacement|refugee|unhcr)\b/.test(text)) {
    return 'CONFLICTS'
  }
  if (/\b(city|urban|infrastructure|transit|housing|municipal|metropolitan)\b/.test(text)) {
    return 'FUTURE CITIES'
  }
  if (/\b(solar|wind|nuclear|grid|battery|hydrogen|fusion|renewable|energy)\b/.test(text)) {
    return 'ENERGY'
  }
  if (/\b(mineral|water|food|agriculture|fishery|forest|timber|supply|resource)\b/.test(text)) {
    return 'RESOURCES'
  }
  if (/\b(climate|emission|pollution|ocean|wildfire|drought|flood|biodiversity|environment)\b/.test(text)) {
    return 'ENVIRONMENT'
  }
  if (/\b(health|disease|vaccine|pandemic|humanitarian|famine|hunger|poverty|population)\b/.test(text)) {
    return 'HUMANITY'
  }
  return 'SCIENCE'
}

export function isCriticalIntelligence(category: IntelligenceCategory, title: string, summary: string): boolean {
  if (category === 'CONFLICTS') {
    return true
  }
  const text = `${title} ${summary}`.toLowerCase()
  return /\b(famine|disaster|emergency|crisis|catastroph|outbreak|mass casualty)\b/.test(text)
}

export function intelligenceItemId(link: string): string {
  return link.trim().toLowerCase()
}

export function dedupeIntelligenceItems(items: IntelligenceItem[]): IntelligenceItem[] {
  const seen = new Set<string>()
  const result: IntelligenceItem[] = []
  for (const item of items) {
    const key = intelligenceItemId(item.link)
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    result.push(item)
  }
  return result
}

export function mergeIntelligenceItems(
  sourceId: string,
  sourceName: string,
  parsed: ParsedFeedItem[],
): IntelligenceItem[] {
  return parsed.map((entry) => {
    const category = classifyIntelligenceCategory(entry.title, entry.summary)
    return {
      id: intelligenceItemId(entry.link),
      title: entry.title,
      summary: entry.summary,
      link: entry.link,
      sourceId,
      sourceName,
      publishedAt: entry.publishedAt,
      imageUrl: entry.imageUrl,
      category,
      critical: isCriticalIntelligence(category, entry.title, entry.summary),
    }
  })
}

export function sortIntelligenceItems(items: IntelligenceItem[]): IntelligenceItem[] {
  return [...items].sort((left, right) => {
    const leftTime = left.publishedAt ? Date.parse(left.publishedAt) : 0
    const rightTime = right.publishedAt ? Date.parse(right.publishedAt) : 0
    return rightTime - leftTime
  })
}