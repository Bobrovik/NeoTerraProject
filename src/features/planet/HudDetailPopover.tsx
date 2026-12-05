import type { ReactNode } from 'react'
import styles from './PlanetPage.module.css'

export function HudDetailPopover({
  title,
  open,
  onClose,
  children,
}: {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}) {
  if (!open) {
    return null
  }
  return (
    <div className={styles.hudPopoverLayer} role="presentation" onClick={onClose}>
      <aside className={styles.hudPopover} role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <header className={styles.hudPopoverHeader}>
          <h3>{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close details">
            ✕
          </button>
        </header>
        <div className={styles.hudPopoverBody}>{children}</div>
      </aside>
    </div>
  )
}