import type { Vec3 } from './types'

export const habitatElectricityResourceId = 'resource:electricity'

/** Demo and editor habitats share this category. It is not a facility type. */
export const habitatCategoryId = 'category:habitat'

/**
 * A residential block. New placements set `facilityType` to `habitat`.
 * Aurora and Meridian habitats only set `categoryId`. An explicit other facility type stays that type.
 */
export function isResidentialHabitat(object: { facilityType?: string; categoryId?: string }): boolean {
  if (object.facilityType === 'habitat') {
    return true
  }
  if (object.facilityType) {
    return false
  }
  return object.categoryId === habitatCategoryId
}

export type HabitatPart = {
  x: number
  y: number
  z: number
  yOffset: number
}

export type HabitatWindow = {
  x: number
  y: number
  z: number
  width: number
  height: number
  depth: number
}

export type HabitatParts = {
  plinth: HabitatPart
  body: HabitatPart
  roof: HabitatPart
  ridge: HabitatPart
  floors: HabitatPart[]
  windows: HabitatWindow[]
  door: HabitatWindow
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Parts of a habitat, in meters, centered on the object's placement. Plinth, body, and roof stack to size.y. */
export function habitatParts(size: Vec3): HabitatParts {
  let plinthH = clamp(size.y * 0.06, 0.28, Math.max(0.28, size.y * 0.1))
  let roofH = clamp(size.y * 0.14, 0.55, Math.max(0.55, size.y * 0.22))
  if (plinthH + roofH > size.y * 0.46) {
    const scale = (size.y * 0.42) / (plinthH + roofH)
    plinthH *= scale
    roofH *= scale
  }
  const bodyH = size.y - plinthH - roofH
  const plinth: HabitatPart = {
    x: size.x,
    y: plinthH,
    z: size.z,
    yOffset: -size.y / 2 + plinthH / 2,
  }
  const body: HabitatPart = {
    x: size.x * 0.92,
    y: bodyH,
    z: size.z * 0.9,
    yOffset: -size.y / 2 + plinthH + bodyH / 2,
  }
  const eavesH = roofH * 0.38
  const ridgeH = roofH - eavesH
  const roof: HabitatPart = {
    x: Math.min(size.x * 1.04, size.x + 0.8),
    y: eavesH,
    z: Math.min(size.z * 1.06, size.z + 0.9),
    yOffset: size.y / 2 - roofH + eavesH / 2,
  }
  const ridge: HabitatPart = {
    x: size.x * 0.46,
    y: ridgeH,
    z: size.z * 0.58,
    yOffset: size.y / 2 - ridgeH / 2,
  }
  const stories = clamp(Math.round(bodyH / 3.2), 1, 8)
  const storyH = bodyH / stories
  const bodyBottom = body.yOffset - bodyH / 2
  const floors: HabitatPart[] = []
  for (let story = 1; story < stories; story += 1) {
    floors.push({
      x: body.x * 1.015,
      y: Math.min(0.18, storyH * 0.07),
      z: body.z * 1.02,
      yOffset: bodyBottom + story * storyH,
    })
  }
  const columns = clamp(Math.floor(size.x / 3.5), 1, 8)
  const usable = size.x * 0.72
  const step = columns === 1 ? 0 : usable / columns
  const start = columns === 1 ? 0 : -usable / 2 + step / 2
  const width = Math.min(1.15, columns === 1 ? usable * 0.42 : step * 0.46)
  const height = Math.min(1.5, storyH * 0.46)
  const depth = Math.min(0.16, Math.max(0.08, size.z * 0.03))
  const faceZ = body.z / 2 + depth / 2
  const doorColumn = Math.floor((columns - 1) / 2)
  const doorHeight = Math.min(2.2, storyH * 0.78)
  const door: HabitatWindow = {
    x: start + step * doorColumn,
    y: bodyBottom + doorHeight / 2,
    z: faceZ,
    width: Math.min(1.3, width * 1.2),
    height: doorHeight,
    depth,
  }
  const windows: HabitatWindow[] = []
  for (let story = 0; story < stories; story += 1) {
    const y = bodyBottom + story * storyH + storyH * 0.58
    for (let column = 0; column < columns; column += 1) {
      const x = start + step * column
      if (!(story === 0 && column === doorColumn)) {
        windows.push({ x, y, z: faceZ, width, height, depth })
      }
      windows.push({ x, y, z: -faceZ, width, height, depth })
    }
  }
  return { plinth, body, roof, ridge, floors, windows, door }
}
