import { useState } from 'react'
import { useReadyCatalog } from '../../data/useCatalog'
import { builtinResources } from '../../domain/civilization-resources'
import {
  calculateProduction,
  clearProductionProcess,
  isProductionFacility,
  knownProductionResources,
  setProductionProcess,
  type ProductionInput,
  type ProductionOutput,
  type ProductionOutputRole,
  type ProductionProcess,
  type ProductionQuantity,
} from '../../domain/production'
import type { CityObject } from '../../domain/types'
import controls from '../../shared/ui/controls.module.css'
import styles from './Inspector.module.css'

const units = [
  { id: 'unit:kg', label: 'kg' },
  { id: 'unit:t', label: 't' },
  { id: 'unit:m3', label: 'm³' },
  { id: 'unit:L', label: 'L' },
  { id: 'unit:kWh', label: 'kWh' },
] as const

const intervals = [
  { id: 'unit:s', label: 's' },
  { id: 'unit:h', label: 'h' },
  { id: 'unit:d', label: 'd' },
] as const

const roles: ProductionOutputRole[] = ['primary', 'secondary', 'waste', 'loss']

type InputDraft = { resourceTypeId: string; required: string; requiredUnit: string; available: string; availableUnit: string; optional: boolean }
type OutputDraft = { resourceTypeId: string; role: ProductionOutputRole; expected: string; unit: string }

