import { convertValue, findUnit } from './quantity/definitions'
import { builtinQuantityLibrary } from './quantity/library'
import { builtinResourceIds } from './civilization-resources'

/** A workshop can store one process. The building does not produce by itself. */
export const workshopFacilityType = 'workshop'
/** A production facility can store one process. Placement does not create that process. */
export const productionFacilityType = 'production-facility'

export type ProductionQuantity = { unitId: string; value: number }
export type ProductionInterval = { unitId: string; value: number }
export type ProductionOutputRole = 'primary' | 'secondary' | 'waste' | 'loss'

/** An amount the process asks for or is offered. It is not a stock and not a flow rate. */
export type ProductionInput = {
  resourceTypeId: string
  /** Amount required for the stated output over the process interval. Absent stays absent. */
  required?: ProductionQuantity
  /** Amount offered to the process. It is not read from another city report. */
  available?: ProductionQuantity
  interval?: ProductionInterval
  /** True means the process can run without this input. Absent means the input is mandatory. */
  optional?: boolean
}

/**
 * Expected quantity is an amount over the process interval.
 * A coefficient is output per 1 unit of the named input's required quantity, in that input's unit.
 * One output uses one of those, not both.
 */
export type ProductionOutput = {
  resourceTypeId: string
  role: ProductionOutputRole
  expected?: ProductionQuantity
  coefficient?: { inputResourceTypeId: string; per: number; unitId: string }
  interval?: ProductionInterval
}

/** Entered production. Absent is not the calculated potential. */
export type ProductionActual = {
  resourceTypeId: string
  quantity: ProductionQuantity
  interval?: ProductionInterval
}

/**
 * One process on one city object.
 * `enabled` omitted means the process may run. `false` means it does not.
 * Capacity omitted is not unlimited. Efficiency omitted is not applied.
 */
export type ProductionProcess = {
  id: string
  objectId: string
  /** A label for this recipe. It does not select the electricity or treatment solver. */
  processType: string
  note?: string
  enabled?: boolean
  interval?: ProductionInterval
  capacity?: ProductionQuantity
  efficiency?: number
  inputs: ProductionInput[]
  outputs: ProductionOutput[]
  actual?: ProductionActual[]
  /** An explicit target. Absent means no unmet-target line. */
  targets?: ProductionActual[]
}

export type ProductionAmount = {
  resourceTypeId: string
  role: ProductionOutputRole
  unitId: string
  value: number
}

export type InputAccount = {
  resourceTypeId: string
  unitId?: string
  required?: number
  available?: number
  consumed?: number
  unused?: number
  shortage?: number
  status: 'ready' | 'incomplete'
  detail: string
}

export type ProductionCheck = {
  id: string
  equation: string
  status: 'holds' | 'incomplete' | 'mismatch'
  detail: string
}

export type ProductionReport = {
  status: 'not-configured' | 'invalid' | 'unavailable' | 'ready'
  reason?: string
  missing?: string[]
  limit?: string
  intervalSeconds?: number
  theoretical?: ProductionAmount[]
  capacityLimited?: ProductionAmount[]
  inputConstrained?: ProductionAmount[]
  actual?: ProductionAmount[] | 'unset'
  unmetTarget?: ProductionAmount[]
  inputs?: InputAccount[]
  /** This band does not connect an output to a supply, a reservoir, or a treatment account. */
  connectedToSupply: false
  checks: ProductionCheck[]
  efficiency?: 'absent' | number
}

type ProductionDraft = {
  objects: readonly { id: string; facilityType?: string }[]
  productionProcesses?: ProductionProcess[]
}

const epsilon = 1e-6
const outputRoles = new Set<ProductionOutputRole>(['primary', 'secondary', 'waste', 'loss'])

export function isProductionFacility(object: { facilityType?: string }): boolean {
  return object.facilityType === workshopFacilityType || object.facilityType === productionFacilityType
}

