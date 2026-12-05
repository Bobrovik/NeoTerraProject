export type ManualHeading = {
  level: number
  text: string
  id: string
}

export type ManualSearchHit = {
  path: string
  title: string
  category: string
  excerpt: string
  headingId?: string
}

const headingPattern = /^(#{1,4})\s+(.+?)\s*#*\s*$/

export function slugHeading(text: string): string {
  const plain = text
    .replace(/<[^>]+>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .trim()
    .toLowerCase()
  const slug = plain
    .replace(/[^a-z0-9\u0400-\u04ff]+/gi, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'section'
}

export function extractHeadings(markdown: string): ManualHeading[] {
  const used = new Map<string, number>()
  const headings: ManualHeading[] = []
  let fence = false
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) {
      fence = !fence
      continue
    }
    if (fence) {
      continue
    }
    const match = headingPattern.exec(line)
    if (!match) {
      continue
    }
    const text = match[2].replace(/\\/g, '').trim()
    const base = slugHeading(text)
    const seen = used.get(base) ?? 0
    used.set(base, seen + 1)
    headings.push({
      level: match[1].length,
      text,
      id: seen === 0 ? base : `${base}-${seen + 1}`,
    })
  }
  return headings
}

export function normalizeRelativePath(fromFile: string, relative: string): string {
  const hashAt = relative.indexOf('#')
  const file = hashAt >= 0 ? relative.slice(0, hashAt) : relative
  const directory = fromFile.includes('/') ? fromFile.slice(0, fromFile.lastIndexOf('/')) : ''
  const combined = directory ? `${directory}/${file}` : file
  const parts: string[] = []
  for (const part of combined.split('/')) {
    if (part === '' || part === '.') {
      continue
    }
    if (part === '..') {
      parts.pop()
      continue
    }
    parts.push(part)
  }
  return parts.join('/')
}

export function guideHrefFrom(fromFile: string, href: string): string | undefined {
  const hashAt = href.indexOf('#')
  const hash = hashAt >= 0 ? href.slice(hashAt) : ''
  const file = hashAt >= 0 ? href.slice(0, hashAt) : href
  if (file === '' || /^[a-z][a-z0-9+.-]*:/i.test(file) || file.startsWith('//')) {
    return undefined
  }
  if (!file.endsWith('.md')) {
    return undefined
  }
  const path = normalizeRelativePath(fromFile, file).replace(/\.md$/, '')
  const encoded = path.split('/').map((part) => encodeURIComponent(part)).join('/')
  return `/documents/guide/${encoded}${hash}`
}

export function expandAdmonitions(markdown: string): string {
  const lines = markdown.split('\n')
  const out: string[] = []
  let index = 0
  while (index < lines.length) {
    const match = /^!!! ([a-z]+)(?: "([^"]*)")?\s*$/i.exec(lines[index] ?? '')
    if (!match) {
      out.push(lines[index] ?? '')
      index += 1
      continue
    }
    const kind = match[1].toLowerCase()
    const title = match[2] ?? kind
    index += 1
    const body: string[] = []
    while (index < lines.length) {
      const line = lines[index] ?? ''
      if (line.startsWith('    ')) {
        body.push(line.slice(4))
        index += 1
        continue
      }
      if (line.trim() === '' && (lines[index + 1] ?? '').startsWith('    ')) {
        body.push('')
        index += 1
        continue
      }
      break
    }
    out.push(`> **${kind}.** ${title}`)
    out.push('>')
    for (const line of body) {
      out.push(line.length > 0 ? `> ${line}` : '>')
    }
    out.push('')
  }
  return out.join('\n')
}

export function plainManualText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*`|_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function searchManual(
  pages: readonly { path: string; title: string; category: string; markdown: string }[],
  rawQuery: string,
): ManualSearchHit[] {
  const query = rawQuery.trim().toLowerCase()
  if (query.length < 2) {
    return []
  }
  const hits: Array<ManualSearchHit & { score: number }> = []
  for (const page of pages) {
    const headings = extractHeadings(page.markdown)
    const titleAt = page.title.toLowerCase().indexOf(query)
    const heading = headings.find((item) => item.text.toLowerCase().includes(query))
    const plain = plainManualText(page.markdown)
    const bodyAt = plain.toLowerCase().indexOf(query)
    if (titleAt < 0 && !heading && bodyAt < 0) {
      continue
    }
    const score = titleAt >= 0 ? 3 : heading ? 2 : 1
    const excerpt = heading && titleAt < 0
      ? heading.text
      : excerptAround(plain, bodyAt >= 0 ? bodyAt : plain.toLowerCase().indexOf(query.slice(0, 12)))
    hits.push({
      path: page.path,
      title: page.title,
      category: page.category,
      excerpt,
      headingId: heading && titleAt < 0 ? heading.id : undefined,
      score,
    })
  }
  return hits
    .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title))
    .slice(0, 8)
    .map((hit) => ({
      path: hit.path,
      title: hit.title,
      category: hit.category,
      excerpt: hit.excerpt,
      headingId: hit.headingId,
    }))
}

function excerptAround(text: string, index: number): string {
  if (text.length === 0) {
    return ''
  }
  const at = index >= 0 ? index : 0
  const start = Math.max(0, at - 60)
  const end = Math.min(text.length, at + 90)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < text.length ? '…' : ''
  return `${prefix}${text.slice(start, end).trim()}${suffix}`
}
