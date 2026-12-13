import type { FlowSegment } from './flows'
import { builtinQuantityLibrary } from './quantity/library'
import { convertValue, findUnit } from './quantity/definitions'
import type { CityObject } from './types'
import { isResidentialHabitat } from './habitat-geometry'
import { neoterraCityId } from './city-plan'
import {
  reportCityDistribution,
  waterDistributionFacilityType,
  type WaterDistributionRecord,
} from './water-distribution'
import {
  calculateReservoirStock,
  surfaceFreshwaterResourceId,
  type ReservoirRecord,
} from './water-storage'

/** A surface-freshwater offtake. It is not the distribution node and not the city distribution center. */
export const surfaceWaterConsumerFacilityType = 'surface-water-consumer'
export const neoterraSurfaceConsumerObjectId = 'object:neoterra:surface-consumer'
export const neoterraSurfaceDemandId = 'demand:neoterra:surface-consumer'
export const neoterraHabitatPopulationId = 'population:neoterra:habitat-north'
export const neoterraHabitatPopulationObjectId = 'object:neoterra:habitat-north'

/** Smaller priority is served first. Equal priority breaks ties by demand id, ascending. */
export const allocationPolicyId = 'priority-ascending' as const

export type EconomyQuantity = { unitId: string; value: number }
export type EconomyInterval = { unitId: string; value: number }

/** A request for one resource over one interval. A missing requested quantity is not zero. */
export type ResourceDemandRecord = {
  id: string
  objectId: string
  resourceTypeId: string
  requested?: EconomyQuantity
  interval?: EconomyInterval
  /** Absent is not a default priority. */
  priority?: number
  /** Absent is not out of service. False excludes the consumer from allocation. */
  inService?: boolean
  /** `residential` or `essential` when the inspector saved that role. It does not change sort order. */
  category?: string
  /** The population record used when a request is derived. It does not replace an entered request. */
  populationId?: string
  /** Amount per person over `perCapitaInterval`. Absent is not zero. */
  perCapita?: EconomyQuantity
  perCapitaInterval?: EconomyInterval
}

/** People assigned to one residential object. A missing count is not zero. */
export type PopulationRecord = {
  id: string
  objectId: string
  count?: number
}

/** What was actually used. Absent is not zero, and it is not the allocation. */
export type ResourceConsumptionRecord = {
  demandId: string
  consumed?: EconomyQuantity
}

export type ConsumerAllocation = {
  demandId: string
  objectId: string
  inService: boolean
  priority?: number
  requested?: number
  allocated?: number
  unmet?: number
  consumption: ConsumptionReport
}

export type ConsumptionReport =
  | { status: 'ready'; consumed: number; unused: number }
  | { status: 'unavailable'; missing: ['consumption'] | ['allocation'] }
  | { status: 'invalid'; reason: 'exceeds-allocation' | 'incompatible-unit' | 'negative-value' | 'non-finite' }

export type ResourceEconomyReport =
  | {
      status: 'ready'
      resourceTypeId: string
      policy: typeof allocationPolicyId
      supplyUnitId: string
      supply: number
      intervalSeconds: number
      totalRequested: number
      totalAllocated: number
      totalUnmet: number
      remaining: number
      consumers: ConsumerAllocation[]
      /** Sum of requests whose stored category is residential. Omitted when none are in the result. */
      residentialRequested?: number
      /** Sum of requests whose stored category is essential. Omitted when none are in the result. */
      essentialRequested?: number
      /** Distribution loss already removed from delivered supply. It is not subtracted again. */
      distributionLoss?: number
      /** Reservoir ending stock. It is not the remaining unallocated supply. */
      reservoirEnding?: number
    }
  | { status: 'unavailable'; resourceTypeId: string; missing: string[] }
  | { status: 'invalid'; resourceTypeId: string; reason: 'incompatible-unit' | 'negative-value' | 'non-finite' | 'interval-mismatch' | 'resource-mismatch' }

type EconomyDraft = {
  objects: readonly { id: string; facilityType?: string; categoryId?: string; placement?: CityObject['placement'] }[]
  waterDistribution?: readonly WaterDistributionRecord[]
  reservoirs?: readonly ReservoirRecord[]
  resourceDemands?: readonly ResourceDemandRecord[]
  resourceConsumption?: readonly ResourceConsumptionRecord[]
  populations?: readonly PopulationRecord[]
}

export function isSurfaceWaterConsumer(object: { facilityType?: string }): boolean {
  return object.facilityType === surfaceWaterConsumerFacilityType
}

