import { describe, expect, it, vi } from 'vitest'
import * as energyBalance from './balance'
import type { BalanceInput, ObjectResourceRole } from './balance'
import type { ResourceFlow } from './types'
import { electricityResourceId, registeredResourceSolver, resolveResourceBalance } from './resource-solver'

const unsupportedIds = [
  'resource:potable-water',
  'resource:food.staples',
  'resource:food.stored-food',
  'resource:bio.crops',
  'resource:materials',
  'resource:goods',
  'resource:solid-waste',
  'resource:unknown',
]

describe('resource solver registry', () => {
  it('resolves electricity to calculateEnergyBalance and no other id', () => {
    expect(registeredResourceSolver(electricityResourceId)).toBe(energyBalance.calculateEnergyBalance)
    for (const resourceTypeId of unsupportedIds) {
      expect(registeredResourceSolver(resourceTypeId)).toBeUndefined()
    }
  })

  it('passes the electricity input through and returns that solver result', () => {
    const input = supply({ produces: 100, consumes: 40 })
    const solved = energyBalance.calculateEnergyBalance(input)
    const spy = vi.spyOn(energyBalance, 'calculateEnergyBalance').mockReturnValue(solved)
    const report = resolveResourceBalance(input)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(input)
    expect(report).toEqual({ status: 'ready', balance: solved })
    if (report.status !== 'ready' || !solved.ok) {
      return
    }
    expect(report.balance).toBe(solved)
    expect(report.balance.generated).toBe(solved.generated)
    expect(report.balance.requested).toBe(solved.requested)
    expect(report.balance.delivered).toBe(solved.delivered)
    expect(report.balance.shortfall).toBe(solved.shortfall)
    expect(report.balance.links[0]?.sent).toBe(solved.links[0]?.sent)
    expect(report.balance.links[0]?.arrived).toBe(solved.links[0]?.arrived)
    spy.mockRestore()
  })

  it('matches a direct electricity balance, including loss and an explicit zero', () => {
    const input = supply({ produces: 50, consumes: 0, loss: 0.25 })
    const solved = energyBalance.calculateEnergyBalance(input)
    const report = resolveResourceBalance(input)
    expect(solved.ok).toBe(true)
    if (!solved.ok) {
      return
    }
    expect(report).toEqual({ status: 'ready', balance: solved })
    expect(input.roles[1]?.consumes).toBe(0)
    expect(solved.requested).toBe(0)
    expect(solved.links[0]?.arrived).toBeCloseTo(solved.links[0]?.sent * 0.75)
  })

  it('returns unsupported for other resource ids and does not call the electricity solver', () => {
    const spy = vi.spyOn(energyBalance, 'calculateEnergyBalance')
    for (const resourceTypeId of unsupportedIds) {
      const input = supply({ produces: -1, consumes: 40, resourceTypeId })
      expect(resolveResourceBalance(input)).toEqual({ status: 'unsupported' })
    }
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('keeps a missing electricity line limit unavailable', () => {
    const input = supply({ produces: 100, consumes: 40, limit: false })
    const report = resolveResourceBalance(input)
    const existing = energyBalance.reportCityElectricity(input)
    expect(report.status).toBe('unavailable')
    expect(report).toEqual(existing)
    if (report.status === 'unavailable') {
      expect(report.message).toBe('Link flow:plant-home has no limit.')
    }
  })

  it('keeps not-set when no electricity role is stored', () => {
    const input = supply({ produces: 100, consumes: 40, roles: [] })
    const report = resolveResourceBalance(input)
    expect(report).toEqual(energyBalance.reportCityElectricity(input))
    expect(report).toEqual({ status: 'not-set', message: 'Power supply parameters not set' })
  })

  it('does not turn a missing rate into zero', () => {
    const input = supply({ produces: 80, consumes: undefined })
    const before = structuredClone(input)
    const report = resolveResourceBalance(input)
    expect(input).toEqual(before)
    expect(input.roles[1]).not.toHaveProperty('consumes')
    const explicit = supply({ produces: 80, consumes: 0 })
    expect(explicit.roles[1]?.consumes).toBe(0)
    expect(report.status).toBe('ready')
    const zeroReport = resolveResourceBalance(explicit)
    expect(zeroReport.status).toBe('ready')
    if (report.status !== 'ready' || zeroReport.status !== 'ready') {
      return
    }
    expect(report.balance.requested).toBe(0)
    expect(zeroReport.balance.requested).toBe(0)
    expect(explicit.roles[1]).not.toEqual(input.roles[1])
  })
})

function supply(options: {
  produces: number
  consumes: number | undefined
  loss?: number
  limit?: boolean
  roles?: readonly ObjectResourceRole[]
  resourceTypeId?: string
}): BalanceInput {
  const resourceTypeId = options.resourceTypeId ?? electricityResourceId
  const home: ObjectResourceRole = { objectId: 'object:home', resourceTypeId: electricityResourceId }
  if (options.consumes !== undefined) {
    home.consumes = options.consumes
  }
  const flow: ResourceFlow = {
    id: 'flow:plant-home',
    systemId: 'system:test:energy',
    resourceTypeId: electricityResourceId,
    sourceObjectId: 'object:plant',
    targetObjectId: 'object:home',
    reliability: { status: 'demo', note: 'Test link only.' },
  }
  return {
    resourceTypeId,
    roles: options.roles ?? [
      { objectId: 'object:plant', resourceTypeId: electricityResourceId, produces: options.produces },
      home,
    ],
    flows: [flow],
    limits: options.limit === false ? [] : [{ flowId: flow.id, capacity: 100, loss: options.loss ?? 0, inService: true }],
  }
}
