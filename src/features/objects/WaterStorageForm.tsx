import { useEffect, useState } from 'react'
import { useReadyCatalog } from '../../data/useCatalog'
import {
  calculateReservoirStock,
  clearReservoir,
  clearWaterSource,
  isReservoirFacility,
  isWaterSourceFacility,
  reportWaterSource,
  reservoirRecordFromFields,
  setReservoir,
  setWaterSource,
  sourceRecordFromFields,
  surfaceFreshwaterResourceId,
  type ReservoirRecord,
  type WaterQuantity,
  type WaterSourceRecord,
  type WaterVolume,
} from '../../domain/water-storage'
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

export function WaterStoragePanel({
  editing,
  cityId,
  object,
  source,
  reservoir,
  editCity,
}: {
  editing: boolean
  cityId: string
  object: CityObject
  source: WaterSourceRecord | undefined
  reservoir: ReservoirRecord | undefined
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  if (isWaterSourceFacility(object)) {
    return editing
      ? <SourceForm cityId={cityId} objectId={object.id} source={source} editCity={editCity} />
      : <SourceReadout source={source} />
  }
  if (isReservoirFacility(object)) {
    return editing
      ? <ReservoirForm cityId={cityId} objectId={object.id} reservoir={reservoir} editCity={editCity} />
      : <ReservoirReadout reservoir={reservoir} />
  }
  return null
}

function SourceReadout({ source }: { source: WaterSourceRecord | undefined }) {
  const report = reportWaterSource({
    resourceTypeId: surfaceFreshwaterResourceId,
    availability: source?.availability,
    interval: source?.interval,
    inService: source?.inService,
  })
  return (
    <section className={styles.block}>
      <h3>Surface water source</h3>
      <p>Resource identity: Surface freshwater ({surfaceFreshwaterResourceId}).</p>
      <p>Configured availability: {quantityText(source?.availability)}.</p>
      <p>Interval: {intervalText(source?.interval)}.</p>
      <p>Service: {serviceText(source?.inService)}.</p>
      <p>{sourceStatusText(report)}</p>
    </section>
  )
}

function ReservoirReadout({ reservoir }: { reservoir: ReservoirRecord | undefined }) {
  const report = calculateReservoirStock({
    resourceTypeId: surfaceFreshwaterResourceId,
    stock: reservoir?.stock,
    capacity: reservoir?.capacity,
    inflow: reservoir?.inflow,
    outflow: reservoir?.outflow,
    interval: reservoir?.interval,
  })
  return (
    <section className={styles.block}>
      <h3>Surface water reservoir</h3>
      <p>Resource identity: Surface freshwater ({surfaceFreshwaterResourceId}).</p>
      <p>Stored stock: {volumeText(reservoir?.stock)}.</p>
      <p>Storage capacity: {volumeText(reservoir?.capacity)}.</p>
      <p>Inflow: {quantityText(reservoir?.inflow)}.</p>
      <p>Outflow: {quantityText(reservoir?.outflow)}.</p>
      <p>Interval: {intervalText(reservoir?.interval)}.</p>
      <ReservoirResult report={report} />
    </section>
  )
}

function SourceForm({
  cityId,
  objectId,
  source,
  editCity,
}: {
  cityId: string
  objectId: string
  source: WaterSourceRecord | undefined
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const [kind, setKind] = useState('volume')
  const [value, setValue] = useState('')
  const [unitId, setUnitId] = useState('unit:m3')
  const [intervalValue, setIntervalValue] = useState('')
  const [intervalUnitId, setIntervalUnitId] = useState('unit:h')
  const [inService, setInService] = useState('unset')
  const [message, setMessage] = useState<string | undefined>()

  useEffect(() => {
    const availability = source?.availability
    setKind(availability?.kind ?? 'volume')
    setValue(availability ? String(availability.kind === 'volume' ? availability.volume.value : availability.flow.value) : '')
    setUnitId(availability ? (availability.kind === 'volume' ? availability.volume.unitId : availability.flow.unitId) : 'unit:m3')
    setIntervalValue(source?.interval ? String(source.interval.value) : '')
    setIntervalUnitId(source?.interval?.unitId ?? 'unit:h')
    setInService(source?.inService === undefined ? 'unset' : String(source.inService))
    setMessage(undefined)
  }, [objectId, source])

  const units = kind === 'flow' ? flowUnits : volumeUnits
  return (
    <section className={styles.block}>
      <h3>Surface water source</h3>
      <p>Resource identity: Surface freshwater ({surfaceFreshwaterResourceId}).</p>
      <p className={controls.muted}>An empty field stays unset. Type 0 only when you mean zero. A flow becomes a volume only when an interval is entered.</p>
      <SourceReadout source={source} />
      <form
        className={controls.stack}
        onSubmit={(event) => {
          event.preventDefault()
          const parsed = sourceRecordFromFields(objectId, { kind, value, unitId, intervalValue, intervalUnitId, inService })
          if (!parsed.ok) {
            setMessage(parsed.error)
            return
          }
          const record = parsed.record
          const saved = record
            ? editCity(cityId, (draft) => setWaterSource(draft, record))
            : editCity(cityId, (draft) => clearWaterSource(draft, objectId))
          setMessage(saved ?? 'Saved in this browser.')
        }}
      >
        <label className={controls.stack}>
          Quantity kind
          <select className={controls.field} value={kind} onChange={(event) => {
            const next = event.target.value
            setKind(next)
            setUnitId(next === 'flow' ? 'unit:m3-h' : 'unit:m3')
          }}>
            <option value="volume">Volume</option>
            <option value="flow">Flow</option>
          </select>
        </label>
        <label className={controls.stack}>
          Available {kind === 'flow' ? 'flow' : 'volume'}
          <span className={controls.muted}>Leave this empty when the source quantity is not set.</span>
          <input className={controls.field} value={value} placeholder="Not set" inputMode="decimal" onChange={(event) => setValue(event.target.value)} />
        </label>
        <label className={controls.stack}>
          Unit
          <select className={controls.field} value={unitId} onChange={(event) => setUnitId(event.target.value)}>
            {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
          </select>
        </label>
        <label className={controls.stack}>
          Interval
          <span className={controls.muted}>Required before a flow is read as a volume. A stored volume does not use it.</span>
          <input className={controls.field} value={intervalValue} placeholder="Not set" inputMode="decimal" onChange={(event) => setIntervalValue(event.target.value)} />
        </label>
        <label className={controls.stack}>
          Interval unit
          <select className={controls.field} value={intervalUnitId} onChange={(event) => setIntervalUnitId(event.target.value)}>
            {intervalUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
          </select>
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
          <button className={controls.button} type="submit">Save source</button>
          <button className={controls.ghost} type="button" onClick={() => setMessage(editCity(cityId, (draft) => clearWaterSource(draft, objectId)) ?? 'Cleared. The source quantity is not set.')}>Clear source</button>
        </div>
        {message ? <p className={controls.muted}>{message}</p> : null}
      </form>
    </section>
  )
}

function ReservoirForm({
  cityId,
  objectId,
  reservoir,
  editCity,
}: {
  cityId: string
  objectId: string
  reservoir: ReservoirRecord | undefined
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const [stock, setStock] = useState('')
  const [stockUnitId, setStockUnitId] = useState('unit:m3')
  const [capacity, setCapacity] = useState('')
  const [capacityUnitId, setCapacityUnitId] = useState('unit:m3')
  const [inflowKind, setInflowKind] = useState('volume')
  const [inflow, setInflow] = useState('')
  const [inflowUnitId, setInflowUnitId] = useState('unit:m3')
  const [outflowKind, setOutflowKind] = useState('volume')
  const [outflow, setOutflow] = useState('')
  const [outflowUnitId, setOutflowUnitId] = useState('unit:m3')
  const [intervalValue, setIntervalValue] = useState('')
  const [intervalUnitId, setIntervalUnitId] = useState('unit:h')
  const [message, setMessage] = useState<string | undefined>()

  useEffect(() => {
    setStock(reservoir?.stock ? String(reservoir.stock.value) : '')
    setStockUnitId(reservoir?.stock?.unitId ?? 'unit:m3')
    setCapacity(reservoir?.capacity ? String(reservoir.capacity.value) : '')
    setCapacityUnitId(reservoir?.capacity?.unitId ?? 'unit:m3')
    setInflowKind(reservoir?.inflow?.kind ?? 'volume')
    setInflow(quantityValue(reservoir?.inflow))
    setInflowUnitId(quantityUnit(reservoir?.inflow) ?? 'unit:m3')
    setOutflowKind(reservoir?.outflow?.kind ?? 'volume')
    setOutflow(quantityValue(reservoir?.outflow))
    setOutflowUnitId(quantityUnit(reservoir?.outflow) ?? 'unit:m3')
    setIntervalValue(reservoir?.interval ? String(reservoir.interval.value) : '')
    setIntervalUnitId(reservoir?.interval?.unitId ?? 'unit:h')
    setMessage(undefined)
  }, [objectId, reservoir])

  return (
    <section className={styles.block}>
      <h3>Surface water reservoir</h3>
      <p>Resource identity: Surface freshwater ({surfaceFreshwaterResourceId}).</p>
      <p className={controls.muted}>Stock and capacity are volumes. Inflow and outflow may be a volume or a flow. A flow needs an interval. An empty field stays unset.</p>
      <ReservoirReadout reservoir={reservoir} />
      <form
        className={controls.stack}
        onSubmit={(event) => {
          event.preventDefault()
          const parsed = reservoirRecordFromFields(objectId, {
            stock, stockUnitId, capacity, capacityUnitId, inflowKind, inflow, inflowUnitId, outflowKind, outflow, outflowUnitId, intervalValue, intervalUnitId,
          })
          if (!parsed.ok) {
            setMessage(parsed.error)
            return
          }
          const record = parsed.record
          const saved = record
            ? editCity(cityId, (draft) => setReservoir(draft, record))
            : editCity(cityId, (draft) => clearReservoir(draft, objectId))
          setMessage(saved ?? 'Saved in this browser.')
        }}
      >
        <VolumeFields label="Stored stock" hint="How much is in the basin now. Empty is not zero." value={stock} unitId={stockUnitId} onValue={setStock} onUnit={setStockUnitId} />
        <VolumeFields label="Storage capacity" hint="The most the basin can hold. Empty is not zero." value={capacity} unitId={capacityUnitId} onValue={setCapacity} onUnit={setCapacityUnitId} />
        <QuantityFields label="Inflow" kind={inflowKind} value={inflow} unitId={inflowUnitId} onKind={setInflowKind} onValue={setInflow} onUnit={setInflowUnitId} />
        <QuantityFields label="Outflow" kind={outflowKind} value={outflow} unitId={outflowUnitId} onKind={setOutflowKind} onValue={setOutflow} onUnit={setOutflowUnitId} />
        <label className={controls.stack}>
          Interval
          <span className={controls.muted}>Used only to turn an entered flow into a volume.</span>
          <input className={controls.field} value={intervalValue} placeholder="Not set" inputMode="decimal" onChange={(event) => setIntervalValue(event.target.value)} />
        </label>
        <label className={controls.stack}>
          Interval unit
          <select className={controls.field} value={intervalUnitId} onChange={(event) => setIntervalUnitId(event.target.value)}>
            {intervalUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
          </select>
        </label>
        <div className={controls.row}>
          <button className={controls.button} type="submit">Save reservoir</button>
          <button className={controls.ghost} type="button" onClick={() => setMessage(editCity(cityId, (draft) => clearReservoir(draft, objectId)) ?? 'Cleared. Stock and capacity are not set.')}>Clear reservoir</button>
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

function QuantityFields({ label, kind, value, unitId, onKind, onValue, onUnit }: { label: string; kind: string; value: string; unitId: string; onKind: (value: string) => void; onValue: (value: string) => void; onUnit: (value: string) => void }) {
  const units = kind === 'flow' ? flowUnits : volumeUnits
  return (
    <>
      <label className={controls.stack}>
        {label} kind
        <select className={controls.field} value={kind} onChange={(event) => {
          const next = event.target.value
          onKind(next)
          onUnit(next === 'flow' ? 'unit:m3-h' : 'unit:m3')
        }}>
          <option value="volume">Volume</option>
          <option value="flow">Flow</option>
        </select>
      </label>
      <label className={controls.stack}>
        {label}
        <input className={controls.field} value={value} placeholder="Not set" inputMode="decimal" onChange={(event) => onValue(event.target.value)} />
      </label>
      <label className={controls.stack}>
        {label} unit
        <select className={controls.field} value={unitId} onChange={(event) => onUnit(event.target.value)}>
          {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.label} ({unit.id})</option>)}
        </select>
      </label>
    </>
  )
}

function ReservoirResult({ report }: { report: ReturnType<typeof calculateReservoirStock> }) {
  if (report.status === 'invalid') {
    return <p>Invalid configuration: {invalidText(report.reason)}.</p>
  }
  if (report.status === 'unavailable') {
    return <p>Not calculated. Missing: {report.missing.join(', ')}. A missing value is not zero.</p>
  }
  return (
    <>
      <p>Ending stock: {metres(report.endingCubicMetres)}.</p>
      <p>Remaining capacity: {metres(report.remainingCubicMetres)}.</p>
      <p>Overflow: {metres(report.overflowCubicMetres)}.</p>
      <p>Unmet requested outflow: {metres(report.unmetOutflowCubicMetres)}.</p>
    </>
  )
}

function sourceStatusText(report: ReturnType<typeof reportWaterSource>): string {
  if (report.status === 'invalid') return `Invalid configuration: ${invalidText(report.reason)}.`
  if (report.status === 'unavailable' && report.outOfService) {
    return report.missing.length > 0
      ? `Out of service. Missing: ${report.missing.join(', ')}. The source is not available, and a missing value is not zero.`
      : 'Out of service. The configured quantity is not available.'
  }
  if (report.status === 'unavailable') return `Not available. Missing: ${report.missing.join(', ')}. A missing value is not zero.`
  return `Available volume: ${metres(report.cubicMetres)}.`
}

function invalidText(reason: string): string {
  switch (reason) {
    case 'stock-above-capacity':
      return 'stored stock is above capacity'
    case 'negative-value':
      return 'a quantity is negative'
    case 'incompatible-unit':
      return 'a unit cannot be converted'
    case 'unknown-resource':
      return 'the resource is not surface freshwater'
    default:
      return 'a quantity is not a number'
  }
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

function intervalText(interval: { unitId: string; value: number } | undefined): string {
  if (!interval) return 'Not set'
  return `${interval.value} ${unitLabel(interval.unitId)}`
}

function serviceText(inService: boolean | undefined): string {
  if (inService === undefined) return 'Not set'
  return inService ? 'In service' : 'Out of service'
}

function unitLabel(unitId: string): string {
  return [...volumeUnits, ...flowUnits, ...intervalUnits].find((unit) => unit.id === unitId)?.label ?? unitId
}
