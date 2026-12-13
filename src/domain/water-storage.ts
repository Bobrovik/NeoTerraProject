import type { CityDraft } from './layout'
import { builtinQuantityLibrary } from './quantity/library'
import { convertValue, findUnit } from './quantity/definitions'

/** The catalog card for water a city can draw from a river, lake, or reservoir. Not drinking water. */
export const surfaceFreshwaterResourceId = 'resource:water.surface-freshwater'

export const waterSourceFacilityType = 'water-source'
export const reservoirFacilityType = 'reservoir'

export const waterVolumeUnitIds = ['unit:m3', 'unit:L'] as const
export const waterFlowUnitIds = ['unit:m3-s', 'unit:m3-h'] as const
export const waterIntervalUnitIds = ['unit:s', 'unit:h', 'unit:d'] as const

export type WaterVolumeUnitId = (typeof waterVolumeUnitIds)[number]
export type WaterFlowUnitId = (typeof waterFlowUnitIds)[number]
export type WaterIntervalUnitId = (typeof waterIntervalUnitIds)[number]

export type WaterVolume = { unitId: WaterVolumeUnitId; value: number }
export type WaterFlow = { unitId: WaterFlowUnitId; value: number }
export type WaterQuantity = { kind: 'volume'; volume: WaterVolume } | { kind: 'flow'; flow: WaterFlow }
export type WaterInterval = { unitId: WaterIntervalUnitId; value: number }

export type WaterSourceRecord = {
  objectId: string
  resourceTypeId: typeof surfaceFreshwaterResourceId
  availability?: WaterQuantity
  interval?: WaterInterval
  /** Absent is not out of service. False means the entered quantity is not available. */
  inService?: boolean
}

export type ReservoirStockInput = {
  objectId?: string
  resourceTypeId: typeof surfaceFreshwaterResourceId
  stock?: WaterVolume
  capacity?: WaterVolume
  inflow?: WaterQuantity
  outflow?: WaterQuantity
  interval?: WaterInterval
}

export type ReservoirRecord = ReservoirStockInput & {
  objectId: string
}

export type WaterSourceReport =
  | {
      status: 'ready'
      resourceTypeId: typeof surfaceFreshwaterResourceId
      cubicMetres: number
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
      reason: 'unknown-resource' | 'negative-value' | 'incompatible-unit' | 'non-finite'
    }

export type ReservoirReport =
  | {
      status: 'ready'
      resourceTypeId: typeof surfaceFreshwaterResourceId
      startingCubicMetres: number
      capacityCubicMetres: number
      inflowCubicMetres: number
      outflowCubicMetres: number
      endingCubicMetres: number
      remainingCubicMetres: number
      overflowCubicMetres: number
      unmetOutflowCubicMetres: number
    }
  | {
      status: 'unavailable'
      resourceTypeId: typeof surfaceFreshwaterResourceId
      missing: string[]
    }
  | {
      status: 'invalid'
      resourceTypeId: string
      reason: 'unknown-resource' | 'negative-value' | 'incompatible-unit' | 'non-finite' | 'stock-above-capacity'
    }

type QuantityRead =
  | { ok: true; cubicMetres: number }
  | { ok: false; status: 'unavailable'; missing: string[] }
  | { ok: false; status: 'invalid'; reason: 'negative-value' | 'incompatible-unit' | 'non-finite' }

export function isWaterSourceFacility(object: { facilityType?: string }): boolean {
  return object.facilityType === waterSourceFacilityType
}

export function isReservoirFacility(object: { facilityType?: string }): boolean {
  return object.facilityType === reservoirFacilityType
}

