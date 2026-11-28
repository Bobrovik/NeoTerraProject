import { HudDetailPopover } from './HudDetailPopover'
import { useState } from 'react'
import styles from './PlanetPage.module.css'

export function CivilizationProgress() {
  const [open, setOpen] = useState(false)
  return (
    <section className={styles.civilization} aria-label="Civilization progress">
      <div className={styles.civilizationMain}>
        <h2>Progress</h2>
        <p className={styles.civilizationValue}>UNKNOWN</p>
      </div>
      <p className={styles.civilizationTeaser}>Milestone tracking reserved for the next module.</p>
      <button type="button" className={styles.civilizationOpen} onClick={() => setOpen(true)}>
        Details
      </button>
      <HudDetailPopover title="Civilization progress" open={open} onClose={() => setOpen(false)}>
        <p className={styles.caption}>
          This slot will list recent global achievements, open challenges, and verified milestones once a Civilization Progress data module is connected. No placeholder metrics are shown.
        </p>
      </HudDetailPopover>
    </section>
  )
}