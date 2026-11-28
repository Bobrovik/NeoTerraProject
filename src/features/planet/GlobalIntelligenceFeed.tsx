import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FeedSnapshot } from '../../domain/planet-feed'
import { intelligenceCategories, type IntelligenceCategory, type IntelligenceItem } from '../../domain/intelligence-feed'
import type { IntelligenceSnapshot } from './useIntelligenceFeed'
import styles from './PlanetPage.module.css'

type IntelligenceRemoteFeed =
  | FeedSnapshot<IntelligenceSnapshot>
  | { status: 'idle' | 'loading' | 'unavailable'; current: false; error?: string }

const previewCount = 3

export function GlobalIntelligenceFeed({ feed, canvasRoot }: { feed: IntelligenceRemoteFeed; canvasRoot: HTMLElement | null }) {
  const [category, setCategory] = useState<IntelligenceCategory | 'ALL'>('ALL')
  const [activeItem, setActiveItem] = useState<IntelligenceItem | null>(null)
  const snapshot = 'data' in feed ? feed.data : undefined
  const items = useMemo(() => {
    const list = snapshot?.items ?? []
    if (category === 'ALL') {
      return list
    }
    return list.filter((item) => item.category === category)
  }, [category, snapshot?.items])
  const preview = items.slice(0, previewCount)
  const retrieved = ('retrievedAt' in feed ? feed.retrievedAt : undefined) ?? snapshot?.retrievedAt
  const status = 'status' in feed ? feed.status : 'idle'

  return (
    <section className={styles.intelligence} aria-label="Global intelligence feed">
      <header className={styles.intelligenceHeaderCompact}>
        <h2>Intelligence</h2>
        <span className={styles.intelligenceHeaderMeta}>
          {status === 'loading' ? 'Loading…' : retrieved ? formatStamp(retrieved) : 'Awaiting'}
        </span>
      </header>
      <label className={styles.intelligenceFilterSelect}>
        <span className={styles.srOnly}>Filter category</span>
        <select value={category} onChange={(event) => setCategory(event.target.value as IntelligenceCategory | 'ALL')}>
          <option value="ALL">All categories</option>
          {intelligenceCategories.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      </label>
      {'error' in feed && feed.error ? <p className={styles.intelligenceError}>{feed.error}</p> : null}
      <ul className={styles.intelligenceList}>
        {preview.map((item) => (
          <IntelligenceCompactCard key={item.id} item={item} onOpen={() => setActiveItem(item)} />
        ))}
      </ul>
      {items.length === 0 && status !== 'loading' ? <p className={styles.intelligenceEmpty}>No items in this filter.</p> : null}
      {activeItem ? <NewsViewer item={activeItem} canvasRoot={canvasRoot} onClose={() => setActiveItem(null)} /> : null}
    </section>
  )
}

function NewsViewer({ item, canvasRoot, onClose }: { item: IntelligenceItem; canvasRoot: HTMLElement | null; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  if (!canvasRoot) {
    return null
  }
  return createPortal(
    <div className={styles.newsModalLayer} onClick={onClose}>
      <article className={styles.newsModal} role="dialog" aria-modal="true" aria-labelledby="news-modal-title" onClick={(event) => event.stopPropagation()}>
        <button type="button" className={styles.newsModalClose} onClick={onClose} aria-label="Close">
          ✕
        </button>
        {item.imageUrl ? <img className={styles.newsModalImage} src={item.imageUrl} alt="" /> : null}
        <p className={styles.intelligenceCategory}>{item.category}</p>
        <h2 id="news-modal-title" className={styles.newsModalTitle}>{item.title}</h2>
        <p className={styles.meta}>
          {item.sourceName}
          {item.publishedAt ? ` · Published ${formatStamp(item.publishedAt)}` : ''}
        </p>
        <div className={styles.newsModalBody}>
          <p>{item.summary || 'The source feed did not include article text.'}</p>
        </div>
        <a className={styles.intelligenceSourceLink} href={item.link} target="_blank" rel="noreferrer">
          Open original article
        </a>
      </article>
    </div>,
    canvasRoot,
  )
}

function IntelligenceCompactCard({ item, onOpen }: { item: IntelligenceItem; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className={styles.intelligenceCardCompact} data-critical={item.critical ? 'true' : 'false'} onClick={onOpen}>
        {item.imageUrl ? (
          <span className={styles.intelligenceThumb}>
            <img src={item.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
          </span>
        ) : (
          <span className={styles.intelligenceThumb} data-empty="true" aria-hidden="true" />
        )}
        <span className={styles.intelligenceCardText}>
          <span className={styles.intelligenceCategory}>{item.category}</span>
          <span className={styles.intelligenceHeadline}>{item.title}</span>
          <span className={styles.intelligenceWhen}>
            {item.publishedAt ? formatStamp(item.publishedAt) : '—'}
          </span>
        </span>
      </button>
    </li>
  )
}

function formatStamp(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) {
    return iso
  }
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}