export function reportWaterSource(record: Pick<WaterSourceRecord, 'resourceTypeId' | 'availability' | 'interval' | 'inService'> | WaterSourceRecord): WaterSourceReport {
  if (record.resourceTypeId !== surfaceFreshwaterResourceId) {
    return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: 'unknown-resource' }
  }
  const read = record.availability ? readQuantity(record.availability, record.interval) : { ok: false as const, status: 'unavailable' as const, missing: ['availability'] }
  if (!read.ok && read.status === 'invalid') {
    return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: read.reason }
  }
  if (record.inService === false) {
    return {
      status: 'unavailable',
      resourceTypeId: surfaceFreshwaterResourceId,
      missing: read.ok ? [] : read.missing,
      outOfService: true,
    }
  }
  if (!read.ok) {
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: read.missing, outOfService: false }
  }
  return { status: 'ready', resourceTypeId: surfaceFreshwaterResourceId, cubicMetres: read.cubicMetres }
}

export function calculateReservoirStock(record: ReservoirStockInput): ReservoirReport {
  if (record.resourceTypeId !== surfaceFreshwaterResourceId) {
    return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: 'unknown-resource' }
  }
  const missing: string[] = []
  if (!record.stock) missing.push('stock')
  if (!record.capacity) missing.push('capacity')
  if (!record.inflow) missing.push('inflow')
  if (!record.outflow) missing.push('outflow')
  const stock = record.stock ? readVolume(record.stock) : undefined
  const capacity = record.capacity ? readVolume(record.capacity) : undefined
  const inflow = record.inflow ? readQuantity(record.inflow, record.interval) : undefined
  const outflow = record.outflow ? readQuantity(record.outflow, record.interval) : undefined
  for (const read of [stock, capacity, inflow, outflow]) {
    if (read && !read.ok && read.status === 'invalid') {
      return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: read.reason }
    }
  }
  if (inflow && !inflow.ok && inflow.status === 'unavailable') missing.push(...inflow.missing)
  if (outflow && !outflow.ok && outflow.status === 'unavailable') missing.push(...outflow.missing)
  if (missing.length > 0 || !stock?.ok || !capacity?.ok || !inflow?.ok || !outflow?.ok) {
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: unique(missing) }
  }
  if (stock.cubicMetres > capacity.cubicMetres) {
    return { status: 'invalid', resourceTypeId: record.resourceTypeId, reason: 'stock-above-capacity' }
  }
  const available = stock.cubicMetres + inflow.cubicMetres
  const unmetOutflowCubicMetres = outflow.cubicMetres > available ? outflow.cubicMetres - available : 0
  const delivered = outflow.cubicMetres - unmetOutflowCubicMetres
  const proposed = available - delivered
  const overflowCubicMetres = proposed > capacity.cubicMetres ? proposed - capacity.cubicMetres : 0
  const endingCubicMetres = proposed - overflowCubicMetres
  return {
    status: 'ready',
    resourceTypeId: surfaceFreshwaterResourceId,
    startingCubicMetres: stock.cubicMetres,
    capacityCubicMetres: capacity.cubicMetres,
    inflowCubicMetres: inflow.cubicMetres,
    outflowCubicMetres: outflow.cubicMetres,
    endingCubicMetres,
    remainingCubicMetres: capacity.cubicMetres - endingCubicMetres,
    overflowCubicMetres,
    unmetOutflowCubicMetres,
  }
}

export function setWaterSource(draft: CityDraft, record: WaterSourceRecord): CityDraft | { error: string } {
  const issue = sourceIssue(draft, record)
  if (issue) return { error: issue }
  const waterSources = [...(draft.waterSources ?? []).filter((item) => item.objectId !== record.objectId), compactSource(record)].filter((item) => item !== undefined)
  return assignList(draft, 'waterSources', waterSources)
}

export function clearWaterSource(draft: CityDraft, objectId: string): CityDraft {
  return assignList(draft, 'waterSources', (draft.waterSources ?? []).filter((item) => item.objectId !== objectId))
}

