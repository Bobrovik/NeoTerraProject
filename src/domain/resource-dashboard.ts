import type { LinkLimit, ObjectResourceRole } from './balance'
import { reportDraftElectricity } from './energy-view'
import { isResidentialHabitat } from './habitat-geometry'
import { potableWaterResourceId } from './supply-geometry'
import type { CityObject, ResourceFlow } from './types'
import {
  prepareDemand,
  reportCitySurfaceEconomy,
  type PopulationRecord,
  type ResourceConsumptionRecord,
  type ResourceDemandRecord,
  type ResourceEconomyReport,
} from './resource-economy'
import { electricityResourceId } from './resource-solver'
import {
  calculateReservoirStock,
  reportWaterSource,
  surfaceFreshwaterResourceId,
  type ReservoirRecord,
  type WaterSourceRecord,
} from './water-storage'
import { reportCityDistribution, type WaterDistributionRecord } from './water-distribution'
import { calculateProduction, type ProductionProcess, type ProductionReport } from './production'

/** A number that was calculated. Zero is a value. Missing data is not a value. */
export type DashboardReading =
  | { state: 'value'; value: number }
  | { state: 'partial'; value: number; reason: string }
  | { state: 'unset'; reason: string }
  | { state: 'unavailable'; reason: string }
  | { state: 'not-implemented'; reason: string }

export type DashboardMetric = {
  id: string
  label: string
  formula: string
  unit: string
  interval: string
  source: string
  reading: DashboardReading
}

export type LifecycleStageId = 'source' | 'transformation' | 'storage' | 'distribution' | 'allocation' | 'consumer' | 'consumption'

export type LifecycleStage = {
  id: LifecycleStageId
  label: string
  state: 'calculated' | 'configured' | 'not-configured' | 'unavailable' | 'not-implemented'
  detail: string
  objectIds: string[]
}

/** How two stages are related. An operational flow is the only kind with a calculated quantity. */
export type RelationshipKind =
  | 'infrastructure'
  | 'operational'
  | 'storage'
  | 'demand'
  | 'allocation'
  | 'consumption'
  | 'planned'
  | 'configured'

export type LifecycleLink = {
  from: LifecycleStageId
  to: LifecycleStageId
  kind: RelationshipKind
  /** An infrastructure or demand relationship exists. */
  drawn: boolean
  /** A calculated movement exists. A demand record is not an operational flow. */
  operational: boolean
  detail: string
}

export type ConservationCheck = {
  id: string
  label: string
  equation: string
  source: string
  status: 'holds' | 'incomplete' | 'mismatch'
  detail: string
}

export type DemandLine = {
  id: string
  objectId: string
  objectName: string
  facilityType?: string
  category?: string
  basis: string
  priority?: number
  requested: DashboardReading
  allocated: DashboardReading
  unmet: DashboardReading
  consumption: DashboardReading
}

export type ResourceDashboardRow = {
  resourceTypeId: string
  name: string
  status: 'available' | 'configured' | 'not-configured' | 'not-calculated' | 'unavailable' | 'not-implemented' | 'partial'
  statusReason: string
  unit?: string
  interval?: string
  supply: DashboardReading
  requested: DashboardReading
  allocated: DashboardReading
  consumption: DashboardReading
  unmet: DashboardReading
  remaining: DashboardReading
  metrics: DashboardMetric[]
  demands: DemandLine[]
  infrastructure: { name: string; state: LifecycleStage['state']; detail: string }[]
  stages: LifecycleStage[]
  links: LifecycleLink[]
  /** Accounting checks. A missing term is incomplete. A difference is a mismatch and is not corrected. */
  checks: ConservationCheck[]
  /** Set when a process names this resource. The process is not this row's supply. */
  productionDetail?: string
}

export type ResourceDashboard = {
  population: {
    habitatCount: number
    records: { id: string; objectId: string; objectName: string; count: DashboardReading }[]
    /** Entered headcounts only. A missing count is not added as zero. */
    people: DashboardReading
    /** Records stored without a headcount. They are not counted as zero. */
    missingHeadcount: number
  }
  demandCount: number
  residentialRequested: DashboardReading
  essentialRequested: DashboardReading
  services: { facilityType: string; objectId: string; objectName: string; demandId?: string; unitId?: string; requested: DashboardReading }[]
  resources: ResourceDashboardRow[]
  /** Buildings that can hold a process, and the processes that were actually stored. */
  production: {
    facilityCount: number
    processCount: number
    lines: { id: string; objectId: string; objectName: string; processType: string; status: ProductionReport['status']; detail: string }[]
  }
}

type DashboardDraft = {
  objects: readonly { id: string; name?: string; facilityType?: string; categoryId?: string }[]
  flows?: readonly ResourceFlow[]
  resourceRoles?: readonly ObjectResourceRole[]
  linkLimits?: readonly LinkLimit[]
  populations?: readonly PopulationRecord[]
  resourceDemands?: readonly ResourceDemandRecord[]
  resourceConsumption?: readonly ResourceConsumptionRecord[]
  waterSources?: readonly WaterSourceRecord[]
  reservoirs?: readonly ReservoirRecord[]
  waterDistribution?: readonly WaterDistributionRecord[]
  productionProcesses?: readonly ProductionProcess[]
}