export function ProductionPanel({
  editing,
  cityId,
  object,
  process,
  editCity,
}: {
  editing: boolean
  cityId: string
  object: CityObject
  process?: ProductionProcess
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const { snapshot } = useReadyCatalog()
  const [processType, setProcessType] = useState(process?.processType ?? '')
  const [enabled, setEnabled] = useState(process?.enabled !== false)
  const [intervalValue, setIntervalValue] = useState(process?.interval ? String(process.interval.value) : '')
  const [intervalUnit, setIntervalUnit] = useState(process?.interval?.unitId ?? 'unit:d')
  const [capacity, setCapacity] = useState(process?.capacity ? String(process.capacity.value) : '')
  const [capacityUnit, setCapacityUnit] = useState(process?.capacity?.unitId ?? 'unit:kg')
  const [efficiency, setEfficiency] = useState(process?.efficiency === undefined ? '' : String(process.efficiency))
  const [inputs, setInputs] = useState<InputDraft[]>(process?.inputs.map(inputDraft) ?? [])
  const [outputs, setOutputs] = useState<OutputDraft[]>(process?.outputs.map(outputDraft) ?? [])
  const [actual, setActual] = useState(primaryActual(process))
  const [message, setMessage] = useState<string | undefined>()
  if (!isProductionFacility(object) && !process) return null
  const report = calculateProduction(process)
  const options = resourceOptions(snapshot.resourceTypes)

  function save() {
    if (!processType.trim()) {
      setMessage('Enter a process type. An empty form is not stored.')
      return
    }
    const parsedInputs: ProductionInput[] = []
    for (const input of inputs) {
      const required = quantity(input.required, input.requiredUnit)
      const available = quantity(input.available, input.availableUnit)
      if (required === 'invalid' || available === 'invalid') {
        setMessage('A quantity must be zero or greater. Empty is not zero.')
        return
      }
      parsedInputs.push({
        resourceTypeId: input.resourceTypeId,
        ...(required ? { required } : {}),
        ...(available ? { available } : {}),
        ...(intervalValue.trim() ? { interval: { unitId: intervalUnit, value: Number(intervalValue) } } : {}),
        ...(input.optional ? { optional: true } : {}),
      })
    }
    const parsedOutputs: ProductionOutput[] = []
    for (const output of outputs) {
      const expected = quantity(output.expected, output.unit)
      if (expected === 'invalid') {
        setMessage('A quantity must be zero or greater. Empty is not zero.')
        return
      }
      parsedOutputs.push({
        resourceTypeId: output.resourceTypeId,
        role: output.role,
        ...(expected ? { expected } : {}),
      })
    }
    const capacityQuantity = quantity(capacity, capacityUnit)
    const actualQuantity = quantity(actual, outputs.find((item) => item.role === 'primary')?.unit ?? capacityUnit)
    const efficiencyValue = efficiency.trim() === '' ? undefined : Number(efficiency)
    if (capacityQuantity === 'invalid' || actualQuantity === 'invalid' || (efficiencyValue !== undefined && !Number.isFinite(efficiencyValue))) {
      setMessage('A quantity must be zero or greater. Empty is not zero.')
      return
    }
    const interval = intervalValue.trim() === '' ? undefined : { unitId: intervalUnit, value: Number(intervalValue) }
    if (interval && (!Number.isFinite(interval.value) || interval.value <= 0)) {
      setMessage('The interval needs a positive duration, or it stays empty.')
      return
    }
    const primary = parsedOutputs.find((item) => item.role === 'primary')
    const saved = editCity(cityId, (draft) => setProductionProcess(draft, {
      id: process?.id ?? `process:${object.id}`,
      objectId: object.id,
      processType: processType.trim(),
      ...(enabled ? {} : { enabled: false }),
      ...(interval ? { interval } : {}),
      ...(capacityQuantity ? { capacity: capacityQuantity } : {}),
      ...(efficiencyValue !== undefined ? { efficiency: efficiencyValue } : {}),
      inputs: parsedInputs,
      outputs: parsedOutputs,
      ...(actualQuantity && primary ? { actual: [{ resourceTypeId: primary.resourceTypeId, quantity: actualQuantity }] } : {}),
    }, knownProductionResources(snapshot.resourceTypes.map((item) => item.id))))
    setMessage(saved ?? 'Saved. Empty quantities stay unset. This output is not delivered supply.')
  }

  return (
    <section className={styles.block}>
      <h3>Production</h3>
      <p className={controls.muted}>A building does not produce by itself. Potential is not actual production. Actual production is not delivered supply.</p>
      <p>Process: {process ? `${process.processType} (${process.id})` : 'Not configured'}.</p>
      <p>Status: {report.status}{report.limit ? `. Limit: ${report.limit}` : ''}.</p>
      <p>Theoretical: {amounts(report.theoretical)}. Capacity-limited: {amounts(report.capacityLimited)}. Input-constrained: {amounts(report.inputConstrained)}.</p>
      <p>Actual: {report.actual === 'unset' || report.actual === undefined ? 'Not entered' : amounts(report.actual)}.</p>
      <p>Supply connection: not connected.</p>
      {report.inputs?.map((input) => (
        <p key={input.resourceTypeId}>Input {input.resourceTypeId}: {input.detail}</p>
      ))}
      {editing ? (
        <form className={styles.block} onSubmit={(event) => { event.preventDefault(); save() }}>
          <label className={controls.stack}>Process type
            <input className={controls.field} value={processType} placeholder="Not set" onChange={(event) => setProcessType(event.target.value)} />
          </label>
          <label className={controls.row}><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} /> Enabled</label>
          <QuantityField label="Interval" value={intervalValue} unit={intervalUnit} units={intervals} onValue={setIntervalValue} onUnit={setIntervalUnit} />
          <QuantityField label="Capacity" value={capacity} unit={capacityUnit} units={units} onValue={setCapacity} onUnit={setCapacityUnit} />
          <label className={controls.stack}>Efficiency
            <input className={controls.field} value={efficiency} placeholder="Not set" inputMode="decimal" onChange={(event) => setEfficiency(event.target.value)} />
          </label>
          <h4>Inputs</h4>
          {inputs.map((input, index) => (
            <div key={index} className={controls.stack}>
              <ResourceSelect value={input.resourceTypeId} options={options} onChange={(resourceTypeId) => setInputs(inputs.map((item, itemIndex) => itemIndex === index ? { ...item, resourceTypeId } : item))} />
              <QuantityField label="Required" value={input.required} unit={input.requiredUnit} units={units} onValue={(required) => setInputs(inputs.map((item, itemIndex) => itemIndex === index ? { ...item, required } : item))} onUnit={(requiredUnit) => setInputs(inputs.map((item, itemIndex) => itemIndex === index ? { ...item, requiredUnit } : item))} />
              <QuantityField label="Available" value={input.available} unit={input.availableUnit} units={units} onValue={(available) => setInputs(inputs.map((item, itemIndex) => itemIndex === index ? { ...item, available } : item))} onUnit={(availableUnit) => setInputs(inputs.map((item, itemIndex) => itemIndex === index ? { ...item, availableUnit } : item))} />
            </div>
          ))}
          <button className={controls.ghost} type="button" onClick={() => setInputs([...inputs, blankInput(options[0]?.id ?? 'resource:materials')])}>Add input</button>
          <h4>Outputs</h4>
          {outputs.map((output, index) => (
            <div key={index} className={controls.stack}>
              <ResourceSelect value={output.resourceTypeId} options={options} onChange={(resourceTypeId) => setOutputs(outputs.map((item, itemIndex) => itemIndex === index ? { ...item, resourceTypeId } : item))} />
              <select className={controls.field} value={output.role} onChange={(event) => setOutputs(outputs.map((item, itemIndex) => itemIndex === index ? { ...item, role: event.target.value as ProductionOutputRole } : item))}>
                {roles.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
              <QuantityField label="Expected" value={output.expected} unit={output.unit} units={units} onValue={(expected) => setOutputs(outputs.map((item, itemIndex) => itemIndex === index ? { ...item, expected } : item))} onUnit={(unit) => setOutputs(outputs.map((item, itemIndex) => itemIndex === index ? { ...item, unit } : item))} />
            </div>
          ))}
          <button className={controls.ghost} type="button" onClick={() => setOutputs([...outputs, { resourceTypeId: options[0]?.id ?? 'resource:goods', role: outputs.some((item) => item.role === 'primary') ? 'secondary' : 'primary', expected: '', unit: 'unit:kg' }])}>Add output</button>
          <label className={controls.stack}>Actual primary output
            <input className={controls.field} value={actual} placeholder="Not entered" inputMode="decimal" onChange={(event) => setActual(event.target.value)} />
          </label>
          <div className={controls.row}>
            <button className={controls.button} type="submit">Save production</button>
            <button className={controls.ghost} type="button" onClick={() => setMessage(editCity(cityId, (draft) => clearProductionProcess(draft, process?.id ?? `process:${object.id}`)) ?? 'Cleared. Production is not configured.')}>Clear production</button>
          </div>
          {message ? <p className={controls.muted}>{message}</p> : null}
        </form>
      ) : null}
    </section>
  )
}

function QuantityField({ label, value, unit, units: choices, onValue, onUnit }: {
  label: string
  value: string
  unit: string
  units: readonly { id: string; label: string }[]
  onValue: (value: string) => void
  onUnit: (unit: string) => void
}) {
  return (
    <label className={controls.stack}>{label}
      <span className={controls.row}>
        <input className={controls.field} value={value} placeholder="Not set" inputMode="decimal" onChange={(event) => onValue(event.target.value)} />
        <select className={controls.field} value={unit} onChange={(event) => onUnit(event.target.value)}>
          {choices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </span>
    </label>
  )
}

function ResourceSelect({ value, options, onChange }: { value: string; options: { id: string; name: string }[]; onChange: (id: string) => void }) {
  return (
    <select className={controls.field} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  )
}

function resourceOptions(cityTypes: readonly { id: string; name: string }[]): { id: string; name: string }[] {
  const byId = new Map<string, string>()
  for (const item of cityTypes) byId.set(item.id, item.name)
  for (const item of builtinResources) if (!byId.has(item.id)) byId.set(item.id, item.name)
  return [...byId].map(([id, name]) => ({ id, name })).sort((left, right) => left.name.localeCompare(right.name))
}

function quantity(text: string, unitId: string): ProductionQuantity | undefined | 'invalid' {
  const trimmed = text.trim()
  if (!trimmed) return undefined
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) return 'invalid'
  return { unitId, value }
}

function inputDraft(input: ProductionInput): InputDraft {
  return {
    resourceTypeId: input.resourceTypeId,
    required: input.required ? String(input.required.value) : '',
    requiredUnit: input.required?.unitId ?? 'unit:kg',
    available: input.available ? String(input.available.value) : '',
    availableUnit: input.available?.unitId ?? 'unit:kg',
    optional: input.optional === true,
  }
}

function outputDraft(output: ProductionOutput): OutputDraft {
  return {
    resourceTypeId: output.resourceTypeId,
    role: output.role,
    expected: output.expected ? String(output.expected.value) : '',
    unit: output.expected?.unitId ?? output.coefficient?.unitId ?? 'unit:kg',
  }
}

function primaryActual(process: ProductionProcess | undefined): string {
  const primary = process?.outputs.find((item) => item.role === 'primary')
  const actual = process?.actual?.find((item) => item.resourceTypeId === primary?.resourceTypeId)
  return actual ? String(actual.quantity.value) : ''
}

function amounts(values: { value: number; unitId: string; role: string }[] | undefined): string {
  if (!values || values.length === 0) return 'Not calculated'
  return values.map((item) => `${item.role} ${item.value} ${item.unitId}`).join(', ')
}

function blankInput(resourceTypeId: string): InputDraft {
  return { resourceTypeId, required: '', requiredUnit: 'unit:kg', available: '', availableUnit: 'unit:kg', optional: false }
}