export function setReservoir(draft: CityDraft, record: ReservoirRecord): CityDraft | { error: string } {
  const issue = reservoirIssue(draft, record)
  if (issue) return { error: issue }
  const reservoirs = [...(draft.reservoirs ?? []).filter((item) => item.objectId !== record.objectId), compactReservoir(record)].filter((item) => item !== undefined)
  return assignList(draft, 'reservoirs', reservoirs)
}

export function clearReservoir(draft: CityDraft, objectId: string): CityDraft {
  return assignList(draft, 'reservoirs', (draft.reservoirs ?? []).filter((item) => item.objectId !== objectId))
}

export function dropWaterAccounts(draft: CityDraft, objectId: string): CityDraft {
  return clearReservoir(clearWaterSource(draft, objectId), objectId)
}

export function isWaterSourceRecord(value: unknown): value is WaterSourceRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as WaterSourceRecord
  return typeof record.objectId === 'string'
    && record.resourceTypeId === surfaceFreshwaterResourceId
    && (record.availability === undefined || isWaterQuantity(record.availability))
    && (record.interval === undefined || isWaterInterval(record.interval))
    && (record.inService === undefined || typeof record.inService === 'boolean')
}

export function isReservoirRecord(value: unknown): value is ReservoirRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as ReservoirRecord
  return typeof record.objectId === 'string'
    && record.resourceTypeId === surfaceFreshwaterResourceId
    && (record.stock === undefined || isWaterVolume(record.stock))
    && (record.capacity === undefined || isWaterVolume(record.capacity))
    && (record.inflow === undefined || isWaterQuantity(record.inflow))
    && (record.outflow === undefined || isWaterQuantity(record.outflow))
    && (record.interval === undefined || isWaterInterval(record.interval))
}

export function sourceRecordFromFields(objectId: string, fields: {
  kind: string
  value: string
  unitId: string
  intervalValue: string
  intervalUnitId: string
  inService: string
}): { ok: true; record: WaterSourceRecord | undefined } | { ok: false; error: string } {
  const availability = readQuantityField(fields.kind, fields.value, fields.unitId)
  if (!availability.ok) return availability
  const interval = readIntervalField(fields.intervalValue, fields.intervalUnitId)
  if (!interval.ok) return interval
  const service = readServiceField(fields.inService)
  if (!service.ok) return service
  if (!availability.quantity && !interval.interval && service.inService === undefined) {
    return { ok: true, record: undefined }
  }
  return {
    ok: true,
    record: {
      objectId,
      resourceTypeId: surfaceFreshwaterResourceId,
      ...(availability.quantity ? { availability: availability.quantity } : {}),
      ...(interval.interval ? { interval: interval.interval } : {}),
      ...(service.inService === undefined ? {} : { inService: service.inService }),
    },
  }
}

export function reservoirRecordFromFields(objectId: string, fields: {
  stock: string
  stockUnitId: string
  capacity: string
  capacityUnitId: string
  inflowKind: string
  inflow: string
  inflowUnitId: string
  outflowKind: string
  outflow: string
  outflowUnitId: string
  intervalValue: string
  intervalUnitId: string
}): { ok: true; record: ReservoirRecord | undefined } | { ok: false; error: string } {
  const stock = readVolumeField('Stored stock', fields.stock, fields.stockUnitId)
  if (!stock.ok) return stock
  const capacity = readVolumeField('Storage capacity', fields.capacity, fields.capacityUnitId)
  if (!capacity.ok) return capacity
  const inflow = readQuantityField(fields.inflowKind, fields.inflow, fields.inflowUnitId, 'Inflow')
  if (!inflow.ok) return inflow
  const outflow = readQuantityField(fields.outflowKind, fields.outflow, fields.outflowUnitId, 'Outflow')
  if (!outflow.ok) return outflow
  const interval = readIntervalField(fields.intervalValue, fields.intervalUnitId)
  if (!interval.ok) return interval
  if (!stock.volume && !capacity.volume && !inflow.quantity && !outflow.quantity && !interval.interval) {
    return { ok: true, record: undefined }
  }
  return {
    ok: true,
    record: {
      objectId,
      resourceTypeId: surfaceFreshwaterResourceId,
      ...(stock.volume ? { stock: stock.volume } : {}),
      ...(capacity.volume ? { capacity: capacity.volume } : {}),
      ...(inflow.quantity ? { inflow: inflow.quantity } : {}),
      ...(outflow.quantity ? { outflow: outflow.quantity } : {}),
      ...(interval.interval ? { interval: interval.interval } : {}),
    },
  }
}

