import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { loadManualPage } from './manual-content'
import { guideHref, manualNeighbors } from './manual-nav'
import { renderManual } from './render-manual'
import styles from './Docs.module.css'

export function ManualPage({ pagePath }: { pagePath: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const page = loadManualPage(pagePath)
  const html = useMemo(() => (page ? renderManual(page.markdown, page.path) : ''), [page])
  const readingRef = useRef<HTMLElement>(null)
  const [active, setActive] = useState('')
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null)
  const toc = page?.headings.filter((heading) => heading.level >= 2) ?? []
  const neighbors = page ? manualNeighbors(page.path) : {}

  useEffect(() => {
    const root = readingRef.current
    if (!root) {
      return
    }
    const id = decodeURIComponent(location.hash.replace(/^#/, ''))
    if (id) {
      root.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ block: 'start' })
      setActive(id)
    } else {
      root.scrollTop = 0
    }
  }, [html, location.hash])

  useEffect(() => {
    const root = readingRef.current
    if (!root) {
      return
    }
    const heads = [...root.querySelectorAll('h2, h3, h4')]
    if (heads.length === 0) {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => left.boundingClientRect.top - right.boundingClientRect.top)[0]
        if (visible?.target.id) {
          setActive(visible.target.id)
        }
      },
      { root, rootMargin: '0px 0px -65% 0px', threshold: [0, 1] },
    )
    for (const head of heads) {
      observer.observe(head)
    }
    return () => observer.disconnect()
  }, [html])

  useEffect(() => {
    const root = readingRef.current
    if (!root) {
      return
    }
    const nodes = [...root.querySelectorAll<HTMLElement>('.mermaid:not([data-rendered])')]
    if (nodes.length === 0) {
      return
    }
    let cancelled = false
    void import('mermaid').then(async ({ default: mermaid }) => {
      if (cancelled) {
        return
      }
      mermaid.initialize({
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'strict',
        fontFamily: 'inherit',
        flowchart: { htmlLabels: false, useMaxWidth: false },
      })
      for (const node of nodes) {
        node.setAttribute('data-rendered', 'true')
      }
      try {
        await mermaid.run({ nodes })
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The diagram could not be drawn.'
        for (const node of nodes) {
          node.textContent = message
        }
      }
    })
    return () => {
      cancelled = true
    }
  }, [html])

  useEffect(() => {
    const root = readingRef.current
    if (!root) {
      return
    }
    const buttons: HTMLButtonElement[] = []
    for (const pre of root.querySelectorAll('pre')) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = styles.copy
      button.textContent = 'Copy'
      button.addEventListener('click', () => {
        const text = pre.querySelector('code')?.textContent ?? ''
        void navigator.clipboard.writeText(text).then(
          () => {
            button.textContent = 'Copied'
            window.setTimeout(() => {
              button.textContent = 'Copy'
            }, 1200)
          },
          () => {
            button.textContent = 'Copy failed'
          },
        )
      })
      pre.append(button)
      buttons.push(button)
    }
    return () => {
      for (const button of buttons) {
        button.remove()
      }
    }
  }, [html])

  function onClick(event: MouseEvent<HTMLElement>) {
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const image = target.closest('img')
    if (image instanceof HTMLImageElement && image.src) {
      setZoom({ src: image.src, alt: image.alt })
      return
    }
    const anchor = target.closest('a')
    if (!(anchor instanceof HTMLAnchorElement)) {
      return
    }
    const href = anchor.getAttribute('href') ?? ''
    if (href.startsWith('/documents/')) {
      event.preventDefault()
      void navigate(href)
      return
    }
    if (href.startsWith('#')) {
      event.preventDefault()
      const id = decodeURIComponent(href.slice(1))
      readingRef.current?.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ block: 'start' })
      setActive(id)
    }
  }

  if (!page) {
    return (
      <>
        <article className={styles.reading}>
          <h1>Page not found</h1>
          <p>That path is not one of the manual pages.</p>
          <Link to="/documents">Documentation home</Link>
        </article>
        <aside className={styles.context} aria-label="On this page" />
      </>
    )
  }

  return (
    <>
      <article ref={readingRef} className={styles.reading} onClick={onClick}>
        <div className={styles.prose} dangerouslySetInnerHTML={{ __html: html }} />
        <nav className={styles.pager} aria-label="Pages">
          {neighbors.previous ? <Link to={guideHref(neighbors.previous.path)}>Previous: {neighbors.previous.title}</Link> : <span />}
          {neighbors.next ? <Link to={guideHref(neighbors.next.path)}>Next: {neighbors.next.title}</Link> : <span />}
        </nav>
        {zoom ? (
          <dialog className={styles.lightbox} open onClick={() => setZoom(null)}>
            <figure onClick={(event) => event.stopPropagation()}>
              <img src={zoom.src} alt={zoom.alt} />
              {zoom.alt ? <figcaption>{zoom.alt}</figcaption> : null}
              <button type="button" onClick={() => setZoom(null)}>Close</button>
            </figure>
          </dialog>
        ) : null}
      </article>
      <aside className={styles.context} aria-label="On this page">
        <p>On this page</p>
        {toc.length === 0 ? <span className={styles.tocEmpty}>This page has no subsections.</span> : null}
        <ul>
          {toc.map((heading) => (
            <li key={heading.id} className={heading.level > 2 ? styles.tocNested : undefined}>
              <a
                href={`#${heading.id}`}
                className={active === heading.id ? styles.tocActive : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  readingRef.current?.querySelector(`#${CSS.escape(heading.id)}`)?.scrollIntoView({ block: 'start' })
                  setActive(heading.id)
                }}
              >
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      </aside>
    </>
  )
}
