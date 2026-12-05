import { describe, expect, it } from 'vitest'
import { illustrativeSatellites, orbitPath, orbitPosition, orbitRadiusUnits } from './satellite-tracking'

describe('satellite-tracking', () => {
  it('keeps illustrative satellites on a closed orbit at the expected radius', () => {
    const sample = illustrativeSatellites[0]
    const path = orbitPath(sample, 64)
    const expected = orbitRadiusUnits(sample.altitudeKm)
    for (let index = 0; index < 64; index += 1) {
      const x = path[index * 3]
      const y = path[index * 3 + 1]
      const z = path[index * 3 + 2]
      expect(Math.hypot(x, y, z)).toBeCloseTo(expected, 4)
    }
    const moved = orbitPosition(sample, sample.periodSec / 4)
    expect(Math.hypot(moved.x, moved.y, moved.z)).toBeCloseTo(expected, 4)
  })
})