import { lazy, Suspense, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useCatalogState } from '../data/useCatalog'
import { useI18n } from '../shared/i18n/useI18n'
import { LanguageSwitcher } from '../shared/i18n/LanguageSwitcher'
import { Breadcrumbs } from '../shared/ui/Breadcrumbs'
import { SearchField } from '../shared/ui/SearchField'
import { ErrorState, LoadingState } from '../shared/ui/Status'
import { HudContour } from '../features/planet/HudContour'
import { appConfig } from './config'
import styles from './AppShell.module.css'

const PlanetLogo = lazy(() => import('../features/planet/PlanetLogo').then((module) => ({ default: module.PlanetLogo })))

export function AppShell() {
  const catalog = useCatalogState()
  const { t } = useI18n()
  const location = useLocation()
  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/planet', label: 'Planet', end: false },
    { to: '/catalog', label: t('nav.catalog'), end: false },
    { to: '/editor', label: 'Editor', end: false },
    { to: '/documents', label: 'Documents', end: false },
    { to: '/tasks', label: 'Tasks', end: false },
    { to: '/about', label: 'About', end: false },
  ]

  useEffect(() => {
    document.title = appConfig.name
  }, [])

  return (
    <div className={styles.shell}>
      <header className={styles.commandHeader}>
        <HudContour kind="header" />
        <div className={styles.brandZone}>
          <span className={styles.emblem} aria-hidden="true">
            <svg className={styles.halo} viewBox="0 0 72 72">
              <circle cx="36" cy="36" r="18" fill="none" stroke="#42c8f5" strokeOpacity="0.35" strokeWidth="1" />
              <ellipse cx="36" cy="36" rx="28" ry="10" fill="none" stroke="#7ee7ff" strokeOpacity="0.55" strokeWidth="1" transform="rotate(-28 36 36)" />
              <ellipse cx="36" cy="36" rx="28" ry="10" fill="none" stroke="#e7f7ff" strokeOpacity="0.35" strokeWidth="1" transform="rotate(62 36 36)" />
            </svg>
            <Suspense fallback={null}>
              <PlanetLogo placement="brand" />
            </Suspense>
          </span>
          <span className={styles.identityText}>
            <Link className={styles.brand} to="/">{appConfig.name}</Link>
            <span className={styles.suite}>Global control system</span>
          </span>
        </div>
        <div className={styles.navZone}>
          <p className={styles.online}>
            <i />
            <i data-quiet="true" />
            System online
          </p>
          <nav className={styles.nav} aria-label="Primary">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className={styles.tools}>
            {location.pathname.startsWith('/catalog') ? <LanguageSwitcher /> : null}
            {catalog.status === 'ready' ? <SearchField /> : <span />}
          </div>
        </div>
      </header>
      <main className={styles.main}>
        {catalog.status === 'loading' ? <LoadingState /> : null}
        {catalog.status === 'error' ? <ErrorState title="The catalog could not be loaded" detail={catalog.message} /> : null}
        {catalog.status === 'ready' ? (
          <>
            <Breadcrumbs />
            <Outlet />
          </>
        ) : null}
      </main>
    </div>
  )
}
