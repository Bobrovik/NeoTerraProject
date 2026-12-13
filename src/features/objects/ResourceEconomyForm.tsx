import { useState } from 'react'
import { useReadyCatalog } from '../../data/useCatalog'
import { isResidentialHabitat } from '../../domain/habitat-geometry'
import {
  clearResourceDemand,
  isSurfaceWaterConsumer,
  prepareDemand,
  setResourceConsumption,
  setResourceDemand,
  type ConsumerAllocation,
  type PopulationRecord,
  type ResourceConsumptionRecord,
  type ResourceDemandRecord,
  type ResourceEconomyReport,
} from '../../domain/resource-economy'
import { potableWaterResourceId } from '../../domain/supply-geometry'
import { surfaceFreshwaterResourceId } from '../../domain/water-storage'
import type { CityObject } from '../../domain/types'
import controls from '../../shared/ui/controls.module.css'
import styles from './Inspector.module.css'

const resourceChoices = [
  { id: surfaceFreshwaterResourceId, label: 'Surface freshwater' },
  { id: potableWaterResourceId, label: 'Potable water' },
] as const

const volumeUnits = [
  { id: 'unit:m3', label: 'm³' },
  { id: 'unit:L', label: 'L' },
] as const
const intervalUnits = [
  { id: 'unit:s', label: 's' },
  { id: 'unit:h', label: 'h' },
  { id: 'unit:d', label: 'd' },
] as const

