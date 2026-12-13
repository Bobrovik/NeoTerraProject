import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { demoSnapshot } from './index'
import { neoterraCityPlan } from '../../domain/city-plan'
import { draftFromSnapshot } from '../../domain/layout'
import { planningWarnings } from '../../domain/city-plan'
import { collectIntegrityIssues } from '../../domain/integrity'

describe('NeoTerra demonstration city', () => {
  it('keeps Aurora and Meridian and adds a separate layout', () => {
    expect(demoSnapshot.cities.map((city) => city.id)).toEqual(['city:aurora', 'city:meridian', 'city:neoterra'])
    expect(demoSnapshot.objects.filter((object) => object.cityId === 'city:aurora').map((object) => object.id)).toEqual([
      'object:aurora:commons',
      'object:aurora:solar-field',
      'object:aurora:distribution-hub',
      'object:aurora:north-habitat',
      'object:aurora:east-habitat',
      'object:aurora:civic-workshop',
    ])
    expect(demoSnapshot.objects.find((object) => object.id === 'object:aurora:distribution-hub')?.representation.kind).toBe('primitive')
    expect(draftFromSnapshot(demoSnapshot, 'city:aurora')?.plan).toBeUndefined()
    expect(draftFromSnapshot(demoSnapshot, 'city:meridian')?.plan).toBeUndefined()
    expect(collectIntegrityIssues(demoSnapshot)).toEqual([])
  })

  it('places every current archetype on the reference plan without rates or warnings', () => {
    const draft = draftFromSnapshot(demoSnapshot, 'city:neoterra')
    expect(draft?.plan?.id).toBe('plan:neoterra')
    expect(draft?.plan?.cells).toEqual([{ ringId: 'ring:research', sector: 7, functionId: 'manufacturing' }])
    expect(draft?.resourceRoles).toBeUndefined()
    expect(draft?.linkLimits).toBeUndefined()
    expect(draft?.waterSources).toBeUndefined()
    expect(draft?.reservoirs).toBeUndefined()
    expect(draft?.resourceDemands).toEqual([{
      id: 'demand:neoterra:surface-consumer',
      objectId: 'object:neoterra:surface-consumer',
      resourceTypeId: 'resource:water.surface-freshwater',
    }])
    expect(draft?.resourceConsumption).toBeUndefined()
    expect(draft?.populations).toEqual([{ id: 'population:neoterra:habitat-north', objectId: 'object:neoterra:habitat-north' }])
    expect(draft?.productionProcesses).toBeUndefined()
    expect(draftFromSnapshot(demoSnapshot, 'city:aurora')?.populations).toBeUndefined()
    expect(draft?.waterDistribution).toEqual([{
      objectId: 'object:neoterra:water-distribution',
      reservoirObjectId: 'object:neoterra:reservoir',
      resourceTypeId: 'resource:water.surface-freshwater',
    }])
    expect(planningWarnings(draft?.plan, draft?.objects ?? [])).toEqual([])
    expect(neoterraCityPlan().rings.at(-1)?.outerRadius).toBe(1200)
    const types = new Set(draft?.objects.map((object) => object.facilityType))
    expect([...types].sort()).toEqual([
      'controlled-environment-agriculture',
      'distribution-center',
      'education',
      'energy-source',
      'habitat',
      'healthcare',
      'production-facility',
      'reservoir',
      'surface-water-consumer',
      'water-distribution',
      'water-source',
      'water-treatment',
      'workshop',
    ])
    const hub = draft?.objects.find((object) => object.id === 'object:neoterra:distribution')
    expect(hub).toMatchObject({
      facilityType: 'distribution-center',
      categoryId: 'category:distribution',
      placement: { size: { x: 10, y: 6, z: 10 }, position: { x: 0, y: 3, z: 0 } },
      representation: { kind: 'model', url: '/models/distribution-center.glb' },
    })
    expect(hub?.resourceRefs).toBeUndefined()
    expect(draft?.flows.every((flow) => flow.resourceTypeId === 'resource:electricity' && flow.quantity === undefined)).toBe(true)
    const objects = draft?.objects ?? []
    for (let left = 0; left < objects.length; left += 1) {
      for (let right = left + 1; right < objects.length; right += 1) {
        const a = objects[left]!
        const b = objects[right]!
        const gapX = Math.abs(a.placement.position.x - b.placement.position.x) - (a.placement.size.x + b.placement.size.x) / 2
        const gapZ = Math.abs(a.placement.position.z - b.placement.position.z) - (a.placement.size.z + b.placement.size.z) / 2
        expect(gapX < 0 && gapZ < 0).toBe(false)
      }
    }
  })

  it('ships an original distribution-center model', () => {
    const bytes = readFileSync(new URL('../../../public/models/distribution-center.glb', import.meta.url))
    expect(bytes.subarray(0, 4).toString('utf8')).toBe('glTF')
  })
})
