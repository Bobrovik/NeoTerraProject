import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { parseLayout, serializeLayout } from '../data/layout-storage'
import { calculateEnergyBalance } from './balance'
import { buildingVisualKind } from './civic-geometry'
import { deleteObject, draftFromSnapshot } from './layout'
import { electricityResourceId, resolveResourceBalance } from './resource-solver'
import { potableWaterResourceId } from './supply-geometry'
import { calculateWaterTreatment } from './water-treatment'
import { calculateReservoirStock, reportWaterSource, surfaceFreshwaterResourceId, type ReservoirRecord } from './water-storage'
import { calculateWaterDistribution, reportCityDistribution } from './water-distribution'
import {
  allocateResource,
  demandConnectionSegments,
  demandLineColor,
  prepareDemand,
  prepareDemands,
  reportCitySurfaceEconomy,
  setPopulation,
  setResourceConsumption,
  setResourceDemand,
  type ResourceDemandRecord,
} from './resource-economy'

const hour = { unitId: 'unit:h' as const, value: 1 }
const supply = { unitId: 'unit:m3', value: 10 }

function demand(id: string, requested: number, priority: number, extra: Partial<ResourceDemandRecord> = {}): ResourceDemandRecord {
  return {
    id,
    objectId: `object:${id}`,
    resourceTypeId: surfaceFreshwaterResourceId,
    requested: { unitId: 'unit:m3', value: requested },
    interval: hour,
    priority,
    ...extra,
  }
}

describe('resource allocation', () => {
  it('serves a smaller priority first and breaks equal priorities by demand id', () => {
    const report = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:b', 6, 1), demand('demand:a', 6, 1), demand('demand:c', 6, 2)],
    })
    expect(report).toMatchObject({
      status: 'ready',
      policy: 'priority-ascending',
      supply: 10,
      totalRequested: 18,
      totalAllocated: 10,
      totalUnmet: 8,
      remaining: 0,
    })
    if (report.status !== 'ready') return
    expect(report.consumers.map((item) => [item.demandId, item.allocated, item.unmet])).toEqual([
      ['demand:a', 6, 0],
      ['demand:b', 4, 2],
      ['demand:c', 0, 6],
    ])
    expect(report.supply).toBe(report.totalAllocated + report.remaining)
    for (const consumer of report.consumers) {
      expect((consumer.requested ?? 0)).toBe((consumer.allocated ?? 0) + (consumer.unmet ?? 0))
    }
  })

  it('keeps a missing demand unavailable and an entered zero as zero', () => {
    const missing = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [{ id: 'demand:open', objectId: 'object:open', resourceTypeId: surfaceFreshwaterResourceId }],
    })
    expect(missing).toEqual({ status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['demand:open'] })
    expect(missing).not.toHaveProperty('totalAllocated')
    const zeroDemand = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:none', 0, 1)],
    })
    expect(zeroDemand).toMatchObject({ status: 'ready', totalRequested: 0, totalAllocated: 0, totalUnmet: 0, remaining: 10 })
    const zeroSupply = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply: { unitId: 'unit:m3', value: 0 },
      interval: hour,
      demands: [demand('demand:ask', 4, 1)],
    })
    expect(zeroSupply).toMatchObject({ status: 'ready', supply: 0, totalAllocated: 0, totalUnmet: 4, remaining: 0 })
    expect(allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      interval: hour,
      demands: [demand('demand:ask', 4, 1)],
    })).toMatchObject({ status: 'unavailable', missing: ['supply'] })
  })

  it('rejects an incompatible unit or interval and skips an out-of-service consumer', () => {
    expect(allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:energy', 1, 1, { requested: { unitId: 'unit:kWh', value: 1 } })],
    })).toMatchObject({ status: 'invalid', reason: 'incompatible-unit' })
    expect(allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply: { unitId: 'unit:L', value: 5000 },
      interval: hour,
      demands: [demand('demand:litre', 1, 1)],
    })).toMatchObject({ status: 'ready', supply: 5000, totalAllocated: 1000, remaining: 4000 })
    expect(allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:day', 1, 1, { interval: { unitId: 'unit:d', value: 1 } })],
    })).toMatchObject({ status: 'invalid', reason: 'interval-mismatch' })
    const offline = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:off', 8, 1, { inService: false }), demand('demand:on', 3, 2)],
    })
    expect(offline).toMatchObject({ status: 'ready', totalRequested: 3, totalAllocated: 3, remaining: 7 })
    if (offline.status !== 'ready') return
    expect(offline.consumers.find((item) => item.demandId === 'demand:off')).toMatchObject({ inService: false })
    expect(offline.consumers.find((item) => item.demandId === 'demand:off')).not.toHaveProperty('allocated')
  })

  it('keeps consumption separate from allocation and refuses a consumption above the allocation', () => {
    const report = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:use', 4, 1)],
      consumption: [{ demandId: 'demand:use', consumed: { unitId: 'unit:m3', value: 1 } }],
    })
    expect(report.status).toBe('ready')
    if (report.status !== 'ready') return
    expect(report.consumers[0]?.consumption).toEqual({ status: 'ready', consumed: 1, unused: 3 })
    expect(report.totalAllocated).toBe(4)
    const missing = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:use', 4, 1)],
    })
    if (missing.status !== 'ready') return
    expect(missing.consumers[0]?.consumption).toEqual({ status: 'unavailable', missing: ['consumption'] })
    const over = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply,
      interval: hour,
      demands: [demand('demand:use', 4, 1)],
      consumption: [{ demandId: 'demand:use', consumed: { unitId: 'unit:m3', value: 5 } }],
    })
    if (over.status !== 'ready') return
    expect(over.consumers[0]?.consumption).toEqual({ status: 'invalid', reason: 'exceeds-allocation' })
  })
})