function readQuantity(quantity: WaterQuantity, interval: WaterInterval | undefined): QuantityRead {
  if (quantity.kind === 'volume') return readVolume(quantity.volume)
  if (!isFiniteNumber(quantity.flow.value)) return { ok: false, status: 'invalid', reason: 'non-finite' }
  if (quantity.flow.value < 0) return { ok: false, status: 'invalid', reason: 'negative-value' }
  if (!interval) return { ok: false, status: 'unavailable', missing: ['interval'] }
  if (!isFiniteNumber(interval.value)) return { ok: false, status: 'invalid', reason: 'non-finite' }
  if (interval.value < 0) return { ok: false, status: 'invalid', reason: 'negative-value' }
  const perSecond = convert(quantity.flow.value, quantity.flow.unitId, 'unit:m3-s')
  const seconds = convert(interval.value, interval.unitId, 'unit:s')
  if (!perSecond.ok || !seconds.ok) return { ok: false, status: 'invalid', reason: 'incompatible-unit' }
  return { ok: true, cubicMetres: perSecond.value * seconds.value }
}

function readVolume(volume: WaterVolume): QuantityRead {
  if (!isFiniteNumber(volume.value)) return { ok: false, status: 'invalid', reason: 'non-finite' }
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

function sourceIssue(draft: CityDraft, record: WaterSourceRecord): string | undefined {
  const object = draft.objects.find((item) => item.id === record.objectId)
  if (!object) return 'That object is not in this city.'
  if (!isWaterSourceFacility(object)) return 'A source account belongs on a water source.'
  if (record.resourceTypeId !== surfaceFreshwaterResourceId) return 'This source uses surface freshwater.'
  return quantityIssue(record.availability) ?? intervalIssue(record.interval)
}

function reservoirIssue(draft: CityDraft, record: ReservoirRecord): string | undefined {
  const object = draft.objects.find((item) => item.id === record.objectId)
  if (!object) return 'That object is not in this city.'
  if (!isReservoirFacility(object)) return 'A reservoir account belongs on a reservoir.'
  if (record.resourceTypeId !== surfaceFreshwaterResourceId) return 'This reservoir stores surface freshwater.'
  return volumeIssue('Stored stock', record.stock)
    ?? volumeIssue('Storage capacity', record.capacity)
    ?? quantityIssue(record.inflow)
    ?? quantityIssue(record.outflow)
    ?? intervalIssue(record.interval)
}

function quantityIssue(quantity: WaterQuantity | undefined): string | undefined {
  if (!quantity) return undefined
  return quantity.kind === 'volume' ? volumeIssue('Quantity', quantity.volume) : numberIssue('Quantity', quantity.flow.value)
}

function volumeIssue(label: string, volume: WaterVolume | undefined): string | undefined {
  if (!volume) return undefined
  return numberIssue(label, volume.value)
}

function intervalIssue(interval: WaterInterval | undefined): string | undefined {
  if (!interval) return undefined
  return numberIssue('Interval', interval.value)
}

function numberIssue(label: string, value: number): string | undefined {
  if (!isFiniteNumber(value)) return `${label} must be a number.`
  if (value < 0) return `${label} must be zero or greater. Leave the field empty when it is not set.`
  return undefined
}

function compactSource(record: WaterSourceRecord): WaterSourceRecord | undefined {
  const stored: WaterSourceRecord = { objectId: record.objectId, resourceTypeId: surfaceFreshwaterResourceId }
  if (record.availability) stored.availability = record.availability
  if (record.interval) stored.interval = record.interval
  if (record.inService !== undefined) stored.inService = record.inService
  if (!stored.availability && !stored.interval && stored.inService === undefined) return undefined
  return stored
}

function compactReservoir(record: ReservoirRecord): ReservoirRecord | undefined {
  const stored: ReservoirRecord = { objectId: record.objectId, resourceTypeId: surfaceFreshwaterResourceId }
  if (record.stock) stored.stock = record.stock
  if (record.capacity) stored.capacity = record.capacity
  if (record.inflow) stored.inflow = record.inflow
  if (record.outflow) stored.outflow = record.outflow
  if (record.interval) stored.interval = record.interval
  if (!stored.stock && !stored.capacity && !stored.inflow && !stored.outflow && !stored.interval) return undefined
  return stored
}

function assignList<Key extends 'waterSources' | 'reservoirs'>(draft: CityDraft, key: Key, list: CityDraft[Key]): CityDraft {
  const next: CityDraft = { ...draft }
  if (!list || list.length === 0) {
    delete next[key]
    return next
  }
  next[key] = list
  return next
}

function readQuantityField(kind: string, raw: string, unitId: string, label = 'Availability'): { ok: true; quantity?: WaterQuantity } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return { ok: false, error: `${label} must be a number.` }
  if (value < 0) return { ok: false, error: `${label} must be zero or greater. Leave the field empty when it is not set.` }
  if (kind === 'flow') {
    if (!isFlowUnit(unitId)) return { ok: false, error: `${label} uses a volume flow from the quantity library.` }
    return { ok: true, quantity: { kind: 'flow', flow: { unitId, value } } }
  }
  if (!isVolumeUnit(unitId)) return { ok: false, error: `${label} uses a volume from the quantity library.` }
  return { ok: true, quantity: { kind: 'volume', volume: { unitId, value } } }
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

function readIntervalField(raw: string, unitId: string): { ok: true; interval?: WaterInterval } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return { ok: false, error: 'Interval must be a number.' }
  if (value < 0) return { ok: false, error: 'Interval must be zero or greater. Leave the field empty when it is not set.' }
  if (!isIntervalUnit(unitId)) return { ok: false, error: 'Interval uses seconds, hours, or days.' }
  return { ok: true, interval: { unitId, value } }
}

