import { describe, expect, it } from 'vitest'
import { demoSnapshot } from '../data/demo'
import { habitatParts, isResidentialHabitat } from './habitat-geometry'

describe('habitatParts', () => {
  it('stacks the plinth, body, and roof to the stored height', () => {
    const size = { x: 12, y: 8, z: 10 }
    const parts = habitatParts(size)
    const stacked = parts.plinth.y + parts.body.y + parts.roof.y + parts.ridge.y
    expect(stacked).toBeCloseTo(size.y, 6)
    expect(parts.body.x).toBeLessThan(size.x)
    expect(parts.body.z).toBeLessThan(size.z)
    expect(parts.ridge.x).toBeLessThan(parts.roof.x)
    expect(parts.floors.length).toBeGreaterThan(0)
    expect(parts.windows.length).toBeGreaterThan(parts.floors.length)
    expect(parts.door.height).toBeGreaterThan(parts.windows[0]?.height ?? 0)
    for (const window of parts.windows) {
      expect(window.width).toBeGreaterThan(0)
      expect(window.height).toBeGreaterThan(0)
      expect(window.width).toBeLessThanOrEqual(window.height * 1.2)
      expect(Math.abs(window.x)).toBeLessThanOrEqual(size.x / 2)
    }
  })

  it('uses the stored size of the Aurora habitats and leaves other buildings as boxes', () => {
    const north = demoSnapshot.objects.find((object) => object.id === 'object:aurora:north-habitat')
    const east = demoSnapshot.objects.find((object) => object.id === 'object:aurora:east-habitat')
    const workshop = demoSnapshot.objects.find((object) => object.id === 'object:aurora:civic-workshop')
    const solar = demoSnapshot.objects.find((object) => object.id === 'object:aurora:solar-field')
    const west = demoSnapshot.objects.find((object) => object.id === 'object:meridian:west-habitat')
    expect(north && east && workshop && solar && west).toBeTruthy()
    if (!north || !east || !workshop || !solar || !west) {
      return
    }
    expect(north.facilityType).toBeUndefined()
    expect(east.facilityType).toBeUndefined()
    expect(isResidentialHabitat(north)).toBe(true)
    expect(isResidentialHabitat(east)).toBe(true)
    expect(isResidentialHabitat(west)).toBe(true)
    expect(isResidentialHabitat(workshop)).toBe(false)
    expect(isResidentialHabitat(solar)).toBe(false)
    expect(isResidentialHabitat({ facilityType: 'workshop', categoryId: 'category:habitat' })).toBe(false)
    const northParts = habitatParts(north.placement.size)
    const eastParts = habitatParts(east.placement.size)
    expect(northParts.plinth.y + northParts.body.y + northParts.roof.y + northParts.ridge.y).toBeCloseTo(north.placement.size.y, 6)
    expect(eastParts.plinth.y + eastParts.body.y + eastParts.roof.y + eastParts.ridge.y).toBeCloseTo(east.placement.size.y, 6)
    expect(northParts.windows.length).not.toBe(eastParts.windows.length)
    expect(north.placement.position).toEqual({ x: 6, y: 5, z: -24 })
    expect(east.placement.position).toEqual({ x: 26, y: 4, z: 2 })
  })
})