describe('NeoTerra surface economy', () => {
  it('stores an unset consumer and does not invent a delivery or a flow', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    expect(draft?.resourceDemands).toEqual([{
      id: 'demand:neoterra:surface-consumer',
      objectId: 'object:neoterra:surface-consumer',
      resourceTypeId: surfaceFreshwaterResourceId,
    }])
    expect(draft?.resourceConsumption).toBeUndefined()
    expect(draftFromSnapshot(demoSnapshot, 'city:aurora')?.resourceDemands).toBeUndefined()
    expect(draftFromSnapshot(demoSnapshot, 'city:meridian')?.resourceDemands).toBeUndefined()
    if (!draft) return
    expect(reportCitySurfaceEconomy(draft)).toEqual({
      status: 'unavailable',
      resourceTypeId: surfaceFreshwaterResourceId,
      missing: ['delivered-supply'],
    })
    const lines = demandConnectionSegments(draft, draft.objects, demandLineColor)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ infrastructure: true, resourceTypeId: surfaceFreshwaterResourceId, color: '#9fd4ef' })
    expect(draft.flows.every((flow) => flow.resourceTypeId === 'resource:electricity')).toBe(true)
    const node = draft.objects.find((object) => object.id === 'object:neoterra:surface-consumer')
    expect(node?.facilityType).toBe('surface-water-consumer')
    expect(node?.placement.position).toMatchObject({ x: -900, z: -300 })
    if (!node) return
    const swapped = {
      ...draft,
      objects: draft.objects.map((object) => object.id === node.id
        ? { ...object, representation: { kind: 'model' as const, url: '/models/test-cube.glb', fallback: { shape: 'box' as const, color: '#7f9a8a' } } }
        : object),
    }
    const replaced = swapped.objects.find((object) => object.id === node.id)
    expect(replaced?.facilityType).toBe('surface-water-consumer')
    expect(replaced && buildingVisualKind(replaced)).toBe('model')
    expect(swapped.resourceDemands).toEqual(draft.resourceDemands)
    const loaded = parseLayout(serializeLayout({ cities: [], drafts: [swapped] }), demoSnapshot)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.stored.drafts[0]?.resourceDemands).toEqual(draft.resourceDemands)
    expect(deleteObject(swapped, node.id).resourceDemands).toBeUndefined()
    const legacy = parseLayout(JSON.stringify({ version: 1, drafts: [draftFromSnapshot(demoSnapshot, 'city:aurora')] }), demoSnapshot)
    expect(legacy.ok).toBe(true)
  })

  it('allocates delivered water once and does not change the reservoir or the distribution result', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    if (!draft) return
    const withDemand = setResourceDemand(draft, {
      id: 'demand:neoterra:surface-consumer',
      objectId: 'object:neoterra:surface-consumer',
      resourceTypeId: surfaceFreshwaterResourceId,
      requested: { unitId: 'unit:m3', value: 3 },
      interval: hour,
      priority: 1,
    })
    if ('error' in withDemand) return
    const reservoirs: ReservoirRecord[] = [{
      objectId: 'object:neoterra:reservoir',
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3' as const, value: 10 },
      capacity: { unitId: 'unit:m3' as const, value: 20 },
      inflow: { kind: 'volume' as const, volume: { unitId: 'unit:m3' as const, value: 0 } },
      outflow: { kind: 'volume' as const, volume: { unitId: 'unit:m3' as const, value: 4 } },
    }]
    const main = {
      ...withDemand.waterDistribution![0]!,
      requested: { unitId: 'unit:m3' as const, value: 4 },
      capacity: { kind: 'volume' as const, volume: { unitId: 'unit:m3' as const, value: 10 } },
      interval: hour,
      loss: 0,
    }
    const stockBefore = calculateReservoirStock(reservoirs[0]!)
    const distribution = reportCityDistribution(main, reservoirs[0])
    const economy = reportCitySurfaceEconomy({ ...withDemand, waterDistribution: [main], reservoirs })
    expect(distribution).toMatchObject({ status: 'ready', deliveredCubicMetres: 4, lossCubicMetres: 0 })
    expect(economy).toMatchObject({
      status: 'ready',
      supply: 4,
      totalAllocated: 3,
      totalUnmet: 0,
      remaining: 1,
      distributionLoss: 0,
      reservoirEnding: 6,
    })
    expect(calculateReservoirStock(reservoirs[0]!)).toEqual(stockBefore)
    expect(reportCityDistribution(main, reservoirs[0])).toEqual(distribution)
    const consumed = setResourceConsumption({ ...withDemand, waterDistribution: [main], reservoirs }, {
      demandId: 'demand:neoterra:surface-consumer',
      consumed: { unitId: 'unit:m3', value: 3 },
    })
    if ('error' in consumed) return
    const after = reportCitySurfaceEconomy(consumed)
    expect(after.status).toBe('ready')
    if (after.status !== 'ready') return
    expect(after.consumers[0]?.consumption).toMatchObject({ status: 'ready', consumed: 3, unused: 0 })
    expect(after.supply).toBe(4)
  })
})

