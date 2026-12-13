import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { parseLayout, serializeLayout } from '../data/layout-storage'
import { calculateEnergyBalance } from './balance'
import { buildingTemplates } from './buildings'
import { buildingVisualKind } from './civic-geometry'
import { draftFromSnapshot, deleteObject, moveObject } from './layout'
import { convertValue, findUnit } from './quantity/definitions'
import { builtinQuantityLibrary } from './quantity/library'
import { electricityResourceId, registeredResourceSolver, resolveResourceBalance } from './resource-solver'
import { potableWaterResourceId } from './supply-geometry'
import { calculateWaterTreatment } from './water-treatment'
import {
  calculateReservoirStock,
  clearWaterSource,
  reportWaterSource,
  reservoirRecordFromFields,
  setReservoir,
  setWaterSource,
  sourceRecordFromFields,
  surfaceFreshwaterResourceId,
  type ReservoirRecord,
  type WaterSourceRecord,
} from './water-storage'

const sourceId = 'object:neoterra:surface-source'
const reservoirId = 'object:neoterra:reservoir'

describe('surface water source', () => {
  it('uses the existing surface-freshwater identity and the quantity-library units', () => {
    const template = buildingTemplates.find((item) => item.id === 'template:water-source')
    expect(template?.resourceRefs).toEqual([surfaceFreshwaterResourceId])
    expect(demoSnapshot.resourceTypes.some((resource) => resource.id === surfaceFreshwaterResourceId)).toBe(true)
    const cubicMetre = findUnit(builtinQuantityLibrary, 'unit:m3')
    const litre = findUnit(builtinQuantityLibrary, 'unit:L')
    const perHour = findUnit(builtinQuantityLibrary, 'unit:m3-h')
    const hour = findUnit(builtinQuantityLibrary, 'unit:h')
    const kilowattHour = findUnit(builtinQuantityLibrary, 'unit:kWh')
    expect(cubicMetre && litre && perHour && hour && kilowattHour).toBeTruthy()
    if (!cubicMetre || !litre || !perHour || !hour || !kilowattHour) return
    expect(convertValue(1000, litre, cubicMetre)).toEqual({ ok: true, value: 1 })
    expect(convertValue(1, kilowattHour, cubicMetre).ok).toBe(false)
    expect(convertValue(1, cubicMetre, perHour).ok).toBe(false)
  })

  it('keeps a missing quantity missing and an entered zero as zero', () => {
    expect(reportWaterSource({ resourceTypeId: surfaceFreshwaterResourceId })).toEqual({
      status: 'unavailable',
      resourceTypeId: surfaceFreshwaterResourceId,
      missing: ['availability'],
      outOfService: false,
    })
    expect(reportWaterSource({
      resourceTypeId: surfaceFreshwaterResourceId,
      availability: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    })).toEqual({ status: 'ready', resourceTypeId: surfaceFreshwaterResourceId, cubicMetres: 0 })
    const blank = sourceRecordFromFields(sourceId, { kind: 'volume', value: '', unitId: 'unit:m3', intervalValue: '', intervalUnitId: 'unit:h', inService: 'unset' })
    const zero = sourceRecordFromFields(sourceId, { kind: 'volume', value: '0', unitId: 'unit:L', intervalValue: '', intervalUnitId: 'unit:h', inService: 'unset' })
    expect(blank).toEqual({ ok: true, record: undefined })
    expect(zero).toEqual({
      ok: true,
      record: {
        objectId: sourceId,
        resourceTypeId: surfaceFreshwaterResourceId,
        availability: { kind: 'volume', volume: { unitId: 'unit:L', value: 0 } },
      },
    })
  })

  it('turns a flow into a volume only when a duration is entered', () => {
    const flow: WaterSourceRecord = {
      objectId: sourceId,
      resourceTypeId: surfaceFreshwaterResourceId,
      availability: { kind: 'flow', flow: { unitId: 'unit:m3-h', value: 2 } },
    }
    expect(reportWaterSource(flow)).toEqual({
      status: 'unavailable',
      resourceTypeId: surfaceFreshwaterResourceId,
      missing: ['interval'],
      outOfService: false,
    })
    expect(reportWaterSource({ ...flow, interval: { unitId: 'unit:h', value: 2 } })).toEqual({
      status: 'ready',
      resourceTypeId: surfaceFreshwaterResourceId,
      cubicMetres: 4,
    })
    expect(reportWaterSource({
      resourceTypeId: surfaceFreshwaterResourceId,
      availability: { kind: 'volume', volume: { unitId: 'unit:L', value: 2500 } },
    })).toEqual({ status: 'ready', resourceTypeId: surfaceFreshwaterResourceId, cubicMetres: 2.5 })
  })

  it('rejects an incompatible unit and a negative quantity', () => {
    expect(sourceRecordFromFields(sourceId, {
      kind: 'volume', value: '1', unitId: 'unit:kWh', intervalValue: '', intervalUnitId: 'unit:h', inService: 'unset',
    })).toEqual({ ok: false, error: 'Availability uses a volume from the quantity library.' })
    expect(sourceRecordFromFields(sourceId, {
      kind: 'flow', value: '1', unitId: 'unit:m3', intervalValue: '1', intervalUnitId: 'unit:h', inService: 'unset',
    })).toEqual({ ok: false, error: 'Availability uses a volume flow from the quantity library.' })
    expect(sourceRecordFromFields(sourceId, {
      kind: 'volume', value: '-1', unitId: 'unit:m3', intervalValue: '', intervalUnitId: 'unit:h', inService: 'unset',
    }).ok).toBe(false)
  })

  it('does not treat an out-of-service source as an available zero', () => {
    const report = reportWaterSource({
      resourceTypeId: surfaceFreshwaterResourceId,
      availability: { kind: 'volume', volume: { unitId: 'unit:m3', value: 5 } },
      inService: false,
    })
    expect(report).toEqual({
      status: 'unavailable',
      resourceTypeId: surfaceFreshwaterResourceId,
      missing: [],
      outOfService: true,
    })
  })
})

