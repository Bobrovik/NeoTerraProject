import { useLocation } from 'react-router'
import 'highlight.js/styles/github-dark.css'
import { DocumentPage } from './DocumentPage'
import { DocsHome } from './DocsHome'
import { DocsNav } from './DocsNav'
import { ManualPage } from './ManualPage'
import styles from './Docs.module.css'

export function DocsCenter() {
  const { pathname } = useLocation()
  const rest = pathname.startsWith('/documents/') ? decodeURIComponent(pathname.slice('/documents/'.length)) : ''
  const decoded = rest

  let page = <DocsHome />
  if (decoded.startsWith('guide/')) {
    const path = `${decoded.slice('guide/'.length)}.md`
    page = <ManualPage pagePath={path} />
  } else if (decoded.length > 0) {
    page = <DocumentPage documentId={decoded} />
  }

  return (
    <div className={styles.frame}>
      <DocsNav />
      {page}
    </div>
  )
}
