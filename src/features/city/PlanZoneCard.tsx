import { cellFunction, locatePlanPoint, planFunctionLabel, planFunctions, type CityPlan, type PlanFunction } from '../../domain/city-plan'
import controls from '../../shared/ui/controls.module.css'
import styles from './CityLayout.module.css'

export function PlanZoneCard({
  plan,
  ringId,
  sector,
  onFunction,
}: {
  plan: CityPlan
  ringId: string
  sector: number
  onFunction?: (functionId: PlanFunction) => void
}) {
  const ring = plan.rings.find((item) => item.id === ringId)
  if (!ring) {
    return null
  }
  const mid = (ring.innerRadius + ring.outerRadius) / 2
  const sweep = (Math.PI * 2) / plan.sectorCount
  const angle = plan.sectorOffsetRadians + (sector + 0.5) * sweep
  const x = plan.center.x + mid * Math.sin(angle)
  const z = plan.center.z + mid * Math.cos(angle)
  const location = locatePlanPoint(plan, x, z)
  const functionId = cellFunction(plan, location) ?? ring.functionId
  const rules = plan.rules.filter((rule) => rule.allowedZoneFunctions.includes(functionId))
  const proximity = plan.proximityRules.filter((rule) => rule.nearFunction === functionId || rule.objectFunction === functionId)
  return (
    <section className={styles.zoneCard} aria-label="Selected zone">
      <h3 className={styles.zoneTitle}>{ring.name}</h3>
      <p className={controls.muted}>Sector {sector}. {planFunctionLabel[functionId]}.</p>
      <p className={controls.muted}>{ring.innerRadius}–{ring.outerRadius} m from the plan center.</p>
      {onFunction ? (
        <label className={styles.buildingField}>
          <span className={styles.fieldLabel}>Zone function</span>
          <select className={controls.select} aria-label="Zone function" value={functionId} onChange={(event) => onFunction(event.target.value as PlanFunction)}>
            {planFunctions.map((item) => (
              <option key={item} value={item}>{planFunctionLabel[item]}</option>
            ))}
          </select>
        </label>
      ) : (
        <p>Function: {planFunctionLabel[functionId]}</p>
      )}
      {rules.length === 0 ? <p className={controls.muted}>No zone rule names this function.</p> : null}
      <ul className={styles.zoneRules}>
        {rules.map((rule) => <li key={rule.id}>{rule.reason}</li>)}
        {proximity.map((rule) => <li key={rule.id}>{rule.reason} Limit {rule.maxMeters} m.</li>)}
      </ul>
    </section>
  )
}
