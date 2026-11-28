export type IntelligenceSourceKind = 'rss' | 'json'

export type IntelligenceSource = {
  id: string
  name: string
  kind: IntelligenceSourceKind
  feedUrl: string
}

/** Official feeds forwarded only through the dev/preview intelligence proxy. */
export const intelligenceSources: IntelligenceSource[] = [
  {
    id: 'nasa-earth-observatory',
    name: 'NASA Earth Observatory',
    kind: 'rss',
    feedUrl: 'https://earthobservatory.nasa.gov/feeds/earth-observatory.rss',
  },
  {
    id: 'nasa-news',
    name: 'NASA',
    kind: 'rss',
    feedUrl: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
  },
  { id: 'who', name: 'WHO', kind: 'rss', feedUrl: 'https://www.who.int/rss-feeds/news-english.xml' },
  {
    id: 'un-news',
    name: 'UN News',
    kind: 'rss',
    feedUrl: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
  },
  {
    id: 'our-world-in-data',
    name: 'Our World in Data',
    kind: 'rss',
    feedUrl: 'https://ourworldindata.org/atom.xml',
  },
  {
    id: 'world-bank',
    name: 'World Bank',
    kind: 'json',
    feedUrl: 'https://search.worldbank.org/api/v2/news?format=json&rows=18&lang_exact=English',
  },
]

export function intelligenceSourceById(id: string): IntelligenceSource | undefined {
  return intelligenceSources.find((source) => source.id === id)
}