describe('population and residential demand', () => {
  it('keeps a missing headcount unset, keeps an entered zero, and does not add a per-person figure to an entered request', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    expect(draft?.populations).toEqual([{ id: 'population:neoterra:habitat-north', objectId: 'object:neoterra:habitat-north' }])
    expect(draft?.populations?.[0]?.count).toBeUndefined()
    if (!draft) return
    const zero = setPopulation(draft, { id: 'population:neoterra:habitat-north', objectId: 'object:neoterra:habitat-north', count: 0 })
    if ('error' in zero) return
    expect(zero.populations?.[0]?.count).toBe(0)
    const people = setPopulation(draft, { id: 'population:neoterra:habitat-north', objectId: 'object:neoterra:habitat-north', count: 4 })
    if ('error' in people) return
    const open = prepareDemand({
      id: 'demand:home',
      objectId: 'object:neoterra:habitat-north',
      resourceTypeId: surfaceFreshwaterResourceId,
      populationId: 'population:neoterra:habitat-north',
      perCapita: { unitId: 'unit:m3', value: 0.5 },
      perCapitaInterval: hour,
      interval: hour,
      priority: 2,
      category: 'residential',
    }, people.populations)
    expect(open.ok).toBe(true)
    if (!open.ok) return
    expect(open.prepared.basis).toBe('population')
    expect(open.prepared.demand.requested).toEqual({ unitId: 'unit:m3', value: 2 })
    const configured = prepareDemand({
      ...open.prepared.demand,
      requested: { unitId: 'unit:m3', value: 1 },
    }, people.populations)
    if (!configured.ok) return
    expect(configured.prepared.basis).toBe('configured')
    expect(configured.prepared.demand.requested?.value).toBe(1)
    expect(configured.prepared.theoretical).toEqual({ unitId: 'unit:m3', value: 2 })
    const missing = prepareDemand({
      id: 'demand:open',
      objectId: 'object:neoterra:habitat-north',
      resourceTypeId: surfaceFreshwaterResourceId,
      populationId: 'population:neoterra:habitat-north',
      interval: hour,
      priority: 1,
    }, draft.populations)
    if (!missing.ok) return
    expect(missing.prepared.basis).toBe('unset')
    expect(missing.prepared.demand.requested).toBeUndefined()
    expect(prepareDemands([{
      id: 'demand:bad-interval',
      objectId: 'object:neoterra:habitat-north',
      resourceTypeId: surfaceFreshwaterResourceId,
      populationId: 'population:neoterra:habitat-north',
      perCapita: { unitId: 'unit:m3', value: 1 },
      perCapitaInterval: { unitId: 'unit:d', value: 1 },
      interval: hour,
      priority: 1,
    }], people.populations)).toEqual({ ok: false, reason: 'interval-mismatch' })
    expect(deleteObject(people, 'object:neoterra:habitat-north').populations).toBeUndefined()
    expect(setPopulation(draft, { id: 'population:clinic', objectId: 'object:neoterra:healthcare' })).toEqual({ error: 'Population is stored on a residential building.' })
    const loaded = parseLayout(serializeLayout({ cities: [], drafts: [zero] }), demoSnapshot)
    expect(loaded.ok && loaded.stored.drafts[0]?.populations?.[0]?.count).toBe(0)
    const legacy = parseLayout(JSON.stringify({ version: 2, drafts: [{ cityId: 'city:aurora', objects: [], systems: [], flows: [], roads: [] }] }), demoSnapshot)
    expect(legacy.ok && legacy.stored.drafts[0]?.populations).toBeUndefined()
  })

  it('allocates a population request and an essential service by the entered priority', () => {
    const home: ResourceDemandRecord = {
      id: 'demand:home',
      objectId: 'object:home',
      resourceTypeId: surfaceFreshwaterResourceId,
      populationId: 'population:home',
      perCapita: { unitId: 'unit:L', value: 500 },
      perCapitaInterval: hour,
      interval: hour,
      priority: 2,
      category: 'residential',
    }
    const clinic: ResourceDemandRecord = {
      id: 'demand:clinic',
      objectId: 'object:clinic',
      resourceTypeId: surfaceFreshwaterResourceId,
      requested: { unitId: 'unit:m3', value: 1 },
      interval: hour,
      priority: 1,
      category: 'essential',
    }
    const prepared = prepareDemands([home, clinic], [{ id: 'population:home', objectId: 'object:home', count: 4 }])
    expect(prepared.ok).toBe(true)
    if (!prepared.ok) return
    const report = allocateResource({
      resourceTypeId: surfaceFreshwaterResourceId,
      supply: { unitId: 'unit:m3', value: 2 },
      interval: hour,
      demands: prepared.demands,
    })
    expect(report).toMatchObject({ status: 'ready', totalRequested: 3, totalAllocated: 2 })
    if (report.status !== 'ready') return
    expect(report.consumers.find((item) => item.demandId === 'demand:clinic')).toMatchObject({ allocated: 1, unmet: 0 })
    expect(report.consumers.find((item) => item.demandId === 'demand:home')).toMatchObject({ requested: 2, allocated: 1, unmet: 1 })
    const grouped = {
      ...report,
      residentialRequested: 2,
      essentialRequested: 1,
    }
    expect(grouped.residentialRequested + grouped.essentialRequested).toBe(grouped.totalRequested)
  })
})

