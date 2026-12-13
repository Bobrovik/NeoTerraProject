import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { parseLayout, serializeLayout } from '../data/layout-storage'
import { builtinResources } from './civilization-resources'
import { deleteObject, draftFromSnapshot, validateCityDraft } from './layout'
import { reportDraftElectricity } from './energy-view'
import {
  assessProductionAccount,
  calculateProduction,
  clearProductionProcess,
  knownProductionResources,
  setProductionProcess,
  type ProductionProcess,
} from './production'
import { presentResourceDashboard } from './resource-dashboard'
import { reportCitySurfaceEconomy } from './resource-economy'
import { surfaceFreshwaterResourceId } from './water-storage'

const day = { unitId: 'unit:d', value: 1 }
const hour = { unitId: 'unit:h', value: 1 }
const catalog = builtinResources.map((item) => ({ id: item.id, name: item.name }))

function resources() {
  return knownProductionResources(demoSnapshot.resourceTypes.map((item) => item.id))
}

function city() {
  const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
  if (!draft) throw new Error('NeoTerra draft is missing')
  return draft
}

function kg(value: number) {
  return { unitId: 'unit:kg', value }
}

function recipe(extra: Partial<ProductionProcess> = {}): ProductionProcess {
  return {
    id: 'process:neoterra:workshop',
    objectId: 'object:neoterra:workshop',
    processType: 'generic',
    interval: day,
    capacity: kg(10),
    inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), available: kg(4), interval: day }],
    outputs: [
      { resourceTypeId: 'resource:goods', role: 'primary', expected: kg(8), interval: day },
      { resourceTypeId: 'resource:solid-waste', role: 'waste', expected: kg(1), interval: day },
    ],
    ...extra,
  }
}