describe('reservoir stock', () => {
  it('conserves volume and reports overflow and unmet outflow separately', () => {
    const base: ReservoirRecord = {
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3', value: 8 },
      capacity: { unitId: 'unit:m3', value: 10 },
      inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 5 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 1 } },
    }
    expect(calculateReservoirStock(base)).toMatchObject({
      status: 'ready',
      startingCubicMetres: 8,
      inflowCubicMetres: 5,
      outflowCubicMetres: 1,
      endingCubicMetres: 10,
      remainingCubicMetres: 0,
      overflowCubicMetres: 2,
      unmetOutflowCubicMetres: 0,
    })
    expect(calculateReservoirStock({
      ...base,
      stock: { unitId: 'unit:m3', value: 2 },
      inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 1 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 5 } },
    })).toMatchObject({
      status: 'ready',
      endingCubicMetres: 0,
      remainingCubicMetres: 10,
      overflowCubicMetres: 0,
      unmetOutflowCubicMetres: 2,
    })
  })

  it('converts a flow with an explicit duration and leaves a missing interval unset', () => {
    const report = calculateReservoirStock({
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:L', value: 1000 },
      capacity: { unitId: 'unit:m3', value: 10 },
      inflow: { kind: 'flow', flow: { unitId: 'unit:m3-h', value: 2 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
      interval: { unitId: 'unit:h', value: 2 },
    })
    expect(report).toMatchObject({ status: 'ready', startingCubicMetres: 1, inflowCubicMetres: 4, endingCubicMetres: 5, overflowCubicMetres: 0 })
    const missingInterval = calculateReservoirStock({
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3', value: 1 },
      capacity: { unitId: 'unit:m3', value: 10 },
      inflow: { kind: 'flow', flow: { unitId: 'unit:m3-s', value: 1 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    })
    expect(missingInterval).toEqual({ status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['interval'] })
  })

  it('does not turn a missing stock or flow into zero, and keeps an entered zero', () => {
    expect(calculateReservoirStock({
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      capacity: { unitId: 'unit:m3', value: 10 },
      inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 1 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 1 } },
    })).toEqual({ status: 'unavailable', resourceTypeId: surfaceFreshwaterResourceId, missing: ['stock'] })
    expect(calculateReservoirStock({
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3', value: 0 },
      capacity: { unitId: 'unit:m3', value: 0 },
      inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    })).toMatchObject({ status: 'ready', endingCubicMetres: 0, remainingCubicMetres: 0, overflowCubicMetres: 0, unmetOutflowCubicMetres: 0 })
  })

  it('reports stock above capacity and a negative quantity instead of clamping them', () => {
    expect(calculateReservoirStock({
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3', value: 12 },
      capacity: { unitId: 'unit:m3', value: 10 },
      inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    })).toEqual({ status: 'invalid', resourceTypeId: surfaceFreshwaterResourceId, reason: 'stock-above-capacity' })
    expect(reservoirRecordFromFields(reservoirId, {
      stock: '-1', stockUnitId: 'unit:m3', capacity: '10', capacityUnitId: 'unit:m3',
      inflowKind: 'volume', inflow: '0', inflowUnitId: 'unit:m3',
      outflowKind: 'volume', outflow: '0', outflowUnitId: 'unit:m3',
      intervalValue: '', intervalUnitId: 'unit:h',
    }).ok).toBe(false)
    expect(reservoirRecordFromFields(reservoirId, {
      stock: '1', stockUnitId: 'unit:kWh', capacity: '', capacityUnitId: 'unit:m3',
      inflowKind: 'volume', inflow: '', inflowUnitId: 'unit:m3',
      outflowKind: 'volume', outflow: '', outflowUnitId: 'unit:m3',
      intervalValue: '', intervalUnitId: 'unit:h',
    })).toEqual({ ok: false, error: 'Stored stock uses a volume from the quantity library.' })
  })

  it('does not take treatment output as inflow', () => {
    const treatment = calculateWaterTreatment({
      source: { unitId: 'unit:m3-h', value: 10 },
      treatmentLoss: 0.25,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 100 },
      interval: { unitId: 'unit:h', value: 2 },
    })
    const reservoir = calculateReservoirStock({
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3', value: 1 },
      capacity: { unitId: 'unit:m3', value: 10 },
      inflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
      outflow: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    })
    expect(treatment).toMatchObject({ status: 'ready', outputResourceId: potableWaterResourceId, outputCubicMetres: 15 })
    expect(reservoir).toMatchObject({ status: 'ready', inflowCubicMetres: 0, endingCubicMetres: 1 })
  })
})