export function ResourceEconomyPanel({
  editing,
  cityId,
  object,
  demand,
  consumption,
  population,
  serviceCategory,
  report,
  editCity,
}: {
  editing: boolean
  cityId: string
  object: CityObject
  demand?: ResourceDemandRecord
  consumption?: ResourceConsumptionRecord
  population?: PopulationRecord
  serviceCategory?: 'residential' | 'essential'
  report: ResourceEconomyReport
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const [requested, setRequested] = useState(demand?.requested ? String(demand.requested.value) : '')
  const [unitId, setUnitId] = useState(demand?.requested?.unitId ?? 'unit:m3')
  const [intervalValue, setIntervalValue] = useState(demand?.interval ? String(demand.interval.value) : '')
  const [intervalUnitId, setIntervalUnitId] = useState(demand?.interval?.unitId ?? 'unit:h')
  const [priority, setPriority] = useState(demand?.priority === undefined ? '' : String(demand.priority))
  const [inService, setInService] = useState(demand?.inService === undefined ? 'unset' : demand.inService ? 'true' : 'false')
  const [consumed, setConsumed] = useState(consumption?.consumed ? String(consumption.consumed.value) : '')
  const [consumedUnitId, setConsumedUnitId] = useState(consumption?.consumed?.unitId ?? 'unit:m3')
  const [resourceId, setResourceId] = useState(demand?.resourceTypeId ?? (isResidentialHabitat(object) ? potableWaterResourceId : surfaceFreshwaterResourceId))
  const [perCapita, setPerCapita] = useState(demand?.perCapita ? String(demand.perCapita.value) : '')
  const [perCapitaUnitId, setPerCapitaUnitId] = useState(demand?.perCapita?.unitId ?? 'unit:m3')
  const [perCapitaIntervalValue, setPerCapitaIntervalValue] = useState(demand?.perCapitaInterval ? String(demand.perCapitaInterval.value) : '')
  const [perCapitaIntervalUnitId, setPerCapitaIntervalUnitId] = useState(demand?.perCapitaInterval?.unitId ?? 'unit:d')
  const [message, setMessage] = useState<string | undefined>()
  const show = isSurfaceWaterConsumer(object) || isResidentialHabitat(object) || object.facilityType === 'healthcare' || object.facilityType === 'education' || Boolean(demand)
  if (!show) return null
  const demandId = demand?.id ?? `demand:${object.id}:${resourceId}`
  const ownSurface = !demand || demand.resourceTypeId === surfaceFreshwaterResourceId
  const shownReport: ResourceEconomyReport = ownSurface && (isSurfaceWaterConsumer(object) || demand?.resourceTypeId === surfaceFreshwaterResourceId)
    ? report
    : { status: 'unavailable', resourceTypeId: demand?.resourceTypeId ?? resourceId, missing: demand ? ['supply'] : ['demand'] }
  const prepared = demand ? prepareDemand(demand, population ? [population] : []) : undefined
  const basis = prepared && prepared.ok ? prepared.prepared : undefined
  const consumer = shownReport.status === 'ready' ? shownReport.consumers.find((item) => item.demandId === demandId) : undefined

  function save() {
    const next = demandFromFields()
    if ('error' in next) {
      setMessage(next.error)
      return
    }
    const saved = editCity(cityId, (draft) => {
      const withDemand = setResourceDemand(draft, next.demand)
      if ('error' in withDemand) return withDemand
      return setResourceConsumption(withDemand, next.consumption)
    })
    setMessage(saved ?? 'Saved. An empty field stays unset.')
  }

  function demandFromFields(): { demand: ResourceDemandRecord; consumption: ResourceConsumptionRecord } | { error: string } {
    const requestedQuantity = readOptional(requested, unitId, 'Requested demand')
    if ('error' in requestedQuantity) return requestedQuantity
    const interval = readOptional(intervalValue, intervalUnitId, 'Interval')
    if ('error' in interval) return interval
    const priorityValue = priority.trim()
    const parsedPriority = priorityValue === '' ? undefined : Number(priorityValue)
    if (parsedPriority !== undefined && !Number.isFinite(parsedPriority)) return { error: 'Priority must be a finite number.' }
    const consumedQuantity = readOptional(consumed, consumedUnitId, 'Actual consumption')
    if ('error' in consumedQuantity) return consumedQuantity
    const perPerson = readOptional(perCapita, perCapitaUnitId, 'Per-person quantity')
    if ('error' in perPerson) return perPerson
    const perPersonInterval = readOptional(perCapitaIntervalValue, perCapitaIntervalUnitId, 'Per-person interval')
    if ('error' in perPersonInterval) return perPersonInterval
    if (perPerson.value && !population) return { error: 'A per-person quantity needs a population record on this building.' }
    return {
      demand: {
        id: demandId,
        objectId: object.id,
        resourceTypeId: resourceId,
        ...(serviceCategory ? { category: serviceCategory } : {}),
        ...(population && perPerson.value ? { populationId: population.id } : {}),
        ...(perPerson.value ? { perCapita: perPerson.value } : {}),
        ...(perPersonInterval.value ? { perCapitaInterval: perPersonInterval.value } : {}),
        ...(requestedQuantity.value ? { requested: requestedQuantity.value } : {}),
        ...(interval.value ? { interval: interval.value } : {}),
        ...(parsedPriority !== undefined ? { priority: parsedPriority } : {}),
        ...(inService === 'unset' ? {} : { inService: inService === 'true' }),
      },
      consumption: {
        demandId,
        ...(consumedQuantity.value ? { consumed: consumedQuantity.value } : {}),
      },
    }
  }

  return (
    <section className={styles.block}>
      <h3>Resource demand</h3>
      <p className={controls.muted}>An empty field stays unset. Type 0 only when you mean zero. A demand is not a delivery, and a delivery is not consumption. An essential service is not automatically served before a residence. Enter a priority.</p>
      <p>Consumer: {object.name} ({object.id}). Facility type: {object.facilityType ?? 'unset'}. Role: {serviceCategory ?? 'Not set'}.</p>
      <p>Resource identity: {demand?.resourceTypeId ?? resourceId}. {resourceId === surfaceFreshwaterResourceId ? 'Surface freshwater is not potable water.' : 'Potable water has no city supply until a treatment account is connected.'}</p>
      <p>Theoretical demand: {basis?.theoretical ? quantityText(basis.theoretical) : 'Not set'}. Basis: {basis?.basis ?? 'unset'}. A theoretical figure is not added to an entered request.</p>
      <p>Requested demand: {quantityText(demand?.requested)}. Interval: {demand?.interval ? `${demand.interval.value} ${demand.interval.unitId}` : 'Not set'}. Per person: {quantityText(demand?.perCapita)}. Priority: {demand?.priority === undefined ? 'Not set' : String(demand.priority)}. Service: {demand?.inService === undefined ? 'Not set' : demand.inService ? 'In service' : 'Out of service'}.</p>
      <h3>Allocation</h3>
      <AllocationReadout report={shownReport} consumer={consumer} />
      <h3>Consumption</h3>
      <p>Actual consumption: {quantityText(consumption?.consumed)}. {consumptionText(consumer?.consumption)}</p>
      {editing ? (
        <form className={styles.block} onSubmit={(event) => { event.preventDefault(); save() }}>
          <label className={controls.stack}>
            Resource
            <select className={controls.field} value={resourceId} onChange={(event) => setResourceId(event.target.value)}>
              {resourceChoices.map((choice) => <option key={choice.id} value={choice.id}>{choice.label} ({choice.id})</option>)}
            </select>
          </label>
          {serviceCategory === 'residential' ? (
            <>
              <label className={controls.stack}>
                Per person
                <span className={controls.muted}>Used only when the request is empty and this building has a headcount. Empty is not zero.</span>
                <input className={controls.field} value={perCapita} placeholder="Not set" inputMode="decimal" onChange={(event) => setPerCapita(event.target.value)} />
              </label>
              <label className={controls.stack}>
                Per-person unit
                <select className={controls.field} value={perCapitaUnitId} onChange={(event) => setPerCapitaUnitId(event.target.value)}>
                  {volumeUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
                </select>
              </label>
              <label className={controls.stack}>
                Per-person interval
                <input className={controls.field} value={perCapitaIntervalValue} placeholder="Not set" inputMode="decimal" onChange={(event) => setPerCapitaIntervalValue(event.target.value)} />
              </label>
              <label className={controls.stack}>
                Per-person interval unit
                <select className={controls.field} value={perCapitaIntervalUnitId} onChange={(event) => setPerCapitaIntervalUnitId(event.target.value)}>
                  {intervalUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
                </select>
              </label>
            </>
          ) : null}
          <label className={controls.stack}>
            Requested demand
            <span className={controls.muted}>The amount over the interval. Empty is not zero. An entered request is not added to the per-person figure.</span>
            <input className={controls.field} value={requested} placeholder="Not set" inputMode="decimal" onChange={(event) => setRequested(event.target.value)} />
          </label>
          <label className={controls.stack}>
            Requested demand unit
            <select className={controls.field} value={unitId} onChange={(event) => setUnitId(event.target.value)}>
              {volumeUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
            </select>
          </label>
          <label className={controls.stack}>
            Interval
            <input className={controls.field} value={intervalValue} placeholder="Not set" inputMode="decimal" onChange={(event) => setIntervalValue(event.target.value)} />
          </label>
          <label className={controls.stack}>
            Interval unit
            <select className={controls.field} value={intervalUnitId} onChange={(event) => setIntervalUnitId(event.target.value)}>
              {intervalUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
            </select>
          </label>
          <label className={controls.stack}>
            Priority
            <span className={controls.muted}>A smaller number is served first. The same priority is ordered by demand id.</span>
            <input className={controls.field} value={priority} placeholder="Not set" inputMode="decimal" onChange={(event) => setPriority(event.target.value)} />
          </label>
          <label className={controls.stack}>
            Service
            <select className={controls.field} value={inService} onChange={(event) => setInService(event.target.value)}>
              <option value="unset">Not set</option>
              <option value="true">In service</option>
              <option value="false">Out of service</option>
            </select>
          </label>
          <label className={controls.stack}>
            Actual consumption
            <span className={controls.muted}>Cannot exceed the allocation. Empty is not zero and is not the allocation.</span>
            <input className={controls.field} value={consumed} placeholder="Not set" inputMode="decimal" onChange={(event) => setConsumed(event.target.value)} />
          </label>
          <label className={controls.stack}>
            Actual consumption unit
            <select className={controls.field} value={consumedUnitId} onChange={(event) => setConsumedUnitId(event.target.value)}>
              {volumeUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
            </select>
          </label>
          <div className={controls.row}>
            <button className={controls.button} type="submit">Save demand</button>
            <button className={controls.ghost} type="button" onClick={() => setMessage(editCity(cityId, (draft) => clearResourceDemand(draft, demandId)) ?? 'Cleared. Demand is not set.')}>Clear demand</button>
          </div>
          {message ? <p className={controls.muted}>{message}</p> : null}
        </form>
      ) : null}
    </section>
  )
}

function AllocationReadout({ report, consumer }: { report: ResourceEconomyReport; consumer: ConsumerAllocation | undefined }) {
  if (report.status === 'invalid') return <p>Invalid configuration: {report.reason.replaceAll('-', ' ')}. No allocation is shown.</p>
  if (report.status === 'unavailable') {
    return <p>Not calculated. Missing: {report.missing.join(', ')}. A missing value is not zero. Distribution capacity is not supply.</p>
  }
  return (
    <>
      <p>Available supply: {report.supply} {report.supplyUnitId}. This is delivered surface freshwater, after distribution loss. It is not a per-building delivery.</p>
      {report.residentialRequested !== undefined ? <p>Residential requests in this result: {report.residentialRequested} {report.supplyUnitId}.</p> : null}
      {report.essentialRequested !== undefined ? <p>Essential-service requests in this result: {report.essentialRequested} {report.supplyUnitId}.</p> : null}
      <p>Distribution loss: {report.distributionLoss === undefined ? 'Not set' : `${report.distributionLoss} ${report.supplyUnitId}`}.</p>
      <p>Requested demand: {report.totalRequested} {report.supplyUnitId}. Allocated: {consumer?.allocated ?? 'Not set'} {report.supplyUnitId}. Unmet: {consumer?.unmet ?? 'Not set'} {report.supplyUnitId}.</p>
      <p>Remaining unallocated supply: {report.remaining} {report.supplyUnitId}. Reservoir ending stock: {report.reservoirEnding === undefined ? 'Not set' : `${report.reservoirEnding} ${report.supplyUnitId}`}.</p>
    </>
  )
}

function consumptionText(consumption: { status: string; consumed?: number; unused?: number; reason?: string; missing?: string[] } | undefined): string {
  if (!consumption || consumption.status === 'unavailable') return 'Consumption is not calculated. A missing value is not zero.'
  if (consumption.status === 'invalid') return `Invalid consumption: ${consumption.reason ?? 'invalid'}. No consumption is shown.`
  return `Unused allocation: ${consumption.unused}.`
}

function quantityText(quantity: { value: number; unitId: string } | undefined): string {
  return quantity ? `${quantity.value} ${quantity.unitId}` : 'Not set'
}

function readOptional(raw: string, unitId: string, label: string): { value?: { unitId: string; value: number } } | { error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return {}
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return { error: `${label} must be a finite number.` }
  if (value < 0) return { error: `${label} cannot be negative.` }
  return { value: { unitId, value } }
}