/** Identity only. No headcount. */
export function demoPopulations(cityId: string, objectIds: ReadonlySet<string>): PopulationRecord[] | undefined {
  if (cityId !== neoterraCityId || !objectIds.has(neoterraHabitatPopulationObjectId)) return undefined
  return [{ id: neoterraHabitatPopulationId, objectId: neoterraHabitatPopulationObjectId }]
}

/** Identity only. No requested quantity, interval, priority, or consumption. */
export function demoResourceDemands(cityId: string, objectIds: ReadonlySet<string>): ResourceDemandRecord[] | undefined {
  if (cityId !== neoterraCityId || !objectIds.has(neoterraSurfaceConsumerObjectId)) return undefined
  return [{
    id: neoterraSurfaceDemandId,
    objectId: neoterraSurfaceConsumerObjectId,
    resourceTypeId: surfaceFreshwaterResourceId,
  }]
}

export function isResourceDemandRecord(value: unknown): value is ResourceDemandRecord {
  if (!value || typeof value !== 'object') return false
  const demand = value as ResourceDemandRecord
  return typeof demand.id === 'string'
    && typeof demand.objectId === 'string'
    && typeof demand.resourceTypeId === 'string'
    && isOptionalQuantity(demand.requested)
    && isOptionalInterval(demand.interval)
    && (demand.priority === undefined || Number.isFinite(demand.priority))
    && (demand.inService === undefined || typeof demand.inService === 'boolean')
    && (demand.category === undefined || typeof demand.category === 'string')
    && (demand.populationId === undefined || typeof demand.populationId === 'string')
    && isOptionalQuantity(demand.perCapita)
    && isOptionalInterval(demand.perCapitaInterval)
}

export function isPopulationRecord(value: unknown): value is PopulationRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as PopulationRecord
  return typeof record.id === 'string'
    && typeof record.objectId === 'string'
    && (record.count === undefined || (typeof record.count === 'number' && Number.isFinite(record.count) && record.count >= 0))
}

export function isResourceConsumptionRecord(value: unknown): value is ResourceConsumptionRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as ResourceConsumptionRecord
  return typeof record.demandId === 'string' && isOptionalQuantity(record.consumed)
}

/**
 * Allocates one explicit supply across explicit demands.
 * A missing supply or a missing in-service demand does not produce totals.
 * Out-of-service consumers are listed and do not take supply.
 */
export function allocateResource(input: {
  resourceTypeId: string
  supply?: EconomyQuantity
  interval?: EconomyInterval
  demands: readonly ResourceDemandRecord[]
  consumption?: readonly ResourceConsumptionRecord[]
}): ResourceEconomyReport {
  if (!input.supply || !input.interval) {
    return { status: 'unavailable', resourceTypeId: input.resourceTypeId, missing: missingSupply(input.supply, input.interval) }
  }
  const supply = readQuantity(input.supply)
  const interval = readSeconds(input.interval)
  if (!supply.ok) return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: supply.reason }
  if (!interval.ok) return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: interval.reason }
  const missing: string[] = []
  const ready: { demand: ResourceDemandRecord; requested: number; priority: number }[] = []
  const consumers: ConsumerAllocation[] = []
  for (const demand of input.demands) {
    if (demand.resourceTypeId !== input.resourceTypeId) {
      return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: 'resource-mismatch' }
    }
    if (demand.inService === false) {
      consumers.push(outOfService(demand))
      continue
    }
    const requested = demand.requested ? readQuantity(demand.requested) : undefined
    const demandInterval = demand.interval ? readSeconds(demand.interval) : undefined
    if (!requested || !demandInterval || demand.priority === undefined) {
      missing.push(demand.id)
      continue
    }
    if (!requested.ok) return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: requested.reason }
    if (!demandInterval.ok) return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: demandInterval.reason }
    const converted = convertValue(requested.value, requested.unit, supply.unit)
    if (!converted.ok) return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: 'incompatible-unit' }
    if (Math.abs(demandInterval.seconds - interval.seconds) > 1e-6) {
      return { status: 'invalid', resourceTypeId: input.resourceTypeId, reason: 'interval-mismatch' }
    }
    ready.push({ demand, requested: converted.value, priority: demand.priority })
  }
  if (missing.length > 0) {
    return { status: 'unavailable', resourceTypeId: input.resourceTypeId, missing }
  }
  ready.sort((left, right) => left.priority - right.priority || (left.demand.id < right.demand.id ? -1 : left.demand.id > right.demand.id ? 1 : 0))
  let remaining = supply.value
  let totalRequested = 0
  let totalAllocated = 0
  let totalUnmet = 0
  for (const item of ready) {
    const allocated = Math.min(remaining, item.requested)
    const unmet = item.requested - allocated
    remaining -= allocated
    totalRequested += item.requested
    totalAllocated += allocated
    totalUnmet += unmet
    consumers.push({
      demandId: item.demand.id,
      objectId: item.demand.objectId,
      inService: true,
      priority: item.priority,
      requested: item.requested,
      allocated,
      unmet,
      consumption: reportConsumption(item.demand.id, allocated, supply.unit, input.consumption),
    })
  }
  return {
    status: 'ready',
    resourceTypeId: input.resourceTypeId,
    policy: allocationPolicyId,
    supplyUnitId: input.supply.unitId,
    supply: supply.value,
    intervalSeconds: interval.seconds,
    totalRequested,
    totalAllocated,
    totalUnmet,
    remaining,
    consumers,
  }
}

