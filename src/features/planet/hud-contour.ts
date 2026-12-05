export const contourSlope = Math.tan(Math.PI / 3)

export type ContourPoint = { x: number; y: number }

/** Horizontal runs, with a 60° upward-right diagonal between them. */
export function risingContour(x: number, y: number, horizontals: number[], limitX: number, run = 8, lastRun = run): ContourPoint[] {
  const points: ContourPoint[] = [{ x, y }]
  horizontals.forEach((span, index) => {
    const next = Math.min(limitX, x + Math.max(0, span))
    if (next > x + 0.2) {
      x = next
      points.push({ x, y })
    }
    if (index >= horizontals.length - 1 || x >= limitX - 0.2) {
      return
    }
    const step = index === horizontals.length - 2 ? lastRun : run
    const room = Math.min(step, limitX - x, Math.max(0, y - 1) / contourSlope)
    if (room > 0.2) {
      x += room
      y -= room * contourSlope
      points.push({ x, y })
    }
  })
  if (limitX > x + 0.2) {
    points.push({ x: limitX, y })
  }
  return points
}

export function offsetContour(points: ContourPoint[], distance: number): ContourPoint[] {
  if (points.length < 2) {
    return points
  }
  const normals = points.slice(0, -1).map((point, index) => {
    const next = points[index + 1]
    const length = Math.hypot(next.x - point.x, next.y - point.y) || 1
    return { x: -(next.y - point.y) / length, y: (next.x - point.x) / length }
  })
  return points.map((point, index) => {
    const before = normals[Math.max(0, index - 1)]
    const after = normals[Math.min(normals.length - 1, index)]
    const nx = before.x + after.x
    const ny = before.y + after.y
    const magnitude = Math.hypot(nx, ny) || 1
    const alignment = (after.x * nx + after.y * ny) / magnitude || 1
    const scale = distance / alignment
    return { x: point.x + (nx / magnitude) * scale, y: point.y + (ny / magnitude) * scale }
  })
}

export function contourPath(points: ContourPoint[]): string {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
}

export function contourJoints(points: ContourPoint[]): ContourPoint[] {
  const joints: ContourPoint[] = []
  for (let index = 1; index < points.length - 1; index += 1) {
    if (points[index].y < points[index - 1].y - 0.5) {
      joints.push(points[index])
    }
  }
  return joints
}

export type HeaderContour = {
  steps: ContourPoint[]
  branch: ContourPoint[]
}

export type BrandBox = { x: number; width: number; bottom: number }

/** Steps sized to the logo and the title, with the long line leaving the end of the last rise. */
export function brandFrame(width: number, height: number, logo: BrandBox, text: BrandBox): HeaderContour {
  const run = 5
  const rise = run * contourSlope
  const ySecond = Math.min(height - 12, Math.max(logo.bottom, text.bottom) + 4)
  const yFirst = ySecond + rise
  const yStart = Math.min(height - 1, yFirst + rise)
  let x = 0
  let y = yStart
  const steps: ContourPoint[] = [{ x, y }]
  x += (y - yFirst) / contourSlope
  y = yFirst
  steps.push({ x, y })
  x += Math.max(16, logo.width)
  steps.push({ x, y })
  x += run
  y -= rise
  steps.push({ x, y })
  x += Math.max(text.width, text.x + text.width + 12 - x)
  steps.push({ x, y })
  const largeRise = Math.max(rise * 2, y - 18)
  x += largeRise / contourSlope
  y -= largeRise
  const largeTop = { x, y }
  steps.push(largeTop)
  return { steps, branch: [largeTop, { x: width, y: largeTop.y }] }
}

export function musicDeckContour(titleWidth: number, waveWidth: number, playX: number) {
  const run = 6
  const rise = run * contourSlope
  const yHigh = 3
  const yLow = yHigh + rise
  const titleSpan = Math.max(24, titleWidth)
  const waveSpan = Math.max(24, waveWidth)
  let x = 2
  const points: ContourPoint[] = [{ x, y: yLow }]
  x += run
  points.push({ x, y: yHigh })
  x += titleSpan
  points.push({ x, y: yHigh })
  x += run
  points.push({ x, y: yLow })
  x += waveSpan
  points.push({ x, y: yLow })
  return { points, fadeTo: Math.max(x + 16, playX) }
}

export function frameTopLine(width: number): ContourPoint[] {
  return [
    { x: 0, y: 2 },
    { x: Math.max(24, width - 28), y: 2 },
  ]
}

export function skyCorner(viewRight: number, width: number): ContourPoint[] {
  const rise = 12
  const run = rise / contourSlope
  const endY = -6
  const endX = Math.max(run + 8, viewRight - 2)
  return [
    { x: endX - run, y: endY + rise },
    { x: endX, y: endY },
    { x: width, y: endY },
  ]
}

export function panelTopContour(width: number): ContourPoint[] {
  return risingContour(0, 24, [44, 36, 28, 0], Math.max(24, width - 6), 6)
}

export function panelBottomContour(width: number, height: number): ContourPoint[] {
  return risingContour(0, Math.max(28, height - 4), [52, 34, 0], Math.max(24, width - 6), 3)
}

export function toolbarEndContours(width: number, height: number): { left: ContourPoint[]; right: ContourPoint[] } {
  const y = Math.max(4, height - 1)
  return {
    left: risingContour(0, y, [12, 0], 24, 3),
    right: risingContour(Math.max(0, width - 28), y, [12, 0], width, 3),
  }
}
