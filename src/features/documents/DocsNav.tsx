import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useReadyCatalog } from '../../data/useCatalog'
import { readExpandedCategories, writeExpandedCategories } from './docs-nav-storage'
import { guideHref, manualCategories } from './manual-nav'
import { ManualSearch } from './ManualSearch'
import styles from './Docs.module.css'

export function DocsNav() {
  const location = useLocation()
  const { snapshot } = useReadyCatalog()
  const currentPath = guidePath(location.pathname)
  const currentCategory = manualCategories.find((category) => category.pages.some((page) => page.path === currentPath))?.id
  const noteId = location.pathname.startsWith('/documents/') && !location.pathname.startsWith('/documents/guide')
    ? decodeURIComponent(location.pathname.slice('/documents/'.length))
    : ''
  const [expanded, setExpanded] = useState<string[]>(() => readExpandedCategories(localStorage) ?? ['overview', 'getting-started', 'architecture'])
  const [notesOpen, setNotesOpen] = useState(noteId.startsWith('doc:'))

  useEffect(() => {
    if (!currentCategory) {
      return
    }
    setExpanded((current) => (current.includes(currentCategory) ? current : [...current, currentCategory]))
  }, [currentCategory])

  function toggle(id: string) {
    const next = new Set(expanded)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    const stored = [...next]
    setExpanded(stored)
    writeExpandedCategories(localStorage, stored)
  }

  return (
    <nav className={styles.nav} aria-label="Manual">
      <ManualSearch />
      {manualCategories.map((category) => {
        const isOpen = expanded.includes(category.id)
        return (
          <section key={category.id} className={styles.navGroup}>
            <button type="button" aria-expanded={isOpen} onClick={() => toggle(category.id)}>
              <CategoryMark id={category.id} />
              <span>{category.title}</span>
              <small>{category.pages.length}</small>
            </button>
            {isOpen ? (
              <ul>
                {category.pages.map((page) => (
                  <li key={page.path}>
                    <NavLink to={guideHref(page.path)} end>
                      {page.title}
                    </NavLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        )
      })}
      <section className={styles.navGroup}>
        <button type="button" aria-expanded={notesOpen || noteId.startsWith('doc:')} onClick={() => setNotesOpen((value) => !value)}>
          <CategoryMark id="notes" />
          <span>Project notes</span>
          <small>{snapshot.documents.length}</small>
        </button>
        {notesOpen || noteId.startsWith('doc:') ? (
          <ul>
            {snapshot.documents.map((document) => (
              <li key={document.id}>
                <NavLink to={`/documents/${document.id}`} end>
                  {document.title}
                </NavLink>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </nav>
  )
}

function guidePath(pathname: string): string {
  const prefix = '/documents/guide/'
  if (!pathname.startsWith(prefix)) {
    return ''
  }
  return `${decodeURIComponent(pathname.slice(prefix.length))}.md`
}

function CategoryMark({ id }: { id: string }) {
  return (
    <svg className={styles.mark} viewBox="0 0 16 16" aria-hidden="true">
      <path d={markPath(id)} />
    </svg>
  )
}

function markPath(id: string): string {
  switch (id) {
    case 'planet':
      return 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm0 1.2c1.4 1.3 2.2 3.2 2.3 5.3H5.7C5.8 5.9 6.6 4 8 2.7Z'
    case 'city':
      return 'M2 13.5h12v1H2v-1Zm1-2h3V4H3v7.5Zm4 0h2V2H7v9.5Zm4 0h2V6h-2v5.5Z'
    case 'catalog':
      return 'M3 2.5h7l3 3V13.5H3v-11Zm7 1.2V6h2.2L10 3.7Z'
    case 'quantity':
      return 'M2 8h12v1H2V8Zm2-4h2v10H4V4Zm6 2h2v8h-2V6Z'
    case 'three':
      return 'M8 2 14 12H2L8 2Zm0 2.4L4.2 11h7.6L8 4.4Z'
    case 'development':
      return 'M6 4.5 2.5 8 6 11.5l.7-.7L3.9 8l2.8-2.8-.7-.7Zm4 0-.7.7L12.1 8 9.3 10.8l.7.7L14.5 8 10 4.5Z'
    case 'notes':
      return 'M3 2.5h8l2 2v9H3v-11Zm8 .8V5h1.6L11 3.3Z'
    default:
      return 'M2.5 3.5h11v1.4h-11V3.5Zm0 3.8h11v1.4h-11V7.3Zm0 3.8h7v1.4h-7v-1.4Z'
  }
}