export function calculateProduction(process: ProductionProcess | undefined): ProductionReport {
  const checks = [crossDimensionCheck()]
  if (!process) return { status: 'not-configured', connectedToSupply: false, checks }
  if (process.enabled === false) {
    return { status: 'unavailable', missing: ['enabled'], limit: 'disabled', connectedToSupply: false, checks, actual: 'unset' }
  }
  const interval = process.interval ? readSeconds(process.interval) : undefined
  if (!interval) return { status: 'unavailable', missing: ['interval'], limit: 'missing-interval', connectedToSupply: false, checks }
  if (!interval.ok) return invalid(interval.reason, checks)
  const outputs = readOutputs(process, interval.seconds)
  if (!outputs.ok) return outputs.report
  const capacity = readCapacity(process.capacity, outputs.primary)
  if (!capacity.ok) {
    return capacity.report.missing
      ? { ...capacity.report, theoretical: outputs.amounts, checks }
      : { ...capacity.report, checks }
  }
  const inputs = readInputs(process.inputs, interval.seconds)
  if (!inputs.ok) return inputs.report.theoretical === undefined && inputs.report.status === 'unavailable'
    ? { ...inputs.report, theoretical: outputs.amounts }
    : inputs.report
  if (process.efficiency !== undefined && (!Number.isFinite(process.efficiency) || process.efficiency < 0 || process.efficiency > 1)) {
    return invalid('efficiency', checks)
  }
  const efficiency = process.efficiency
  const efficiencyFraction = efficiency ?? 1
  const primary = outputs.amounts.find((item) => item.role === 'primary') ?? outputs.amounts[0]
  if (!primary) return { status: 'unavailable', missing: ['output'], limit: 'missing-output', connectedToSupply: false, checks }
  const capacityFraction = primary.value === 0 ? 0 : Math.min(1, capacity.value / primary.value)
  const inputFraction = inputs.fraction
  const finalFraction = Math.min(efficiencyFraction, capacityFraction, inputFraction)
  const limit = limitingFactor({
    finalFraction,
    efficiency,
    capacity: capacity.value,
    theoretical: primary.value,
    inputFraction,
    capacityFraction,
    efficiencyFraction,
    zeroInput: inputs.zeroInput,
  })
  const theoretical = outputs.amounts
  const capacityLimited = scale(theoretical, Math.min(efficiencyFraction, capacityFraction))
  const inputConstrained = scale(theoretical, finalFraction)
  const actual = readActual(process, inputConstrained, interval.seconds)
  if (!actual.ok) {
    return {
      status: 'invalid',
      reason: actual.reason,
      connectedToSupply: false,
      checks: [...checks, actual.check],
      theoretical,
      capacityLimited,
      inputConstrained,
      actual: actual.recorded,
      inputs: inputs.accounts,
      limit,
      efficiency: efficiency ?? 'absent',
    }
  }
  const accounted = applyConsumption(inputs.accounts, primary.value, actual.scale)
  const accountChecks = accounted.map((account) => assessProductionAccount({
    id: account.resourceTypeId,
    available: account.available,
    consumed: account.consumed,
    unused: account.unused,
  }))
  const unmet = unmetTargets(process.targets, actual.amounts, inputConstrained)
  return {
    status: 'ready',
    limit,
    intervalSeconds: interval.seconds,
    theoretical,
    capacityLimited,
    inputConstrained,
    actual: actual.amounts ?? 'unset',
    ...(unmet ? { unmetTarget: unmet } : {}),
    inputs: accounted,
    connectedToSupply: false,
    checks: [...checks, ...accountChecks, ...unmetChecks(process.targets, actual.amounts)],
    efficiency: efficiency ?? 'absent',
  }
}

/** available = consumed + unused. A missing term stays incomplete, including an explicit zero beside a missing term. */
export function assessProductionAccount(input: { id?: string; available?: number; consumed?: number; unused?: number }): ProductionCheck {
  const equation = 'available = consumed + unused'
  if (input.available === undefined || input.consumed === undefined || input.unused === undefined) {
    return {
      id: input.id ?? 'input',
      equation,
      status: 'incomplete',
      detail: 'An input term is missing. This is not a confirmed mismatch, and the missing term is not zero.',
    }
  }
  if (Math.abs(input.available - (input.consumed + input.unused)) > epsilon) {
    return {
      id: input.id ?? 'input',
      equation,
      status: 'mismatch',
      detail: 'The entered input account does not balance. The source quantities were not changed.',
    }
  }
  return { id: input.id ?? 'input', equation, status: 'holds', detail: 'The input account matches the recorded consumption.' }
}

