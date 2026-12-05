import { useRef } from 'react'
import { Link } from 'react-router'
import { useReadyCatalog } from '../../data/useCatalog'
import { documentKindLabel } from '../../shared/labels'
import { ReliabilityBadge } from '../../shared/ui/ReliabilityBadge'
import { guideHref, manualCategories, quickAccess } from './manual-nav'
import { ManualSearch } from './ManualSearch'
import styles from './Docs.module.css'

export function DocsHome() {
  const { snapshot } = useReadyCatalog()
  const readingRef = useRef<HTMLElement>(null)

  function showSection(id: string) {
    readingRef.current?.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ block: 'start' })
  }

  return (
    <>
      <article ref={readingRef} className={styles.reading}>
        <header className={styles.welcome} id="welcome">
          <p className={styles.kicker}>Future City</p>
          <h1>NeoTerraProject Documentation</h1>
          <p>
            Future City is a browser research model of a resource-based city and a planet. This center reads the same
            Markdown pages as the MkDocs manual. City notes stay listed below. They are records in the demo catalog, not chapters of that manual.
          </p>
        </header>
        <section id="search" className={styles.block}>
          <h2>Search</h2>
          <ManualSearch prominent />
        </section>
        <section id="categories" className={styles.block}>
          <h2>Categories</h2>
          <ul className={styles.cards}>
            {manualCategories.map((category) => {
              const first = category.pages[0]
              if (!first) {
                return null
              }
              return (
              <li key={category.id} id={`category-${category.id}`}>
                <Link to={guideHref(first.path)}>
                  <span aria-hidden="true">{category.title.slice(0, 1)}</span>
                  <strong>{category.title}</strong>
                  <small>{category.pages.length} {category.pages.length === 1 ? 'page' : 'pages'}</small>
                  <p>{category.summary}</p>
                </Link>
              </li>
              )
            })}
          </ul>
        </section>
        <section id="quick-access" className={styles.block}>
          <h2>Quick access</h2>
          <ul className={styles.quick}>
            {quickAccess.map((page) => (
              <li key={page.path}>
                <Link to={guideHref(page.path)}>{page.title}</Link>
              </li>
            ))}
          </ul>
        </section>
        <section id="changelog" className={styles.block}>
          <h2>Recorded updates</h2>
          <p>
            The app does not receive file modification times for these pages, so this center does not invent a recently updated list.
            Dates that were written into the manual are on the changelog page.
          </p>
          <Link to={guideHref('changelog.md')}>Open the changelog</Link>
        </section>
        <section id="project-notes" className={styles.block}>
          <h2>Project notes</h2>
          <p>These notes belong to cities, objects, and systems. Opening one keeps the manual navigation in place.</p>
          <ul className={styles.noteList}>
            {snapshot.documents.map((document) => (
              <li key={document.id}>
                <Link to={`/documents/${document.id}`}>
                  <strong>{document.title}</strong>
                  <span>
                    {documentKindLabel[document.kind]} · <ReliabilityBadge reliability={document.reliability} />
                  </span>
                  <small>{document.summary}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <aside className={styles.context} aria-label="On this page">
        <p>On this page</p>
        <ul>
          {['welcome', 'search', 'categories', 'quick-access', 'changelog', 'project-notes'].map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={(event) => {
                  event.preventDefault()
                  showSection(id)
                }}
              >
                {id === 'quick-access' ? 'Quick access' : id === 'project-notes' ? 'Project notes' : id === 'changelog' ? 'Recorded updates' : id[0].toUpperCase() + id.slice(1)}
              </a>
            </li>
          ))}
        </ul>
      </aside>
    </>
  )
}
