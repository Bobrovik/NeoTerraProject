import { localFrameMetersPerDegree, wrapLongitude } from './geo'

/** Anonymous OpenSky global `/states/all` costs 4 credits. The daily anonymous allowance is 400. */
export const openskyPollMs = 25_000
export const aircraftCoastMs = 25_000
export const aircraftStaleMs = 120_000
export const defaultTrailWindowMs = 15 * 60_000
export const earthRadiusMeters = 6_371_000

export type AircraftCategory =
  | 'light'
  | 'small'
  | 'large'
  | 'heavy'
  | 'rotorcraft'
  | 'glider'
  | 'other'

export type AircraftFix = {
  latitude: number
  longitude: number
  altitudeMeters: number | null
  timeMs: number
}

export type AircraftState = {
  id: string
  callsign: string | null
  originCountry: string | null
  category: AircraftCategory | null
  onGround: boolean
  source: 'OpenSky Network'
  lastContactMs: number
  positionTimeMs: number | null
  latitude: number
  longitude: number
  altitudeMeters: number | null
  headingDegrees: number | null
  groundSpeedMps: number | null
  verticalRateMps: number | null
  fixes: AircraftFix[]
}

export type AircraftPose = {
  latitude: number
  longitude: number
  altitudeMeters: number | null
  headingDegrees: number | null
  /** True only while the marker is coasting from the last reported speed and heading. */
  estimated: boolean
}

const categoryByCode: Record<number, AircraftCategory> = {
  2: 'light',
  3: 'small',
  4: 'large',
  5: 'large',
  6: 'heavy',
  7: 'large',
  8: 'rotorcraft',
  9: 'glider',
  10: 'other',
  12: 'light',
  14: 'other',
}

export function aircraftCategoryLabel(category: AircraftCategory | null): string | null {
  if (category === null) {
    return null
  }
  const labels: Record<AircraftCategory, string> = {
    light: 'Light',
    small: 'Small',
    large: 'Large',
    heavy: 'Heavy',
    rotorcraft: 'Rotorcraft',
    glider: 'Glider',
    other: 'Other reported category',
  }
  return labels[category]
}

/** OpenSky state vectors do not identify military aircraft. */
export function militaryAircraftIdentified(): false {
  return false
}

export function parseOpenSkyStates(payload: unknown, receivedAtMs: number): AircraftState[] {
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { states?: unknown }).states)) {
    return []
  }
  const timeSeconds = numberOrNull((payload as { time?: unknown }).time)
  const snapshotMs = timeSeconds === null ? receivedAtMs : timeSeconds * 1000
  const aircraft: AircraftState[] = []
  for (const row of (payload as { states: unknown[] }).states) {
    const parsed = parseStateRow(row, snapshotMs)
    if (parsed) {
      aircraft.push(parsed)
    }
  }
  return aircraft
}

export function mergeAircraft(previous: readonly AircraftState[], incoming: readonly AircraftState[], nowMs: number, trailWindowMs: number, staleMs = aircraftStaleMs): AircraftState[] {
  const prior = new Map(previous.map((item) => [item.id, item]))
  const seen = new Set<string>()
  const next: AircraftState[] = []
  for (const item of incoming) {
    seen.add(item.id)
    const older = prior.get(item.id)
    const fixes = trimFixes([...(older?.fixes ?? []), { latitude: item.latitude, longitude: item.longitude, altitudeMeters: item.altitudeMeters, timeMs: item.positionTimeMs ?? nowMs }], nowMs, trailWindowMs)
    next.push({ ...item, fixes })
  }
  for (const item of previous) {
    if (seen.has(item.id) || nowMs - item.lastContactMs > staleMs) {
      continue
    }
    next.push({ ...item, fixes: trimFixes(item.fixes, nowMs, trailWindowMs) })
  }
  return next
}

export function displayPose(aircraft: AircraftState, nowMs: number, coastMs = aircraftCoastMs): AircraftPose {
  const originTime = aircraft.positionTimeMs ?? aircraft.lastContactMs
  const ageMs = nowMs - originTime
  const speed = aircraft.groundSpeedMps
  const heading = aircraft.headingDegrees
  if (ageMs <= 0 || ageMs > coastMs || speed === null || heading === null || speed <= 0) {
    return { latitude: aircraft.latitude, longitude: aircraft.longitude, altitudeMeters: aircraft.altitudeMeters, headingDegrees: aircraft.headingDegrees, estimated: false }
  }
  const moved = offsetByHeading(aircraft.latitude, aircraft.longitude, heading, speed * (ageMs / 1000))
  if (!moved) {
    return { latitude: aircraft.latitude, longitude: aircraft.longitude, altitudeMeters: aircraft.altitudeMeters, headingDegrees: heading, estimated: false }
  }
  const altitudeMeters = aircraft.altitudeMeters === null || aircraft.verticalRateMps === null
    ? aircraft.altitudeMeters
    : aircraft.altitudeMeters + aircraft.verticalRateMps * (ageMs / 1000)
  return { latitude: moved.latitude, longitude: moved.longitude, altitudeMeters, headingDegrees: heading, estimated: true }
}

