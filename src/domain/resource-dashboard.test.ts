import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { builtinResources } from './civilization-resources'
import { draftFromSnapshot } from './layout'
import { assessConservation, presentResourceDashboard } from './resource-dashboard'
import { electricityResourceId } from './resource-solver'
import { potableWaterResourceId } from './supply-geometry'
import { surfaceFreshwaterResourceId, type ReservoirRecord } from './water-storage'
import type { WaterDistributionRecord } from './water-distribution'

const catalog = builtinResources.map((item) => ({ id: item.id, name: item.name }))
const hour = { unitId: 'unit:h' as const, value: 1 }
const reservoirId = 'object:reservoir'
const mainId = 'object:main'

function reservoir(outflow: number): ReservoirRecord {
  return {
    objectId: reservoirId,
    resourceTypeId: surfaceFreshwaterResourceId,
    stock: { unitId: 'unit:m3', value: 10 },
    capacity: { unitId: 'unit:m3', value: 20 },
    inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: outflow } },
  }
}

function main(capacity: number): WaterDistributionRecord {
  return {
    objectId: mainId,
    reservoirObjectId: reservoirId,
    resourceTypeId: surfaceFreshwaterResourceId,
    requested: { unitId: 'unit:m3' as const, value: 5 },
    capacity: { kind: 'volume' as const, volume: { unitId: 'unit:m3' as const, value: capacity } },
    interval: hour,
    loss: 0,
  }
}

