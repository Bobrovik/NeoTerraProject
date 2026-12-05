import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo/records'
import { parseCityProject, parseLayout, serializeCityProject, serializeLayout } from '../data/layout-storage'
import {
  cellFunction,
  cellOutline,
  locatePlanPoint,
  objectPlanFunction,
  planCorridorSegments,
  planObjectReport,
  planOverlay,
  planningWarnings,
  referenceCityPlan,
  ringCorridor,
  sectorRay,
  setCellFunction,
  validateCityPlan,
  type CityPlan,
} from './city-plan'
import { clearCityPlan, draftFromSnapshot, setCityPlan } from './layout'
import type { CityObject } from './types'

const TAU = Math.PI * 2

function point(radius: number, angle: number): { x: number; z: number } {
  return { x: radius * Math.sin(angle), z: radius * Math.cos(angle) }
}

function objectAt(id: string, name: string, facilityType: string | undefined, categoryId: string, x: number, z: number): Pick<CityObject, 'id' | 'name' | 'facilityType' | 'categoryId' | 'placement'> {
  return {
    id,
    name,
    ...(facilityType ? { facilityType } : {}),
    categoryId,
    placement: { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0 }, size: { x: 10, y: 4, z: 10 } },
  }
}

describe('city plan geometry', () => {
  const plan = referenceCityPlan()

  it('keeps the reference radii as editable defaults and validates them', () => {
    expect(validateCityPlan(plan)).toEqual([])
    expect(plan.sectorCount).toBe(8)
    expect(plan.rings[0]).toMatchObject({ innerRadius: 0, outerRadius: 80, functionId: 'core' })
    expect(plan.rings.at(-1)).toMatchObject({ innerRadius: 960, outerRadius: 1200, functionId: 'ecology' })
    expect(plan.reliability.note).toContain('not measurements')
    expect(plan.reservations).toHaveLength(8)
  })

  it('puts north in sector 0 and the exact boundary in the earlier sector', () => {
    for (const count of [8, 6, 1]) {
      const custom = { ...plan, sectorCount: count, reservations: [] }
      const sweep = TAU / count
      expect(locatePlanPoint(custom, 0, 40).sector).toBe(0)
      if (count > 1) {
        const boundary = point(40, sweep)
        const before = point(40, sweep - 1e-4)
        const after = point(40, sweep + 1e-4)
        expect(locatePlanPoint(custom, boundary.x, boundary.z).sector).toBe(0)
        expect(locatePlanPoint(custom, before.x, before.z).sector).toBe(0)
        expect(locatePlanPoint(custom, after.x, after.z).sector).toBe(1)
      }
    }
  })

  it('gives a ring boundary to the outer ring and leaves the last radius outside', () => {
    expect(locatePlanPoint(plan, 0, 80).ringId).toBe('ring:transport')
    expect(locatePlanPoint(plan, 0, 960).ringId).toBe('ring:outer')
    const outside = locatePlanPoint(plan, 0, 1200)
    expect(outside.outside).toBe(true)
    expect(outside.ringId).toBeUndefined()
  })

  it('uses a cell override instead of the ring function', () => {
    const custom: CityPlan = {
      ...plan,
      cells: [{ ringId: 'ring:residential', sector: 0, functionId: 'education' }],
    }
    const location = locatePlanPoint(custom, 0, 500)
    expect(location.sector).toBe(0)
    expect(cellFunction(custom, location)).toBe('education')
    expect(cellFunction(custom, locatePlanPoint(custom, 500, 0))).toBe('residential')
  })

  it('accepts a six-sector plan with its own radii', () => {
    const custom: CityPlan = {
      ...referenceCityPlan(),
      id: 'plan:compact',
      sectorCount: 6,
      reservations: [],
      rings: [
        { id: 'ring:inner', name: 'Inner', innerRadius: 0, outerRadius: 100, functionId: 'core' },
        { id: 'ring:homes', name: 'Homes', innerRadius: 150, outerRadius: 300, functionId: 'residential' },
      ],
    }
    expect(validateCityPlan(custom)).toEqual([])
    const gap = locatePlanPoint(custom, 0, 120)
    expect(gap.outside).toBe(true)
    expect(locatePlanPoint(custom, 0, 200).ringId).toBe('ring:homes')
    const across = point(200, TAU / 6 + 0.01)
    expect(locatePlanPoint(custom, across.x, across.z).sector).toBe(1)
  })

  it('describes a ring and a sector ray without drawing them', () => {
    const circle = ringCorridor(plan, 'ring:core', 40)
    expect(circle).toHaveLength(planCorridorSegments + 1)
    expect(circle[0]).toEqual(circle.at(-1))
    expect(circle[0]).toEqual({ x: 0, z: 40 })
    const ray = sectorRay(plan, 0, 0, 80)
    expect(ray).toEqual([{ x: 0, z: 0 }, { x: 0, z: 80 }])
    expect(ringCorridor(plan, 'missing', 10)).toEqual([])
  })
})

