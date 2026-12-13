import type { CityDraft } from './layout'
import { neoterraCityId } from './city-plan'
import type { CityObject } from './types'
import type { FlowSegment } from './flows'
import { builtinQuantityLibrary } from './quantity/library'
import { convertValue, findUnit } from './quantity/definitions'
import {
  calculateReservoirStock,
  isReservoirFacility,
  surfaceFreshwaterResourceId,
  waterFlowUnitIds,
  waterIntervalUnitIds,
  waterVolumeUnitIds,
  type ReservoirRecord,
  type WaterFlowUnitId,
  type WaterInterval,
  type WaterIntervalUnitId,
  type WaterQuantity,
  type WaterVolume,
  type WaterVolumeUnitId,
} from './water-storage'

/** A junction on a surface-freshwater main. It is not the city distribution center and not a treatment plant. */
export const waterDistributionFacilityType = 'water-distribution'

export const neoterraDistributionObjectId = 'object:neoterra:water-distribution'
export const neoterraReservoirObjectId = 'object:neoterra:reservoir'

export type WaterDistributionRecord = {
  objectId: string
  reservoirObjectId: string
  resourceTypeId: typeof surfaceFreshwaterResourceId
  /** Volume supplied for this interval. Absent until entered. It is the reservoir outflow, not a second supply. */
  input?: WaterVolume
  requested?: WaterVolume
  /** A volume limit, or a flow that needs `interval` before it becomes a volume. */
  capacity?: WaterQuantity
  interval?: WaterInterval
  /** Fraction of the water sent that is lost. Absent is not zero. */
  loss?: number
  /** Absent is not out of service. False means the main delivers nothing. */
  inService?: boolean
}

export type WaterDistributionReport =
  | {
      status: 'ready'
      resourceTypeId: typeof surfaceFreshwaterResourceId
      inputCubicMetres: number
      capacityCubicMetres: number
      requestedCubicMetres: number
      lossFraction: number
      lossCubicMetres: number
      deliveredCubicMetres: number
      unmetRequestedCubicMetres: number
      unusedInputCubicMetres: number
    }
  | {
      status: 'unavailable'
      resourceTypeId: typeof surfaceFreshwaterResourceId
      missing: string[]
      outOfService: boolean
    }
  | {
      status: 'invalid'
      resourceTypeId: string
      reason: 'unknown-resource' | 'negative-value' | 'incompatible-unit' | 'non-finite' | 'loss-range' | 'supply-mismatch' | 'reservoir-invalid'
    }

type QuantityRead =
  | { ok: true; cubicMetres: number }
  | { ok: false; status: 'unavailable'; missing: string[] }
  | { ok: false; status: 'invalid'; reason: 'negative-value' | 'incompatible-unit' | 'non-finite' }

export function isWaterDistributionFacility(object: { facilityType?: string }): boolean {
  return object.facilityType === waterDistributionFacilityType
}

/** Infrastructure only. No volume, capacity, or loss. */
export function demoWaterDistribution(cityId: string, objectIds: ReadonlySet<string>): WaterDistributionRecord[] | undefined {
  if (cityId !== neoterraCityId) return undefined
  if (!objectIds.has(neoterraDistributionObjectId) || !objectIds.has(neoterraReservoirObjectId)) return undefined
  return [{
    objectId: neoterraDistributionObjectId,
    reservoirObjectId: neoterraReservoirObjectId,
    resourceTypeId: surfaceFreshwaterResourceId,
  }]
}