const unimplementedFamilies = [
  { id: 'resource:food.staples', name: 'Staple foods', reason: 'Food production is not calculated.' },
  { id: 'resource:energy.heat-supply', name: 'Heat supply', reason: 'Heating energy is not calculated.' },
  { id: 'resource:solid-waste', name: 'Solid waste', reason: 'Waste collection is not calculated.' },
] as const

const stageOrder: LifecycleStageId[] = ['source', 'transformation', 'storage', 'distribution', 'allocation', 'consumer', 'consumption']

/**
 * Reads the electricity report and the surface-freshwater economy report.
 * It does not allocate, and it does not write a draft.
 */
export function presentResourceDashboard(input: {
  draft: DashboardDraft
  flows: readonly ResourceFlow[]
  catalog: readonly { id: string; name: string }[]
}): ResourceDashboard {
  const names = new Map(input.catalog.map((item) => [item.id, item.name]))
  const electricity = electricityRow(input.draft, input.flows, names)
  const surface = surfaceRow(input.draft, names)
  const potable = potableRow(input.draft, names)
  const cited = citedIds(input.draft, input.flows)
  const extras = [...cited]
    .filter((id) => id !== electricityResourceId && id !== surfaceFreshwaterResourceId && id !== potableWaterResourceId && !unimplementedFamilies.some((item) => item.id === id))
    .sort()
    .map((id) => unimplementedRow(id, names.get(id) ?? id, 'No city calculation reads this resource.'))
  const families = unimplementedFamilies.map((item) => unimplementedRow(item.id, names.get(item.id) ?? item.name, item.reason))
  const surfaceReport = reportCitySurfaceEconomy(input.draft)
  return {
    population: populationSection(input.draft),
    demandCount: input.draft.resourceDemands?.length ?? 0,
    residentialRequested: categoryRequest(surfaceReport, 'residential'),
    essentialRequested: categoryRequest(surfaceReport, 'essential'),
    services: serviceLines(input.draft),
    resources: [electricity, surface, potable, ...extras, ...families].map((row) => annotateProduction(row, input.draft)),
    production: productionSection(input.draft),
  }
}

function populationSection(draft: DashboardDraft): ResourceDashboard['population'] {
  const habitats = draft.objects.filter((object) => isResidentialHabitat(object))
  const records = (draft.populations ?? []).map((record) => ({
    id: record.id,
    objectId: record.objectId,
    objectName: draft.objects.find((object) => object.id === record.objectId)?.name ?? record.objectId,
    count: record.count === undefined
      ? unset('The headcount is not set.')
      : value(record.count),
  }))
  const missingHeadcount = (draft.populations ?? []).filter((record) => record.count === undefined).length
  return { habitatCount: habitats.length, records, people: peopleReading(draft.populations), missingHeadcount }
}

function peopleReading(records: readonly PopulationRecord[] | undefined): DashboardReading {
  if (!records || records.length === 0) return unset('No population record is stored.')
  const entered = records.filter((record) => record.count !== undefined)
  if (entered.length === 0) return unset('A population record is stored. The headcount is not set.')
  const total = entered.reduce((sum, record) => sum + (record.count ?? 0), 0)
  const missing = records.length - entered.length
  if (missing > 0) {
    return { state: 'partial', value: total, reason: `${missing} population record${missing === 1 ? '' : 's'} ha${missing === 1 ? 's' : 've'} no headcount and ${missing === 1 ? 'is' : 'are'} not counted as zero.` }
  }
  return value(total)
}

function serviceLines(draft: DashboardDraft): ResourceDashboard['services'] {
  return draft.objects
    .filter((object) => object.facilityType === 'healthcare' || object.facilityType === 'education')
    .map((object) => {
      const demand = draft.resourceDemands?.find((item) => item.objectId === object.id)
      return {
        facilityType: object.facilityType ?? 'unset',
        objectId: object.id,
        objectName: object.name ?? object.id,
        ...(demand ? { demandId: demand.id, ...(demand.requested ? { unitId: demand.requested.unitId } : {}) } : {}),
        requested: demand?.requested ? value(demand.requested.value) : unset(demand ? 'The demand is stored. The request is not set.' : 'No demand is stored.'),
      }
    })
}