export function setProductionProcess<T extends ProductionDraft>(
  draft: T,
  process: ProductionProcess,
  resourceIds: ReadonlySet<string>,
): T | { error: string } {
  const issue = processIssue(draft, process, resourceIds)
  if (issue) return { error: issue }
  const stored = compactProcess(process)
  const existing = draft.productionProcesses ?? []
  const next = existing.some((item) => item.id === stored.id)
    ? existing.map((item) => (item.id === stored.id ? stored : item))
    : [...existing, stored]
  return { ...draft, productionProcesses: next }
}

export function clearProductionProcess<T extends ProductionDraft>(draft: T, processId: string): T {
  const next = (draft.productionProcesses ?? []).filter((item) => item.id !== processId)
  const copy = { ...draft }
  if (next.length === 0) delete copy.productionProcesses
  else copy.productionProcesses = next
  return copy
}

export function dropProduction<T extends ProductionDraft>(draft: T, objectId: string): T {
  const next = (draft.productionProcesses ?? []).filter((item) => item.objectId !== objectId)
  const copy = { ...draft }
  if (next.length === 0) delete copy.productionProcesses
  else copy.productionProcesses = next
  return copy
}

export function isProductionProcess(value: unknown): value is ProductionProcess {
  if (!value || typeof value !== 'object') return false
  const process = value as ProductionProcess
  return typeof process.id === 'string'
    && typeof process.objectId === 'string'
    && typeof process.processType === 'string'
    && (process.note === undefined || typeof process.note === 'string')
    && (process.enabled === undefined || typeof process.enabled === 'boolean')
    && isOptionalQuantity(process.capacity)
    && isOptionalInterval(process.interval)
    && (process.efficiency === undefined || typeof process.efficiency === 'number')
    && Array.isArray(process.inputs)
    && process.inputs.every(isInput)
    && Array.isArray(process.outputs)
    && process.outputs.every(isOutput)
    && (process.actual === undefined || (Array.isArray(process.actual) && process.actual.every(isActual)))
    && (process.targets === undefined || (Array.isArray(process.targets) && process.targets.every(isActual)))
}

export function knownProductionResources(cityResourceIds: readonly string[]): Set<string> {
  return new Set([...cityResourceIds, ...builtinResourceIds])
}

function processIssue(draft: ProductionDraft, process: ProductionProcess, resourceIds: ReadonlySet<string>): string | undefined {
  if (!process.id || !process.processType.trim()) return 'A production process needs an id and a process type.'
  const object = draft.objects.find((item) => item.id === process.objectId)
  if (!object) return 'The process cites an object that is not in this city.'
  if (!isProductionFacility(object)) return 'A production process is stored only on a workshop or a production facility.'
  if ((draft.productionProcesses ?? []).some((item) => item.id !== process.id && item.objectId === process.objectId)) {
    return 'This object already has a production process.'
  }
  const ids = [process.id, ...process.inputs.map((item) => item.resourceTypeId), ...process.outputs.map((item) => item.resourceTypeId)]
  if (process.inputs.some((item) => !resourceIds.has(item.resourceTypeId)) || process.outputs.some((item) => !resourceIds.has(item.resourceTypeId))) {
    return 'The process cites a resource id that is not in the catalog.'
  }
  if (new Set(ids).size !== ids.length && process.inputs.length + process.outputs.length > 0) {
    const inputIds = process.inputs.map((item) => item.resourceTypeId)
    const outputIds = process.outputs.map((item) => item.resourceTypeId)
    if (new Set(inputIds).size !== inputIds.length || new Set(outputIds).size !== outputIds.length) {
      return 'The process repeats a resource on the same side.'
    }
  }
  if (process.outputs.filter((item) => item.role === 'primary').length > 1) return 'A process has one primary output.'
  for (const output of process.outputs) {
    if (output.expected && output.coefficient) return 'An output stores an expected quantity or a coefficient, not both.'
    if (!outputRoles.has(output.role)) return 'An output role is primary, secondary, waste, or loss.'
  }
  return undefined
}

