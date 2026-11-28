import { describe, expect, it } from 'vitest'
import { formatUtcOffset, readWorldClock, utcOffsetMinutes, worldClockCities } from './world-clock'

describe('world clock', () => {
  it('lists every requested city once', () => {
    expect(worldClockCities).toHaveLength(32)
    expect(new Set(worldClockCities.map((city) => city.city)).size).toBe(32)
  })

  it('follows daylight saving instead of a fixed offset', () => {
    expect(utcOffsetMinutes('America/New_York', new Date('2026-01-15T17:00:00Z'))).toBe(-300)
    expect(utcOffsetMinutes('America/New_York', new Date('2026-07-15T16:00:00Z'))).toBe(-240)
    expect(utcOffsetMinutes('Europe/London', new Date('2026-01-15T12:00:00Z'))).toBe(0)
    expect(utcOffsetMinutes('Europe/London', new Date('2026-07-15T12:00:00Z'))).toBe(60)
    expect(utcOffsetMinutes('Asia/Kolkata', new Date('2026-01-15T12:00:00Z'))).toBe(330)
  })

  it('formats the offset from those minutes', () => {
    expect(formatUtcOffset(-300)).toBe('UTC−05:00')
    expect(formatUtcOffset(330)).toBe('UTC+05:30')
    expect(formatUtcOffset(0)).toBe('UTC+00:00')
  })

  it('marks the matching IANA zone and keeps the clock on the device instant', () => {
    const instant = new Date('2026-01-15T17:00:00Z')
    const rows = readWorldClock(instant, 'Europe/London', 'lon')
    expect(rows.map((row) => row.city.city)).toEqual(['London'])
    expect(rows[0]?.local).toBe(true)
    expect(rows[0]?.time).toBe('17:00:00')
    expect(rows[0]?.offset).toBe('UTC+00:00')
  })
})
