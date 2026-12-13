import { useState } from 'react'
import { useReadyCatalog } from '../../data/useCatalog'
import { isResidentialHabitat } from '../../domain/habitat-geometry'
import { clearPopulation, setPopulation, type PopulationRecord } from '../../domain/resource-economy'
import type { CityObject } from '../../domain/types'
import controls from '../../shared/ui/controls.module.css'
import styles from './Inspector.module.css'

export function PopulationPanel({
  editing,
  cityId,
  object,
  population,
  editCity,
}: {
  editing: boolean
  cityId: string
  object: CityObject
  population?: PopulationRecord
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const [count, setCount] = useState(population?.count === undefined ? '' : String(population.count))
  const [message, setMessage] = useState<string | undefined>()
  if (!isResidentialHabitat(object) && !population) return null
  const populationId = population?.id ?? `population:${object.id}`

  function save() {
    const trimmed = count.trim()
    const parsed = trimmed === '' ? undefined : Number(trimmed)
    if (parsed !== undefined && (!Number.isFinite(parsed) || parsed < 0)) {
      setMessage('Population count must be zero or greater. Empty is not zero.')
      return
    }
    const saved = editCity(cityId, (draft) => setPopulation(draft, {
      id: populationId,
      objectId: object.id,
      ...(parsed !== undefined ? { count: parsed } : {}),
    }))
    setMessage(saved ?? 'Saved. An empty count stays unset.')
  }

  return (
    <section className={styles.block}>
      <h3>Population</h3>
      <p className={controls.muted}>An empty count stays unset. Type 0 only when you mean no people. This record does not set a resource demand.</p>
      <p>Residence: {object.name} ({object.id}).</p>
      <p>People: {population?.count === undefined ? 'Not set' : String(population.count)}.</p>
      {editing ? (
        <form className={styles.block} onSubmit={(event) => { event.preventDefault(); save() }}>
          <label className={controls.stack}>
            People
            <input className={controls.field} value={count} placeholder="Not set" inputMode="decimal" onChange={(event) => setCount(event.target.value)} />
          </label>
          <div className={controls.row}>
            <button className={controls.button} type="submit">Save population</button>
            <button className={controls.ghost} type="button" onClick={() => setMessage(editCity(cityId, (draft) => clearPopulation(draft, populationId)) ?? 'Cleared. Population is not set.')}>Clear population</button>
          </div>
          {message ? <p className={controls.muted}>{message}</p> : null}
        </form>
      ) : null}
    </section>
  )
}