function compactProcess(process: ProductionProcess): ProductionProcess {
  const stored: ProductionProcess = {
    id: process.id,
    objectId: process.objectId,
    processType: process.processType,
    inputs: process.inputs.map(compactInput),
    outputs: process.outputs.map(compactOutput),
  }
  if (process.note) stored.note = process.note
  if (process.enabled === false) stored.enabled = false
  if (process.interval) stored.interval = process.interval
  if (process.capacity) stored.capacity = process.capacity
  if (process.efficiency !== undefined) stored.efficiency = process.efficiency
  if (process.actual && process.actual.length > 0) stored.actual = process.actual
  if (process.targets && process.targets.length > 0) stored.targets = process.targets
  return stored
}

function compactInput(input: ProductionInput): ProductionInput {
  const stored: ProductionInput = { resourceTypeId: input.resourceTypeId }
  if (input.required) stored.required = input.required
  if (input.available) stored.available = input.available
  if (input.interval) stored.interval = input.interval
  if (input.optional) stored.optional = true
  return stored
}

function compactOutput(output: ProductionOutput): ProductionOutput {
  const stored: ProductionOutput = { resourceTypeId: output.resourceTypeId, role: output.role }
  if (output.expected) stored.expected = output.expected
  if (output.coefficient) stored.coefficient = output.coefficient
  if (output.interval) stored.interval = output.interval
  return stored
}

function readOutputs(process: ProductionProcess, seconds: number):
  | { ok: true; amounts: ProductionAmount[]; primary: ProductionAmount }
  | { ok: false; report: ProductionReport } {
  if (process.outputs.length === 0) {
    return { ok: false, report: { status: 'unavailable', missing: ['output'], limit: 'missing-output', connectedToSupply: false, checks: [crossDimensionCheck()] } }
  }
  if (process.outputs.filter((item) => item.role === 'primary').length !== 1) {
    return { ok: false, report: invalid('primary-output', [crossDimensionCheck()]) }
  }
  const amounts: ProductionAmount[] = []
  for (const output of process.outputs) {
    const termInterval = output.interval ? readSeconds(output.interval) : { ok: true as const, seconds }
    if (!termInterval.ok) return { ok: false, report: invalid(termInterval.reason, [crossDimensionCheck()]) }
    if (Math.abs(termInterval.seconds - seconds) > epsilon) return { ok: false, report: invalid('interval-mismatch', [crossDimensionCheck()]) }
    if (output.expected && output.coefficient) return { ok: false, report: invalid('ambiguous-output', [crossDimensionCheck()]) }
    if (output.expected) {
      const read = readQuantity(output.expected)
      if (!read.ok) return { ok: false, report: invalid(read.reason, [crossDimensionCheck()]) }
      amounts.push({ resourceTypeId: output.resourceTypeId, role: output.role, unitId: output.expected.unitId, value: read.value })
      continue
    }
    if (output.coefficient) {
      if (!Number.isFinite(output.coefficient.per) || output.coefficient.per < 0) {
        return { ok: false, report: invalid('negative-value', [crossDimensionCheck()]) }
      }
      const input = process.inputs.find((item) => item.resourceTypeId === output.coefficient?.inputResourceTypeId)
      if (!input?.required) {
        return { ok: false, report: { status: 'unavailable', missing: ['coefficient'], limit: 'missing-coefficient', connectedToSupply: false, checks: [crossDimensionCheck()] } }
      }
      const required = readQuantity(input.required)
      if (!required.ok) return { ok: false, report: invalid(required.reason, [crossDimensionCheck()]) }
      amounts.push({
        resourceTypeId: output.resourceTypeId,
        role: output.role,
        unitId: output.coefficient.unitId,
        value: output.coefficient.per * required.value,
      })
      continue
    }
    return { ok: false, report: { status: 'unavailable', missing: ['output'], limit: 'missing-output', connectedToSupply: false, checks: [crossDimensionCheck()] } }
  }
  const primary = amounts.find((item) => item.role === 'primary')
  if (!primary) return { ok: false, report: invalid('primary-output', [crossDimensionCheck()]) }
  return { ok: true, amounts, primary }
}

