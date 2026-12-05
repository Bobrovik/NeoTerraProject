import { Link, useLocation, useParams } from 'react-router'
import { isCityEditorPath } from '../../features/city/city-view'
import { findManualPage } from '../../features/documents/manual-nav'
import { getCity, getDocument, getObject, getSystem } from '../../domain/queries'
import { readResourceCatalog } from '../../data/resource-catalog-storage'
import { presentResourceCatalog } from '../../domain/civilization-catalog'
import { useReadyCatalog } from '../../data/useCatalog'
import { useI18n } from '../i18n/useI18n'
import styles from './Breadcrumbs.module.css'

export function Breadcrumbs() {
  const { t } = useI18n()
  const { snapshot } = useReadyCatalog()
  const { cityId, objectId, systemId, documentId, cardId } = useParams()
  const location = useLocation()
  const city = cityId ? getCity(snapshot, cityId) : undefined
  const object = objectId ? getObject(snapshot, objectId) : undefined
  const system = systemId ? getSystem(snapshot, systemId) : undefined
  const document = documentId ? getDocument(snapshot, documentId) : undefined

  const crumbs: Array<{ label: string; to?: string }> = []
  if (location.pathname === '/') {
    crumbs.push({ label: 'Home' })
  } else if (location.pathname.startsWith('/planet')) {
    crumbs.push({ label: 'Home', to: '/' }, { label: 'Planet' })
  } else if (isCityEditorPath(location.pathname)) {
    crumbs.push({ label: 'Editor', to: '/editor' })
    if (city) {
      crumbs.push({ label: city.name, to: `/editor/${city.id}${location.search}` })
      if (object) {
        crumbs.push({ label: object.name })
      }
      if (system) {
        crumbs.push({ label: system.name })
      }
    }
  } else if (city) {
    crumbs.push({ label: 'Planet', to: '/planet' }, { label: city.name, to: `/cities/${city.id}${location.search}` })
    if (object) {
      crumbs.push({ label: object.name })
    }
    if (system) {
      crumbs.push({ label: system.name })
    }
  } else if (location.pathname.startsWith('/catalog')) {
    const nested = location.pathname !== '/catalog'
    crumbs.push({ label: t('crumb.home'), to: '/' }, nested ? { label: t('crumb.catalog'), to: '/catalog' } : { label: t('crumb.catalog') })
    if (location.pathname === '/catalog/new') {
      crumbs.push({ label: t('crumb.new') })
    } else if (location.pathname === '/catalog/network') {
      crumbs.push({ label: t('crumb.network') })
    } else if (cardId) {
      const read = readResourceCatalog(localStorage)
      const shown = read.ok ? presentResourceCatalog(read.catalog) : undefined
      const card = shown?.cards.find((item) => item.id === cardId)
      crumbs.push({ label: card?.name.trim() || t('crumb.card') })
    }
  } else if (location.pathname.startsWith('/documents')) {
    crumbs.push({ label: 'Documents', to: '/documents' })
    const guidePrefix = '/documents/guide/'
    if (location.pathname.startsWith(guidePrefix)) {
      const pagePath = `${decodeURIComponent(location.pathname.slice(guidePrefix.length))}.md`
      const found = findManualPage(pagePath)
      if (found) {
        crumbs.push({ label: found.category.title, to: `/documents#category-${found.category.id}` })
        crumbs.push({ label: found.page.title })
      }
    } else if (location.pathname.length > '/documents/'.length) {
      const note = getDocument(snapshot, decodeURIComponent(location.pathname.slice('/documents/'.length)))
      if (note) {
        crumbs.push({ label: note.title })
      }
    } else if (document) {
      crumbs.push({ label: document.title })
    }
  } else if (location.pathname.startsWith('/tasks')) {
    crumbs.push({ label: 'Tasks' })
  } else if (location.pathname.startsWith('/about')) {
    crumbs.push({ label: 'About' })
  }

  if (crumbs.length === 0) {
    return null
  }

  return (
    <ol className={styles.list}>
      {crumbs.map((crumb, index) => (
        <li key={`${crumb.label}-${index}`}>
          {index > 0 ? <span aria-hidden="true"> / </span> : null}
          {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
        </li>
      ))}
    </ol>
  )
}
