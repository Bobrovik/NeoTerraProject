import { describe, expect, it } from 'vitest'
import { displayPose, mergeAircraft, militaryAircraftIdentified, parseOpenSkyStates } from './aircraft'

const receivedAt = Date.parse('2026-11-15T10:00:00Z')

describe('OpenSky aircraft states', () => {
  it('keeps a reported aircraft and leaves missing numbers absent', () => {
    const [aircraft] = parseOpenSkyStates({
      time: 1763200800,
      states: [[
        'ABC123',
        '   ',
        'Germany',
        1763200790,
        1763200795,
        13.4,
        52.5,
        null,
        false,
        250,
        90,
        null,
        null,
        11000,
        null,
        false,
        0,
        6,
      ]],
    }, receivedAt)
    expect(aircraft.id).toBe('abc123')
    expect(aircraft.callsign).toBeNull()
    expect(aircraft.originCountry).toBe('Germany')
    expect(aircraft.altitudeMeters).toBe(11000)
    expect(aircraft.headingDegrees).toBe(90)
    expect(aircraft.groundSpeedMps).toBe(250)
    expect(aircraft.verticalRateMps).toBeNull()
    expect(aircraft.category).toBe('heavy')
    expect(militaryAircraftIdentified()).toBe(false)
  })

  it('drops a state that has no position', () => {
    expect(parseOpenSkyStates({ time: 1, states: [['abc', 'DLH1', 'Germany', null, 1, null, null, 1000, false, 10, 0, 0]] }, receivedAt)).toEqual([])
  })

  it('moves from the last report by the reported speed and heading, then stops coasting', () => {
    const [aircraft] = parseOpenSkyStates({
      time: 1_763_200_800,
      states: [['abc', 'BAW1', 'United Kingdom', 1_763_200_800, 1_763_200_800, 0, 51, 10000, false, 100, 0, 0]],
    }, receivedAt)
    const moved = displayPose(aircraft, aircraft.positionTimeMs! + 10_000)
    expect(moved.estimated).toBe(true)
    expect(moved.latitude).toBeGreaterThan(aircraft.latitude)
    expect(moved.longitude).toBeCloseTo(0, 4)
    expect(moved.altitudeMeters).toBe(10000)
    const held = displayPose(aircraft, aircraft.positionTimeMs! + 40_000)
    expect(held.latitude).toBe(aircraft.latitude)
  })

  it('records reported fixes and drops an aircraft that has gone stale', () => {
    const first = parseOpenSkyStates({ time: 100, states: [['abc', 'BAW1', null, 100, 100, 0, 51, 1000, false, 200, 90, null]] }, 100_000)
    const second = parseOpenSkyStates({ time: 130, states: [['abc', 'BAW1', null, 130, 130, 0.2, 51, 1100, false, 200, 90, null]] }, 130_000)
    const merged = mergeAircraft(first, second, 130_000, 60_000)
    expect(merged).toHaveLength(1)
    expect(merged[0].fixes.length).toBeGreaterThan(1)
    expect(mergeAircraft(merged, [], 130_000 + 121_000, 60_000)).toEqual([])
  })
})