/**
 * Surface-freshwater supply is the distribution delivered volume.
 * Reservoir ending stock and distribution loss stay separate lines.
 */
export function reportCitySurfaceEconomy(draft: EconomyDraft): ResourceEconomyReport {
  const main = draft.waterDistribution?.find((item) => item.resourceTypeId === surfaceFreshwaterResourceId)
  const reservoir = draft.reservoirs?.find((item) => item.objectId === main?.reservoirObjectId)
  const distribution = main ? reportCityDistribution(main, reservoir) : undefined
  const stored = (draft.resourceDemands ?? []).filter((item) => item.resourceTypeId === surfaceFreshwaterResourceId)
  const prepared = prepareDemands(stored, draft.populations)
  if (!prepared.ok) return { status: 'invalid', resourceTypeId: surfaceFreshwaterResourceId, reason: prepared.reason }
  if (!distribution || distribution.status !== 'ready' || !main?.interval) {
    const missing = !distribution || distribution.status !== 'ready' ? ['delivered-supply'] : ['interval']
    return { status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing }
  }
  const report = allocateResource({
    resourceTypeId: surfaceFreshwaterResourceId,
    supply: { unitId: 'unit:m3', value: distribution.deliveredCubicMetres },
    interval: main.interval,
    demands: prepared.demands,
    consumption: draft.resourceConsumption,
  })
  if (report.status !== 'ready') return report
  const stock = reservoir ? calculateReservoirStock(reservoir) : undefined
  return {
    ...report,
    ...groupRequests(stored, report),
    distributionLoss: distribution.lossCubicMetres,
    ...(stock?.status === 'ready' ? { reservoirEnding: stock.endingCubicMetres } : {}),
  }
}

export type PreparedDemand = {
  demand: ResourceDemandRecord
  /** `configured` is an entered request. `population` filled the request from headcount times per person. `unset` has neither. */
  basis: 'configured' | 'population' | 'unset'
  /** Headcount times the per-person quantity. It is not added to a configured request. */
  theoretical?: EconomyQuantity
}

/**
 * An entered request is the allocation input.
 * A per-person quantity is used only when the request is absent and the headcount and interval are present.
 */
export function prepareDemands(
  demands: readonly ResourceDemandRecord[],
  populations: readonly PopulationRecord[] | undefined,
): { ok: true; demands: ResourceDemandRecord[]; prepared: PreparedDemand[] } | { ok: false; reason: 'incompatible-unit' | 'negative-value' | 'non-finite' | 'interval-mismatch' } {
  const prepared: PreparedDemand[] = []
  for (const demand of demands) {
    const one = prepareDemand(demand, populations)
    if (!one.ok) return one
    prepared.push(one.prepared)
  }
  return { ok: true, demands: prepared.map((item) => item.demand), prepared }
}

export function prepareDemand(
  demand: ResourceDemandRecord,
  populations: readonly PopulationRecord[] | undefined,
): { ok: true; prepared: PreparedDemand } | { ok: false; reason: 'incompatible-unit' | 'negative-value' | 'non-finite' | 'interval-mismatch' } {
  const population = populations?.find((item) => item.id === demand.populationId)
  const theoretical = theoreticalQuantity(demand, population)
  if (!theoretical.ok) return theoretical
  if (demand.requested) {
    return { ok: true, prepared: { demand, basis: 'configured', ...(theoretical.quantity ? { theoretical: theoretical.quantity } : {}) } }
  }
  if (theoretical.quantity && demand.populationId && population?.count !== undefined && intervalsMatch(demand.interval, demand.perCapitaInterval)) {
    return {
      ok: true,
      prepared: {
        demand: { ...demand, requested: theoretical.quantity },
        basis: 'population',
        theoretical: theoretical.quantity,
      },
    }
  }
  return { ok: true, prepared: { demand, basis: 'unset', ...(theoretical.quantity ? { theoretical: theoretical.quantity } : {}) } }
}

