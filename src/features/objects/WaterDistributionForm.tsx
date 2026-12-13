import { useEffect, useState } from 'react'
import { useReadyCatalog } from '../../data/useCatalog'
import {
  clearWaterDistribution,
  distributionRecordFromFields,
  isWaterDistributionFacility,
  reportCityDistribution,
  setWaterDistribution,
  type WaterDistributionRecord,
} from '../../domain/water-distribution'
import { isReservoirFacility, surfaceFreshwaterResourceId, type ReservoirRecord, type WaterQuantity, type WaterVolume } from '../../domain/water-storage'
import type { CityObject } from '../../domain/types'
import controls from '../../shared/ui/controls.module.css'
import styles from './Inspector.module.css'

const volumeUnits = [
  { id: 'unit:m3', label: 'm³' },
  { id: 'unit:L', label: 'L' },
] as const
const flowUnits = [
  { id: 'unit:m3-s', label: 'm³/s' },
  { id: 'unit:m3-h', label: 'm³/h' },
] as const
const intervalUnits = [
  { id: 'unit:s', label: 's' },
  { id: 'unit:h', label: 'h' },
  { id: 'unit:d', label: 'd' },
] as const

export function WaterDistributionPanel({
  editing,
  cityId,
  object,
  distribution,
  reservoirRecords,
  reservoirObjects,
  editCity,
}: {
  editing: boolean
  cityId: string
  object: CityObject
  distribution: WaterDistributionRecord | undefined
  reservoirRecords: readonly ReservoirRecord[] | undefined
  reservoirObjects: readonly CityObject[]
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  if (!isWaterDistributionFacility(object)) return null
  const reservoir = reservoirObjects.find((item) => item.id === distribution?.reservoirObjectId)
  const reservoirRecord = reservoirRecords?.find((item) => item.objectId === distribution?.reservoirObjectId)
  return editing
    ? (
      <DistributionForm
        cityId={cityId}
        objectId={object.id}
        distribution={distribution}
        reservoirObjects={reservoirObjects}
        reservoirRecord={reservoirRecord}
        editCity={editCity}
      />
    )
    : <DistributionReadout distribution={distribution} reservoirName={reservoir?.name} reservoirRecord={reservoirRecord} />
}

function DistributionReadout({
  distribution,
  reservoirName,
  reservoirRecord,
}: {
  distribution: WaterDistributionRecord | undefined
  reservoirName: string | undefined
  reservoirRecord: ReservoirRecord | undefined
}) {
  const report = distribution ? reportCityDistribution(distribution, reservoirRecord) : undefined
  return (
    <section className={styles.block}>
      <h3>Surface water distribution</h3>
      <p>Facility type: water-distribution. This is a main, not the city distribution center.</p>
      <p>Resource identity: Surface freshwater ({surfaceFreshwaterResourceId}).</p>
      <p>Upstream reservoir: {reservoirName ?? distribution?.reservoirObjectId ?? 'Not set'}.</p>
      <p>The line is infrastructure. It is not a measured flow until the calculation is ready.</p>
      <p>Input volume: {volumeText(distribution?.input)}. This is the reservoir outflow, not a second supply.</p>
      <p>Requested delivery: {volumeText(distribution?.requested)}.</p>
      <p>Capacity: {quantityText(distribution?.capacity)}.</p>
      <p>Interval: {distribution?.interval ? `${distribution.interval.value} ${unitLabel(distribution.interval.unitId)}` : 'Not set'}.</p>
      <p>Distribution loss: {distribution?.loss === undefined ? 'Not set' : distribution.loss}.</p>
      <p>Service: {distribution?.inService === undefined ? 'Not set' : distribution.inService ? 'In service' : 'Out of service'}.</p>
      <DistributionResult report={report} />
    </section>
  )
}

function DistributionForm({
  cityId,
  objectId,
  distribution,
  reservoirObjects,
  reservoirRecord,
  editCity,
}: {
  cityId: string
  objectId: string
  distribution: WaterDistributionRecord | undefined
  reservoirObjects: readonly CityObject[]
  reservoirRecord: ReservoirRecord | undefined
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const [reservoirObjectId, setReservoirObjectId] = useState(distribution?.reservoirObjectId ?? reservoirObjects[0]?.id ?? '')
  const [input, setInput] = useState('')
  const [inputUnitId, setInputUnitId] = useState('unit:m3')
  const [requested, setRequested] = useState('')
  const [requestedUnitId, setRequestedUnitId] = useState('unit:m3')
  const [capacityKind, setCapacityKind] = useState('volume')
  const [capacity, setCapacity] = useState('')
  const [capacityUnitId, setCapacityUnitId] = useState('unit:m3')
  const [intervalValue, setIntervalValue] = useState('')
  const [intervalUnitId, setIntervalUnitId] = useState('unit:h')
  const [loss, setLoss] = useState('')
  const [inService, setInService] = useState('unset')
  const [message, setMessage] = useState<string | undefined>()

  useEffect(() => {
    setReservoirObjectId(distribution?.reservoirObjectId ?? reservoirObjects[0]?.id ?? '')
    setInput(distribution?.input ? String(distribution.input.value) : '')
    setInputUnitId(distribution?.input?.unitId ?? 'unit:m3')
    setRequested(distribution?.requested ? String(distribution.requested.value) : '')
    setRequestedUnitId(distribution?.requested?.unitId ?? 'unit:m3')
    setCapacityKind(distribution?.capacity?.kind ?? 'volume')
    setCapacity(quantityValue(distribution?.capacity))
    setCapacityUnitId(quantityUnit(distribution?.capacity) ?? 'unit:m3')
    setIntervalValue(distribution?.interval ? String(distribution.interval.value) : '')
    setIntervalUnitId(distribution?.interval?.unitId ?? 'unit:h')
    setLoss(distribution?.loss === undefined ? '' : String(distribution.loss))
    setInService(distribution?.inService === undefined ? 'unset' : String(distribution.inService))
    setMessage(undefined)
  }, [objectId, distribution, reservoirObjects])

  return (
    <section className={styles.block}>
      <h3>Surface water distribution</h3>
      <p className={controls.muted}>An empty field stays unset. Type 0 only when you mean zero. A missing loss is not zero. The input volume must match the reservoir outflow that left the basin.</p>
      <DistributionReadout
        distribution={distribution}
        reservoirName={reservoirObjects.find((item) => item.id === distribution?.reservoirObjectId)?.name}
        reservoirRecord={reservoirRecord}
      />
      <form
        className={controls.stack}
        onSubmit={(event) => {
          event.preventDefault()
          const parsed = distributionRecordFromFields(objectId, reservoirObjectId, {
            input, inputUnitId, requested, requestedUnitId, capacityKind, capacity, capacityUnitId, intervalValue, intervalUnitId, loss, inService,
          })
          if (!parsed.ok) {
            setMessage(parsed.error)
            return
          }
          setMessage(editCity(cityId, (draft) => setWaterDistribution(draft, parsed.record)) ?? 'Saved in this browser.')
        }}
      >
        <label className={controls.stack}>
          Upstream reservoir
          <select className={controls.field} value={reservoirObjectId} onChange={(event) => setReservoirObjectId(event.target.value)}>
            {reservoirObjects.filter(isReservoirFacility).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <VolumeFields label="Input volume" hint="Must equal the reservoir outflow that left the basin. Empty uses that outflow when the reservoir account is ready." value={input} unitId={inputUnitId} onValue={setInput} onUnit={setInputUnitId} />
        <VolumeFields label="Requested delivery" hint="How much should arrive. Empty is not zero." value={requested} unitId={requestedUnitId} onValue={setRequested} onUnit={setRequestedUnitId} />
        <label className={controls.stack}>
          Capacity kind
          <select className={controls.field} value={capacityKind} onChange={(event) => {
            const next = event.target.value
            setCapacityKind(next)
            setCapacityUnitId(next === 'flow' ? 'unit:m3-h' : 'unit:m3')
          }}>
            <option value="volume">Volume</option>
            <option value="flow">Flow</option>
          </select>
        </label>
        <label className={controls.stack}>
          Capacity
          <span className={controls.muted}>A flow needs an interval. Empty is not unlimited.</span>
          <input className={controls.field} value={capacity} placeholder="Not set" inputMode="decimal" onChange={(event) => setCapacity(event.target.value)} />
        </label>
        <label className={controls.stack}>
          Capacity unit
          <select className={controls.field} value={capacityUnitId} onChange={(event) => setCapacityUnitId(event.target.value)}>
            {(capacityKind === 'flow' ? flowUnits : volumeUnits).map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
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
          Distribution loss (fraction)
          <span className={controls.muted}>0.1 loses one tenth of the water sent. Empty is not zero.</span>
          <input className={controls.field} value={loss} placeholder="Not set" inputMode="decimal" onChange={(event) => setLoss(event.target.value)} />
        </label>
        <label className={controls.stack}>
          Service
          <select className={controls.field} value={inService} onChange={(event) => setInService(event.target.value)}>
            <option value="unset">Not set</option>
            <option value="true">In service</option>
            <option value="false">Out of service</option>
          </select>
        </label>
        <div className={controls.row}>
          <button className={controls.button} type="submit">Save distribution</button>
          <button className={controls.ghost} type="button" onClick={() => setMessage(editCity(cityId, (draft) => clearWaterDistribution(draft, objectId)) ?? 'Cleared. The main is not set.')}>Clear distribution</button>
        </div>
        {message ? <p className={controls.muted}>{message}</p> : null}
      </form>
    </section>
  )
}

function VolumeFields({ label, hint, value, unitId, onValue, onUnit }: { label: string; hint: string; value: string; unitId: string; onValue: (value: string) => void; onUnit: (value: string) => void }) {
  return (
    <>
      <label className={controls.stack}>
        {label}
        <span className={controls.muted}>{hint}</span>
        <input className={controls.field} value={value} placeholder="Not set" inputMode="decimal" onChange={(event) => onValue(event.target.value)} />
      </label>
      <label className={controls.stack}>
        {label} unit
        <select className={controls.field} value={unitId} onChange={(event) => onUnit(event.target.value)}>
          {volumeUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
        </select>
      </label>
    </>
  )
}

function DistributionResult({ report }: { report: ReturnType<typeof reportCityDistribution> | undefined }) {
  if (!report) return <p>Not calculated. The main is not stored.</p>
  if (report.status === 'invalid') return <p>Invalid configuration: {report.reason.replaceAll('-', ' ')}. No delivery is shown.</p>
  if (report.status === 'unavailable') {
    const missing = report.missing.length > 0 ? ` Missing: ${report.missing.join(', ')}.` : ''
    const service = report.outOfService ? ' Out of service, so the main delivers nothing.' : ''
    return <p>Not calculated.{missing}{service} A missing value is not zero.</p>
  }
  return (
    <>
      <p>Input volume: {metres(report.inputCubicMetres)}.</p>
      <p>Capacity-limited volume: {metres(report.capacityCubicMetres)}.</p>
      <p>Distribution loss: {metres(report.lossCubicMetres)}.</p>
      <p>Delivered volume: {metres(report.deliveredCubicMetres)}.</p>
      <p>Unmet requested delivery: {metres(report.unmetRequestedCubicMetres)}.</p>
      <p>Unused input: {metres(report.unusedInputCubicMetres)}.</p>
    </>
  )
}

function metres(value: number): string {
  return `${value} m³`
}

function volumeText(volume: WaterVolume | undefined): string {
  if (!volume) return 'Not set'
  return `${volume.value} ${unitLabel(volume.unitId)}`
}

function quantityText(quantity: WaterQuantity | undefined): string {
  if (!quantity) return 'Not set'
  return quantity.kind === 'volume' ? volumeText(quantity.volume) : `${quantity.flow.value} ${unitLabel(quantity.flow.unitId)}`
}

function quantityValue(quantity: WaterQuantity | undefined): string {
  if (!quantity) return ''
  return String(quantity.kind === 'volume' ? quantity.volume.value : quantity.flow.value)
}

function quantityUnit(quantity: WaterQuantity | undefined): string | undefined {
  if (!quantity) return undefined
  return quantity.kind === 'volume' ? quantity.volume.unitId : quantity.flow.unitId
}

function unitLabel(unitId: string): string {
  return [...volumeUnits, ...flowUnits, ...intervalUnits].find((unit) => unit.id === unitId)?.label ?? unitId
}