describe('city plan warnings', () => {
  const plan = referenceCityPlan()

  it('warns when a home is in an energy zone and stays quiet when generation is allowed', () => {
    const home = objectAt('object:home', 'North home', 'habitat', 'category:habitat', 0, 1000)
    const plant = objectAt('object:plant', 'Outer plant', 'energy-source', 'category:energy', 0, 1100)
    const researchPlant = objectAt('object:research-plant', 'Inner plant', 'energy-source', 'category:energy', 0, 200)
    const warnings = planningWarnings(plan, [home, plant, researchPlant])
    expect(warnings.find((item) => item.objectId === 'object:home')?.message).toContain('A home belongs in a residential belt')
    expect(warnings.find((item) => item.objectId === 'object:home')?.zoneFunction).toBe('ecology')
    expect(warnings.some((item) => item.objectId === 'object:plant')).toBe(false)
    expect(warnings.find((item) => item.objectId === 'object:research-plant')?.ruleId).toBe('rule:energy')
  })

  it('does not give a distribution center a zone warning', () => {
    const hub = objectAt('object:hub', 'Hub', 'distribution-center', 'category:distribution', 0, 30)
    expect(objectPlanFunction(hub)).toBeUndefined()
    expect(planningWarnings(plan, [hub])).toEqual([])
  })

  it('accepts care inside the core when residential land is within 400 m', () => {
    const clinic = objectAt('object:clinic', 'Clinic', 'healthcare', 'category:civic', 0, 50)
    expect(planningWarnings(plan, [clinic])).toEqual([])
  })

  it('names the distance when care or learning is too far from residential land', () => {
    const centerClinic = objectAt('object:clinic', 'Center clinic', 'healthcare', 'category:civic', 0, 0)
    const farSchool = objectAt('object:school', 'Far school', 'education', 'category:civic', 0, 2000)
    const warnings = planningWarnings(plan, [centerClinic, farSchool])
    const clinic = warnings.find((item) => item.objectId === 'object:clinic')
    expect(clinic?.ruleId).toBe('proximity:healthcare')
    expect(clinic?.message).toContain('400')
    expect(clinic?.message).toContain('Center clinic')
    expect(warnings.some((item) => item.objectId === 'object:school' && item.ruleId === 'outside-plan')).toBe(true)
    expect(warnings.some((item) => item.objectId === 'object:school' && item.ruleId === 'proximity:education')).toBe(true)
  })

  it('reports a missing residential cell instead of a distance', () => {
    const bare: CityPlan = {
      ...plan,
      rings: [{ id: 'ring:core', name: 'Core', innerRadius: 0, outerRadius: 100, functionId: 'core' }],
      reservations: [],
    }
    const clinic = objectAt('object:clinic', 'Clinic', 'healthcare', 'category:civic', 0, 20)
    expect(planningWarnings(bare, [clinic])[0]?.message).toContain('no residential land')
  })

  it('returns no warnings when the city has no plan', () => {
    expect(planningWarnings(undefined, [objectAt('object:home', 'Home', 'habitat', 'category:habitat', 0, 0)])).toEqual([])
  })

  it('rejects an overlapping plan and a commercial function', () => {
    const overlapping: CityPlan = {
      ...plan,
      rings: [
        { id: 'ring:a', name: 'A', innerRadius: 0, outerRadius: 50, functionId: 'core' },
        { id: 'ring:b', name: 'B', innerRadius: 40, outerRadius: 80, functionId: 'residential' },
      ],
    }
    expect(validateCityPlan(overlapping).some((issue) => issue.includes('overlaps'))).toBe(true)
    expect(validateCityPlan({ ...plan, rules: [{ ...plan.rules[0], severity: 'error' as 'warning' }] }).length).toBeGreaterThan(0)
  })
})