function readCapacity(capacity: ProductionQuantity | undefined, primary: ProductionAmount):
  | { ok: true; value: number }
  | { ok: false; report: ProductionReport } {
  if (!capacity) {
    return { ok: false, report: { status: 'unavailable', missing: ['capacity'], limit: 'missing-capacity', connectedToSupply: false, checks: [] } }
  }
  const read = readQuantity(capacity)
  if (!read.ok) return { ok: false, report: invalid(read.reason, []) }
  const unit = primaryUnit(primary.unitId)
  if (!unit) return { ok: false, report: invalid('incompatible-unit', []) }
  const converted = convertValue(read.value, read.unit, unit)
  if (!converted.ok) return { ok: false, report: invalid('incompatible-unit', []) }
  return { ok: true, value: converted.value }
}

function readInputs(inputs: readonly ProductionInput[], seconds: number):
  | { ok: true; accounts: InputAccount[]; fraction: number; zeroInput: boolean }
  | { ok: false; report: ProductionReport } {
  const accounts: InputAccount[] = []
  let fraction = 1
  let zeroInput = false
  const missing: string[] = []
  for (const input of inputs) {
    const termInterval = input.interval ? readSeconds(input.interval) : { ok: true as const, seconds }
    if (!termInterval.ok) return { ok: false, report: invalid(termInterval.reason, [crossDimensionCheck()]) }
    if (Math.abs(termInterval.seconds - seconds) > epsilon) return { ok: false, report: invalid('interval-mismatch', [crossDimensionCheck()]) }
    if (!input.required) {
      if (!input.optional) missing.push(`input:${input.resourceTypeId}`)
      accounts.push({ resourceTypeId: input.resourceTypeId, status: 'incomplete', detail: 'The required input is not set.' })
      continue
    }
    const required = readQuantity(input.required)
    if (!required.ok) return { ok: false, report: invalid(required.reason, [crossDimensionCheck()]) }
    if (!input.available) {
      if (!input.optional) missing.push(`input:${input.resourceTypeId}`)
      accounts.push({
        resourceTypeId: input.resourceTypeId,
        unitId: input.required.unitId,
        required: required.value,
        status: 'incomplete',
        detail: 'Available input is not set. It is not zero.',
      })
      continue
    }
    const available = readQuantity(input.available)
    if (!available.ok) return { ok: false, report: invalid(available.reason, [crossDimensionCheck()]) }
    const converted = convertValue(available.value, available.unit, required.unit)
    if (!converted.ok) return { ok: false, report: invalid('incompatible-unit', [crossDimensionCheck()]) }
    const shortage = Math.max(0, required.value - converted.value)
    if (required.value > 0) {
      const ratio = converted.value / required.value
      fraction = Math.min(fraction, ratio)
      if (converted.value === 0) zeroInput = true
    }
    accounts.push({
      resourceTypeId: input.resourceTypeId,
      unitId: input.required.unitId,
      required: required.value,
      available: converted.value,
      shortage,
      status: 'incomplete',
      detail: 'Actual production has not been entered, so consumed input stays unset.',
    })
  }
  if (missing.length > 0) {
    return {
      ok: false,
      report: { status: 'unavailable', missing, limit: 'missing-input', connectedToSupply: false, checks: [crossDimensionCheck()], inputs: accounts },
    }
  }
  return { ok: true, accounts, fraction, zeroInput }
}

