import type { Vec3 } from './types'

/** A solar facility is the existing energy-source building. Another facility type stays that type. */
export function isSolarFacility(object: { facilityType?: string }): boolean {
  return object.facilityType === 'energy-source'
}

export type SolarPart = {
  x: number
  y: number
  z: number
  xOffset: number
  yOffset: number
  zOffset: number
  /** Radians about the local X axis. Absent means the part is level. */
  tilt?: number
}

export type SolarParts = {
  pad: SolarPart
  plant: SolarPart
  arrays: SolarPart[]
  supports: SolarPart[]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Parts of a solar facility, in meters, centered on the object's placement. */
export function solarParts(size: Vec3): SolarParts {
  const padH = clamp(size.y * 0.1, 0.12, Math.min(0.45, size.y * 0.25))
  const plantH = Math.max(size.y - padH, 0.2)
  const plantW = clamp(size.x * 0.3, Math.min(1.4, size.x * 0.8), size.x * 0.4)
  const plantD = clamp(size.z * 0.62, Math.min(1.4, size.z * 0.8), size.z * 0.8)
  const pad: SolarPart = {
    x: size.x,
    y: padH,
    z: size.z,
    xOffset: 0,
    yOffset: -size.y / 2 + padH / 2,
    zOffset: 0,
  }
  const plant: SolarPart = {
    x: plantW,
    y: plantH,
    z: plantD,
    xOffset: -size.x / 2 + plantW / 2 + size.x * 0.03,
    yOffset: -size.y / 2 + padH + plantH / 2,
    zOffset: 0,
  }
  const fieldLeft = plant.xOffset + plantW / 2 + size.x * 0.05
  const fieldRight = size.x / 2 - size.x * 0.04
  const fieldWidth = Math.max(fieldRight - fieldLeft, size.x * 0.2)
  const fieldCenter = fieldLeft + fieldWidth / 2
  const rows = clamp(Math.round(size.z / 2.5), 2, 6)
  const pitch = (size.z * 0.84) / rows
  const panelDepth = Math.min(pitch * 0.7, 2.1)
  const tilt = 0.4
  const rise = panelDepth * Math.sin(tilt)
  const arrays: SolarPart[] = []
  const supports: SolarPart[] = []
  for (let row = 0; row < rows; row += 1) {
    const z = -size.z * 0.42 + pitch * (row + 0.5)
    const y = Math.min(-size.y / 2 + padH + 0.42 + rise / 2, size.y / 2 - 0.12)
    arrays.push({
      x: fieldWidth * 0.94,
      y: 0.08,
      z: panelDepth,
      xOffset: fieldCenter,
      yOffset: y,
      zOffset: z,
      tilt,
    })
    const legH = Math.max(0.2, y - 0.04 - (pad.yOffset + padH / 2))
    const legY = pad.yOffset + padH / 2 + legH / 2
    const legX = fieldWidth * 0.32
    supports.push(
      { x: 0.12, y: legH, z: 0.12, xOffset: fieldCenter - legX, yOffset: legY, zOffset: z },
      { x: 0.12, y: legH, z: 0.12, xOffset: fieldCenter + legX, yOffset: legY, zOffset: z },
    )
  }
  return { pad, plant, arrays, supports }
}