describe('resource economy dashboard', () => {
  it('keeps NeoTerra unconfigured without turning missing data into zero', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    if (!draft) return
    const before = JSON.stringify(draft)
    const dashboard = presentResourceDashboard({ draft, flows: draft.flows, catalog })
    expect(dashboard.population.habitatCount).toBe(6)
    expect(dashboard.population.missingHeadcount).toBe(1)
    expect(dashboard.population.people).toEqual({ state: 'unset', reason: 'A population record is stored. The headcount is not set.' })
    expect(dashboard.population.people).not.toMatchObject({ value: dashboard.population.habitatCount })
    expect(dashboard.demandCount).toBe(1)
    const surface = dashboard.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)
    expect(surface?.status).toBe('not-calculated')
    expect(surface?.supply.state).toBe('unavailable')
    expect(surface?.supply).not.toMatchObject({ value: 0 })
    expect(surface?.links.find((link) => link.from === 'transformation' && link.to === 'storage')?.drawn).toBe(false)
    expect(surface?.links.every((link) => link.operational === false)).toBe(true)
    expect(surface?.links.find((link) => link.from === 'storage')?.kind).toBe('infrastructure')
    expect(surface?.checks.every((check) => check.status === 'incomplete')).toBe(true)
    expect(surface?.stages.find((stage) => stage.id === 'source')?.objectIds).toContain('object:neoterra:surface-source')
    expect(surface?.stages.find((stage) => stage.id === 'distribution')?.objectIds).toContain('object:neoterra:water-distribution')
    expect(JSON.stringify(draft)).toBe(before)
    expect(dashboard.resources.find((row) => row.resourceTypeId === 'resource:food.staples')?.status).toBe('not-implemented')
    expect(dashboard.resources.find((row) => row.resourceTypeId === potableWaterResourceId)?.status).toBe('not-implemented')
    expect(dashboard.production).toEqual({ facilityCount: 2, processCount: 0, lines: [] })
    expect(draft.productionProcesses).toBeUndefined()
    expect(dashboard.resources.find((row) => row.resourceTypeId === electricityResourceId)?.unit).toBe('kWh')
    expect(surface?.unit).toBe('m³')
    expect(dashboard).not.toHaveProperty('totalSupply')
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    if (!aurora) return
    expect(presentResourceDashboard({ draft: aurora, flows: aurora.flows, catalog }).population.people.state).toBe('unset')
  })

  it('keeps an entered zero and does not divide by zero', () => {
    const draft = {
      objects: [
        { id: 'object:home', name: 'Home', facilityType: 'habitat' },
        { id: 'object:clinic', name: 'Clinic', facilityType: 'healthcare' },
        { id: reservoirId, facilityType: 'reservoir' },
        { id: mainId, facilityType: 'water-distribution' },
      ],
      populations: [{ id: 'population:home', objectId: 'object:home', count: 0 }],
      reservoirs: [reservoir(5)],
      waterDistribution: [main(0)],
      resourceDemands: [
        { id: 'demand:home', objectId: 'object:home', resourceTypeId: surfaceFreshwaterResourceId, requested: { unitId: 'unit:m3', value: 0 }, interval: hour, priority: 1, category: 'residential', inService: true },
        { id: 'demand:clinic', objectId: 'object:clinic', resourceTypeId: surfaceFreshwaterResourceId, requested: { unitId: 'unit:m3', value: 1 }, interval: hour, priority: 2, category: 'essential', inService: true },
      ],
    }
    const dashboard = presentResourceDashboard({ draft, flows: [], catalog })
    expect(dashboard.population.people).toEqual({ state: 'value', value: 0 })
    const surface = dashboard.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)
    expect(surface?.status).toBe('available')
    const coverage = surface?.metrics.find((item) => item.id === 'coverage')
    expect(coverage?.reading.state).toBe('value')
    const utilization = surface?.metrics.find((item) => item.id === 'utilization')
    expect(utilization?.reading).toMatchObject({ state: 'unavailable' })
    expect(utilization?.reading).not.toMatchObject({ value: expect.any(Number) })
    const home = surface?.demands.find((item) => item.id === 'demand:home')
    const clinic = surface?.demands.find((item) => item.id === 'demand:clinic')
    expect(home?.allocated).toEqual({ state: 'value', value: 0 })
    expect(clinic?.allocated).toEqual({ state: 'value', value: 0 })
    expect(dashboard.resources.find((row) => row.resourceTypeId === potableWaterResourceId)?.status).toBe('not-implemented')
  })

  it('reports allocation, category sums, and reserve only from entered consumption', () => {
    const draft = {
      objects: [
        { id: 'object:home', name: 'Home', facilityType: 'habitat' },
        { id: 'object:clinic', name: 'Clinic', facilityType: 'healthcare' },
        { id: 'object:school', name: 'School', facilityType: 'education' },
        { id: reservoirId, facilityType: 'reservoir' },
        { id: mainId, facilityType: 'water-distribution' },
      ],
      populations: [{ id: 'population:home', objectId: 'object:home', count: 4 }],
      reservoirs: [reservoir(5)],
      waterDistribution: [main(8)],
      resourceDemands: [
        { id: 'demand:home', objectId: 'object:home', resourceTypeId: surfaceFreshwaterResourceId, requested: { unitId: 'unit:m3', value: 2 }, interval: hour, priority: 1, category: 'residential', inService: true },
        { id: 'demand:clinic', objectId: 'object:clinic', resourceTypeId: surfaceFreshwaterResourceId, requested: { unitId: 'unit:m3', value: 4 }, interval: hour, priority: 2, category: 'essential', inService: true },
      ],
      resourceConsumption: [
        { demandId: 'demand:home', consumed: { unitId: 'unit:m3', value: 1 } },
        { demandId: 'demand:clinic', consumed: { unitId: 'unit:m3', value: 1 } },
      ],
    }
    const dashboard = presentResourceDashboard({ draft, flows: [], catalog })
    expect(dashboard.population.people).toEqual({ state: 'value', value: 4 })
    expect(dashboard.residentialRequested).toEqual({ state: 'value', value: 2 })
    expect(dashboard.essentialRequested).toEqual({ state: 'value', value: 4 })
    const surface = dashboard.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)
    expect(surface?.supply).toEqual({ state: 'value', value: 5 })
    expect(surface?.allocated).toEqual({ state: 'value', value: 5 })
    expect(surface?.demands.find((item) => item.id === 'demand:home')?.allocated).toEqual({ state: 'value', value: 2 })
    expect(surface?.demands.find((item) => item.id === 'demand:clinic')?.allocated).toEqual({ state: 'value', value: 3 })
    expect(surface?.consumption).toEqual({ state: 'value', value: 2 })
    const reserve = surface?.metrics.find((item) => item.id === 'reserve')
    expect(reserve?.reading).toEqual({ state: 'value', value: 2.5 })
    expect(surface?.checks.filter((check) => check.id !== 'storage').every((check) => check.status === 'holds')).toBe(true)
    expect(surface?.checks.find((check) => check.id === 'storage')?.status).toBe('holds')
    expect(dashboard.services.find((item) => item.objectId === 'object:school')?.requested.state).toBe('unset')
    const open = presentResourceDashboard({ draft: { ...draft, resourceConsumption: undefined }, flows: [], catalog })
    expect(open.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)?.metrics.find((item) => item.id === 'reserve')?.reading.state).toBe('unavailable')
    expect(open.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)?.checks.find((check) => check.id === 'consumption')?.status).toBe('incomplete')
  })

  it('keeps a mismatched total visible and does not treat a missing interval as zero', () => {
    expect(assessConservation({
      id: 'sample',
      label: 'Sample',
      equation: 'left = right',
      source: 'test',
      terms: [{ name: 'left', value: 5 }, { name: 'right', value: 4 }],
      left: 5,
      right: 4,
    }).status).toBe('mismatch')
    expect(assessConservation({
      id: 'open',
      label: 'Open',
      equation: 'left = right',
      source: 'test',
      terms: [{ name: 'left' }, { name: 'right', value: 0 }],
      left: undefined,
      right: 0,
    })).toMatchObject({ status: 'incomplete' })
    const draft = {
      objects: [{ id: 'object:home', facilityType: 'habitat' }],
      populations: [{ id: 'population:home', objectId: 'object:home', count: 2 }],
      resourceDemands: [{
        id: 'demand:home',
        objectId: 'object:home',
        resourceTypeId: surfaceFreshwaterResourceId,
        populationId: 'population:home',
        perCapita: { unitId: 'unit:m3', value: 1 },
        perCapitaInterval: { unitId: 'unit:d' as const, value: 1 },
        interval: hour,
        priority: 1,
      }],
    }
    const dashboard = presentResourceDashboard({ draft, flows: [], catalog })
    const surface = dashboard.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)
    expect(surface?.statusReason).toContain('interval-mismatch')
    expect(surface?.supply.state).not.toBe('value')
  })
})