function readActual(
  process: ProductionProcess,
  potential: ProductionAmount[],
  seconds: number,
): { ok: true; amounts?: ProductionAmount[]; scale?: number } | { ok: false; reason: string; recorded?: ProductionAmount[]; check: ProductionCheck } {
  if (!process.actual || process.actual.length === 0) return { ok: true }
  const recorded: ProductionAmount[] = []
  for (const actual of process.actual) {
    const output = potential.find((item) => item.resourceTypeId === actual.resourceTypeId)
    if (!output) return { ok: false, reason: 'unknown-output', check: mismatchCheck('actual', 'Recorded production cites an output that is not on the process.') }
    const termInterval = actual.interval ? readSeconds(actual.interval) : { ok: true as const, seconds }
    if (!termInterval.ok) return { ok: false, reason: termInterval.reason, check: mismatchCheck('actual', 'The recorded interval is not usable.') }
    if (Math.abs(termInterval.seconds - seconds) > epsilon) {
      return { ok: false, reason: 'interval-mismatch', check: mismatchCheck('actual', 'The recorded interval does not match the process interval.') }
    }
    const read = readQuantity(actual.quantity)
    if (!read.ok) return { ok: false, reason: read.reason, check: mismatchCheck('actual', 'The recorded quantity is not usable.') }
    const unit = primaryUnit(output.unitId)
    if (!unit) return { ok: false, reason: 'incompatible-unit', check: mismatchCheck('actual', 'The recorded unit does not match the output.') }
    const converted = convertValue(read.value, read.unit, unit)
    if (!converted.ok) return { ok: false, reason: 'incompatible-unit', check: mismatchCheck('actual', 'The recorded unit does not match the output.') }
    if (converted.value > output.value + epsilon) {
      recorded.push({ ...output, value: converted.value })
      return {
        ok: false,
        reason: 'exceeds-potential',
        recorded,
        check: mismatchCheck('actual', 'Recorded production is above the input-constrained potential. The record was not reduced.'),
      }
    }
    recorded.push({ ...output, value: converted.value })
  }
  const primary = potential.find((item) => item.role === 'primary')
  const recordedPrimary = recorded.find((item) => item.role === 'primary')
  const scale = primary && recordedPrimary && primary.value > 0 ? recordedPrimary.value / primary.value : recordedPrimary?.value === 0 ? 0 : undefined
  return { ok: true, amounts: recorded, scale }
}

function applyConsumption(accounts: InputAccount[], theoreticalPrimary: number, scale: number | undefined): InputAccount[] {
  if (scale === undefined) return accounts
  return accounts.map((account) => {
    if (account.required === undefined || account.available === undefined) return account
    const consumed = account.required * (theoreticalPrimary === 0 ? 0 : scale)
    if (consumed > account.available + epsilon) {
      return { ...account, consumed, status: 'incomplete', detail: 'Consumed input would pass the available input. The record was not changed.' }
    }
    const unused = account.available - consumed
    return {
      ...account,
      consumed,
      unused,
      status: 'ready',
      detail: 'Consumed input is the recorded output divided by the theoretical output, times the required input.',
    }
  })
}

function unmetTargets(targets: ProductionActual[] | undefined, actual: ProductionAmount[] | undefined, potential: ProductionAmount[]): ProductionAmount[] | undefined {
  if (!targets || targets.length === 0 || !actual) return undefined
  const lines: ProductionAmount[] = []
  for (const target of targets) {
    const output = potential.find((item) => item.resourceTypeId === target.resourceTypeId)
    const recorded = actual.find((item) => item.resourceTypeId === target.resourceTypeId)
    if (!output || !recorded) continue
    const read = readQuantity(target.quantity)
    if (!read.ok) continue
    const unit = primaryUnit(output.unitId)
    if (!unit) continue
    const converted = convertValue(read.value, read.unit, unit)
    if (!converted.ok) continue
    lines.push({ ...output, value: converted.value - recorded.value })
  }
  return lines.length > 0 ? lines : undefined
}

function unmetChecks(targets: ProductionActual[] | undefined, actual: ProductionAmount[] | undefined): ProductionCheck[] {
  if (!targets || targets.length === 0) return []
  if (!actual) {
    return [{ id: 'target', equation: 'unmet = target − actual', status: 'incomplete', detail: 'A target is stored. Actual production has not been entered.' }]
  }
  return [{ id: 'target', equation: 'unmet = target − actual', status: 'holds', detail: 'The unmet target is the entered target minus the recorded output.' }]
}

function limitingFactor(input: {
  finalFraction: number
  efficiency: number | undefined
  capacity: number
  theoretical: number
  inputFraction: number
  capacityFraction: number
  efficiencyFraction: number
  zeroInput: boolean
}): string {
  if (input.finalFraction === 0) {
    if (input.efficiency === 0) return 'zero-efficiency'
    if (input.capacity === 0) return 'zero-capacity'
    if (input.zeroInput) return 'zero-input'
    if (input.theoretical === 0) return 'zero-output'
  }
  const smallest = Math.min(input.inputFraction, input.capacityFraction, input.efficiencyFraction)
  if (smallest >= 1 - epsilon) return 'none'
  if (Math.abs(input.inputFraction - smallest) <= epsilon && input.inputFraction < 1 - epsilon) return 'input'
  if (Math.abs(input.capacityFraction - smallest) <= epsilon && input.capacityFraction < 1 - epsilon) return 'capacity'
  return 'efficiency'
}