describe('economy leaves the other accounts in place', () => {
  it('does not register water and does not change electricity, treatment, source, or distribution', () => {
    expect(resolveResourceBalance({ resourceTypeId: surfaceFreshwaterResourceId, flows: [], roles: [], limits: [] })).toEqual({ status: 'unsupported' })
    expect(resolveResourceBalance({ resourceTypeId: electricityResourceId, flows: [], roles: [], limits: [] })).toMatchObject({ status: 'not-set' })
    expect(calculateEnergyBalance({ resourceTypeId: electricityResourceId, flows: [], roles: [], limits: [] }).ok).toBe(false)
    expect(reportWaterSource({ resourceTypeId: surfaceFreshwaterResourceId })).toMatchObject({ status: 'unavailable' })
    expect(calculateWaterTreatment({
      source: { unitId: 'unit:m3-h', value: 10 },
      treatmentLoss: 0.25,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 100 },
      interval: { unitId: 'unit:h', value: 2 },
    })).toMatchObject({ status: 'ready', outputCubicMetres: 15, outputResourceId: potableWaterResourceId })
    expect(calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 4 },
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 4 } },
      loss: 0,
    })).toMatchObject({ status: 'ready', deliveredCubicMetres: 4, lossCubicMetres: 0 })
  })
})