function electricityRow(draft: DashboardDraft, flows: readonly ResourceFlow[], names: Map<string, string>): ResourceDashboardRow {
  const report = reportDraftElectricity(draft.objects as readonly CityObject[], flows, draft)
  const ready = report.status === 'ready' ? report.balance : undefined
  const electricalFlows = flows.filter((flow) => flow.resourceTypeId === electricityResourceId)
  const statusReason = report.status === 'ready'
    ? 'The day balance is calculated. Delivered energy is not an allocateResource result.'
    : report.status === 'not-set'
      ? 'Power supply parameters are not set. A direction link is not a delivered quantity.'
      : report.message
  return {
    resourceTypeId: electricityResourceId,
    name: names.get(electricityResourceId) ?? 'Electricity',
    status: report.status === 'ready' ? 'available' : report.status === 'not-set' ? 'not-configured' : 'unavailable',
    statusReason,
    unit: 'kWh',
    interval: '1 day',
    supply: ready ? value(ready.generated) : unavailable(statusReason),
    requested: ready ? value(ready.requested) : unavailable(statusReason),
    allocated: ready ? value(ready.delivered) : unavailable(statusReason),
    consumption: { state: 'not-implemented', reason: 'Electricity has no separate consumption meter.' },
    unmet: ready ? value(ready.shortfall) : unavailable(statusReason),
    remaining: { state: 'unavailable', reason: 'The electricity report does not publish remaining supply.' },
    metrics: electricityMetrics(ready, statusReason),
    demands: [],
    infrastructure: [{
      name: 'Direction links',
      state: ready ? 'calculated' : electricalFlows.length > 0 ? 'configured' : 'not-configured',
      detail: ready ? 'Line results are in the day balance.' : electricalFlows.length > 0 ? 'Links record direction only.' : 'No electricity link is stored.',
    }],
    stages: electricityStages(ready !== undefined, electricalFlows.length > 0, statusReason),
    links: electricityLinks(ready !== undefined, electricalFlows.length > 0),
    checks: electricityChecks(ready),
  }
}

function electricityMetrics(ready: { generated: number; requested: number; delivered: number; shortfall: number; links: { loss: number }[] } | undefined, reason: string): DashboardMetric[] {
  const loss = ready ? ready.links.reduce((sum, link) => sum + link.loss, 0) : undefined
  return [
    metric('coverage', 'Supply coverage', 'delivered / requested', '1', '1 day', 'reportCityElectricity', ratio(ready?.delivered, ready?.requested, reason, 'requested demand is zero, so coverage is not a ratio')),
    metric('unmet', 'Unmet demand', 'requested − delivered', 'kWh', '1 day', 'reportCityElectricity', ready ? value(ready.shortfall) : unavailable(reason)),
    metric('losses', 'Line losses', 'sum of link losses', 'kWh', '1 day', 'reportCityElectricity', loss === undefined ? unavailable(reason) : value(loss)),
    metric('consumption-gap', 'Consumption against delivery', 'consumed / delivered', '1', '1 day', 'none', { state: 'not-implemented', reason: 'Electricity has no separate consumption meter.' }),
    metric('reserve', 'Reserve autonomy', 'stored energy / consumption', 'day', '1 day', 'none', { state: 'not-implemented', reason: 'The day balance does not read stored energy as a reserve.' }),
  ]
}

function surfaceRow(draft: DashboardDraft, names: Map<string, string>): ResourceDashboardRow {
  const report = reportCitySurfaceEconomy(draft)
  const main = draft.waterDistribution?.find((item) => item.resourceTypeId === surfaceFreshwaterResourceId)
  const reservoir = draft.reservoirs?.find((item) => item.objectId === main?.reservoirObjectId)
  const distribution = main ? reportCityDistribution(main, reservoir) : undefined
  const interval = main?.interval ? `${main.interval.value} ${main.interval.unitId}` : 'Not set'
  const ready = report.status === 'ready' ? report : undefined
  const reason = report.status === 'ready'
    ? 'Supply is the distribution delivered volume. It is not a per-building delivery.'
    : report.status === 'unavailable'
      ? `Not calculated. Missing: ${report.missing.join(', ')}.`
      : `Invalid: ${report.reason}.`
  const demands = demandLines(draft, surfaceFreshwaterResourceId, report)
  const stock = reservoir ? calculateReservoirStock(reservoir) : undefined
  return {
    resourceTypeId: surfaceFreshwaterResourceId,
    name: names.get(surfaceFreshwaterResourceId) ?? 'Surface freshwater',
    status: report.status === 'ready' ? 'available' : main || demands.length > 0 ? 'not-calculated' : 'not-configured',
    statusReason: reason,
    unit: 'm³',
    interval,
    supply: ready ? value(ready.supply) : unavailable(reason),
    requested: ready ? value(ready.totalRequested) : unavailable(reason),
    allocated: ready ? value(ready.totalAllocated) : unavailable(reason),
    consumption: consumptionReading(ready),
    unmet: ready ? value(ready.totalUnmet) : unavailable(reason),
    remaining: ready ? value(ready.remaining) : unavailable(reason),
    metrics: surfaceMetrics(ready, distribution, reason, interval),
    demands,
    infrastructure: surfaceInfrastructure(draft, distribution, stock),
    stages: surfaceStages(draft, report, distribution, stock),
    links: surfaceLinks(draft, report, distribution),
    checks: surfaceChecks(ready, distribution, stock),
  }
}