function scale(amounts: ProductionAmount[], fraction: number): ProductionAmount[] {
  return amounts.map((amount) => ({ ...amount, value: amount.value * fraction }))
}

function invalid(reason: string, checks: ProductionCheck[]): ProductionReport {
  return { status: 'invalid', reason, connectedToSupply: false, checks }
}

function mismatchCheck(id: string, detail: string): ProductionCheck {
  return { id, equation: 'actual ≤ input-constrained potential', status: 'mismatch', detail }
}

function crossDimensionCheck(): ProductionCheck {
  return {
    id: 'dimensions',
    equation: 'outputs stay in their own units',
    status: 'incomplete',
    detail: 'Mass, volume, energy, and count are not added together. No single production total is calculated.',
  }
}

function primaryUnit(unitId: string) {
  const unit = findUnit(builtinQuantityLibrary, unitId)
  if (!unit || unit.conversion.kind !== 'affine') return undefined
  return unit
}

function readQuantity(quantity: ProductionQuantity):
  | { ok: true; value: number; unit: NonNullable<ReturnType<typeof findUnit>> }
  | { ok: false; reason: 'negative-value' | 'non-finite' | 'incompatible-unit' } {
  if (!Number.isFinite(quantity.value)) return { ok: false, reason: 'non-finite' }
  if (quantity.value < 0) return { ok: false, reason: 'negative-value' }
  const unit = findUnit(builtinQuantityLibrary, quantity.unitId)
  if (!unit || unit.conversion.kind !== 'affine') return { ok: false, reason: 'incompatible-unit' }
  return { ok: true, value: quantity.value, unit }
}

function readSeconds(interval: ProductionInterval):
  | { ok: true; seconds: number }
  | { ok: false; reason: 'negative-value' | 'non-finite' | 'incompatible-unit' } {
  if (!Number.isFinite(interval.value) || interval.value <= 0) return { ok: false, reason: 'negative-value' }
  const unit = findUnit(builtinQuantityLibrary, interval.unitId)
  const second = findUnit(builtinQuantityLibrary, 'unit:s')
  if (!unit || !second || unit.conversion.kind !== 'affine') return { ok: false, reason: 'incompatible-unit' }
  const converted = convertValue(interval.value, unit, second)
  if (!converted.ok) return { ok: false, reason: 'incompatible-unit' }
  return { ok: true, seconds: converted.value }
}

function isInput(value: unknown): value is ProductionInput {
  if (!value || typeof value !== 'object') return false
  const input = value as ProductionInput
  return typeof input.resourceTypeId === 'string'
    && isOptionalQuantity(input.required)
    && isOptionalQuantity(input.available)
    && isOptionalInterval(input.interval)
    && (input.optional === undefined || typeof input.optional === 'boolean')
}

function isOutput(value: unknown): value is ProductionOutput {
  if (!value || typeof value !== 'object') return false
  const output = value as ProductionOutput
  const coefficient = output.coefficient
  return typeof output.resourceTypeId === 'string'
    && outputRoles.has(output.role)
    && isOptionalQuantity(output.expected)
    && isOptionalInterval(output.interval)
    && (coefficient === undefined || (
      typeof coefficient.inputResourceTypeId === 'string'
      && typeof coefficient.per === 'number'
      && typeof coefficient.unitId === 'string'
    ))
}

function isActual(value: unknown): value is ProductionActual {
  if (!value || typeof value !== 'object') return false
  const actual = value as ProductionActual
  return typeof actual.resourceTypeId === 'string' && isOptionalQuantity(actual.quantity) && actual.quantity !== undefined && isOptionalInterval(actual.interval)
}

function isOptionalQuantity(value: ProductionQuantity | undefined): boolean {
  return value === undefined || (typeof value.unitId === 'string' && typeof value.value === 'number' && Number.isFinite(value.value))
}

function isOptionalInterval(value: ProductionInterval | undefined): boolean {
  return value === undefined || (typeof value.unitId === 'string' && typeof value.value === 'number' && Number.isFinite(value.value))
}