export function calculateWaterDistribution(input: {
  resourceTypeId: string
  input?: WaterVolume
  requested?: WaterVolume
  capacity?: WaterQuantity
  interval?: WaterInterval
  loss?: number
  inService?: boolean
}): WaterDistributionReport {
  if (input.resourceTypeId !== surfaceFreshwaterResourceId) {
    return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: 'unknown-resource' }
  }
  if (input.loss !== undefined && (!Number.isFinite(input.loss) || input.loss < 0 || input.loss > 1)) {
    return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: input.loss < 0 || input.loss > 1 ? 'loss-range' : 'non-finite' }
  }
  const supplied = input.input ? readVolume(input.input) : { ok: false as const, status: 'unavailable' as const, missing: ['input'] }
  const requested = input.requested ? readVolume(input.requested) : { ok: false as const, status: 'unavailable' as const, missing: ['requested'] }
  const capacity = input.capacity ? readCapacity(input.capacity, input.interval) : { ok: false as const, status: 'unavailable' as const, missing: ['capacity'] }
  for (const read of [supplied, requested, capacity]) {
    if (!read.ok && read.status === 'invalid') {
      return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: read.reason }
    }
  }
  if (input.inService === false) {
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: missingOf(supplied, requested, capacity, input.loss), outOfService: true }
  }
  const missing = missingOf(supplied, requested, capacity, input.loss)
  if (missing.length > 0 || !supplied.ok || !requested.ok || !capacity.ok || input.loss === undefined) {
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing, outOfService: false }
  }
  return readyDistribution(supplied.cubicMetres, requested.cubicMetres, capacity.cubicMetres, input.loss)
}

/**
 * The reservoir outflow that actually left the basin is the distribution input.
 * This reads `calculateReservoirStock` and does not run it a second time to subtract delivery.
 */
export function reportCityDistribution(record: WaterDistributionRecord, reservoir: ReservoirRecord | undefined): WaterDistributionReport {
  if (record.resourceTypeId !== surfaceFreshwaterResourceId) {
    return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: 'unknown-resource' }
  }
  if (!reservoir || reservoir.objectId !== record.reservoirObjectId) {
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['reservoir-outflow'], outOfService: record.inService === false }
  }
  const stock = calculateReservoirStock(reservoir)
  if (stock.status === 'invalid') {
    return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: 'reservoir-invalid' }
  }
  if (stock.status !== 'ready') {
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['reservoir-outflow'], outOfService: record.inService === false }
  }
  const supplied = stock.outflowCubicMetres - stock.unmetOutflowCubicMetres
  if (record.input) {
    const entered = readVolume(record.input)
    if (!entered.ok && entered.status === 'invalid') {
      return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: entered.reason }
    }
    if (entered.ok && Math.abs(entered.cubicMetres - supplied) > 1e-6) {
      return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: 'supply-mismatch' }
    }
  }
  return calculateWaterDistribution({
    resourceTypeId: record.resourceTypeId,
    input: { unitId: 'unit:m3', value: supplied },
    requested: record.requested,
    capacity: record.capacity,
    interval: record.interval,
    loss: record.loss,
    inService: record.inService,
  })
}

export function distributionInfrastructureSegments(
  records: readonly WaterDistributionRecord[] | undefined,
  reservoirs: readonly ReservoirRecord[] | undefined,
  objects: readonly CityObject[],
  color: string,
): FlowSegment[] {
  if (!records || records.length === 0) return []
  const byId = new Map(objects.map((object) => [object.id, object]))
  const segments: FlowSegment[] = []
  for (const record of records) {
    const from = byId.get(record.reservoirObjectId)
    const to = byId.get(record.objectId)
    if (!from || !to) continue
    const reservoir = reservoirs?.find((item) => item.objectId === record.reservoirObjectId)
    const report = reportCityDistribution(record, reservoir)
    segments.push({
      flowId: `water-main:${record.objectId}`,
      resourceTypeId: surfaceFreshwaterResourceId,
      color,
      from: from.placement.position,
      to: to.placement.position,
      infrastructure: report.status !== 'ready',
    })
  }
  return segments
}

export function setWaterDistribution(draft: CityDraft, record: WaterDistributionRecord): CityDraft | { error: string } {
  const issue = distributionIssue(draft, record)
  if (issue) return { error: issue }
  const waterDistribution = [
    ...(draft.waterDistribution ?? []).filter((item) => item.objectId !== record.objectId),
    compactDistribution(record),
  ]
  return { ...draft, waterDistribution }
}