describe('source and reservoir persistence', () => {
  it('stores an entered account, keeps a model swap off that account, and omits a cleared one', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    expect(draft?.waterSources).toBeUndefined()
    expect(draft?.reservoirs).toBeUndefined()
    if (!draft) return
    const withSource = setWaterSource(draft, {
      objectId: sourceId,
      resourceTypeId: surfaceFreshwaterResourceId,
      availability: { kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } },
    })
    const withBoth = 'error' in withSource ? withSource : setReservoir(withSource, {
      objectId: reservoirId,
      resourceTypeId: surfaceFreshwaterResourceId,
      stock: { unitId: 'unit:m3', value: 4 },
      capacity: { unitId: 'unit:m3', value: 9 },
    })
    expect('error' in withBoth).toBe(false)
    if ('error' in withBoth) return
    const moved = moveObject(withBoth, sourceId, -360, -860)
    const swapped = {
      ...moved,
      objects: moved.objects.map((object) => object.id === sourceId
        ? { ...object, representation: { kind: 'model' as const, url: '/models/test-cube.glb', fallback: { shape: 'box' as const, color: '#6aa8c4' } } }
        : object),
    }
    const source = swapped.objects.find((object) => object.id === sourceId)
    expect(source?.facilityType).toBe('water-source')
    expect(source?.resourceRefs).toEqual([surfaceFreshwaterResourceId])
    expect(source?.placement.position).toMatchObject({ x: -360, z: -860 })
    if (!source) return
    expect(buildingVisualKind(source)).toBe('model')
    expect(swapped.waterSources).toEqual(withBoth.waterSources)
    expect(swapped.reservoirs).toEqual(withBoth.reservoirs)
    expect(swapped.flows.every((flow) => flow.resourceTypeId === 'resource:electricity')).toBe(true)
    const loaded = parseLayout(serializeLayout({ cities: [], drafts: [swapped] }), demoSnapshot)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.stored.drafts[0]?.waterSources?.[0]?.availability).toEqual({ kind: 'volume', volume: { unitId: 'unit:m3', value: 0 } })
    expect(loaded.stored.drafts[0]?.reservoirs?.[0]).toMatchObject({ stock: { value: 4 }, capacity: { value: 9 } })
    const cleared = clearWaterSource(swapped, sourceId)
    expect(cleared.waterSources).toBeUndefined()
    expect(cleared.reservoirs).toHaveLength(1)
    const removed = deleteObject(cleared, reservoirId)
    expect(removed.reservoirs).toBeUndefined()
    expect(removed.objects.some((object) => object.id === reservoirId)).toBe(false)
  })

  it('still opens a layout that has no water accounts', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:aurora')
    if (!draft) return
    const loaded = parseLayout(JSON.stringify({ version: 1, drafts: [draft] }), demoSnapshot)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.stored.drafts[0]?.waterSources).toBeUndefined()
    expect(loaded.stored.drafts[0]?.reservoirs).toBeUndefined()
  })
})

describe('water boundaries that stay in place', () => {
  it('leaves the treatment calculation and the electricity solver unchanged', () => {
    expect(registeredResourceSolver(electricityResourceId)).toBe(calculateEnergyBalance)
    expect(registeredResourceSolver(surfaceFreshwaterResourceId)).toBeUndefined()
    expect(registeredResourceSolver(potableWaterResourceId)).toBeUndefined()
    expect(resolveResourceBalance({
      resourceTypeId: surfaceFreshwaterResourceId,
      flows: [],
      roles: [],
      limits: [],
    })).toEqual({ status: 'unsupported' })
    expect(calculateWaterTreatment({
      source: { unitId: 'unit:m3-h', value: 10 },
      treatmentLoss: 0.25,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 100 },
      interval: { unitId: 'unit:h', value: 2 },
    })).toMatchObject({ status: 'ready', outputCubicMetres: 15, outputResourceId: potableWaterResourceId })
  })
})
