import { describe, expect, it } from 'vitest'
import { parseMaunaLoaAnnualMean } from '../data/noaa-co2'
import { conflictDeathsTotal, formatPlanetaryValue, parseWorldBankWorld } from './planetary-indicators'
import type { ConflictEvent } from './conflict-events'

describe('planetary indicators', () => {
  it('parses world bank WLD series', () => {
    const payload = [
      { lastupdated: '2025-10-01' },
      [{ countryiso3code: 'WLD', date: '2023', value: 8_000_000_000 }, { countryiso3code: 'WLD', date: '2024', value: 8_100_000_000 }],
    ]
    const series = parseWorldBankWorld(payload, 'SP.POP.TOTL')
    expect('error' in series).toBe(false)
    if ('error' in series) {
      return
    }
    expect(series.points).toEqual([
      { year: 2023, value: 8_000_000_000 },
      { year: 2024, value: 8_100_000_000 },
    ])
  })

  it('formats unknowns without inventing a number', () => {
    expect(formatPlanetaryValue(null, 'compact')).toBe('UNKNOWN')
  })

  it('sums only present UCDP death estimates', () => {
    const events: ConflictEvent[] = [
      { id: '1', name: 'a', country: 'X', region: 'A', violence: 'v', latitude: 0, longitude: 0, precision: 'exact', dateStart: '2024-01-01', dateEnd: '2024-01-02', deathsBest: 3 },
      { id: '2', name: 'b', country: 'X', region: 'A', violence: 'v', latitude: 0, longitude: 0, precision: 'exact', dateStart: '2024-01-01', dateEnd: '2024-01-02' },
    ]
    expect(conflictDeathsTotal(events)).toBe(3)
    expect(conflictDeathsTotal(events.slice(1))).toBeNull()
  })

  it('parses NOAA annual mean lines', () => {
    const points = parseMaunaLoaAnnualMean(`# comment
2022 417.07
2023 419.49`)
    expect(points).toEqual([
      { year: 2022, value: 417.07 },
      { year: 2023, value: 419.49 },
    ])
  })
})