export function demandConnectionSegments(
  draft: EconomyDraft,
  objects: readonly CityObject[],
  colorFor: (demand: ResourceDemandRecord, report: ResourceEconomyReport) => string,
): FlowSegment[] {
  const byId = new Map(objects.map((object) => [object.id, object]))
  const node = objects.find((object) => object.facilityType === waterDistributionFacilityType)
  if (!node) return []
  const report = reportCitySurfaceEconomy(draft)
  const segments: FlowSegment[] = []
  for (const demand of draft.resourceDemands ?? []) {
    if (demand.resourceTypeId !== surfaceFreshwaterResourceId || demand.objectId === node.id) continue
    const consumer = byId.get(demand.objectId)
    if (!consumer) continue
    segments.push({
      flowId: `demand:${demand.id}`,
      resourceTypeId: demand.resourceTypeId,
      color: colorFor(demand, report),
      from: node.placement.position,
      to: consumer.placement.position,
      infrastructure: true,
    })
  }
  return segments
}

export function demandLineColor(demand: ResourceDemandRecord, report: ResourceEconomyReport): string {
  const consumer = report.status === 'ready' ? report.consumers.find((item) => item.demandId === demand.id) : undefined
  if (consumer?.consumption.status === 'ready') return '#d5c4f2'
  if (consumer && consumer.allocated !== undefined) return '#b7e0b0'
  if (demand.requested) return '#e2c27a'
  return '#9fd4ef'
}

export function setResourceDemand<T extends EconomyDraft>(draft: T, demand: ResourceDemandRecord): T | { error: string } {
  const issue = demandIssue(draft, demand)
  if (issue) return { error: issue }
  const resourceDemands = [
    ...(draft.resourceDemands ?? []).filter((item) => item.id !== demand.id),
    compactDemand(demand),
  ]
  return { ...draft, resourceDemands }
}

export function clearResourceDemand<T extends EconomyDraft>(draft: T, demandId: string): T {
  const next = { ...draft }
  const resourceDemands = (draft.resourceDemands ?? []).filter((item) => item.id !== demandId)
  const resourceConsumption = (draft.resourceConsumption ?? []).filter((item) => item.demandId !== demandId)
  if (resourceDemands.length === 0) delete next.resourceDemands
  else next.resourceDemands = resourceDemands
  if (resourceConsumption.length === 0) delete next.resourceConsumption
  else next.resourceConsumption = resourceConsumption
  return next
}

export function setResourceConsumption<T extends EconomyDraft>(draft: T, record: ResourceConsumptionRecord): T | { error: string } {
  if (!(draft.resourceDemands ?? []).some((item) => item.id === record.demandId)) {
    return { error: 'Consumption cites a demand that is not stored.' }
  }
  if (record.consumed && !isOptionalQuantity(record.consumed)) {
    return { error: 'Consumption needs a finite quantity from the quantity library.' }
  }
  const resourceConsumption = [
    ...(draft.resourceConsumption ?? []).filter((item) => item.demandId !== record.demandId),
    ...(record.consumed ? [record] : []),
  ]
  const next = { ...draft }
  if (resourceConsumption.length === 0) delete next.resourceConsumption
  else next.resourceConsumption = resourceConsumption
  return next
}

export function setPopulation<T extends EconomyDraft>(draft: T, record: PopulationRecord): T | { error: string } {
  const object = draft.objects.find((item) => item.id === record.objectId)
  if (!object || !isResidentialHabitat(object)) return { error: 'Population is stored on a residential building.' }
  if (record.count !== undefined && (!Number.isFinite(record.count) || record.count < 0)) return { error: 'Population count must be zero or greater.' }
  if ((draft.populations ?? []).some((item) => item.id !== record.id && item.objectId === record.objectId)) {
    return { error: 'This building already has a population record.' }
  }
  const populations = [
    ...(draft.populations ?? []).filter((item) => item.id !== record.id),
    compactPopulation(record),
  ]
  return { ...draft, populations }
}

