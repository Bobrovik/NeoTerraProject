import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { parseLayout, serializeLayout } from '../data/layout-storage'
import { calculateEnergyBalance } from './balance'
import { buildingVisualKind } from './civic-geometry'
import { draftFromSnapshot, deleteObject } from './layout'
import { electricityResourceId, registeredResourceSolver, resolveResourceBalance } from './resource-solver'
import { potableWaterResourceId } from './supply-geometry'
import { calculateWaterTreatment } from './water-treatment'
import { calculateReservoirStock, reportWaterSource, surfaceFreshwaterResourceId, type ReservoirRecord } from './water-storage'
import {
  calculateWaterDistribution,
  distributionInfrastructureSegments,
  distributionRecordFromFields,
  reportCityDistribution,
  setWaterDistribution,
  type WaterDistributionRecord,
} from './water-distribution'

const distributionId = 'object:neoterra:water-distribution'
const reservoirId = 'object:neoterra:reservoir'

function readyReservoir(outflow: number): ReservoirRecord {
  return {
    objectId: reservoirId,
    resourceTypeId: surfaceFreshwaterResourceId,
    stock: { unitId: 'unit:m3', value: 10 },
    capacity: { unitId: 'unit:m3', value: 20 },
    inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: outflow } },
  }
}

describe('water distribution calculation', () => {
  it('converts litres and a flow capacity over an explicit interval', () => {
    const report = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:L', value: 10000 },
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'flow', flow: { unitId: 'unit:m3-h', value: 2 } },
      interval: { unitId: 'unit:h', value: 2 },
      loss: 0,
    })
    expect(report).toMatchObject({
      status: 'ready',
      inputCubicMetres: 10,
      capacityCubicMetres: 4,
      deliveredCubicMetres: 4,
      unmetRequestedCubicMetres: 0,
      unusedInputCubicMetres: 6,
      lossCubicMetres: 0,
    })
  })

  it('keeps a missing interval, input, or loss unavailable, and keeps an entered zero', () => {
    expect(calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 5 },
      requested: { unitId: 'unit:m3', value: 5 },
      capacity: { kind: 'flow', flow: { unitId: 'unit:m3-s', value: 1 } },
      loss: 0,
    })).toEqual({ status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['interval'], outOfService: false })
    const missingInput = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      requested: { unitId: 'unit:m3', value: 1 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 1 } },
      loss: 0,
    })
    expect(missingInput).toEqual({ status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['input'], outOfService: false })
    expect(missingInput).not.toHaveProperty('deliveredCubicMetres')
    const missingLoss = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 4 },
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 4 } },
    })
    expect(missingLoss).toMatchObject({ status: 'unavailable', missing: ['loss'] })
    expect(calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 0 },
      requested: { unitId: 'unit:m3', value: 3 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 3 } },
      loss: 0,
    })).toMatchObject({ status: 'ready', inputCubicMetres: 0, deliveredCubicMetres: 0, unmetRequestedCubicMetres: 3, unusedInputCubicMetres: 0 })
    expect(calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 4 },
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 4 } },
      loss: 0,
    })).toMatchObject({ status: 'ready', lossCubicMetres: 0, deliveredCubicMetres: 4 })
  })

  it('limits delivery by capacity, reports loss, and conserves volume', () => {
    const limited = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 10 },
      requested: { unitId: 'unit:m3', value: 10 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 4 } },
      loss: 0,
    })
    expect(limited).toMatchObject({ status: 'ready', deliveredCubicMetres: 4, unmetRequestedCubicMetres: 6, unusedInputCubicMetres: 6, lossCubicMetres: 0 })
    const closed = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 10 },
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
      loss: 0,
    })
    expect(closed).toMatchObject({ status: 'ready', deliveredCubicMetres: 0, unmetRequestedCubicMetres: 4, unusedInputCubicMetres: 10, lossCubicMetres: 0 })
    const lossy = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 10 },
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 10 } },
      loss: 0.5,
    })
    expect(lossy).toMatchObject({
      status: 'ready',
      lossCubicMetres: 4,
      deliveredCubicMetres: 4,
      unmetRequestedCubicMetres: 0,
      unusedInputCubicMetres: 2,
    })
    if (lossy.status !== 'ready') return
    expect(lossy.deliveredCubicMetres + lossy.lossCubicMetres + lossy.unusedInputCubicMetres).toBe(lossy.inputCubicMetres)
  })

  it('does not deliver when the main is out of service or the unit cannot convert', () => {
    const offline = calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 5 },
      requested: { unitId: 'unit:m3', value: 5 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 5 } },
      loss: 0,
      inService: false,
    })
    expect(offline).toMatchObject({ status: 'unavailable', outOfService: true })
    expect(offline).not.toHaveProperty('deliveredCubicMetres')
    expect(distributionRecordFromFields(distributionId, reservoirId, {
      input: '1', inputUnitId: 'unit:kWh', requested: '', requestedUnitId: 'unit:m3',
      capacityKind: 'volume', capacity: '', capacityUnitId: 'unit:m3',
      intervalValue: '', intervalUnitId: 'unit:h', loss: '', inService: 'unset',
    })).toEqual({ ok: false, error: 'Input volume uses a volume from the quantity library.' })
    expect(calculateWaterDistribution({
      resourceTypeId: surfaceFreshwaterResourceId,
      input: { unitId: 'unit:m3', value: 1 },
      requested: { unitId: 'unit:m3', value: 1 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 1 } },
      loss: 1.2,
    })).toMatchObject({ status: 'invalid', reason: 'loss-range' })
  })
})

