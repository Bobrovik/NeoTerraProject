import { describe, expect, it } from 'vitest'
import { wrapLongitude } from './geo'
import { solarAltitudeDegrees, subsolarPoint } from './solar-position'

describe('subsolar point', () => {
  it('places the June solstice in the northern hemisphere', () => {
    const sun = subsolarPoint(new Date('2024-06-20T20:51:00Z'))
    expect(sun.latitude).toBeGreaterThan(23.3)
    expect(sun.latitude).toBeLessThan(23.5)
  })

  it('places the December solstice in the southern hemisphere', () => {
    const sun = subsolarPoint(new Date('2024-12-21T09:20:00Z'))
    expect(sun.latitude).toBeLessThan(-23.3)
    expect(sun.latitude).toBeGreaterThan(-23.5)
  })

  it('places the March equinox near the equator', () => {
    const sun = subsolarPoint(new Date('2024-03-20T03:06:00Z'))
    expect(Math.abs(sun.latitude)).toBeLessThan(0.5)
  })

  it('moves the subsolar longitude about 90 degrees west in six hours', () => {
    const noon = subsolarPoint(new Date('2024-06-20T12:00:00Z'))
    const evening = subsolarPoint(new Date('2024-06-20T18:00:00Z'))
    expect(Math.abs(noon.longitude)).toBeLessThan(6)
    expect(wrapLongitude(evening.longitude - noon.longitude)).toBeCloseTo(-90, 0)
  })

  it('reports day and night from the subsolar point', () => {
    const sun = subsolarPoint(new Date('2024-06-20T12:00:00Z'))
    expect(solarAltitudeDegrees(sun.latitude, sun.longitude, sun)).toBeCloseTo(90, 0)
    expect(solarAltitudeDegrees(sun.latitude, wrapLongitude(sun.longitude + 180), sun)).toBeLessThan(0)
  })
})
