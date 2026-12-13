import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { parseCityProject, parseLayout, serializeCityProject, serializeLayout } from '../data/layout-storage'
import { buildingTemplateGroups, buildingTemplates } from './buildings'
import { buildingVisualKind, educationParts, healthcareParts } from './civic-geometry'
import { objectPlanFunction, planningWarnings, referenceCityPlan } from './city-plan'
import { energyFacilityRole, sampleElectricityRole } from './energy-view'
import { draftFromSnapshot, placeObject, setCityPlan, setResourceRole } from './layout'
import { createUserCity } from './user-city'

const healthcare = buildingTemplates.find((item) => item.id === 'template:healthcare')
const education = buildingTemplates.find((item) => item.id === 'template:education')

describe('healthcare and education buildings', () => {
  it('places both archetypes without a resource rate', () => {
    expect(healthcare?.facilityType).toBe('healthcare')
    expect(education?.facilityType).toBe('education')
    expect(healthcare?.resourceRefs).toBeUndefined()
    expect(education?.resourceRefs).toBeUndefined()
    expect(buildingTemplateGroups.map((group) => group.label)).toContain('Healthcare')
    expect(buildingTemplateGroups.map((group) => group.label)).toContain('Education')
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !healthcare || !education) {
      return
    }
    let draft = placeObject(created.draft, healthcare, 0, 0, 'object:harbor:clinic')
    draft = placeObject(draft, education, 20, 0, 'object:harbor:school')
    expect(draft.resourceRoles).toBeUndefined()
    const clinic = draft.objects.find((object) => object.id === 'object:harbor:clinic')
    const school = draft.objects.find((object) => object.id === 'object:harbor:school')
    expect(clinic?.facilityType).toBe('healthcare')
    expect(school?.facilityType).toBe('education')
    expect(objectPlanFunction(clinic!)).toBe('healthcare')
    expect(objectPlanFunction(school!)).toBe('education')
    expect(energyFacilityRole(clinic?.facilityType, clinic?.categoryId)).toBe('unassigned')
    expect(sampleElectricityRole('object:harbor:clinic', 'healthcare', 'category:healthcare')).toBeUndefined()
    const saved = parseLayout(serializeLayout({ drafts: [draft], cities: [created.city] }), demoSnapshot)
    expect(saved.ok).toBe(true)
    if (!saved.ok) {
      return
    }
    const restored = saved.stored.drafts[0]?.objects.find((object) => object.id === 'object:harbor:clinic')
    expect(restored?.facilityType).toBe('healthcare')
    expect(restored?.resourceRefs).toBeUndefined()
  })

  it('keeps function when a model replaces the procedural mesh', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !healthcare) {
      return
    }
    const draft = placeObject(created.draft, healthcare, 8, 4, 'object:harbor:clinic')
    const clinic = draft.objects[0]!
    expect(buildingVisualKind(clinic)).toBe('healthcare')
    const fitted = {
      ...clinic,
      representation: { kind: 'model' as const, url: '/models/clinic.glb', fallback: { shape: 'box' as const, color: '#d7b7c0' } },
    }
    expect(buildingVisualKind(fitted)).toBe('model')
    expect(fitted.facilityType).toBe(clinic.facilityType)
    expect(fitted.placement).toEqual(clinic.placement)
    expect(fitted.resourceRefs).toBe(clinic.resourceRefs)
    expect(objectPlanFunction(fitted)).toBe('healthcare')
  })

  it('round-trips a city project without adding a rate', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !education) {
      return
    }
    const draft = placeObject(created.draft, education, 12, 8, 'object:harbor:school')
    const parsed = parseCityProject(serializeCityProject(created.city, draft), demoSnapshot)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }
    const school = parsed.project.draft.objects.find((object) => object.id === 'object:harbor:school')
    expect(school?.facilityType).toBe('education')
    expect(parsed.project.draft.resourceRoles).toBeUndefined()
  })

  it('stores a typed zero and leaves a missing rate absent', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !healthcare) {
      return
    }
    const placed = placeObject(created.draft, healthcare, 4, 4, 'object:harbor:clinic')
    expect(placed.resourceRoles).toBeUndefined()
    const saved = setResourceRole(placed, { objectId: 'object:harbor:clinic', resourceTypeId: 'resource:electricity', consumes: 0 })
    expect('error' in saved).toBe(false)
    if ('error' in saved) {
      return
    }
    expect(saved.resourceRoles?.[0]?.consumes).toBe(0)
    expect(saved.resourceRoles?.[0]?.produces).toBeUndefined()
  })

  it('uses the plan proximity rule and does not block the draft', () => {
    const created = createUserCity({ name: 'Harbor', cityId: 'city:harbor', latitude: 1, longitude: 2 }, new Set(['city:aurora', 'city:meridian']))
    expect(created.ok).toBe(true)
    if (!created.ok || !healthcare || !education) {
      return
    }
    const plan = referenceCityPlan()
    let draft = setCityPlan(created.draft, plan)
    draft = placeObject(draft, healthcare, 0, 0, 'object:harbor:clinic')
    draft = placeObject(draft, education, 24, 0, 'object:harbor:school')
    const warnings = planningWarnings(plan, draft.objects)
    expect(warnings.some((item) => item.objectId === 'object:harbor:clinic' && item.ruleId === 'proximity:healthcare')).toBe(true)
    expect(warnings.some((item) => item.objectId === 'object:harbor:school' && item.ruleId === 'proximity:education')).toBe(false)
    const near = setCityPlan(placeObject(created.draft, healthcare, 0, 50, 'object:harbor:near'), plan)
    expect(planningWarnings(plan, near.objects)).toEqual([])
    const tight = {
      ...plan,
      proximityRules: plan.proximityRules.map((rule) => rule.objectFunction === 'healthcare' ? { ...rule, maxMeters: 10 } : rule),
    }
    expect(planningWarnings(tight, near.objects).some((item) => item.ruleId === 'proximity:healthcare')).toBe(true)
    const file = parseLayout(serializeLayout({ drafts: [draft], cities: [created.city] }), demoSnapshot)
    expect(file.ok).toBe(true)
  })

  it('draws distinct placeholders from the stored size', () => {
    const clinic = healthcareParts({ x: 16, y: 6, z: 12 })
    const school = educationParts({ x: 22, y: 8, z: 14 })
    expect(clinic.plinth.y + clinic.body.y + clinic.roof.y).toBeCloseTo(6)
    expect(school.plinth.y + school.hall.y + school.roof.y + school.lantern.y).toBeCloseTo(8)
    expect(clinic.cross).toHaveLength(2)
    expect(school.lantern.x).toBeLessThan(school.hall.x)
    const larger = healthcareParts({ x: 24, y: 9, z: 16 })
    expect(larger.body.x).toBeGreaterThan(clinic.body.x)
  })

  it('leaves Aurora and Meridian on their existing facility types', () => {
    const aurora = draftFromSnapshot(demoSnapshot, 'city:aurora')
    const meridian = draftFromSnapshot(demoSnapshot, 'city:meridian')
    expect(aurora?.objects.some((object) => object.facilityType === 'healthcare' || object.facilityType === 'education')).toBe(false)
    expect(meridian?.objects.some((object) => object.facilityType === 'healthcare' || object.facilityType === 'education')).toBe(false)
    const home = aurora?.objects.find((object) => object.categoryId === 'category:habitat')
    const solar = aurora?.objects.find((object) => object.id === 'object:aurora:solar-field')
    expect(home?.facilityType).toBeUndefined()
    expect(objectPlanFunction(home!)).toBe('residential')
    expect(buildingVisualKind(home!)).toBe('habitat')
    expect(solar?.facilityType).toBe('energy-source')
    expect(objectPlanFunction(solar!)).toBe('energy')
    expect(buildingVisualKind(solar!)).toBe('solar')
  })
})