export function clearWaterDistribution(draft: CityDraft, objectId: string): CityDraft {
  return dropWaterDistribution(draft, objectId)
}

export function dropWaterDistribution(draft: CityDraft, objectId: string): CityDraft {
  if (!draft.waterDistribution) return draft
  const waterDistribution = draft.waterDistribution.filter((item) => item.objectId !== objectId && item.reservoirObjectId !== objectId)
  const next: CityDraft = { ...draft }
  if (waterDistribution.length === 0) delete next.waterDistribution
  else next.waterDistribution = waterDistribution
  return next
}

export function isWaterDistributionRecord(value: unknown): value is WaterDistributionRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as WaterDistributionRecord
  return typeof record.objectId === 'string'
    && typeof record.reservoirObjectId === 'string'
    && record.resourceTypeId === surfaceFreshwaterResourceId
    && (record.input === undefined || isVolume(record.input))
    && (record.requested === undefined || isVolume(record.requested))
    && (record.capacity === undefined || isQuantity(record.capacity))
    && (record.interval === undefined || isInterval(record.interval))
    && (record.loss === undefined || (typeof record.loss === 'number' && Number.isFinite(record.loss) && record.loss >= 0 && record.loss <= 1))
    && (record.inService === undefined || typeof record.inService === 'boolean')
}

export function distributionRecordFromFields(objectId: string, reservoirObjectId: string, fields: {
  input: string
  inputUnitId: string
  requested: string
  requestedUnitId: string
  capacityKind: string
  capacity: string
  capacityUnitId: string
  intervalValue: string
  intervalUnitId: string
  loss: string
  inService: string
}): { ok: true; record: WaterDistributionRecord } | { ok: false; error: string } {
  if (!reservoirObjectId) return { ok: false, error: 'Choose the reservoir this main leaves.' }
  const input = readVolumeField('Input volume', fields.input, fields.inputUnitId)
  if (!input.ok) return input
  const requested = readVolumeField('Requested delivery', fields.requested, fields.requestedUnitId)
  if (!requested.ok) return requested
  const capacity = readQuantityField(fields.capacityKind, fields.capacity, fields.capacityUnitId)
  if (!capacity.ok) return capacity
  const interval = readIntervalField(fields.intervalValue, fields.intervalUnitId)
  if (!interval.ok) return interval
  const loss = readLossField(fields.loss)
  if (!loss.ok) return loss
  const service = readServiceField(fields.inService)
  if (!service.ok) return service
  return {
    ok: true,
    record: {
      objectId,
      reservoirObjectId,
      resourceTypeId: surfaceFreshwaterResourceId,
      ...(input.volume ? { input: input.volume } : {}),
      ...(requested.volume ? { requested: requested.volume } : {}),
      ...(capacity.quantity ? { capacity: capacity.quantity } : {}),
      ...(interval.interval ? { interval: interval.interval } : {}),
      ...(loss.loss === undefined ? {} : { loss: loss.loss }),
      ...(service.inService === undefined ? {} : { inService: service.inService }),
    },
  }
}

function readyDistribution(input: number, requested: number, capacity: number, loss: number): WaterDistributionReport {
  if (requested === 0) {
    return {
      status: 'ready',
      resourceTypeId: surfaceFreshwaterResourceId,
      inputCubicMetres: input,
      capacityCubicMetres: capacity,
      requestedCubicMetres: 0,
      lossFraction: loss,
      lossCubicMetres: 0,
      deliveredCubicMetres: 0,
      unmetRequestedCubicMetres: 0,
      unusedInputCubicMetres: input,
    }
  }
  const admitted = Math.min(input, capacity)
  const retention = 1 - loss
  const sent = retention === 0 ? admitted : Math.min(admitted, requested / retention)
  const lossCubicMetres = sent * loss
  const deliveredCubicMetres = sent - lossCubicMetres
  return {
    status: 'ready',
    resourceTypeId: surfaceFreshwaterResourceId,
    inputCubicMetres: input,
    capacityCubicMetres: capacity,
    requestedCubicMetres: requested,
    lossFraction: loss,
    lossCubicMetres,
    deliveredCubicMetres,
    unmetRequestedCubicMetres: requested - deliveredCubicMetres,
    unusedInputCubicMetres: input - sent,
  }
}