function surfaceMetrics(
  ready: Extract<ResourceEconomyReport, { status: 'ready' }> | undefined,
  distribution: ReturnType<typeof reportCityDistribution> | undefined,
  reason: string,
  interval: string,
): DashboardMetric[] {
  const capacity = distribution?.status === 'ready' ? distribution.capacityCubicMetres : undefined
  const delivered = distribution?.status === 'ready' ? distribution.deliveredCubicMetres : undefined
  const loss = distribution?.status === 'ready' ? distribution.lossCubicMetres : undefined
  const consumed = ready ? consumptionReading(ready) : undefined
  return [
    metric('coverage', 'Supply coverage', 'allocated / requested', '1', interval, 'reportCitySurfaceEconomy', ratio(ready?.totalAllocated, ready?.totalRequested, reason, 'requested demand is zero, so coverage is not a ratio')),
    metric('unmet', 'Unmet demand', 'requested − allocated', 'm³', interval, 'reportCitySurfaceEconomy', ready ? value(ready.totalUnmet) : unavailable(reason)),
    metric('remaining', 'Remaining supply', 'supply − allocated', 'm³', interval, 'reportCitySurfaceEconomy', ready ? value(ready.remaining) : unavailable(reason)),
    metric('losses', 'Distribution loss', 'loss already removed from delivered supply', 'm³', interval, 'reportCityDistribution', loss === undefined ? unavailable(distribution ? 'The distribution result is not ready.' : 'No distribution main is stored.') : value(loss)),
    metric('utilization', 'Infrastructure utilization', 'delivered / capacity', '1', interval, 'reportCityDistribution', ratio(delivered, capacity, distribution?.status === 'ready' ? reason : 'The distribution result is not ready.', 'capacity is zero, so utilization is not a ratio')),
    metric('consumption-gap', 'Consumption against allocation', 'consumed / allocated', '1', interval, 'resourceConsumption', consumed?.state === 'value' ? ratio(consumed.value, ready?.totalAllocated, reason, 'allocated supply is zero, so the comparison is not a ratio') : (consumed ?? unavailable(reason))),
    metric('reserve', 'Reserve autonomy', 'ending stock / actual consumption', interval === 'Not set' ? 'interval' : interval, interval, 'calculateReservoirStock', reserveReading(ready)),
  ]
}

function potableRow(draft: DashboardDraft, names: Map<string, string>): ResourceDashboardRow {
  const demands = demandLines(draft, potableWaterResourceId, { status: 'unavailable', resourceTypeId: potableWaterResourceId, missing: ['supply'] })
  const reason = 'Potable water has no city supply. Surface freshwater is not used in its place. Treatment is not connected to the draft.'
  return {
    resourceTypeId: potableWaterResourceId,
    name: names.get(potableWaterResourceId) ?? 'Potable water',
    status: demands.length > 0 ? 'configured' : 'not-implemented',
    statusReason: reason,
    supply: { state: 'not-implemented', reason },
    requested: demands.some((item) => item.requested.state === 'value') ? unavailable('A request can be stored. It is not allocated until a potable supply exists.') : unset('No potable request is stored.'),
    allocated: { state: 'not-implemented', reason },
    consumption: { state: 'not-implemented', reason },
    unmet: { state: 'not-implemented', reason },
    remaining: { state: 'not-implemented', reason },
    metrics: [],
    demands,
    infrastructure: [{ name: 'Treatment', state: 'not-implemented', detail: 'calculateWaterTreatment does not read this draft.' }],
    stages: emptyStages(reason),
    links: [],
    checks: [incompleteCheck('potable-supply', 'Potable supply', 'treatment output', 'calculateWaterTreatment', 'Treatment is not connected to this draft, so no balance is checked.')],
  }
}

function unimplementedRow(id: string, name: string, reason: string): ResourceDashboardRow {
  return {
    resourceTypeId: id,
    name,
    status: 'not-implemented',
    statusReason: reason,
    supply: { state: 'not-implemented', reason },
    requested: { state: 'not-implemented', reason },
    allocated: { state: 'not-implemented', reason },
    consumption: { state: 'not-implemented', reason },
    unmet: { state: 'not-implemented', reason },
    remaining: { state: 'not-implemented', reason },
    metrics: [],
    demands: [],
    infrastructure: [],
    stages: emptyStages(reason),
    links: [],
    checks: [incompleteCheck(id, name, 'city report', 'none', reason)],
  }
}

function demandLines(draft: DashboardDraft, resourceTypeId: string, report: ResourceEconomyReport): DemandLine[] {
  return (draft.resourceDemands ?? []).filter((demand) => demand.resourceTypeId === resourceTypeId).map((demand) => {
    const prepared = prepareDemand(demand, draft.populations)
    const basis = prepared.ok ? prepared.prepared.basis : prepared.reason
    const consumer = report.status === 'ready' ? report.consumers.find((item) => item.demandId === demand.id) : undefined
    const object = draft.objects.find((item) => item.id === demand.objectId)
    return {
      id: demand.id,
      objectId: demand.objectId,
      objectName: object?.name ?? demand.objectId,
      facilityType: object?.facilityType,
      category: demand.category,
      basis,
      priority: demand.priority,
      requested: consumer?.requested !== undefined ? value(consumer.requested) : demand.requested ? value(demand.requested.value) : unset('The request is not set.'),
      allocated: consumer?.allocated !== undefined ? value(consumer.allocated) : unavailable('Allocation is not calculated.'),
      unmet: consumer?.unmet !== undefined ? value(consumer.unmet) : unavailable('Unmet demand is not calculated.'),
      consumption: consumer ? consumptionOf(consumer.consumption) : unset('Actual consumption is not set.'),
    }
  })
}

