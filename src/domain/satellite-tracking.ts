import type { Vec3 } from './types'

const DEG = Math.PI / 180
const EARTH_RADIUS_KM = 6_371

export type OrbitClass = 'LEO' | 'MEO' | 'GEO'

export type IllustrativeSatellite = {
  id: string
  orbitClass: OrbitClass
  altitudeKm: number
  inclinationDeg: number
  raanDeg: number
  phaseRad: number
  periodSec: number
  status: string
}

export const illustrativeSatellites: IllustrativeSatellite[] = [
  { id: 'FC-LEO-01', orbitClass: 'LEO', altitudeKm: 420, inclinationDeg: 51.6, raanDeg: 12, phaseRad: 0.4, periodSec: 92 * 60, status: 'Nominal' },
  { id: 'FC-LEO-02', orbitClass: 'LEO', altitudeKm: 540, inclinationDeg: 28.5, raanDeg: 74, phaseRad: 2.1, periodSec: 95 * 60, status: 'Nominal' },
  { id: 'FC-LEO-03', orbitClass: 'LEO', altitudeKm: 610, inclinationDeg: 97.4, raanDeg: 138, phaseRad: 4.6, periodSec: 97 * 60, status: 'Nominal' },
  { id: 'FC-LEO-04', orbitClass: 'LEO', altitudeKm: 480, inclinationDeg: 63.0, raanDeg: 210, phaseRad: 1.2, periodSec: 94 * 60, status: 'Tracking' },
  { id: 'FC-MEO-01', orbitClass: 'MEO', altitudeKm: 20_200, inclinationDeg: 55.0, raanDeg: 42, phaseRad: 0.8, periodSec: 12 * 3600, status: 'Nominal' },
  { id: 'FC-MEO-02', orbitClass: 'MEO', altitudeKm: 20_450, inclinationDeg: 56.0, raanDeg: 118, phaseRad: 3.4, periodSec: 12.1 * 3600, status: 'Nominal' },
  { id: 'FC-GEO-01', orbitClass: 'GEO', altitudeKm: 35_786, inclinationDeg: 0.4, raanDeg: -58, phaseRad: 0, periodSec: 24 * 3600, status: 'Station-keeping' },
  { id: 'FC-GEO-02', orbitClass: 'GEO', altitudeKm: 35_786, inclinationDeg: 0.2, raanDeg: 94, phaseRad: Math.PI, periodSec: 24 * 3600, status: 'Nominal' },
]

export function earthRadiusUnits(): number {
  return 1
}

export function orbitRadiusUnits(altitudeKm: number): number {
  return earthRadiusUnits() + altitudeKm / EARTH_RADIUS_KM
}

export function meanMotionRadPerSec(periodSec: number): number {
  return (2 * Math.PI) / periodSec
}

export function orbitVelocityKmPerSec(altitudeKm: number, periodSec: number): number {
  const radiusKm = EARTH_RADIUS_KM + altitudeKm
  const circumference = 2 * Math.PI * radiusKm
  return circumference / periodSec
}

function rotateY(point: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return {
    x: point.x * cos + point.z * sin,
    y: point.y,
    z: -point.x * sin + point.z * cos,
  }
}

function rotateX(point: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return {
    x: point.x,
    y: point.y * cos - point.z * sin,
    z: point.y * sin + point.z * cos,
  }
}

export function orbitPosition(satellite: IllustrativeSatellite, elapsedSec: number): Vec3 {
  const radius = orbitRadiusUnits(satellite.altitudeKm)
  const motion = meanMotionRadPerSec(satellite.periodSec)
  const theta = satellite.phaseRad + motion * elapsedSec
  const local = { x: radius * Math.cos(theta), y: 0, z: radius * Math.sin(theta) }
  return rotateY(rotateX(local, satellite.inclinationDeg * DEG), satellite.raanDeg * DEG)
}

export function orbitPath(satellite: IllustrativeSatellite, segments = 160): Float32Array {
  const positions = new Float32Array(segments * 3)
  const radius = orbitRadiusUnits(satellite.altitudeKm)
  const inc = satellite.inclinationDeg * DEG
  const raan = satellite.raanDeg * DEG
  for (let index = 0; index < segments; index += 1) {
    const theta = (index / segments) * Math.PI * 2
    const local = { x: radius * Math.cos(theta), y: 0, z: radius * Math.sin(theta) }
    const point = rotateY(rotateX(local, inc), raan)
    positions[index * 3] = point.x
    positions[index * 3 + 1] = point.y
    positions[index * 3 + 2] = point.z
  }
  return positions
}

export function formatSatelliteVelocity(satellite: IllustrativeSatellite): string {
  return `${orbitVelocityKmPerSec(satellite.altitudeKm, satellite.periodSec).toFixed(2)} km/s`
}

export function satelliteById(id: string | null): IllustrativeSatellite | undefined {
  if (!id) {
    return undefined
  }
  return illustrativeSatellites.find((item) => item.id === id)
}