export function clearPopulation<T extends EconomyDraft>(draft: T, populationId: string): T {
  const next = { ...draft }
  const populations = (draft.populations ?? []).filter((item) => item.id !== populationId)
  if (populations.length === 0) delete next.populations
  else next.populations = populations
  const resourceDemands = (draft.resourceDemands ?? []).map((demand) => {
    if (demand.populationId !== populationId) return demand
    const copy = { ...demand }
    delete copy.populationId
    return copy
  })
  if (draft.resourceDemands) next.resourceDemands = resourceDemands
  return next
}

export function dropResourceEconomy<T extends EconomyDraft>(draft: T, objectId: string): T {
  const removed = new Set((draft.resourceDemands ?? []).filter((item) => item.objectId === objectId).map((item) => item.id))
  let next = { ...draft }
  for (const id of removed) next = clearResourceDemand(next, id)
  const populations = (next.populations ?? []).filter((item) => item.objectId !== objectId)
  if (next.populations) {
    if (populations.length === 0) delete next.populations
    else next.populations = populations
  }
  return next
}

function theoreticalQuantity(
  demand: ResourceDemandRecord,
  population: PopulationRecord | undefined,
): { ok: true; quantity?: EconomyQuantity } | { ok: false; reason: 'incompatible-unit' | 'negative-value' | 'non-finite' | 'interval-mismatch' } {
  if (!demand.perCapita) return { ok: true }
  const read = readQuantity(demand.perCapita)
  if (!read.ok) return read
  if (demand.perCapitaInterval) {
    const interval = readSeconds(demand.perCapitaInterval)
    if (!interval.ok) return interval
  }
  if (demand.interval && demand.perCapitaInterval && !intervalsMatch(demand.interval, demand.perCapitaInterval)) {
    if (demand.requested) return { ok: true }
    return { ok: false, reason: 'interval-mismatch' }
  }
  if (population?.count === undefined || !demand.perCapitaInterval || !demand.interval) return { ok: true }
  return { ok: true, quantity: { unitId: demand.perCapita.unitId, value: population.count * demand.perCapita.value } }
}

function intervalsMatch(left: EconomyInterval | undefined, right: EconomyInterval | undefined): boolean {
  if (!left || !right) return false
  const a = readSeconds(left)
  const b = readSeconds(right)
  return a.ok && b.ok && Math.abs(a.seconds - b.seconds) < 1e-6
}

function groupRequests(stored: readonly ResourceDemandRecord[], report: Extract<ResourceEconomyReport, { status: 'ready' }>): Pick<Extract<ResourceEconomyReport, { status: 'ready' }>, 'residentialRequested' | 'essentialRequested'> {
  const category = new Map(stored.map((demand) => [demand.id, demand.category]))
  let residential = 0
  let essential = 0
  let hasResidential = false
  let hasEssential = false
  for (const consumer of report.consumers) {
    if (consumer.requested === undefined) continue
    const role = category.get(consumer.demandId)
    if (role === 'residential') {
      residential += consumer.requested
      hasResidential = true
    }
    if (role === 'essential') {
      essential += consumer.requested
      hasEssential = true
    }
  }
  return {
    ...(hasResidential ? { residentialRequested: residential } : {}),
    ...(hasEssential ? { essentialRequested: essential } : {}),
  }
}

function compactPopulation(record: PopulationRecord): PopulationRecord {
  const stored: PopulationRecord = { id: record.id, objectId: record.objectId }
  if (record.count !== undefined) stored.count = record.count
  return stored
}

function outOfService(demand: ResourceDemandRecord): ConsumerAllocation {
  return {
    demandId: demand.id,
    objectId: demand.objectId,
    inService: false,
    priority: demand.priority,
    consumption: { status: 'unavailable', missing: ['allocation'] },
  }
}

function reportConsumption(
  demandId: string,
  allocated: number,
  supplyUnit: NonNullable<ReturnType<typeof findUnit>>,
  records: readonly ResourceConsumptionRecord[] | undefined,
): ConsumptionReport {
  const record = records?.find((item) => item.demandId === demandId)
  if (!record?.consumed) return { status: 'unavailable', missing: ['consumption'] }
  const read = readQuantity(record.consumed)
  if (!read.ok) return { status: 'invalid', reason: read.reason }
  const converted = convertValue(read.value, read.unit, supplyUnit)
  if (!converted.ok) return { status: 'invalid', reason: 'incompatible-unit' }
  if (converted.value > allocated + 1e-6) return { status: 'invalid', reason: 'exceeds-allocation' }
  return { status: 'ready', consumed: converted.value, unused: allocated - converted.value }
}

