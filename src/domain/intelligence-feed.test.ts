import { describe, expect, it } from 'vitest'
import { classifyIntelligenceCategory, dedupeIntelligenceItems, mergeIntelligenceItems, parseIntelligenceFeed } from './intelligence-feed'

const sampleRss = `<?xml version="1.0"?>
<rss><channel>
<item>
<title>Solar array expands clean power</title>
<link>https://example.org/a</link>
<description>Utility-scale solar and grid storage.</description>
<pubDate>Mon, 10 Nov 2025 12:00:00 GMT</pubDate>
</item>
<item>
<title>Regional conflict displaces civilians</title>
<link>https://example.org/b</link>
<description>Armed clashes continue near the border.</description>
<pubDate>Sun, 09 Nov 2025 09:30:00 GMT</pubDate>
</item>
</channel></rss>`

describe('intelligence-feed', () => {
  it('parses RSS items and classifies categories', () => {
    const parsed = parseIntelligenceFeed(sampleRss)
    expect(parsed).toHaveLength(2)
    const items = mergeIntelligenceItems('nasa-earth-observatory', 'NASA Earth Observatory', parsed)
    expect(items[0]?.category).toBe('ENERGY')
    expect(items[1]?.category).toBe('CONFLICTS')
    expect(items[1]?.critical).toBe(true)
  })

  it('dedupes by link', () => {
    const items = dedupeIntelligenceItems([
      mergeIntelligenceItems('a', 'A', [{ title: 'One', summary: '', link: 'https://x/1', publishedAt: null, imageUrl: null }])[0],
      mergeIntelligenceItems('b', 'B', [{ title: 'One again', summary: '', link: 'https://x/1', publishedAt: null, imageUrl: null }])[0],
    ])
    expect(items).toHaveLength(1)
  })

  it('classifies water and food as resources', () => {
    expect(classifyIntelligenceCategory('Drought threatens food production', 'Agriculture and water supplies are stressed.')).toBe('RESOURCES')
  })
})