function consumptionReading(ready: Extract<ResourceEconomyReport, { status: 'ready' }> | undefined): DashboardReading {
  if (!ready) return unavailable('Allocation is not calculated.')
  const served = ready.consumers.filter((item) => item.allocated !== undefined)
  if (served.length === 0) return unset('No allocated consumer is in the result.')
  if (served.some((item) => item.consumption.status !== 'ready')) return unset('Actual consumption is not entered for every allocated consumer. Missing consumption is not zero.')
  return value(served.reduce((sum, item) => sum + (item.consumption.status === 'ready' ? item.consumption.consumed : 0), 0))
}

function consumptionOf(report: Extract<ResourceEconomyReport, { status: 'ready' }>['consumers'][number]['consumption']): DashboardReading {
  if (report.status === 'ready') return value(report.consumed)
  if (report.status === 'invalid') return unavailable(`Consumption is invalid: ${report.reason}.`)
  return unset('Actual consumption is not set.')
}

function reserveReading(ready: Extract<ResourceEconomyReport, { status: 'ready' }> | undefined): DashboardReading {
  if (!ready || ready.reservoirEnding === undefined) return unavailable('Ending stock is not calculated.')
  const consumed = consumptionReading(ready)
  if (consumed.state !== 'value') return unavailable('Reserve autonomy needs an entered consumption. Allocation is not a consumption rate.')
  if (consumed.value === 0) return unavailable('Consumption is zero, so reserve autonomy is not a ratio.')
  return value(ready.reservoirEnding / consumed.value)
}

function surfaceInfrastructure(draft: DashboardDraft, distribution: ReturnType<typeof reportCityDistribution> | undefined, stock: ReturnType<typeof calculateReservoirStock> | undefined): ResourceDashboardRow['infrastructure'] {
  const source = draft.waterSources?.[0]
  const sourceReport = source ? reportWaterSource(source) : undefined
  const reservoir = draft.reservoirs?.[0]
  return [
    { name: 'Source', state: !source ? 'not-configured' : sourceReport?.status === 'ready' ? 'calculated' : 'unavailable', detail: !source ? 'No source quantity is stored.' : sourceReport?.status === 'ready' ? `${sourceReport.cubicMetres} m³` : 'Source availability is not calculated.' },
    { name: 'Treatment', state: 'not-implemented', detail: 'Treatment output is not reservoir inflow and is not distribution supply.' },
    { name: 'Reservoir', state: !reservoir ? 'not-configured' : stock?.status === 'ready' ? 'calculated' : 'unavailable', detail: !reservoir ? 'No reservoir stock is stored.' : stock?.status === 'ready' ? `Ending stock ${stock.endingCubicMetres} m³. This is not remaining supply.` : 'Reservoir stock is not calculated.' },
    { name: 'Distribution', state: !distribution ? 'not-configured' : distribution.status === 'ready' ? 'calculated' : 'unavailable', detail: !distribution ? 'No distribution main is stored.' : distribution.status === 'ready' ? `Delivered ${distribution.deliveredCubicMetres} m³.` : 'The main is stored. Delivery is not calculated.' },
  ]
}

function surfaceStages(draft: DashboardDraft, report: ResourceEconomyReport, distribution: ReturnType<typeof reportCityDistribution> | undefined, stock: ReturnType<typeof calculateReservoirStock> | undefined): LifecycleStage[] {
  const infra = surfaceInfrastructure(draft, distribution, stock)
  const byName = new Map(infra.map((item) => [item.name, item]))
  const demands = (draft.resourceDemands ?? []).filter((item) => item.resourceTypeId === surfaceFreshwaterResourceId)
  return [
    stage('source', 'Source', byName.get('Source'), objectIds(draft, 'water-source', (draft.waterSources ?? []).map((item) => item.objectId))),
    stage('transformation', 'Treatment', byName.get('Treatment'), objectIds(draft, 'water-treatment', [])),
    stage('storage', 'Storage', byName.get('Reservoir'), objectIds(draft, 'reservoir', (draft.reservoirs ?? []).map((item) => item.objectId))),
    stage('distribution', 'Distribution', byName.get('Distribution'), objectIds(draft, 'water-distribution', (draft.waterDistribution ?? []).map((item) => item.objectId))),
    { id: 'allocation', label: 'Allocation', state: report.status === 'ready' ? 'calculated' : 'unavailable', detail: report.status === 'ready' ? 'The surface economy report assigned the delivered volume.' : 'Allocation is not calculated.', objectIds: [] },
    { id: 'consumer', label: 'Consumer', state: demands.length > 0 ? 'configured' : 'not-configured', detail: 'A demand record is not a flow.', objectIds: demands.map((item) => item.objectId) },
    { id: 'consumption', label: 'Consumption', state: (draft.resourceConsumption ?? []).some((item) => demands.some((demand) => demand.id === item.demandId)) ? 'configured' : 'not-configured', detail: 'Consumption is a separate record.', objectIds: [] },
  ]
}

