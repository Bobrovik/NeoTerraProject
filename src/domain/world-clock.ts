import { solarAltitudeDegrees, subsolarPoint, type SubsolarPoint } from './solar-position'

export type WorldClockCity = {
  city: string
  region: string
  timeZone: string
  latitude: number
  longitude: number
}

export type WorldClockReading = {
  city: WorldClockCity
  time: string
  date: string
  offset: string
  phase: 'day' | 'night'
  local: boolean
}

export const worldClockCities: readonly WorldClockCity[] = [
  { region: 'North America', city: 'New York', timeZone: 'America/New_York', latitude: 40.71, longitude: -74.01 },
  { region: 'North America', city: 'Los Angeles', timeZone: 'America/Los_Angeles', latitude: 34.05, longitude: -118.24 },
  { region: 'North America', city: 'Chicago', timeZone: 'America/Chicago', latitude: 41.88, longitude: -87.63 },
  { region: 'North America', city: 'Toronto', timeZone: 'America/Toronto', latitude: 43.65, longitude: -79.38 },
  { region: 'North America', city: 'Vancouver', timeZone: 'America/Vancouver', latitude: 49.28, longitude: -123.12 },
  { region: 'North America', city: 'Mexico City', timeZone: 'America/Mexico_City', latitude: 19.43, longitude: -99.13 },
  { region: 'South America', city: 'São Paulo', timeZone: 'America/Sao_Paulo', latitude: -23.55, longitude: -46.63 },
  { region: 'South America', city: 'Buenos Aires', timeZone: 'America/Argentina/Buenos_Aires', latitude: -34.6, longitude: -58.38 },
  { region: 'South America', city: 'Santiago', timeZone: 'America/Santiago', latitude: -33.45, longitude: -70.67 },
  { region: 'South America', city: 'Bogotá', timeZone: 'America/Bogota', latitude: 4.71, longitude: -74.07 },
  { region: 'Europe', city: 'London', timeZone: 'Europe/London', latitude: 51.51, longitude: -0.13 },
  { region: 'Europe', city: 'Paris', timeZone: 'Europe/Paris', latitude: 48.86, longitude: 2.35 },
  { region: 'Europe', city: 'Amsterdam', timeZone: 'Europe/Amsterdam', latitude: 52.37, longitude: 4.9 },
  { region: 'Europe', city: 'Berlin', timeZone: 'Europe/Berlin', latitude: 52.52, longitude: 13.41 },
  { region: 'Europe', city: 'Moscow', timeZone: 'Europe/Moscow', latitude: 55.76, longitude: 37.62 },
  { region: 'Europe', city: 'Istanbul', timeZone: 'Europe/Istanbul', latitude: 41.01, longitude: 28.98 },
  { region: 'Africa', city: 'Cairo', timeZone: 'Africa/Cairo', latitude: 30.04, longitude: 31.24 },
  { region: 'Africa', city: 'Johannesburg', timeZone: 'Africa/Johannesburg', latitude: -26.2, longitude: 28.05 },
  { region: 'Africa', city: 'Nairobi', timeZone: 'Africa/Nairobi', latitude: -1.29, longitude: 36.82 },
  { region: 'Africa', city: 'Lagos', timeZone: 'Africa/Lagos', latitude: 6.52, longitude: 3.38 },
  { region: 'Asia', city: 'Dubai', timeZone: 'Asia/Dubai', latitude: 25.2, longitude: 55.27 },
  { region: 'Asia', city: 'Mumbai', timeZone: 'Asia/Kolkata', latitude: 19.08, longitude: 72.88 },
  { region: 'Asia', city: 'Bangkok', timeZone: 'Asia/Bangkok', latitude: 13.76, longitude: 100.5 },
  { region: 'Asia', city: 'Singapore', timeZone: 'Asia/Singapore', latitude: 1.35, longitude: 103.82 },
  { region: 'Asia', city: 'Hong Kong', timeZone: 'Asia/Hong_Kong', latitude: 22.32, longitude: 114.17 },
  { region: 'Asia', city: 'Beijing', timeZone: 'Asia/Shanghai', latitude: 39.9, longitude: 116.41 },
  { region: 'Asia', city: 'Tokyo', timeZone: 'Asia/Tokyo', latitude: 35.68, longitude: 139.69 },
  { region: 'Asia', city: 'Seoul', timeZone: 'Asia/Seoul', latitude: 37.57, longitude: 126.98 },
  { region: 'Oceania', city: 'Sydney', timeZone: 'Australia/Sydney', latitude: -33.87, longitude: 151.21 },
  { region: 'Oceania', city: 'Melbourne', timeZone: 'Australia/Melbourne', latitude: -37.81, longitude: 144.96 },
  { region: 'Oceania', city: 'Auckland', timeZone: 'Pacific/Auckland', latitude: -36.85, longitude: 174.76 },
  { region: 'Oceania', city: 'Perth', timeZone: 'Australia/Perth', latitude: -31.95, longitude: 115.86 },
]

const regions = ['North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania'] as const

export function worldClockRegions(cities: readonly WorldClockCity[] = worldClockCities): { region: string; cities: WorldClockCity[] }[] {
  return regions.map((region) => ({
    region,
    cities: cities.filter((city) => city.region === region),
  }))
}

/** Minutes east of UTC for an IANA zone at one instant. Daylight saving is included by the zone. */
export function utcOffsetMinutes(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date)
  const field = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
  let hour = field('hour')
  let day = field('day')
  if (hour === 24) {
    hour = 0
    day += 1
  }
  const wall = Date.UTC(field('year'), field('month') - 1, day, hour, field('minute'), field('second'))
  return Math.round((wall - date.getTime()) / 60_000)
}

export function formatUtcOffset(minutes: number): string {
  const sign = minutes < 0 ? '−' : '+'
  const absolute = Math.abs(minutes)
  const hours = Math.floor(absolute / 60)
  const rest = absolute % 60
  return `UTC${sign}${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function readWorldClock(date: Date, localTimeZone: string | undefined, query = ''): WorldClockReading[] {
  const sun = subsolarPoint(date)
  const needle = query.trim().toLowerCase()
  return worldClockCities.filter((city) => {
    if (!needle) {
      return true
    }
    return city.city.toLowerCase().includes(needle) || city.timeZone.toLowerCase().includes(needle) || city.region.toLowerCase().includes(needle)
  }).map((city) => clockReading(city, date, sun, localTimeZone))
}

function clockReading(city: WorldClockCity, date: Date, sun: SubsolarPoint, localTimeZone: string | undefined): WorldClockReading {
  const offset = utcOffsetMinutes(city.timeZone, date)
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: city.timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const day = new Intl.DateTimeFormat('en-GB', {
    timeZone: city.timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  return {
    city,
    time: time.format(date).replace(/\u202f/g, ' '),
    date: day.format(date),
    offset: formatUtcOffset(offset),
    phase: solarAltitudeDegrees(city.latitude, city.longitude, sun) > 0 ? 'day' : 'night',
    local: localTimeZone === city.timeZone,
  }
}