function readServiceField(raw: string): { ok: true; inService?: boolean } | { ok: false; error: string } {
  if (raw === '' || raw === 'unset') return { ok: true }
  if (raw === 'true') return { ok: true, inService: true }
  if (raw === 'false') return { ok: true, inService: false }
  return { ok: false, error: 'Service state must be unset, in service, or out of service.' }
}

function isWaterQuantity(value: unknown): value is WaterQuantity {
  if (!value || typeof value !== 'object') return false
  const quantity = value as WaterQuantity
  if (quantity.kind === 'volume') return isWaterVolume(quantity.volume)
  if (quantity.kind === 'flow') {
    return !!quantity.flow && isFlowUnit(quantity.flow.unitId) && isNonNegative(quantity.flow.value)
  }
  return false
}

function isWaterVolume(value: unknown): value is WaterVolume {
  if (!value || typeof value !== 'object') return false
  const volume = value as WaterVolume
  return isVolumeUnit(volume.unitId) && isNonNegative(volume.value)
}

function isWaterInterval(value: unknown): value is WaterInterval {
  if (!value || typeof value !== 'object') return false
  const interval = value as WaterInterval
  return isIntervalUnit(interval.unitId) && isNonNegative(interval.value)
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

function isNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isFiniteNumber(value: number): boolean {
  return typeof value === 'number' && Number.isFinite(value)
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
