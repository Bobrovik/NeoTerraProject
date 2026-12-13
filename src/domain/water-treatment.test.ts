import { describe, expect, it } from 'vitest'
import { calculateEnergyBalance } from './balance'
import { buildingTemplates } from './buildings'
import { buildingVisualKind } from './civic-geometry'
import { convertValue, findUnit } from './quantity/definitions'
import { builtinQuantityLibrary } from './quantity/library'
import { electricityResourceId, resolveResourceBalance } from './resource-solver'
import { potableWaterResourceId } from './supply-geometry'
import { calculateWaterTreatment, type WaterTreatmentInput } from './water-treatment'

describe('water treatment account', () => {
  it('accepts library volume and flow units and rejects a different dimension', () => {
    const cubicMetre = findUnit(builtinQuantityLibrary, 'unit:m3')
    const litre = findUnit(builtinQuantityLibrary, 'unit:L')
    const perSecond = findUnit(builtinQuantityLibrary, 'unit:m3-s')
    const perHour = findUnit(builtinQuantityLibrary, 'unit:m3-h')
    const kilowattHour = findUnit(builtinQuantityLibrary, 'unit:kWh')
    expect(cubicMetre && litre && perSecond && perHour && kilowattHour).toBeTruthy()
    if (!cubicMetre || !litre || !perSecond || !perHour || !kilowattHour) {
      return
    }
    expect(convertValue(1000, litre, cubicMetre)).toEqual({ ok: true, value: 1 })
    expect(convertValue(3600, perHour, perSecond)).toEqual({ ok: true, value: 1 })
    expect(convertValue(1, cubicMetre, perSecond).ok).toBe(false)
    expect(convertValue(1, kilowattHour, cubicMetre).ok).toBe(false)
  })

  it('turns an entered source, loss, and capacity into potable output over the entered interval', () => {
    const report = calculateWaterTreatment({
      source: { unitId: 'unit:m3-h', value: 10 },
      treatmentLoss: 0.25,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 100 },
      interval: { unitId: 'unit:h', value: 2 },
    })
    expect(report).toMatchObject({
      status: 'ready',
      outputResourceId: potableWaterResourceId,
      sourceCubicMetres: 20,
      processLossCubicMetres: 5,
      potentialCubicMetres: 15,
      treatmentCapacityCubicMetres: 200,
      outputCubicMetres: 15,
      unmetTreatmentCubicMetres: 0,
    })
    expect(report).not.toHaveProperty('distribution')
    expect(report).not.toHaveProperty('consumptionCubicMetres')
    expect(report).not.toHaveProperty('stockCubicMetres')
  })

  it('limits output to the entered treatment capacity', () => {
    const report = calculateWaterTreatment({
      source: { unitId: 'unit:m3-s', value: 10 },
      treatmentLoss: 0,
      treatmentCapacity: { unitId: 'unit:m3-s', value: 1 },
      interval: { unitId: 'unit:s', value: 10 },
    })
    expect(report).toMatchObject({
      status: 'ready',
      sourceCubicMetres: 100,
      potentialCubicMetres: 100,
      treatmentCapacityCubicMetres: 10,
      outputCubicMetres: 10,
      unmetTreatmentCubicMetres: 90,
    })
  })

  it('applies a distribution loss only when that fraction is entered', () => {
    const withLoss = calculateWaterTreatment({
      ...readyInput(),
      distributionLoss: 0.1,
    })
    const withoutLoss = calculateWaterTreatment(readyInput())
    const explicitNone = calculateWaterTreatment({ ...readyInput(), distributionLoss: 0 })
    expect(withLoss).toMatchObject({
      status: 'ready',
      outputCubicMetres: 15,
      distribution: { lossFraction: 0.1, lossCubicMetres: 1.5, deliveredCubicMetres: 13.5 },
    })
    expect(withoutLoss).not.toHaveProperty('distribution')
    expect(explicitNone).toMatchObject({
      distribution: { lossFraction: 0, lossCubicMetres: 0, deliveredCubicMetres: 15 },
    })
  })

  it('reports unavailable when a required input is missing and does not substitute zero', () => {
    const report = calculateWaterTreatment({})
    expect(report).toEqual({
      status: 'unavailable',
      missing: ['source', 'treatmentCapacity', 'interval', 'treatmentLoss'],
      invalid: [],
    })
    expect(report).not.toHaveProperty('outputCubicMetres')
  })

  it('keeps an entered zero distinct from a missing input', () => {
    const zeroSource = calculateWaterTreatment({
      source: { unitId: 'unit:m3-h', value: 0 },
      treatmentLoss: 0.2,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 5 },
      interval: { unitId: 'unit:h', value: 1 },
    })
    const missingSource = calculateWaterTreatment({
      treatmentLoss: 0.2,
      treatmentCapacity: { unitId: 'unit:m3-h', value: 5 },
      interval: { unitId: 'unit:h', value: 1 },
    })
    expect(zeroSource).toMatchObject({
      status: 'ready',
      sourceCubicMetres: 0,
      processLossCubicMetres: 0,
      outputCubicMetres: 0,
      unmetTreatmentCubicMetres: 0,
    })
    expect(missingSource).toMatchObject({ status: 'unavailable', missing: ['source'] })
  })

  it('reports stock and storage capacity in cubic metres and does not add them to the flow', () => {
    const report = calculateWaterTreatment({
      ...readyInput(),
      stock: { unitId: 'unit:L', value: 1500 },
      storageCapacity: { unitId: 'unit:m3', value: 1 },
    })
    expect(report).toMatchObject({
      status: 'ready',
      outputCubicMetres: 15,
      stockCubicMetres: 1.5,
      storageCapacityCubicMetres: 1,
      storageExceeded: true,
    })
    const flowOnly = calculateWaterTreatment(readyInput())
    expect(flowOnly).toMatchObject({ outputCubicMetres: 15 })
    expect(flowOnly).not.toHaveProperty('stockCubicMetres')
  })

  it('counts unmet facility demand from entered consumption and leaves a missing demand absent', () => {
    const short = calculateWaterTreatment({
      ...readyInput(),
      distributionLoss: 0.1,
      consumption: { unitId: 'unit:m3-h', value: 12 },
    })
    const unset = calculateWaterTreatment(readyInput())
    const none = calculateWaterTreatment({ ...readyInput(), consumption: { unitId: 'unit:m3-h', value: 0 } })
    expect(short).toMatchObject({ consumptionCubicMetres: 24, unmetDemandCubicMetres: 10.5 })
    expect(unset).not.toHaveProperty('unmetDemandCubicMetres')
    expect(none).toMatchObject({ consumptionCubicMetres: 0, unmetDemandCubicMetres: 0 })
  })

  it('refuses a loss outside 0 to 1 instead of inventing an efficiency', () => {
    const report = calculateWaterTreatment({ ...readyInput(), treatmentLoss: 1.2 })
    expect(report).toEqual({ status: 'unavailable', missing: [], invalid: ['treatmentLoss'] })
  })

  it('does not give other facilities a water rate, and a model does not change the treatment plant', () => {
    const treatment = buildingTemplates.find((item) => item.id === 'template:water-treatment')
    const habitat = buildingTemplates.find((item) => item.id === 'template:habitat')
    const clinic = buildingTemplates.find((item) => item.id === 'template:healthcare')
    const school = buildingTemplates.find((item) => item.id === 'template:education')
    const agriculture = buildingTemplates.find((item) => item.id === 'template:controlled-environment-agriculture')
    expect(treatment?.facilityType).toBe('water-treatment')
    expect(treatment?.resourceRefs).toEqual([potableWaterResourceId])
    expect(habitat?.resourceRefs).toEqual(['resource:electricity'])
    expect(clinic?.resourceRefs).toBeUndefined()
    expect(school?.resourceRefs).toBeUndefined()
    expect(agriculture?.resourceRefs).toBeUndefined()
    expect(treatment).toBeTruthy()
    if (!treatment) {
      return
    }
    const placed = {
      id: 'object:plant',
      facilityType: treatment.facilityType,
      categoryId: treatment.categoryId,
      placement: { position: { x: 0, y: 0, z: 0 }, rotationY: 0, size: treatment.size },
      resourceRefs: treatment.resourceRefs,
      representation: treatment.representation,
    }
    const fitted = {
      ...placed,
      representation: { kind: 'model' as const, url: '/models/treatment.glb', fallback: { shape: 'box' as const, color: '#7eb6d6' } },
    }
    expect(buildingVisualKind(fitted)).toBe('model')
    expect(fitted.facilityType).toBe(placed.facilityType)
    expect(fitted.resourceRefs).toEqual(placed.resourceRefs)
    expect(fitted.placement).toEqual(placed.placement)
    expect(calculateWaterTreatment({})).toMatchObject({ status: 'unavailable' })
  })

  it('leaves the electricity registry on the electricity function', () => {
    const input = {
      resourceTypeId: electricityResourceId,
      roles: [
        { objectId: 'object:plant', resourceTypeId: electricityResourceId, produces: 40 },
        { objectId: 'object:home', resourceTypeId: electricityResourceId, consumes: 10 },
      ],
      flows: [
        {
          id: 'flow:plant-home',
          systemId: 'system:test:energy',
          resourceTypeId: electricityResourceId,
          sourceObjectId: 'object:plant',
          targetObjectId: 'object:home',
          reliability: { status: 'demo' as const, note: 'Test link only.' },
        },
      ],
      limits: [{ flowId: 'flow:plant-home', capacity: 40, loss: 0, inService: true }],
    }
    const solved = calculateEnergyBalance(input)
    const report = resolveResourceBalance(input)
    expect(solved.ok).toBe(true)
    if (!solved.ok) {
      return
    }
    expect(report).toEqual({ status: 'ready', balance: solved })
    expect(resolveResourceBalance({ ...input, resourceTypeId: potableWaterResourceId })).toEqual({ status: 'unsupported' })
    expect(resolveResourceBalance({ ...input, resourceTypeId: 'resource:food.staples' })).toEqual({ status: 'unsupported' })
    expect(resolveResourceBalance({ ...input, resourceTypeId: 'resource:materials' })).toEqual({ status: 'unsupported' })
    expect(resolveResourceBalance({ ...input, resourceTypeId: 'resource:goods' })).toEqual({ status: 'unsupported' })
    expect(resolveResourceBalance({ ...input, resourceTypeId: 'resource:solid-waste' })).toEqual({ status: 'unsupported' })
  })
})

function readyInput(): WaterTreatmentInput {
  return {
    source: { unitId: 'unit:m3-h', value: 10 },
    treatmentLoss: 0.25,
    treatmentCapacity: { unitId: 'unit:m3-h', value: 100 },
    interval: { unitId: 'unit:h', value: 2 },
  }
}
