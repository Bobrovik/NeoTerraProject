import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { loadManualCorpus } from './manual-content'
import { guideHref } from './manual-nav'
import { searchManual } from './manual-text'
import styles from './Docs.module.css'

export function ManualSearch({ prominent = false }: { prominent?: boolean }) {
  const navigate = useNavigate()
  const corpus = useMemo(() => loadManualCorpus(), [])
  const [query, setQuery] = useState('')
  const hits = searchManual(corpus, query)

  return (
    <search className={prominent ? styles.searchProminent : styles.searchCompact}>
      <label>
        <span>Search the manual</span>
        <input
          value={query}
          placeholder="Titles, headings, and page text"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {query.trim().length >= 2 && hits.length === 0 ? <p className={styles.searchEmpty}>No pages match that text.</p> : null}
      {hits.length > 0 ? (
        <ul className={styles.searchHits}>
          {hits.map((hit) => (
            <li key={`${hit.path}:${hit.headingId ?? 'page'}`}>
              <button
                type="button"
                onClick={() => {
                  navigate(guideHref(hit.path, hit.headingId ? `#${hit.headingId}` : ''))
                  setQuery('')
                }}
              >
                <strong>{hit.title}</strong>
                <span>{hit.category}</span>
                <small>{hit.excerpt}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </search>
  )
}
