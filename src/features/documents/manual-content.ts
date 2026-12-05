import { manualCategories } from './manual-nav'
import { extractHeadings, plainManualText, type ManualHeading } from './manual-text'

const rawModules = import.meta.glob('../../../docs/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const assetModules = import.meta.glob('../../../docs/**/*.{png,svg,jpg,jpeg,webp}', {
  query: '?url',
  import: 'default',
  eager: true,
})

function docsPath(key: string): string {
  const normalized = key.replaceAll('\\', '/')
  const marker = '/docs/'
  const at = normalized.lastIndexOf(marker)
  return at >= 0 ? normalized.slice(at + marker.length) : normalized
}

const sources = new Map<string, string>()
for (const [key, value] of Object.entries(rawModules)) {
  if (typeof value === 'string') {
    sources.set(docsPath(key), value)
  }
}

const assets = new Map<string, string>()
for (const [key, value] of Object.entries(assetModules)) {
  if (typeof value === 'string') {
    assets.set(docsPath(key), value)
  }
}

export type LoadedManualPage = {
  path: string
  title: string
  categoryId: string
  category: string
  markdown: string
  headings: ManualHeading[]
  plain: string
}

export function loadManualPage(path: string): LoadedManualPage | undefined {
  const markdown = sources.get(path)
  if (markdown === undefined) {
    return undefined
  }
  for (const category of manualCategories) {
    const page = category.pages.find((item) => item.path === path)
    if (!page) {
      continue
    }
    return {
      path,
      title: page.title,
      categoryId: category.id,
      category: category.title,
      markdown,
      headings: extractHeadings(markdown),
      plain: plainManualText(markdown),
    }
  }
  return undefined
}

export function loadManualCorpus(): LoadedManualPage[] {
  return manualCategories.flatMap((category) =>
    category.pages.flatMap((page) => {
      const loaded = loadManualPage(page.path)
      return loaded ? [loaded] : []
    }),
  )
}

export function manualAssetUrl(assetPath: string): string | undefined {
  return assets.get(assetPath)
}
