import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { parseCityProject, parseLayout, serializeCityProject, serializeLayout } from '../data/layout-storage'
import { buildingTemplateGroups, buildingTemplates } from './buildings'
import { buildingVisualKind } from './civic-geometry'
import { objectPlanFunction, planningWarnings, referenceCityPlan } from './city-plan'
import { energyFacilityRole, sampleElectricityRole } from './energy-view'
import { draftFromSnapshot, placeObject, setCityPlan, setResourceRole } from './layout'
import { agricultureParts, potableWaterResourceId, waterTreatmentParts } from './supply-geometry'
import { createUserCity } from './user-city'

const agriculture = buildingTemplates.find((item) => item.id === 'template:controlled-environment-agriculture')
const treatment = buildingTemplates.find((item) => item.id === 'template:water-treatment')

describe('agriculture and water treatment buildings', () => {
  it('places both archetypes without a yield, a volume, or a link', () => {
    expect(agriculture?.facilityType).toBe('controlled-environment-agriculture')
    expect(treatment?.facilityType).toBe('water-treatment')
    expect(agriculture?.resourceRefs).toBeUndefined()
    expect(treatment?.resourceRefs).toEqual([potableWaterResourceId])
    expect(buildingTemplateGroups.map((group) => group.label)).toEqual(expect.arrayContaining(['Agriculture', 'Water']))
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !agriculture || !treatment) {
      return
    }
    let draft = placeObject(created.draft, agriculture, 0, 800, 'object:harbor:growing')
    draft = placeObject(draft, treatment, 0, 920, 'object:harbor:treatment')
    expect(draft.resourceRoles).toBeUndefined()
    expect(draft.flows).toEqual(created.draft.flows)
    const growing = draft.objects.find((object) => object.id === 'object:harbor:growing')
    const plant = draft.objects.find((object) => object.id === 'object:harbor:treatment')
    expect(objectPlanFunction(growing!)).toBe('food')
    expect(objectPlanFunction(plant!)).toBe('water')
    expect(energyFacilityRole(growing?.facilityType, growing?.categoryId)).toBe('unassigned')
    expect(sampleElectricityRole('object:harbor:growing', 'controlled-environment-agriculture', 'category:agriculture')).toBeUndefined()
    const saved = parseLayout(serializeLayout({ drafts: [draft], cities: [created.city] }), demoSnapshot)
    expect(saved.ok).toBe(true)
    if (!saved.ok) {
      return
    }
    const restored = saved.stored.drafts[0]?.objects.find((object) => object.id === 'object:harbor:treatment')
    expect(restored?.facilityType).toBe('water-treatment')
    expect(restored?.resourceRefs).toEqual([potableWaterResourceId])
    expect(saved.stored.drafts[0]?.resourceRoles).toBeUndefined()
  })

  it('keeps function when a model replaces the procedural mesh', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !treatment) {
      return
    }
    const draft = placeObject(created.draft, treatment, 8, 4, 'object:harbor:treatment')
    const plant = draft.objects[0]!
    expect(buildingVisualKind(plant)).toBe('water')
    const fitted = {
      ...plant,
      representation: { kind: 'model' as const, url: '/models/treatment.glb', fallback: { shape: 'box' as const, color: '#7eb6d6' } },
    }
    expect(buildingVisualKind(fitted)).toBe('model')
    expect(fitted.facilityType).toBe(plant.facilityType)
    expect(fitted.categoryId).toBe(plant.categoryId)
    expect(fitted.placement).toEqual(plant.placement)
    expect(fitted.resourceRefs).toEqual(plant.resourceRefs)
    expect(objectPlanFunction(fitted)).toBe('water')
  })

  it('round-trips a city project without adding a rate or a flow', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !agriculture) {
      return
    }
    const draft = placeObject(created.draft, agriculture, 12, 8, 'object:harbor:growing')
    const parsed = parseCityProject(serializeCityProject(created.city, draft), demoSnapshot)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }
    const growing = parsed.project.draft.objects.find((object) => object.id === 'object:harbor:growing')
    expect(growing?.facilityType).toBe('controlled-environment-agriculture')
    expect(parsed.project.draft.resourceRoles).toBeUndefined()
    expect(parsed.project.draft.flows).toEqual([])
  })

  it('stores a typed zero and leaves a missing rate absent', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !agriculture) {
      return
    }
    const placed = placeObject(created.draft, agriculture, 4, 4, 'object:harbor:growing')
    expect(placed.resourceRoles).toBeUndefined()
    const saved = setResourceRole(placed, { objectId: 'object:harbor:growing', resourceTypeId: 'resource:electricity', consumes: 0 })
    expect('error' in saved).toBe(false)
    if ('error' in saved) {
      return
    }
    expect(saved.resourceRoles?.[0]?.consumes).toBe(0)
    expect(saved.resourceRoles?.[0]?.produces).toBeUndefined()
  })

  it('warns from the stored food and water zone rules and still saves', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !agriculture || !treatment) {
      return
    }
    const plan = referenceCityPlan()
    let draft = setCityPlan(created.draft, plan)
    draft = placeObject(draft, agriculture, 0, 800, 'object:harbor:growing')
    draft = placeObject(draft, treatment, 0, 920, 'object:harbor:treatment')
    const placed = planningWarnings(plan, draft.objects)
    expect(placed.filter((item) => item.objectId === 'object:harbor:growing')).toEqual([])
    expect(placed.filter((item) => item.objectId === 'object:harbor:treatment')).toEqual([])
    const misplaced = setCityPlan(placeObject(placeObject(created.draft, agriculture, 0, 0, 'object:harbor:growing'), treatment, 0, 800, 'object:harbor:treatment'), plan)
    const warnings = planningWarnings(plan, misplaced.objects)
    expect(warnings.some((item) => item.objectId === 'object:harbor:growing' && item.ruleId === 'rule:food')).toBe(true)
    expect(warnings.some((item) => item.objectId === 'object:harbor:treatment' && item.ruleId === 'rule:water')).toBe(true)
    const file = parseLayout(serializeLayout({ drafts: [misplaced], cities: [created.city] }), demoSnapshot)
    expect(file.ok).toBe(true)
  })

  it('draws distinct placeholders from the stored size', () => {
    const hall = agricultureParts({ x: 28, y: 5, z: 16 })
    const plant = waterTreatmentParts({ x: 18, y: 7, z: 14 })
    expect(hall.bays).toHaveLength(4)
    expect(hall.plinth.y + hall.hall.y + hall.roof.y).toBeLessThanOrEqual(5)
    expect(plant.pad.y + plant.house.y).toBeCloseTo(7)
    expect(plant.tanks).toHaveLength(2)
    expect(plant.tanks[0]?.shape).toBe('cylinder')
    const larger = agricultureParts({ x: 40, y: 8, z: 20 })
    expect(larger.hall.x).toBeGreaterThan(hall.hall.x)
  })

  it('leaves the earlier archetypes and the demo cities in place', () => {
    const habitat = buildingTemplates.find((item) => item.id === 'template:habitat')
    const solar = buildingTemplates.find((item) => item.id === 'template:energy-source')
    const clinic = buildingTemplates.find((item) => item.id === 'template:healthcare')
    const school = buildingTemplates.find((item) => item.id === 'template:education')
    expect(habitat?.facilityType).toBe('habitat')
    expect(solar?.facilityType).toBe('energy-source')
    expect(clinic?.resourceRefs).toBeUndefined()
    expect(school?.resourceRefs).toBeUndefined()
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    const meridian = draftFromSnapshot(demoSnapshot, 'city:meridian')
    const newTypes = ['controlled-environment-agriculture', 'water-treatment', 'healthcare', 'education']
    expect(aurora?.objects.some((object) => newTypes.includes(object.facilityType ?? ''))).toBe(false)
    expect(meridian?.objects.some((object) => newTypes.includes(object.facilityType ?? ''))).toBe(false)
    const home = aurora?.objects.find((object) => object.categoryId === 'category:habitat')
    const field = aurora?.objects.find((object) => object.id === 'object:aurora:solar-field')
    expect(buildingVisualKind(home!)).toBe('habitat')
    expect(objectPlanFunction(home!)).toBe('residential')
    expect(buildingVisualKind(field!)).toBe('solar')
    expect(objectPlanFunction(field!)).toBe('energy')
  })
})