describe('city plan overlay', () => {
  const plan = referenceCityPlan()

  it('points sector 0 north and keeps the core boundary on the north axis', () => {
    const draw = planOverlay(plan, { rings: true, sectors: true, zones: true, labels: true })
    const northRay = draw.rays.find((ray) => ray.sector === 0)
    expect(northRay?.points[1]?.x).toBeCloseTo(0)
    expect(northRay?.points[1]?.z).toBe(1200)
    const core = draw.ringLines.find((line) => line.id === 'ring:core:outer')
    expect(core?.points[0]).toEqual({ x: 0, z: 80 })
    const coreCell = draw.cells.find((cell) => cell.ringId === 'ring:core' && cell.sector === 0)
    expect(coreCell?.functionId).toBe('core')
    expect(coreCell?.outline[0]).toEqual({ x: 0, z: 80 })
    expect(cellOutline(plan, 'ring:core', 0)[0]?.z).toBeGreaterThan(0)
    expect(draw.labels.some((label) => label.text === 'S0' && label.point.z > 0)).toBe(true)
  })

  it('hides rings, sectors, zones, and labels independently', () => {
    const hidden = planOverlay(plan, { rings: false, sectors: false, zones: false, labels: false })
    expect(hidden.ringLines).toEqual([])
    expect(hidden.rays).toEqual([])
    expect(hidden.cells).toEqual([])
    expect(hidden.labels).toEqual([])
    expect(hidden.center).toEqual({ x: 0, z: 0 })
    const zonesOnly = planOverlay(plan, { rings: false, sectors: false, zones: true, labels: false })
    expect(zonesOnly.cells).toHaveLength(plan.rings.length * plan.sectorCount)
    expect(zonesOnly.ringLines).toEqual([])
  })

  it('selects a cell override without copying buildings', () => {
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    expect(aurora).toBeDefined()
    if (!aurora) {
      return
    }
    const planned = setCityPlan(aurora, plan)
    expect(planned.objects).toEqual(aurora.objects)
    expect(planned.flows).toEqual(aurora.flows)
    expect(planned.roads).toEqual(aurora.roads)
    expect(planned.resourceRoles).toBe(aurora.resourceRoles)
    const overridden = setCityPlan(planned, setCellFunction(planned.plan!, 'ring:core', 0, 'research'))
    expect(overridden.objects).toBe(planned.objects)
    expect(overridden.flows).toBe(planned.flows)
    expect(overridden.plan?.cells).toEqual([{ ringId: 'ring:core', sector: 0, functionId: 'research' }])
    const saved = parseLayout(serializeLayout({ drafts: [overridden], cities: [] }), demoSnapshot)
    expect(saved.ok).toBe(true)
    if (!saved.ok) {
      return
    }
    expect(saved.stored.drafts[0]?.plan?.cells[0]?.functionId).toBe('research')
    expect(saved.stored.drafts[0]?.objects.map((object) => object.id)).toEqual(aurora.objects.map((object) => object.id))
    const cleared = clearCityPlan(overridden)
    expect(cleared.plan).toBeUndefined()
    expect(cleared.objects).toBe(overridden.objects)
    expect(cleared.flows).toBe(overridden.flows)
  })

  it('reports the zone and the warning for a selected building', () => {
    const home = objectAt('object:home', 'North home', 'habitat', 'category:habitat', 0, 1000)
    const report = planObjectReport(plan, home)
    expect(report.objectFunction).toBe('residential')
    expect(report.ringId).toBe('ring:outer')
    expect(report.sector).toBe(0)
    expect(report.zoneFunction).toBe('ecology')
    expect(report.warnings.map((warning) => warning.message).join(' ')).toContain('A home belongs in a residential belt')
    expect(planObjectReport(undefined, home).warnings).toEqual([])
  })
})

describe('city plan persistence', () => {
  it('keeps Aurora and Meridian without a plan', () => {
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    const meridian = draftFromSnapshot(demoSnapshot, 'city:meridian')
    expect(aurora?.plan).toBeUndefined()
    expect(meridian?.plan).toBeUndefined()
    expect(aurora?.resourceRoles).toBeUndefined()
    expect(meridian?.flows).toEqual([])
    const saved = parseLayout(serializeLayout({ drafts: [aurora!, meridian!], cities: [] }), demoSnapshot)
    expect(saved.ok).toBe(true)
    if (!saved.ok) {
      return
    }
    expect(saved.stored.drafts.every((draft) => draft.plan === undefined)).toBe(true)
    expect(saved.stored.drafts[0]?.objects.map((object) => object.id)).toEqual(aurora?.objects.map((object) => object.id))
  })

  it('round-trips a saved plan through the layout file and the city project file', () => {
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    expect(aurora).toBeDefined()
    if (!aurora) {
      return
    }
    const planned = setCityPlan(aurora, referenceCityPlan())
    const layout = parseLayout(serializeLayout({ drafts: [planned], cities: [] }), demoSnapshot)
    expect(layout.ok).toBe(true)
    if (!layout.ok) {
      return
    }
    expect(layout.stored.drafts[0]?.plan?.sectorCount).toBe(8)
    expect(layout.stored.drafts[0]?.plan?.rings.at(-1)?.outerRadius).toBe(1200)
    expect(layout.stored.drafts[0]?.plan?.rules).toHaveLength(referenceCityPlan().rules.length)
    expect(layout.stored.drafts[0]?.resourceRoles).toBeUndefined()
    const city = demoSnapshot.cities.find((item) => item.id === 'city:aurora')
    expect(city).toBeDefined()
    if (!city) {
      return
    }
    const project = parseCityProject(serializeCityProject(city, planned), demoSnapshot)
    expect(project.ok).toBe(true)
    if (!project.ok) {
      return
    }
    expect(project.project.draft.plan?.id).toBe('plan:fresco-reference')
    expect(project.project.draft.objects.map((object) => object.id)).toEqual(aurora.objects.map((object) => object.id))
  })

  it('still reads a legacy draft that has no plan field', () => {
    const legacy = parseLayout(JSON.stringify({ version: 1, drafts: [{ cityId: 'city:aurora', objects: [], systems: [], flows: [], roads: [] }] }), demoSnapshot)
    expect(legacy.ok).toBe(true)
    if (!legacy.ok) {
      return
    }
    expect(legacy.stored.drafts[0]?.plan).toBeUndefined()
  })
})