function surfaceLinks(draft: DashboardDraft, report: ResourceEconomyReport, distribution: ReturnType<typeof reportCityDistribution> | undefined): LifecycleLink[] {
  const main = (draft.waterDistribution ?? []).some((item) => item.resourceTypeId === surfaceFreshwaterResourceId)
  const demand = (draft.resourceDemands ?? []).some((item) => item.resourceTypeId === surfaceFreshwaterResourceId)
  const delivered = distribution?.status === 'ready'
  return [
    link('source', 'transformation', 'planned', false, false, 'The source record is not an input to treatment.'),
    link('transformation', 'storage', 'planned', false, false, 'Treatment output is not reservoir inflow.'),
    link('storage', 'distribution', delivered ? 'operational' : 'infrastructure', main, delivered, main ? (delivered ? 'The distribution report has a delivered volume.' : 'The main cites the reservoir. Delivery is not calculated.') : 'No main cites a reservoir.'),
    link('distribution', 'allocation', 'allocation', report.status === 'ready', false, 'Delivered volume is the allocation supply. It is not a second flow.'),
    link('allocation', 'consumer', 'demand', demand, false, 'A demand line is not an operational flow.'),
    link('consumer', 'consumption', 'consumption', false, false, 'Consumption is not implied by allocation.'),
  ]
}

function electricityStages(ready: boolean, linked: boolean, reason: string): LifecycleStage[] {
  return [
    { id: 'source', label: 'Generation', state: ready ? 'calculated' : 'not-configured', detail: ready ? 'Generated energy from entered production.' : reason, objectIds: [] },
    { id: 'transformation', label: 'Day balance', state: ready ? 'calculated' : 'not-configured', detail: reason, objectIds: [] },
    { id: 'storage', label: 'Storage', state: 'not-implemented', detail: 'Stored energy is not read by the day balance.', objectIds: [] },
    { id: 'distribution', label: 'Links', state: ready ? 'calculated' : linked ? 'configured' : 'not-configured', detail: linked ? 'A link can record direction without a delivered quantity.' : 'No electricity link is stored.', objectIds: [] },
    { id: 'allocation', label: 'Delivery', state: ready ? 'calculated' : 'not-configured', detail: 'Delivery comes from the electricity day balance, not from allocateResource.', objectIds: [] },
    { id: 'consumer', label: 'Request', state: ready ? 'calculated' : 'not-configured', detail: 'A habitat request stays on the electricity role.', objectIds: [] },
    { id: 'consumption', label: 'Consumption', state: 'not-implemented', detail: 'No consumption meter is stored.', objectIds: [] },
  ]
}

const conservationTolerance = 1e-6

/** Compares two totals from one report. A missing term stays incomplete. A difference is not corrected. */
export function assessConservation(input: {
  id: string
  label: string
  equation: string
  source: string
  terms: { name: string; value?: number }[]
  left?: number
  right?: number
}): ConservationCheck {
  const missing = input.terms.filter((term) => term.value === undefined).map((term) => term.name)
  if (missing.length > 0 || input.left === undefined || input.right === undefined) {
    const names = missing.length > 0 ? missing.join(', ') : 'a balance term'
    return { id: input.id, label: input.label, equation: input.equation, source: input.source, status: 'incomplete', detail: `Missing: ${names}. This is not a confirmed mismatch.` }
  }
  if (Math.abs(input.left - input.right) > conservationTolerance) {
    return { id: input.id, label: input.label, equation: input.equation, source: input.source, status: 'mismatch', detail: `${input.equation}: ${input.left} does not equal ${input.right}. The source report was not changed.` }
  }
  return { id: input.id, label: input.label, equation: input.equation, source: input.source, status: 'holds', detail: `${input.equation} holds in ${input.source}.` }
}

function incompleteCheck(id: string, label: string, equation: string, source: string, detail: string): ConservationCheck {
  return { id, label, equation, source, status: 'incomplete', detail }
}

function electricityChecks(ready: { requested: number; delivered: number; shortfall: number } | undefined): ConservationCheck[] {
  if (!ready) return [incompleteCheck('electricity-delivery', 'Delivered electricity', 'requested = delivered + unmet', 'reportCityElectricity', 'The day balance is not ready.')]
  return [assessConservation({
    id: 'electricity-delivery',
    label: 'Delivered electricity',
    equation: 'requested = delivered + unmet',
    source: 'reportCityElectricity',
    terms: [
      { name: 'requested', value: ready.requested },
      { name: 'delivered', value: ready.delivered },
      { name: 'unmet', value: ready.shortfall },
    ],
    left: ready.requested,
    right: ready.delivered + ready.shortfall,
  })]
}