describe('reservoir and distribution accounting', () => {
  it('uses the reservoir outflow once and does not subtract delivery again', () => {
    const reservoir = readyReservoir(4)
    const stock = calculateReservoirStock(reservoir)
    expect(stock).toMatchObject({ status: 'ready', endingCubicMetres: 6, outflowCubicMetres: 4, unmetOutflowCubicMetres: 0 })
    const main: WaterDistributionRecord = {
      objectId: distributionId,
      reservoirObjectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 10 } },
      loss: 0,
    }
    const report = reportCityDistribution(main, reservoir)
    expect(report).toMatchObject({ status: 'ready', inputCubicMetres: 4, deliveredCubicMetres: 4, unusedInputCubicMetres: 0, lossCubicMetres: 0 })
    expect(calculateReservoirStock(reservoir)).toMatchObject({ endingCubicMetres: 6 })
    expect(reportCityDistribution({ ...main, input: { unitId: 'unit:m3', value: 9 } }, reservoir)).toMatchObject({ status: 'invalid', reason: 'supply-mismatch' })
    expect(reportCityDistribution(main, undefined)).toMatchObject({ status: 'unavailable', missing: ['reservoir-outflow'] })
  })

  it('draws an infrastructure line until the calculation is ready, and a measured line after', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    if (!draft) return
    const idle = distributionInfrastructureSegments(draft.waterDistribution, draft.reservoirs, draft.objects, '#6aa8c4')
    expect(idle).toHaveLength(1)
    expect(idle[0]?.infrastructure).toBe(true)
    expect(draft.flows.every((flow) => flow.resourceTypeId === 'resource:electricity')).toBe(true)
    const withReservoir = setWaterDistribution(draft, {
      objectId: distributionId,
      reservoirObjectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      requested: { unitId: 'unit:m3', value: 4 },
      capacity: { kind: 'volume', volume: { unitId: 'unit:m3', value: 10 } },
      loss: 0,
    })
    if ('error' in withReservoir) return
    const reservoirs = [readyReservoir(4)]
    const ready = distributionInfrastructureSegments(withReservoir.waterDistribution, reservoirs, withReservoir.objects, '#6aa8c4')
    expect(ready[0]?.infrastructure).toBe(false)
  })
})

describe('distribution persistence', () => {
  it('keeps an infrastructure main without quantities, survives a model swap, and still opens an older file', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    expect(draft?.waterDistribution).toEqual([{
      objectId: distributionId,
      reservoirObjectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
    }])
    expect(draftFromSnapshot(demoSnapshot, 'city:aurora')?.waterDistribution).toBeUndefined()
    expect(draftFromSnapshot(demoSnapshot, 'city:meridian')?.waterDistribution).toBeUndefined()
    if (!draft) return
    const swapped = {
      ...draft,
      objects: draft.objects.map((object) => object.id === distributionId
        ? { ...object, representation: { kind: 'model' as const, url: '/models/test-cube.glb', fallback: { shape: 'box' as const, color: '#5f97b4' } } }
        : object),
    }
    const node = swapped.objects.find((object) => object.id === distributionId)
    expect(node?.facilityType).toBe('water-distribution')
    expect(node?.resourceRefs).toEqual([surfaceFreshwaterResourceId])
    expect(node?.placement.position).toMatchObject({ x: -876, z: -320 })
    if (!node) return
    expect(buildingVisualKind(node)).toBe('model')
    expect(swapped.waterDistribution).toEqual(draft.waterDistribution)
    const loaded = parseLayout(serializeLayout({ cities: [], drafts: [swapped] }), demoSnapshot)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.stored.drafts[0]?.waterDistribution).toEqual(draft.waterDistribution)
    const removed = deleteObject(swapped, distributionId)
    expect(removed.waterDistribution).toBeUndefined()
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    if (!aurora) return
    const legacy = parseLayout(JSON.stringify({ version: 1, drafts: [aurora] }), demoSnapshot)
    expect(legacy.ok).toBe(true)
  })
})

describe('distribution leaves the other accounts in place', () => {
  it('does not register a water solver and does not change treatment, source, or electricity', () => {
    expect(registeredResourceSolver(electricityResourceId)).toBe(calculateEnergyBalance)
    expect(registeredResourceSolver(surfaceFreshwaterResourceId)).toBeUndefined()
    expect(resolveResourceBalance({ resourceTypeId: surfaceFreshwaterResourceId, flows: [], roles: [], limits: [] })).toEqual({ status: 'unsupported' })
    expect(reportWaterSource({ resourceTypeId: surfaceFreshwaterResourceId })).toMatchObject({ status: 'unavailable', missing: ['availability'] })
    expect(calculateWaterTreatment({
      source: { unitId: 'unit:m3-h', value: 10 },
      treatmentLoss: 0.25,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 100 },
      interval: { unitId: 'unit:h', value: 2 },
    })).toMatchObject({ status: 'ready', outputCubicMetres: 15, outputResourceId: potableWaterResourceId })
  })
})