function missingOf(supplied: QuantityRead, requested: QuantityRead, capacity: QuantityRead, loss: number | undefined): string[] {
  const missing: string[] = []
  if (!supplied.ok && supplied.status === 'unavailable') missing.push(...supplied.missing)
  if (!requested.ok && requested.status === 'unavailable') missing.push(...requested.missing)
  if (!capacity.ok && capacity.status === 'unavailable') missing.push(...capacity.missing)
  if (loss === undefined) missing.push('loss')
  return [...new Set(missing)]
}

function readCapacity(quantity: WaterQuantity, interval: WaterInterval | undefined): QuantityRead {
  if (quantity.kind === 'volume') return readVolume(quantity.volume)
  if (!Number.isFinite(quantity.flow.value)) return { ok: false, status: 'invalid', reason: 'non-finite' }
  if (quantity.flow.value < 0) return { ok: false, status: 'invalid', reason: 'negative-value' }
  if (!interval) return { ok: false, status: 'unavailable', missing: ['interval'] }
  if (!Number.isFinite(interval.value)) return { ok: false, status: 'invalid', reason: 'non-finite' }
  if (interval.value < 0) return { ok: false, status: 'invalid', reason: 'negative-value' }
  const perSecond = convert(quantity.flow.value, quantity.flow.unitId, 'unit:m3-s')
  const seconds = convert(interval.value, interval.unitId, 'unit:s')
  if (!perSecond.ok || !seconds.ok) return { ok: false, status: 'invalid', reason: 'incompatible-unit' }
  return { ok: true, cubicMetres: perSecond.value * seconds.value }
}

function readVolume(volume: WaterVolume): QuantityRead {
  if (!Number.isFinite(volume.value)) return { ok: false, status: 'invalid', reason: 'non-finite' }
  if (volume.value < 0) return { ok: false, status: 'invalid', reason: 'negative-value' }
  const cubic = convert(volume.value, volume.unitId, 'unit:m3')
  if (!cubic.ok) return { ok: false, status: 'invalid', reason: 'incompatible-unit' }
  return { ok: true, cubicMetres: cubic.value }
}

function convert(value: number, fromId: string, toId: string): { ok: true; value: number } | { ok: false } {
  const from = findUnit(builtinQuantityLibrary, fromId)
  const to = findUnit(builtinQuantityLibrary, toId)
  if (!from || !to) return { ok: false }
  return convertValue(value, from, to)
}

function distributionIssue(draft: CityDraft, record: WaterDistributionRecord): string | undefined {
  const object = draft.objects.find((item) => item.id === record.objectId)
  if (!object) return 'That object is not in this city.'
  if (!isWaterDistributionFacility(object)) return 'A distribution account belongs on a water distribution node.'
  const reservoir = draft.objects.find((item) => item.id === record.reservoirObjectId)
  if (!reservoir || !isReservoirFacility(reservoir)) return 'Choose a surface-water reservoir.'
  if (record.objectId === record.reservoirObjectId) return 'The main has to leave the reservoir for another object.'
  if (record.resourceTypeId !== surfaceFreshwaterResourceId) return 'This main carries surface freshwater.'
  if (record.loss !== undefined && (!Number.isFinite(record.loss) || record.loss < 0 || record.loss > 1)) {
    return 'Distribution loss must be a fraction from 0 to 1. Leave it empty when it is not set.'
  }
  return undefined
}

function compactDistribution(record: WaterDistributionRecord): WaterDistributionRecord {
  const stored: WaterDistributionRecord = {
    objectId: record.objectId,
    reservoirObjectId: record.reservoirObjectId,
    resourceTypeId: surfaceFreshwaterResourceId,
  }
  if (record.input) stored.input = record.input
  if (record.requested) stored.requested = record.requested
  if (record.capacity) stored.capacity = record.capacity
  if (record.interval) stored.interval = record.interval
  if (record.loss !== undefined) stored.loss = record.loss
  if (record.inService !== undefined) stored.inService = record.inService
  return stored
}