function surfaceChecks(
  ready: Extract<ResourceEconomyReport, { status: 'ready' }> | undefined,
  distribution: ReturnType<typeof reportCityDistribution> | undefined,
  stock: ReturnType<typeof calculateReservoirStock> | undefined,
): ConservationCheck[] {
  const checks: ConservationCheck[] = []
  if (!ready) {
    checks.push(incompleteCheck('allocation', 'Allocation balance', 'supply = allocated + remaining', 'reportCitySurfaceEconomy', 'Allocation is not calculated.'))
    checks.push(incompleteCheck('consumption', 'Consumption balance', 'allocated = consumed + unused', 'resourceConsumption', 'Allocation is not calculated, so consumption cannot be checked.'))
  } else {
    checks.push(assessConservation({
      id: 'allocation',
      label: 'Allocation balance',
      equation: 'supply = allocated + remaining',
      source: 'reportCitySurfaceEconomy',
      terms: [
        { name: 'supply', value: ready.supply },
        { name: 'allocated', value: ready.totalAllocated },
        { name: 'remaining', value: ready.remaining },
      ],
      left: ready.supply,
      right: ready.totalAllocated + ready.remaining,
    }))
    checks.push(assessConservation({
      id: 'request',
      label: 'Request balance',
      equation: 'requested = allocated + unmet',
      source: 'reportCitySurfaceEconomy',
      terms: [
        { name: 'requested', value: ready.totalRequested },
        { name: 'allocated', value: ready.totalAllocated },
        { name: 'unmet', value: ready.totalUnmet },
      ],
      left: ready.totalRequested,
      right: ready.totalAllocated + ready.totalUnmet,
    }))
    const served = ready.consumers.filter((item) => item.allocated !== undefined)
    const readyConsumption = served.filter((item) => item.consumption.status === 'ready')
    if (served.length === 0 || readyConsumption.length !== served.length) {
      checks.push(incompleteCheck('consumption', 'Consumption balance', 'allocated = consumed + unused', 'resourceConsumption', 'Actual consumption is not entered for every allocated consumer. Missing consumption is not zero.'))
    } else {
      const allocated = readyConsumption.reduce((sum, item) => sum + (item.allocated ?? 0), 0)
      const consumed = readyConsumption.reduce((sum, item) => sum + (item.consumption.status === 'ready' ? item.consumption.consumed : 0), 0)
      const unused = readyConsumption.reduce((sum, item) => sum + (item.consumption.status === 'ready' ? item.consumption.unused : 0), 0)
      checks.push(assessConservation({
        id: 'consumption',
        label: 'Consumption balance',
        equation: 'allocated = consumed + unused',
        source: 'resourceConsumption',
        terms: [
          { name: 'allocated', value: allocated },
          { name: 'consumed', value: consumed },
          { name: 'unused', value: unused },
        ],
        left: allocated,
        right: consumed + unused,
      }))
    }
  }
  if (distribution?.status === 'ready') {
    checks.push(assessConservation({
      id: 'distribution',
      label: 'Distribution balance',
      equation: 'input = delivered + loss + unused',
      source: 'reportCityDistribution',
      terms: [
        { name: 'input', value: distribution.inputCubicMetres },
        { name: 'delivered', value: distribution.deliveredCubicMetres },
        { name: 'loss', value: distribution.lossCubicMetres },
        { name: 'unused', value: distribution.unusedInputCubicMetres },
      ],
      left: distribution.inputCubicMetres,
      right: distribution.deliveredCubicMetres + distribution.lossCubicMetres + distribution.unusedInputCubicMetres,
    }))
  } else {
    checks.push(incompleteCheck('distribution', 'Distribution balance', 'input = delivered + loss + unused', 'reportCityDistribution', distribution ? 'The distribution result is not ready.' : 'No distribution main is stored.'))
  }
  if (stock?.status === 'ready') {
    const deliveredOutflow = stock.outflowCubicMetres - stock.unmetOutflowCubicMetres
    checks.push(assessConservation({
      id: 'storage',
      label: 'Storage balance',
      equation: 'ending = start + inflow − delivered outflow − overflow',
      source: 'calculateReservoirStock',
      terms: [
        { name: 'start', value: stock.startingCubicMetres },
        { name: 'inflow', value: stock.inflowCubicMetres },
        { name: 'delivered outflow', value: deliveredOutflow },
        { name: 'overflow', value: stock.overflowCubicMetres },
        { name: 'ending', value: stock.endingCubicMetres },
      ],
      left: stock.endingCubicMetres,
      right: stock.startingCubicMetres + stock.inflowCubicMetres - deliveredOutflow - stock.overflowCubicMetres,
    }))
  } else {
    checks.push(incompleteCheck('storage', 'Storage balance', 'ending = start + inflow − delivered outflow − overflow', 'calculateReservoirStock', stock ? 'Reservoir stock is not calculated.' : 'No reservoir stock is stored.'))
  }
  return checks
}

function electricityLinks(ready: boolean, linked: boolean): LifecycleLink[] {
  return [
    link('source', 'distribution', ready ? 'operational' : 'infrastructure', linked, ready, ready ? 'The day balance reports what the lines sent.' : 'Direction is stored. No operational quantity is calculated.'),
    link('distribution', 'allocation', ready ? 'operational' : 'planned', ready, ready, 'Delivered energy is the day-balance result. It is not allocateResource.'),
    link('allocation', 'consumer', 'demand', ready, false, 'Object shortfall is a balance result, not a new flow.'),
    link('consumer', 'consumption', 'planned', false, false, 'No consumption meter is stored.'),
  ]
}

function categoryRequest(report: ResourceEconomyReport, category: 'residential' | 'essential'): DashboardReading {
  if (report.status !== 'ready') return unavailable('The surface-freshwater allocation is not calculated, so this category has no total.')
  const amount = category === 'residential' ? report.residentialRequested : report.essentialRequested
  if (amount === undefined) return unset(`No ${category} request is in the surface-freshwater result.`)
  return value(amount)
}

