import { describe, expect, it } from 'vitest'
import { brandFrame, contourSlope, musicDeckContour, skyCorner, type ContourPoint } from './hud-contour'

function segmentAngles(points: ContourPoint[], direction: 'up' | 'down') {
  const result: number[] = []
  for (let index = 1; index < points.length; index += 1) {
    const dx = points[index].x - points[index - 1].x
    const dy = points[index].y - points[index - 1].y
    expect(dx).toBeGreaterThan(0.1)
    if (Math.abs(dy) > 0.05) {
      const angle = (Math.atan2(-dy, dx) * 180) / Math.PI
      result.push(angle)
      expect(angle).toBeGreaterThan(direction === 'up' ? 59 : -61)
      expect(angle).toBeLessThan(direction === 'up' ? 61 : -59)
    }
  }
  return result
}

describe('hud contour', () => {
  it('frames the measured brand and extends the long line from the end of the largest rise', () => {
    const logo = { x: 12, width: 48, bottom: 50 }
    const text = { x: 72, width: 150, bottom: 46 }
    const contour = brandFrame(1200, 70, logo, text)
    const rises = segmentAngles(contour.steps, 'up')
    expect(rises.length).toBeGreaterThanOrEqual(3)
    expect(contour.steps[contour.steps.length - 1].y).toBeGreaterThan(8)
    const diagonals: number[] = []
    for (let index = 1; index < contour.steps.length; index += 1) {
      const dy = contour.steps[index - 1].y - contour.steps[index].y
      if (dy > 0.5) {
        diagonals.push(contour.steps[index].x - contour.steps[index - 1].x)
      }
    }
    expect(diagonals[diagonals.length - 1]).toBeGreaterThan(diagonals[0])
    expect(contour.steps[4].x).toBeGreaterThanOrEqual(text.x + text.width + 10)
    expect(contour.steps[2].x - contour.steps[1].x).toBeCloseTo(logo.width, 4)
    expect(contour.branch[0].x).toBeCloseTo(contour.steps[5].x, 4)
    expect(contour.branch[0].y).toBeCloseTo(contour.steps[5].y, 4)
    expect(contour.branch[0].x).toBeGreaterThan(text.x + text.width)
    expect(contour.branch[1].x).toBe(1200)
    expect(contourSlope).toBeCloseTo(Math.sqrt(3), 5)
  })

  it('raises across the title, drops across the waveform, and fades toward play', () => {
    const deck = musicDeckContour(80, 96, 420)
    const rises = segmentAngles([deck.points[0], deck.points[1]], 'up')
    const drops = segmentAngles([deck.points[2], deck.points[3]], 'down')
    expect(rises).toHaveLength(1)
    expect(drops).toHaveLength(1)
    expect(deck.points[2].x - deck.points[1].x).toBeCloseTo(80, 4)
    expect(deck.points[4].x - deck.points[3].x).toBeCloseTo(96, 4)
    expect(deck.fadeTo).toBe(420)
    const sky = skyCorner(900, 1229)
    expect(sky[2].x).toBe(1229)
    expect(sky[1].y).toBeLessThan(0)
  })
})
