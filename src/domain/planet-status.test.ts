import { describe, expect, it } from 'vitest'
import type { ConflictEvent } from './conflict-events'
import { conflictOverview, freshwaterCoverage, pollutionTopics, populationOverview, recordedForestArea } from './planet-status'
import type { ForestRecord, FreshwaterRecord, PopulationRecord } from './planet-feed'

const person = (iso2: string, population: number, density?: number): PopulationRecord => ({
  iso2,
  name: iso2,
  year: 2024,
  population,
  kind: 'estimate',
  ...(density !== undefined ? { densityPerKm2: density, densityYear: 2023 } : {}),
})

const countries = new Set(['KE', 'FR', 'FI', 'EG'])

describe('planet status', () => {
  it('does not turn national population rows into a planet total', () => {
    const overview = populationOverview([person('KE', 50_000_000, 80), person('FR', 68_000_000), person('ZH', 9)], countries)
    expect(overview).toEqual({ countries: 2, withDensity: 1, yearLabel: '2023' })
    expect(overview).not.toHaveProperty('total')
  })

  it('sums only recorded forest area and leaves freshwater per person unsummed', () => {
    const forest: ForestRecord[] = [
      { iso2: 'FI', name: 'Finland', areaKm2: { year: 2020, value: 100 }, percent: { year: 2020, value: 70 } },
      { iso2: 'EG', name: 'Egypt', percent: { year: 2020, value: 0 } },
      { iso2: 'ZH', name: 'Africa Eastern and Southern', areaKm2: { year: 2020, value: 900 } },
    ]
    expect(recordedForestArea(forest, countries)).toEqual({ areaKm2: 100, countries: 1, yearLabel: '2020' })
    const water: FreshwaterRecord[] = [
      { iso2: 'FI', name: 'Finland', year: 2019, cubicMetersPerPerson: 19_000 },
      { iso2: 'EG', name: 'Egypt', year: 2020, cubicMetersPerPerson: 20 },
      { iso2: 'ZH', name: 'Africa Eastern and Southern', year: 2020, cubicMetersPerPerson: 5 },
    ]
    expect(freshwaterCoverage(water, countries)).toEqual({ countries: 2, yearLabel: '2019–2020' })
    expect(freshwaterCoverage([], countries)).toBeNull()
  })

  it('counts recorded conflict events and ranks regions without an active flag', () => {
    const events: ConflictEvent[] = [
      event('1', 'Africa', '2024-01-02', '2024-01-03'),
      event('2', 'Africa', '2024-02-01', '2024-02-02'),
      event('3', 'Europe', '2024-03-01', '2024-03-04'),
      event('4', '  ', 'not-a-date', '2024-03-01 00:00:00.000'),
    ]
    const overview = conflictOverview(events)
    expect(overview.count).toBe(4)
    expect(overview.periodStart).toBe('2024-01-02')
    expect(overview.periodEnd).toBe('2024-03-04')
    expect(overview.regions).toEqual([{ name: 'Africa', count: 2 }, { name: 'Europe', count: 1 }])
    expect(overview).not.toHaveProperty('active')
  })

  it('keeps pollution topics empty of measurements', () => {
    expect(pollutionTopics).toEqual(['Air pollution', 'Water pollution', 'Soil contamination', 'Toxic emissions'])
  })
})

function event(id: string, region: string, dateStart: string, dateEnd: string): ConflictEvent {
  return {
    id,
    name: id,
    country: 'X',
    region,
    violence: 'State-based conflict',
    latitude: 0,
    longitude: 0,
    precision: 'exact',
    dateStart,
    dateEnd,
  }
}
