import { readFileSync, existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { allManualPaths } from './manual-nav'
import { expandAdmonitions, extractHeadings, guideHrefFrom, searchManual } from './manual-text'
import { readExpandedCategories } from './docs-nav-storage'

describe('manual navigation', () => {
  it('lists every page named in mkdocs.yml', () => {
    const yml = readFileSync('mkdocs.yml', 'utf8')
    const declared = [...yml.matchAll(/([A-Za-z0-9_./\u0400-\u04ff-]+\.md)/g)].map((match) => match[1])
    expect(new Set(allManualPaths())).toEqual(new Set(declared))
    for (const path of allManualPaths()) {
      expect(existsSync(`docs/${path}`), path).toBe(true)
    }
  })
})

describe('manual text', () => {
  it('turns an admonition into a blockquote the renderer can read', () => {
    const expanded = expandAdmonitions('!!! note "Documentation server"\n    The site is MkDocs.\n')
    expect(expanded).toContain('> **note.** Documentation server')
    expect(expanded).toContain('> The site is MkDocs.')
  })

  it('rewrites a relative manual link and keeps the hash', () => {
    expect(guideHrefFrom('getting-started/first-steps.md', '../workflows/explore-planet.md#open')).toBe(
      '/documents/guide/workflows/explore-planet#open',
    )
  })

  it('builds stable heading ids and skips fenced code', () => {
    const headings = extractHeadings('# Title\n\n```ts\n# not a heading\n```\n\n## Data flow\n')
    expect(headings.map((heading) => heading.id)).toEqual(['title', 'data-flow'])
  })

  it('searches titles, headings, and body text', () => {
    const hits = searchManual(
      [
        {
          path: 'core-systems/planet.md',
          title: 'Planet',
          category: 'Planet System',
          markdown: '# Planet\n\n## World time\n\nClocks use Intl.\n',
        },
      ],
      'intl',
    )
    expect(hits).toHaveLength(1)
    expect(hits[0]?.headingId).toBeUndefined()
    expect(hits[0]?.excerpt.toLowerCase()).toContain('intl')

    const headed = searchManual(
      [
        {
          path: 'core-systems/planet.md',
          title: 'Planet',
          category: 'Planet System',
          markdown: '# Planet\n\n## World time\n\nClocks.\n',
        },
      ],
      'world time',
    )
    expect(headed[0]?.headingId).toBe('world-time')
  })
})

describe('docs nav storage', () => {
  it('ignores a missing or corrupt preference', () => {
    expect(readExpandedCategories({ getItem: () => null })).toBeUndefined()
    expect(readExpandedCategories({ getItem: () => '{not json' })).toBeUndefined()
    expect(readExpandedCategories({ getItem: () => JSON.stringify({ version: 2, expanded: [] }) })).toBeUndefined()
  })
})
