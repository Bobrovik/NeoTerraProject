import * as energyBalance from './balance'
import type { BalanceInput, CityElectricityReport } from './balance'

/**
 * The only resource id registered on this lookup.
 * Water treatment is `calculateWaterTreatment` in `water-treatment.ts`. It is not registered here:
 * a city draft has no source, capacity, interval, or loss for that function to read.
 */
export const electricityResourceId = 'resource:electricity'

/**
 * Electricity day balance, or an explicit refusal to calculate.
 * `unsupported` means no solver is registered. It is not a zero balance.
 * `not-set`, `unavailable`, and `ready` are the existing electricity report.
 */
export type ResourceBalanceReport = { status: 'unsupported' } | CityElectricityReport

/** The registered function for this id, or no function. */
export function registeredResourceSolver(
  resourceTypeId: string,
): typeof energyBalance.calculateEnergyBalance | undefined {
  if (resourceTypeId === electricityResourceId) {
    return energyBalance.calculateEnergyBalance
  }
  return undefined
}

/**
 * Looks up a solver by the input's resource id.
 * Electricity is passed through to `calculateEnergyBalance` and then read with the existing report rules.
 * Any other id returns `unsupported` and does not call a solver.
 */
export function resolveResourceBalance(input: BalanceInput): ResourceBalanceReport {
  const solver = registeredResourceSolver(input.resourceTypeId)
  if (!solver) {
    return { status: 'unsupported' }
  }
  const result = solver(input)
  if (!result.ok) {
    if (result.reason === 'no-rates') {
      return { status: 'not-set', message: 'Power supply parameters not set' }
    }
    return { status: 'unavailable', message: result.message }
  }
  return { status: 'ready', balance: result }
}