function citedIds(draft: DashboardDraft, flows: readonly ResourceFlow[]): Set<string> {
  const ids = new Set<string>()
  for (const demand of draft.resourceDemands ?? []) ids.add(demand.resourceTypeId)
  for (const role of draft.resourceRoles ?? []) ids.add(role.resourceTypeId)
  for (const flow of flows) ids.add(flow.resourceTypeId)
  for (const process of draft.productionProcesses ?? []) {
    for (const input of process.inputs) ids.add(input.resourceTypeId)
    for (const output of process.outputs) ids.add(output.resourceTypeId)
  }
  return ids
}

function productionSection(draft: DashboardDraft): ResourceDashboard['production'] {
  const facilityCount = draft.objects.filter((object) => object.facilityType === 'workshop' || object.facilityType === 'production-facility').length
  const lines = (draft.productionProcesses ?? []).map((process) => {
    const report = calculateProduction(process)
    return {
      id: process.id,
      objectId: process.objectId,
      objectName: draft.objects.find((object) => object.id === process.objectId)?.name ?? process.objectId,
      processType: process.processType,
      status: report.status,
      detail: productionDetail(report),
    }
  })
  return { facilityCount, processCount: lines.length, lines }
}

function productionDetail(report: ProductionReport): string {
  if (report.status === 'not-configured') return 'Production is not configured.'
  if (report.status === 'invalid') return report.reason ?? 'The production record cannot be calculated.'
  if (report.status === 'unavailable') return `Not calculated. Missing: ${(report.missing ?? [report.limit ?? 'production']).join(', ')}.`
  if (report.actual === 'unset' || report.actual === undefined) return 'Potential is calculated. Actual production has not been entered, and it is not delivered supply.'
  return 'Recorded production is not delivered supply.'
}

function annotateProduction(row: ResourceDashboardRow, draft: DashboardDraft): ResourceDashboardRow {
  const related = (draft.productionProcesses ?? []).filter((process) => (
    process.outputs.some((output) => output.resourceTypeId === row.resourceTypeId)
    || process.inputs.some((input) => input.resourceTypeId === row.resourceTypeId)
  ))
  if (related.length === 0) return row
  const outputProcess = related.find((process) => process.outputs.some((output) => output.resourceTypeId === row.resourceTypeId))
  const report = outputProcess ? calculateProduction(outputProcess) : undefined
  const recorded = report?.status === 'ready' && Array.isArray(report.actual) && report.actual.some((item) => item.resourceTypeId === row.resourceTypeId)
  const detail = outputProcess
    ? recorded
      ? 'Recorded production is not delivered supply and is not reservoir inflow.'
      : 'A configured process is not delivered supply and is not reservoir inflow.'
    : 'This resource is a process input. The process does not create supply.'
  const preserve = row.resourceTypeId === electricityResourceId || row.resourceTypeId === surfaceFreshwaterResourceId || row.resourceTypeId === potableWaterResourceId
  if (preserve) return { ...row, productionDetail: detail }
  const objectIds = related.map((process) => process.objectId)
  return {
    ...row,
    productionDetail: detail,
    stages: row.stages.map((stage) => stage.id === 'transformation'
      ? { ...stage, state: recorded ? 'calculated' as const : 'configured' as const, detail, objectIds }
      : stage),
    links: [
      link('source', 'transformation', recorded ? 'operational' : 'configured', true, recorded, detail),
      link('transformation', 'storage', 'planned', false, false, 'Production output is not stored stock.'),
    ],
  }
}

function emptyStages(detail: string): LifecycleStage[] {
  return stageOrder.map((id) => ({ id, label: id, state: 'not-implemented' as const, detail, objectIds: [] }))
}

function stage(id: LifecycleStageId, label: string, item: { state: LifecycleStage['state']; detail: string } | undefined, objectIds: string[] = []): LifecycleStage {
  return { id, label, state: item?.state ?? 'not-configured', detail: item?.detail ?? 'Not stored.', objectIds }
}

function objectIds(draft: DashboardDraft, facilityType: string, recordIds: string[]): string[] {
  const ids = draft.objects.filter((object) => object.facilityType === facilityType).map((object) => object.id)
  return [...new Set([...recordIds, ...ids])]
}

function link(from: LifecycleStageId, to: LifecycleStageId, kind: RelationshipKind, drawn: boolean, operational: boolean, detail: string): LifecycleLink {
  return { from, to, kind, drawn, operational, detail }
}

function metric(id: string, label: string, formula: string, unit: string, interval: string, source: string, reading: DashboardReading): DashboardMetric {
  return { id, label, formula, unit, interval, source, reading }
}

function ratio(numerator: number | undefined, denominator: number | undefined, unavailableReason: string, zeroReason: string): DashboardReading {
  if (numerator === undefined || denominator === undefined) return unavailable(unavailableReason)
  if (denominator === 0) return unavailable(zeroReason)
  return value(numerator / denominator)
}

function value(amount: number): DashboardReading {
  return { state: 'value', value: amount }
}

function unset(reason: string): DashboardReading {
  return { state: 'unset', reason }
}

function unavailable(reason: string): DashboardReading {
  return { state: 'unavailable', reason }
}
