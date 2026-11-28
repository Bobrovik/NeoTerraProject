import { wrapLongitude } from './geo'

const DEGREES = Math.PI / 180
const J2000 = 2_451_545

export type SubsolarPoint = {
  latitude: number
  longitude: number
}

/**
 * Geographic point where the Sun is overhead.
 * Low-precision solar coordinates (Meeus): mean longitude, equation of center,
 * mean obliquity, then Greenwich mean sidereal time. UTC is used in place of
 * terrestrial time. The error is well under a degree, which is the width of
 * the twilight band on the globe.
 */
export function subsolarPoint(date: Date): SubsolarPoint {
  const days = date.getTime() / 86_400_000 + 2_440_587.5 - J2000
  const meanLongitude = wrapDegrees(280.46646 + 0.98564736 * days)
  const meanAnomaly = wrapDegrees(357.52911 + 0.98560028 * days) * DEGREES
  const ecliptic = wrapDegrees(
    meanLongitude
    + 1.914602 * Math.sin(meanAnomaly)
    + 0.019993 * Math.sin(2 * meanAnomaly)
    + 0.000289 * Math.sin(3 * meanAnomaly),
  ) * DEGREES
  const centuries = days / 36_525
  const obliquity = (23.439291 - 0.0130042 * centuries) * DEGREES
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(ecliptic))
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(ecliptic), Math.cos(ecliptic))
  const sidereal = wrapDegrees(
    280.46061837
    + 360.98564736629 * days
    + 0.000387933 * centuries * centuries
    - (centuries * centuries * centuries) / 38_710_000,
  ) * DEGREES
  return {
    latitude: declination / DEGREES,
    longitude: wrapLongitude((rightAscension - sidereal) / DEGREES),
  }
}

/** Solar altitude at a geographic point. Positive means the Sun is above the horizon. */
export function solarAltitudeDegrees(latitude: number, longitude: number, sun: SubsolarPoint): number {
  const lat = latitude * DEGREES
  const declination = sun.latitude * DEGREES
  const hourAngle = wrapLongitude(longitude - sun.longitude) * DEGREES
  const sine = Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle)
  return Math.asin(Math.min(1, Math.max(-1, sine))) / DEGREES
}

function wrapDegrees(value: number): number {
  return ((value % 360) + 360) % 360
}
