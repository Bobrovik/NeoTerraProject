import type { Vec3 } from './types'

export const agricultureCategoryId = 'category:agriculture'
export const waterCategoryId = 'category:water'
export const agricultureFacilityType = 'controlled-environment-agriculture'
export const waterTreatmentFacilityType = 'water-treatment'

/** City resource type for drinking water. A citation is not a volume and not a flow. */
export const potableWaterResourceId = 'resource:potable-water'

export function isAgricultureFacility(object: { facilityType?: string; categoryId?: string }): boolean {
  if (object.facilityType === agricultureFacilityType) {
    return true
  }
  if (object.facilityType) {
    return false
  }
  return object.categoryId === agricultureCategoryId
}

export function isWaterTreatmentFacility(object: { facilityType?: string; categoryId?: string }): boolean {
  if (object.facilityType === waterTreatmentFacilityType) {
    return true
  }
  if (object.facilityType) {
    return false
  }
  return object.categoryId === waterCategoryId
}

export type SupplyPart = {
  x: number
  y: number
  z: number
  xOffset: number
  yOffset: number
  zOffset: number
  shape?: 'box' | 'cylinder'
}

export type AgricultureParts = {
  plinth: SupplyPart
  hall: SupplyPart
  roof: SupplyPart
  bays: SupplyPart[]
}

export type WaterTreatmentParts = {
  pad: SupplyPart
  house: SupplyPart
  tanks: SupplyPart[]
  pipe: SupplyPart
}

export type WaterSourceParts = {
  pad: SupplyPart
  channel: SupplyPart
  house: SupplyPart
}

export type ReservoirParts = {
  basin: SupplyPart
  rim: SupplyPart
}

export type WaterDistributionParts = {
  pad: SupplyPart
  pipe: SupplyPart
  house: SupplyPart
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function part(x: number, y: number, z: number, xOffset: number, yOffset: number, zOffset: number, shape?: 'box' | 'cylinder'): SupplyPart {
  return { x, y, z, xOffset, yOffset, zOffset, ...(shape ? { shape } : {}) }
}

/** A growing hall. Plinth, hall, and roof stack to the stored height. The bays sit inside the roof. */
export function agricultureParts(size: Vec3): AgricultureParts {
  let plinthH = clamp(size.y * 0.1, 0.14, size.y * 0.18)
  let roofH = clamp(size.y * 0.28, 0.4, size.y * 0.36)
  if (plinthH + roofH > size.y * 0.55) {
    const scale = (size.y * 0.5) / (plinthH + roofH)
    plinthH *= scale
    roofH *= scale
  }
  const hallH = size.y - plinthH - roofH
  const plinth = part(size.x, plinthH, size.z, 0, -size.y / 2 + plinthH / 2, 0)
  const hall = part(size.x * 0.94, hallH, size.z * 0.86, 0, -size.y / 2 + plinthH + hallH / 2, 0)
  const roof = part(size.x, roofH * 0.55, size.z, 0, size.y / 2 - roofH + (roofH * 0.55) / 2, 0)
  const bayCount = 4
  const span = size.x * 0.7
  const bays = Array.from({ length: bayCount }, (_, index) => {
    const xOffset = -span / 2 + (span * index) / (bayCount - 1)
    return part(Math.min(size.x * 0.06, 0.7), roofH * 0.45, size.z * 0.72, xOffset, size.y / 2 - roofH * 0.28, 0)
  })
  return { plinth, hall, roof, bays }
}

/** A treatment plant. The pad and the house stack to the stored height. The tanks match the house height. */
export function waterTreatmentParts(size: Vec3): WaterTreatmentParts {
  const padH = clamp(size.y * 0.12, 0.16, size.y * 0.2)
  const bodyH = size.y - padH
  const pad = part(size.x, padH, size.z, 0, -size.y / 2 + padH / 2, 0)
  const house = part(size.x * 0.38, bodyH, size.z * 0.62, -size.x * 0.24, -size.y / 2 + padH + bodyH / 2, 0)
  const tankD = Math.min(size.z * 0.28, size.x * 0.22)
  const tankY = -size.y / 2 + padH + bodyH / 2
  const tanks = [-0.22, 0.22].map((zFactor) => part(tankD, bodyH * 0.82, tankD, size.x * 0.22, tankY - bodyH * 0.06, size.z * zFactor, 'cylinder'))
  const pipe = part(size.x * 0.22, Math.min(0.28, bodyH * 0.08), Math.min(0.28, size.z * 0.08), 0, tankY, 0)
  return { pad, house, tanks, pipe }
}

/** An intake. The channel and the house sit on the pad and stay inside the stored size. */
export function waterSourceParts(size: Vec3): WaterSourceParts {
  const padH = clamp(size.y * 0.18, 0.12, size.y * 0.28)
  const bodyH = size.y - padH
  const pad = part(size.x, padH, size.z, 0, -size.y / 2 + padH / 2, 0)
  const channel = part(size.x * 0.72, Math.min(0.35, bodyH * 0.22), size.z * 0.22, 0, -size.y / 2 + padH + bodyH * 0.2, 0)
  const house = part(size.x * 0.34, bodyH * 0.86, size.z * 0.42, -size.x * 0.22, -size.y / 2 + padH + bodyH * 0.48, size.z * 0.16)
  return { pad, channel, house }
}

/** A storage basin. The rim and the water surface stay inside the stored size. */
export function reservoirParts(size: Vec3): ReservoirParts {
  const rimH = clamp(size.y * 0.22, 0.12, size.y * 0.35)
  const basin = part(size.x * 0.92, size.y * 0.72, size.z * 0.92, 0, -size.y * 0.08, 0, 'cylinder')
  const rim = part(size.x, rimH, size.z, 0, size.y / 2 - rimH / 2, 0, 'cylinder')
  return { basin, rim }
}

/** A distribution node. The pipe and the house stay inside the stored size. */
export function waterDistributionParts(size: Vec3): WaterDistributionParts {
  const padH = clamp(size.y * 0.16, 0.12, size.y * 0.28)
  const bodyH = size.y - padH
  const pad = part(size.x, padH, size.z, 0, -size.y / 2 + padH / 2, 0)
  const pipe = part(size.x * 0.78, Math.min(0.4, bodyH * 0.2), size.z * 0.18, 0, -size.y / 2 + padH + bodyH * 0.28, 0, 'cylinder')
  const house = part(size.x * 0.36, bodyH * 0.8, size.z * 0.46, size.x * 0.18, -size.y / 2 + padH + bodyH * 0.46, 0)
  return { pad, pipe, house }
}