function missingSupply(supply: EconomyQuantity | undefined, interval: EconomyInterval | undefined): string[] {
  const missing: string[] = []
  if (!supply) missing.push('supply')
  if (!interval) missing.push('interval')
  return missing
}

function readQuantity(quantity: EconomyQuantity):
  | { ok: true; value: number; unit: NonNullable<ReturnType<typeof findUnit>> }
  | { ok: false; reason: 'negative-value' | 'non-finite' | 'incompatible-unit' } {
  if (!Number.isFinite(quantity.value)) return { ok: false, reason: 'non-finite' }
  if (quantity.value < 0) return { ok: false, reason: 'negative-value' }
  const unit = findUnit(builtinQuantityLibrary, quantity.unitId)
  if (!unit || unit.conversion.kind !== 'affine') return { ok: false, reason: 'incompatible-unit' }
  return { ok: true, value: quantity.value, unit }
}

function readSeconds(interval: EconomyInterval):
  | { ok: true; seconds: number }
  | { ok: false; reason: 'negative-value' | 'non-finite' | 'incompatible-unit' } {
  if (!Number.isFinite(interval.value)) return { ok: false, reason: 'non-finite' }
  if (interval.value <= 0) return { ok: false, reason: 'negative-value' }
  const unit = findUnit(builtinQuantityLibrary, interval.unitId)
  const second = findUnit(builtinQuantityLibrary, 'unit:s')
  if (!unit || !second || unit.conversion.kind !== 'affine') return { ok: false, reason: 'incompatible-unit' }
  const converted = convertValue(interval.value, unit, second)
  if (!converted.ok) return { ok: false, reason: 'incompatible-unit' }
  return { ok: true, seconds: converted.value }
}

function demandIssue(draft: EconomyDraft, demand: ResourceDemandRecord): string | undefined {
  if (!draft.objects.some((object) => object.id === demand.objectId)) return 'The demand cites an object that is not in this city.'
  if (!demand.resourceTypeId) return 'The demand needs a resource id.'
  if ((draft.resourceDemands ?? []).some((item) => item.id !== demand.id && item.objectId === demand.objectId && item.resourceTypeId === demand.resourceTypeId)) {
    return 'This object already has a demand for that resource.'
  }
  if (demand.requested && !isOptionalQuantity(demand.requested)) return 'Requested demand needs a finite quantity from the quantity library.'
  if (demand.requested) {
    const read = readQuantity(demand.requested)
    if (!read.ok) return 'Requested demand needs a finite quantity from the quantity library.'
  }
  if (demand.interval) {
    const read = readSeconds(demand.interval)
    if (!read.ok) return 'The demand interval needs a positive duration.'
  }
  if (demand.priority !== undefined && !Number.isFinite(demand.priority)) return 'Priority must be a finite number.'
  if (demand.perCapita) {
    const read = readQuantity(demand.perCapita)
    if (!read.ok) return 'The per-person quantity needs a finite unit from the quantity library.'
  }
  if (demand.perCapitaInterval) {
    const read = readSeconds(demand.perCapitaInterval)
    if (!read.ok) return 'The per-person interval needs a positive duration.'
  }
  if (demand.populationId && !(draft.populations ?? []).some((item) => item.id === demand.populationId)) {
    return 'The demand cites a population record that is not stored.'
  }
  return undefined
}

function compactDemand(demand: ResourceDemandRecord): ResourceDemandRecord {
  const stored: ResourceDemandRecord = { id: demand.id, objectId: demand.objectId, resourceTypeId: demand.resourceTypeId }
  if (demand.requested) stored.requested = demand.requested
  if (demand.interval) stored.interval = demand.interval
  if (demand.priority !== undefined) stored.priority = demand.priority
  if (demand.inService !== undefined) stored.inService = demand.inService
  if (demand.category) stored.category = demand.category
  if (demand.populationId) stored.populationId = demand.populationId
  if (demand.perCapita) stored.perCapita = demand.perCapita
  if (demand.perCapitaInterval) stored.perCapitaInterval = demand.perCapitaInterval
  return stored
}

function isOptionalQuantity(value: EconomyQuantity | undefined): boolean {
  return value === undefined || (typeof value.unitId === 'string' && typeof value.value === 'number' && Number.isFinite(value.value))
}

function isOptionalInterval(value: EconomyInterval | undefined): boolean {
  return value === undefined || (typeof value.unitId === 'string' && typeof value.value === 'number' && Number.isFinite(value.value))
}