describe('production process', () => {
  it('stores a process without creating a flow, a supply, or a NeoTerra recipe', () => {
    const draft = city()
    expect(draft.productionProcesses).toBeUndefined()
    const saved = setProductionProcess(draft, recipe(), resources())
    if ('error' in saved) throw new Error(saved.error)
    expect(saved.flows).toEqual(draft.flows)
    expect(saved.waterSources).toBeUndefined()
    expect(saved.reservoirs).toBeUndefined()
    expect(reportCitySurfaceEconomy(saved)).toEqual(reportCitySurfaceEconomy(draft))
    expect(reportDraftElectricity(saved.objects, saved.flows, saved)).toEqual(reportDraftElectricity(draft.objects, draft.flows, draft))
    expect(saved.productionProcesses?.[0]?.id).toBe('process:neoterra:workshop')
    expect(saved.productionProcesses?.[0]?.objectId).toBe('object:neoterra:workshop')
    const loaded = parseLayout(serializeLayout({ cities: [], drafts: [saved] }), demoSnapshot)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.stored.drafts[0]?.productionProcesses).toEqual(saved.productionProcesses)
    const zero = setProductionProcess(draft, recipe({ capacity: kg(0), efficiency: 0 }), resources())
    if ('error' in zero) throw new Error(zero.error)
    const zeroLoaded = parseLayout(serializeLayout({ cities: [], drafts: [zero] }), demoSnapshot)
    expect(zeroLoaded.ok && zeroLoaded.stored.drafts[0]?.productionProcesses?.[0]?.capacity?.value).toBe(0)
    expect(zeroLoaded.ok && zeroLoaded.stored.drafts[0]?.productionProcesses?.[0]?.efficiency).toBe(0)
    expect(deleteObject(saved, 'object:neoterra:workshop').productionProcesses).toBeUndefined()
    expect(clearProductionProcess(saved, 'process:neoterra:workshop').productionProcesses).toBeUndefined()
    const legacy = parseLayout(JSON.stringify({ version: 2, drafts: [draft] }), demoSnapshot)
    expect(legacy.ok && legacy.stored.drafts[0]?.productionProcesses).toBeUndefined()
    expect(setProductionProcess(draft, recipe({ objectId: 'object:neoterra:habitat-north' }), resources())).toEqual({
      error: 'A production process is stored only on a workshop or a production facility.',
    })
    expect(setProductionProcess(draft, recipe({
      inputs: [{ resourceTypeId: 'resource:not-a-thing', required: kg(1), available: kg(1) }],
    }), resources())).toEqual({ error: 'The process cites a resource id that is not in the catalog.' })
    expect(validateCityDraft(draft, demoSnapshot)).toEqual([])
  })

  it('keeps potential, capacity, and recorded output separate', () => {
    const process = recipe()
    const before = JSON.stringify(process)
    const report = calculateProduction(process)
    expect(JSON.stringify(process)).toBe(before)
    expect(report.status).toBe('ready')
    expect(report.connectedToSupply).toBe(false)
    expect(report.limit).toBe('none')
    expect(report.efficiency).toBe('absent')
    expect(report.theoretical?.map((item) => item.value)).toEqual([8, 1])
    expect(report.inputConstrained?.map((item) => item.value)).toEqual([8, 1])
    expect(report.actual).toBe('unset')
    expect(report.inputs?.[0]).toMatchObject({ required: 4, available: 4, shortage: 0, status: 'incomplete' })
    expect(report.inputs?.[0]?.consumed).toBeUndefined()
    const capped = calculateProduction(recipe({ capacity: kg(3) }))
    expect(capped.limit).toBe('capacity')
    expect(capped.capacityLimited?.[0]?.value).toBe(3)
    expect(capped.inputConstrained?.[0]?.value).toBe(3)
    expect(capped.inputConstrained?.[1]?.value).toBe(0.375)
    const limited = calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), available: kg(2), interval: day }],
    }))
    expect(limited.limit).toBe('input')
    expect(limited.theoretical?.[0]?.value).toBe(8)
    expect(limited.inputConstrained?.[0]?.value).toBe(4)
    expect(limited.inputs?.[0]?.shortage).toBe(2)
    const recorded = calculateProduction(recipe({ actual: [{ resourceTypeId: 'resource:goods', quantity: kg(4), interval: day }] }))
    expect(recorded.status).toBe('ready')
    expect(recorded.actual).toMatchObject([{ value: 4 }])
    expect(recorded.inputs?.[0]).toMatchObject({ consumed: 2, unused: 2, shortage: 0, status: 'ready' })
    expect(recorded.checks.find((check) => check.id === 'resource:materials')?.status).toBe('holds')
    const target = calculateProduction(recipe({
      actual: [{ resourceTypeId: 'resource:goods', quantity: kg(4), interval: day }],
      targets: [{ resourceTypeId: 'resource:goods', quantity: kg(10), interval: day }],
    }))
    expect(target.unmetTarget?.[0]?.value).toBe(6)
  })

  it('does not turn a missing term, a facility, or a potential into production', () => {
    expect(calculateProduction(undefined)).toMatchObject({ status: 'not-configured', connectedToSupply: false })
    const draft = city()
    const before = JSON.stringify(draft)
    const dashboard = presentResourceDashboard({ draft, flows: draft.flows, catalog })
    expect(JSON.stringify(draft)).toBe(before)
    expect(dashboard.production.processCount).toBe(0)
    expect(dashboard.production.facilityCount).toBe(2)
    expect(calculateProduction(recipe({ capacity: undefined })).limit).toBe('missing-capacity')
    expect(calculateProduction(recipe({ capacity: undefined })).theoretical?.[0]?.value).toBe(8)
    expect(calculateProduction(recipe({ capacity: undefined })).inputConstrained).toBeUndefined()
    const missingInput = calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), interval: day }],
    }))
    expect(missingInput.status).toBe('unavailable')
    expect(missingInput.limit).toBe('missing-input')
    expect(missingInput.theoretical?.[0]?.value).toBe(8)
    expect(missingInput.actual).not.toEqual([{ value: 0 }])
    expect(calculateProduction(recipe({
      outputs: [{ resourceTypeId: 'resource:goods', role: 'primary', interval: day }],
    })).limit).toBe('missing-output')
    expect(calculateProduction(recipe({
      outputs: [{ resourceTypeId: 'resource:goods', role: 'primary', coefficient: { inputResourceTypeId: 'resource:materials', per: 2, unitId: 'unit:kg' } }],
    })).theoretical?.[0]?.value).toBe(8)
    expect(calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', interval: day }],
      outputs: [{ resourceTypeId: 'resource:goods', role: 'primary', coefficient: { inputResourceTypeId: 'resource:materials', per: 2, unitId: 'unit:kg' } }],
    })).limit).toBe('missing-coefficient')
    expect(calculateProduction(recipe({
      outputs: [{ resourceTypeId: 'resource:goods', role: 'primary', coefficient: { inputResourceTypeId: 'resource:materials', per: 0, unitId: 'unit:kg' } }],
    }))).toMatchObject({ status: 'ready', limit: 'zero-output', inputConstrained: [expect.objectContaining({ value: 0 })] })
    expect(calculateProduction(recipe({ enabled: false })).limit).toBe('disabled')
    expect(calculateProduction(recipe({ enabled: false })).theoretical).toBeUndefined()
    expect(calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), available: { unitId: 'unit:kWh', value: 4 }, interval: day }],
    })).reason).toBe('incompatible-unit')
    expect(calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), available: kg(4), interval: hour }],
    })).reason).toBe('interval-mismatch')
    const zeroInput = calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), available: kg(0), interval: day }],
    }))
    expect(zeroInput.limit).toBe('zero-input')
    expect(zeroInput.inputConstrained?.[0]?.value).toBe(0)
    expect(zeroInput.theoretical?.[0]?.value).toBe(8)
    expect(zeroInput.inputs?.[0]?.shortage).toBe(4)
    const zeroCapacity = calculateProduction(recipe({ capacity: kg(0) }))
    expect(zeroCapacity.limit).toBe('zero-capacity')
    expect(zeroCapacity.theoretical?.[0]?.value).toBe(8)
    expect(zeroCapacity.capacityLimited?.[0]?.value).toBe(0)
    const tonnes = calculateProduction(recipe({
      inputs: [{ resourceTypeId: 'resource:materials', required: kg(4), available: { unitId: 'unit:t', value: 0.004 }, interval: day }],
    }))
    expect(tonnes.limit).toBe('none')
    expect(tonnes.inputs?.[0]?.available).toBeCloseTo(4)
    const optional = calculateProduction(recipe({
      inputs: [
        { resourceTypeId: 'resource:materials', required: kg(4), available: kg(4), interval: day },
        { resourceTypeId: 'resource:electricity', optional: true, interval: day },
      ],
    }))
    expect(optional.status).toBe('ready')
  })

  it('reports incomplete accounts and does not add different dimensions', () => {
    expect(assessProductionAccount({ available: 5, consumed: 4, unused: 0 }).status).toBe('mismatch')
    expect(assessProductionAccount({ available: 0 }).status).toBe('incomplete')
    const process = recipe({ actual: [{ resourceTypeId: 'resource:goods', quantity: kg(100), interval: day }] })
    const before = JSON.stringify(process)
    const mismatch = calculateProduction(process)
    expect(JSON.stringify(process)).toBe(before)
    expect(mismatch.status).toBe('invalid')
    expect(mismatch.reason).toBe('exceeds-potential')
    expect(mismatch.checks.find((check) => check.id === 'actual')?.status).toBe('mismatch')
    const mixed = calculateProduction(recipe({
      outputs: [
        { resourceTypeId: 'resource:goods', role: 'primary', expected: kg(8), interval: day },
        { resourceTypeId: 'resource:electricity', role: 'secondary', expected: { unitId: 'unit:kWh', value: 3 }, interval: day },
      ],
    }))
    expect(mixed.theoretical?.map((item) => item.unitId)).toEqual(['unit:kg', 'unit:kWh'])
    expect(mixed).not.toHaveProperty('total')
    expect(mixed.checks.find((check) => check.id === 'dimensions')?.detail).toContain('not added')
    const saved = setProductionProcess(city(), recipe({
      outputs: [{ resourceTypeId: surfaceFreshwaterResourceId, role: 'primary', expected: { unitId: 'unit:m3', value: 5 }, interval: day }],
      inputs: [],
      capacity: { unitId: 'unit:m3', value: 5 },
    }), resources())
    if ('error' in saved) throw new Error(saved.error)
    expect(reportCitySurfaceEconomy(saved)).toEqual(reportCitySurfaceEconomy(city()))
    const food = presentResourceDashboard({ draft: saved, flows: saved.flows, catalog })
    const surface = food.resources.find((row) => row.resourceTypeId === surfaceFreshwaterResourceId)
    expect(surface?.supply.state).not.toBe('value')
    expect(surface?.productionDetail).toContain('not delivered supply')
    expect(surface?.links.find((link) => link.from === 'transformation' && link.to === 'storage')?.drawn).toBe(false)
    const staples = setProductionProcess(city(), recipe({
      outputs: [{ resourceTypeId: 'resource:food.staples', role: 'primary', expected: kg(8), interval: day }],
    }), resources())
    if ('error' in staples) throw new Error(staples.error)
    const staplesRow = presentResourceDashboard({ draft: staples, flows: staples.flows, catalog }).resources.find((row) => row.resourceTypeId === 'resource:food.staples')
    expect(staplesRow?.supply.state).toBe('not-implemented')
    expect(staplesRow?.stages.find((stage) => stage.id === 'transformation')?.state).toBe('configured')
    expect(staplesRow?.links.find((link) => link.operational)).toBeUndefined()
    const source = readFileSync(new URL('./production.ts', import.meta.url), 'utf8')
    expect(source.includes('allocateResource')).toBe(false)
    expect(source.includes('calculateReservoirStock')).toBe(false)
    expect(source.includes('calculateWaterTreatment')).toBe(false)
    expect(source.includes('calculateEnergyBalance')).toBe(false)
  })
})