export function observedHeading(aircraft: AircraftState): number | null {
  if (aircraft.headingDegrees !== null) {
    return aircraft.headingDegrees
  }
  const previous = aircraft.fixes.at(-2)
  const latest = aircraft.fixes.at(-1)
  if (!previous || !latest) {
    return null
  }
  return bearingDegrees(previous.latitude, previous.longitude, latest.latitude, latest.longitude)
}

export function globeRadiusForAltitude(altitudeMeters: number | null): number {
  const altitude = altitudeMeters === null ? 0 : Math.min(Math.max(altitudeMeters, 0), 20_000)
  return 1.012 + altitude / earthRadiusMeters
}

function parseStateRow(row: unknown, snapshotMs: number): AircraftState | null {
  if (!Array.isArray(row) || typeof row[0] !== 'string') {
    return null
  }
  const latitude = numberOrNull(row[6])
  const longitude = numberOrNull(row[5])
  if (latitude === null || longitude === null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return null
  }
  const positionSeconds = numberOrNull(row[3])
  const contactSeconds = numberOrNull(row[4])
  const categoryCode = numberOrNull(row[17])
  const callsign = typeof row[1] === 'string' && row[1].trim() ? row[1].trim() : null
  const originCountry = typeof row[2] === 'string' && row[2].trim() ? row[2].trim() : null
  return {
    id: row[0].toLowerCase(),
    callsign,
    originCountry,
    category: categoryCode === null ? null : categoryByCode[categoryCode] ?? null,
    onGround: row[8] === true,
    source: 'OpenSky Network',
    lastContactMs: contactSeconds === null ? snapshotMs : contactSeconds * 1000,
    positionTimeMs: positionSeconds === null ? null : positionSeconds * 1000,
    latitude,
    longitude,
    altitudeMeters: numberOrNull(row[7]) ?? numberOrNull(row[13]),
    headingDegrees: numberOrNull(row[10]),
    groundSpeedMps: numberOrNull(row[9]),
    verticalRateMps: numberOrNull(row[11]),
    fixes: [{
      latitude,
      longitude,
      altitudeMeters: numberOrNull(row[7]) ?? numberOrNull(row[13]),
      timeMs: positionSeconds === null ? snapshotMs : positionSeconds * 1000,
    }],
  }
}

function trimFixes(fixes: AircraftFix[], nowMs: number, trailWindowMs: number): AircraftFix[] {
  const kept = fixes.filter((fix) => nowMs - fix.timeMs <= trailWindowMs)
  const compact: AircraftFix[] = []
  for (const fix of kept) {
    const previous = compact.at(-1)
    if (previous && Math.abs(previous.latitude - fix.latitude) < 0.0004 && Math.abs(previous.longitude - fix.longitude) < 0.0004) {
      compact[compact.length - 1] = fix
      continue
    }
    compact.push(fix)
  }
  return compact.slice(-80)
}

function offsetByHeading(latitude: number, longitude: number, headingDegrees: number, distanceMeters: number): { latitude: number; longitude: number } | null {
  const scale = localFrameMetersPerDegree(latitude)
  if (!scale || scale.north === 0 || scale.east === 0) {
    return null
  }
  const heading = headingDegrees * (Math.PI / 180)
  const north = distanceMeters * Math.cos(heading)
  const east = distanceMeters * Math.sin(heading)
  return {
    latitude: latitude + north / scale.north,
    longitude: wrapLongitude(longitude + east / scale.east),
  }
}

function bearingDegrees(fromLat: number, fromLon: number, toLat: number, toLon: number): number | null {
  const scale = localFrameMetersPerDegree(fromLat)
  if (!scale) {
    return null
  }
  const north = (toLat - fromLat) * scale.north
  const east = wrapLongitude(toLon - fromLon) * scale.east
  if (north * north + east * east < 200 * 200) {
    return null
  }
  const degrees = Math.atan2(east, north) * (180 / Math.PI)
  return (degrees + 360) % 360
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