function readVolumeField(label: string, raw: string, unitId: string): { ok: true; volume?: WaterVolume } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return { ok: false, error: `${label} must be a number.` }
  if (value < 0) return { ok: false, error: `${label} must be zero or greater. Leave the field empty when it is not set.` }
  if (!isVolumeUnit(unitId)) return { ok: false, error: `${label} uses a volume from the quantity library.` }
  return { ok: true, volume: { unitId, value } }
}

function readQuantityField(kind: string, raw: string, unitId: string): { ok: true; quantity?: WaterQuantity } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return { ok: false, error: 'Capacity must be a number.' }
  if (value < 0) return { ok: false, error: 'Capacity must be zero or greater. Leave the field empty when it is not set.' }
  if (kind === 'flow') {
    if (!isFlowUnit(unitId)) return { ok: false, error: 'Capacity uses a volume flow from the quantity library.' }
    return { ok: true, quantity: { kind: 'flow', flow: { unitId, value } } }
  }
  if (!isVolumeUnit(unitId)) return { ok: false, error: 'Capacity uses a volume from the quantity library.' }
  return { ok: true, quantity: { kind: 'volume', volume: { unitId, value } } }
}

function readIntervalField(raw: string, unitId: string): { ok: true; interval?: WaterInterval } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return { ok: false, error: 'Interval must be a number.' }
  if (value < 0) return { ok: false, error: 'Interval must be zero or greater. Leave the field empty when it is not set.' }
  if (!isIntervalUnit(unitId)) return { ok: false, error: 'Interval uses seconds, hours, or days.' }
  return { ok: true, interval: { unitId, value } }
}

function readLossField(raw: string): { ok: true; loss?: number } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true }
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    return { ok: false, error: 'Distribution loss must be a fraction from 0 to 1. Leave it empty when it is not set.' }
  }
  return { ok: true, loss: value }
}

function readServiceField(raw: string): { ok: true; inService?: boolean } | { ok: false; error: string } {
  if (raw === '' || raw === 'unset') return { ok: true }
  if (raw === 'true') return { ok: true, inService: true }
  if (raw === 'false') return { ok: true, inService: false }
  return { ok: false, error: 'Service state must be unset, in service, or out of service.' }
}

function isVolume(value: unknown): value is WaterVolume {
  if (!value || typeof value !== 'object') return false
  const volume = value as WaterVolume
  return isVolumeUnit(volume.unitId) && typeof volume.value === 'number' && Number.isFinite(volume.value) && volume.value >= 0
}

function isQuantity(value: unknown): value is WaterQuantity {
  if (!value || typeof value !== 'object') return false
  const quantity = value as WaterQuantity
  if (quantity.kind === 'volume') return isVolume(quantity.volume)
  if (quantity.kind === 'flow') {
    return !!quantity.flow && isFlowUnit(quantity.flow.unitId) && typeof quantity.flow.value === 'number' && Number.isFinite(quantity.flow.value) && quantity.flow.value >= 0
  }
  return false
}

function isInterval(value: unknown): value is WaterInterval {
  if (!value || typeof value !== 'object') return false
  const interval = value as WaterInterval
  return isIntervalUnit(interval.unitId) && typeof interval.value === 'number' && Number.isFinite(interval.value) && interval.value >= 0
}

function isVolumeUnit(value: string): value is WaterVolumeUnitId {
  return (waterVolumeUnitIds as readonly string[]).includes(value)
}

function isFlowUnit(value: string): value is WaterFlowUnitId {
  return (waterFlowUnitIds as readonly string[]).includes(value)
}

function isIntervalUnit(value: string): value is WaterIntervalUnitId {
  return (waterIntervalUnitIds as readonly string[]).includes(value)
}
