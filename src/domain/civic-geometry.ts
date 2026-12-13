import { isResidentialHabitat } from './habitat-geometry'
import { isSolarFacility } from './solar-geometry'
import { isAgricultureFacility, isWaterTreatmentFacility } from './supply-geometry'
import { isReservoirFacility, isWaterSourceFacility } from './water-storage'
import { isWaterDistributionFacility } from './water-distribution'
import type { ObjectRepresentation, Vec3 } from './types'

export const healthcareCategoryId = 'category:healthcare'
export const educationCategoryId = 'category:education'

export function isHealthcareFacility(object: { facilityType?: string; categoryId?: string }): boolean {
  if (object.facilityType === 'healthcare') {
    return true
  }
  if (object.facilityType) {
    return false
  }
  return object.categoryId === healthcareCategoryId
}

export function isEducationFacility(object: { facilityType?: string; categoryId?: string }): boolean {
  if (object.facilityType === 'education') {
    return true
  }
  if (object.facilityType) {
    return false
  }
  return object.categoryId === educationCategoryId
}

export type CivicPart = {
  x: number
  y: number
  z: number
  xOffset: number
  yOffset: number
  zOffset: number
}

export type HealthcareParts = {
  plinth: CivicPart
  body: CivicPart
  roof: CivicPart
  canopy: CivicPart
  cross: CivicPart[]
}

export type EducationParts = {
  plinth: CivicPart
  hall: CivicPart
  roof: CivicPart
  lantern: CivicPart
  windows: CivicPart
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function part(x: number, y: number, z: number, xOffset: number, yOffset: number, zOffset: number): CivicPart {
  return { x, y, z, xOffset, yOffset, zOffset }
}

/** A clinic. Plinth, body, and roof stack to the stored height. The cross sits inside the roof. */
export function healthcareParts(size: Vec3): HealthcareParts {
  const plinthH = clamp(size.y * 0.1, 0.16, size.y * 0.22)
  const roofH = clamp(size.y * 0.16, 0.28, size.y * 0.28)
  const bodyH = Math.max(size.y - plinthH - roofH, size.y * 0.4)
  const plinth = part(size.x, plinthH, size.z, 0, -size.y / 2 + plinthH / 2, 0)
  const body = part(size.x * 0.9, bodyH, size.z * 0.86, 0, -size.y / 2 + plinthH + bodyH / 2, 0)
  const roof = part(size.x * 0.96, roofH, size.z * 0.92, 0, size.y / 2 - roofH / 2, 0)
  const canopyH = Math.min(0.18, bodyH * 0.12)
  const canopy = part(size.x * 0.34, canopyH, Math.min(1.1, size.z * 0.16), 0, body.yOffset - bodyH * 0.15, size.z * 0.42)
  const arm = Math.min(roofH * 0.55, 0.35)
  const crossY = size.y / 2 - roofH * 0.45
  const cross = [
    part(arm, roofH * 0.72, arm, 0, crossY, 0),
    part(roofH * 0.72, arm, arm, 0, crossY, 0),
  ]
  return { plinth, body, roof, canopy, cross }
}

/** A learning hall. Plinth, hall, and roof stack to the stored height. The lantern sits inside the roof. */
export function educationParts(size: Vec3): EducationParts {
  const plinthH = clamp(size.y * 0.08, 0.16, size.y * 0.18)
  const roofH = clamp(size.y * 0.18, 0.4, size.y * 0.3)
  const hallH = Math.max(size.y - plinthH - roofH, size.y * 0.45)
  const plinth = part(size.x, plinthH, size.z, 0, -size.y / 2 + plinthH / 2, 0)
  const hall = part(size.x * 0.94, hallH, size.z * 0.78, 0, -size.y / 2 + plinthH + hallH / 2, 0)
  const roof = part(size.x, roofH * 0.55, size.z * 0.9, 0, size.y / 2 - roofH + (roofH * 0.55) / 2, 0)
  const lantern = part(size.x * 0.28, roofH * 0.45, size.z * 0.34, 0, size.y / 2 - roofH * 0.22, 0)
  const windows = part(size.x * 0.72, Math.min(0.35, hallH * 0.12), Math.min(0.2, size.z * 0.06), 0, hall.yOffset, size.z * 0.4)
  return { plinth, hall, roof, lantern, windows }
}

export function buildingVisualKind(object: { facilityType?: string; categoryId?: string; representation: ObjectRepresentation }): 'model' | 'habitat' | 'solar' | 'healthcare' | 'education' | 'agriculture' | 'water' | 'water-source' | 'reservoir' | 'water-distribution' | 'primitive' {
  if (object.representation.kind === 'model') {
    return 'model'
  }
  if (isResidentialHabitat(object)) {
    return 'habitat'
  }
  if (isSolarFacility(object)) {
    return 'solar'
  }
  if (isHealthcareFacility(object)) {
    return 'healthcare'
  }
  if (isEducationFacility(object)) {
    return 'education'
  }
  if (isAgricultureFacility(object)) {
    return 'agriculture'
  }
  if (isWaterTreatmentFacility(object)) {
    return 'water'
  }
  if (isWaterSourceFacility(object)) {
    return 'water-source'
  }
  if (isReservoirFacility(object)) {
    return 'reservoir'
  }
  if (isWaterDistributionFacility(object)) {
    return 'water-distribution'
  }
  return 'primitive'
}
