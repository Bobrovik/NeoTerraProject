import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { isSolarFacility, solarParts } from './solar-geometry'

describe('solar facility geometry', () => {
  it('builds more panel rows from a larger footprint and stays inside the stored height', () => {
    const small = solarParts({ x: 8, y: 3, z: 6 })
    const large = solarParts({ x: 16, y: 4, z: 14 })
    expect(small.arrays.length).toBeGreaterThanOrEqual(2)
    expect(large.arrays.length).toBeGreaterThan(small.arrays.length)
    expect(large.arrays[0]?.x).toBeGreaterThan(small.arrays[0]?.x ?? 0)
    expect(small.plant.y + small.pad.y).toBeCloseTo(3, 5)
    expect(large.plant.y + large.pad.y).toBeCloseTo(4, 5)
    for (const part of [large.pad, large.plant, ...large.arrays, ...large.supports]) {
      expect(Math.abs(part.xOffset) + part.x / 2).toBeLessThanOrEqual(16 / 2 + 0.05)
      expect(Math.abs(part.zOffset) + part.z / 2).toBeLessThanOrEqual(14 / 2 + 0.05)
      expect(part.yOffset + part.y / 2).toBeLessThanOrEqual(4 / 2 + 0.2)
    }
    expect(large.arrays.every((panel) => panel.tilt && panel.tilt > 0)).toBe(true)
    expect(large.supports.length).toBe(large.arrays.length * 2)
  })

  it('recognizes the Aurora solar field and leaves the other Aurora buildings unchanged', () => {
    const solar = demoSnapshot.objects.find((object) => object.id === 'object:aurora:solar-field')
    const habitat = demoSnapshot.objects.find((object) => object.id === 'object:aurora:north-habitat')
    const workshop = demoSnapshot.objects.find((object) => object.id === 'object:aurora:civic-workshop')
    const meridian = demoSnapshot.objects.find((object) => object.id === 'object:meridian:west-habitat')
    expect(solar && habitat && workshop && meridian).toBeTruthy()
    if (!solar || !habitat || !workshop || !meridian) {
      return
    }
    expect(isSolarFacility(solar)).toBe(true)
    expect(isSolarFacility(habitat)).toBe(false)
    expect(isSolarFacility(workshop)).toBe(false)
    expect(isSolarFacility(meridian)).toBe(false)
    expect(isSolarFacility({ facilityType: 'workshop' })).toBe(false)
    const parts = solarParts(solar.placement.size)
    expect(parts.arrays.length).toBeGreaterThanOrEqual(2)
    expect(solar.placement.position).toEqual({ x: -32, y: 2, z: 10 })
    expect(solar.facilityType).toBe('energy-source')
  })
})
