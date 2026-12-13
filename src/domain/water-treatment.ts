import { convertValue, findUnit } from './quantity/definitions'
import { builtinQuantityLibrary } from './quantity/library'
import { potableWaterResourceId } from './supply-geometry'

/** Cubic metres, from the quantity library. A litre converts. A flow unit does not. */
export type WaterVolumeUnitId = 'unit:m3' | 'unit:L'

/** Volumetric flow, from the quantity library. A stock unit does not. */
export type WaterFlowUnitId = 'unit:m3-s' | 'unit:m3-h'

/** Duration units already in the quantity library. The caller names the window. */
export type WaterIntervalUnitId = 'unit:s' | 'unit:h' | 'unit:d'

export type WaterVolume = { unitId: WaterVolumeUnitId; value: number }
export type WaterFlow = { unitId: WaterFlowUnitId; value: number }
export type WaterInterval = { unitId: WaterIntervalUnitId; value: number }

/**
 * Explicit treatment inputs. An omitted field is absent.
 * Nothing here is filled from a building template or from a city draft.
 */
export type WaterTreatmentInput = {
  source?: WaterFlow
  treatmentCapacity?: WaterFlow
  interval?: WaterInterval
  /** Fraction of the source volume that does not become potable water. */
  treatmentLoss?: number
  /** Fraction of treated water that does not arrive through distribution. */
  distributionLoss?: number
  stock?: WaterVolume
  storageCapacity?: WaterVolume
  /** Facility demand for potable water over the same interval. Not a per-person figure. */
  consumption?: WaterFlow
}

export type WaterTreatmentField =
  | 'source'
  | 'treatmentCapacity'
  | 'interval'
  | 'treatmentLoss'
  | 'distributionLoss'
  | 'stock'
  | 'storageCapacity'
  | 'consumption'

export type WaterTreatmentReport =
  | {
      status: 'unavailable'
      missing: WaterTreatmentField[]
      invalid: WaterTreatmentField[]
    }
  | {
      status: 'ready'
      outputResourceId: typeof potableWaterResourceId
      interval: WaterInterval
      sourceCubicMetres: number
      processLossCubicMetres: number
      potentialCubicMetres: number
      treatmentCapacityCubicMetres: number
      outputCubicMetres: number
      unmetTreatmentCubicMetres: number
      distribution?: {
        lossFraction: number
        lossCubicMetres: number
        deliveredCubicMetres: number
      }
      stockCubicMetres?: number
      storageCapacityCubicMetres?: number
      storageExceeded?: boolean
      consumptionCubicMetres?: number
      unmetDemandCubicMetres?: number
    }

/**
 * Potable output from an entered source, an entered loss, and an entered capacity, over an entered interval.
 * Stock is reported and is not added to the output. A missing required input is unavailable, not zero.
 * This function does not read a city draft and does not call `calculateEnergyBalance`.
 */
export function calculateWaterTreatment(input: WaterTreatmentInput): WaterTreatmentReport {
  const missing: WaterTreatmentField[] = []
  const invalid: WaterTreatmentField[] = []

  const sourcePerSecond = readFlow(input.source, 'source', true, missing, invalid)
  const capacityPerSecond = readFlow(input.treatmentCapacity, 'treatmentCapacity', true, missing, invalid)
  const seconds = readInterval(input.interval, missing, invalid)
  const treatmentLoss = readFraction(input.treatmentLoss, 'treatmentLoss', true, missing, invalid)
  const distributionLoss = readFraction(input.distributionLoss, 'distributionLoss', false, missing, invalid)
  const stock = readVolume(input.stock, 'stock', invalid)
  const storageCapacity = readVolume(input.storageCapacity, 'storageCapacity', invalid)
  const consumptionPerSecond = readFlow(input.consumption, 'consumption', false, missing, invalid)

  if (
    missing.length > 0 ||
    invalid.length > 0 ||
    sourcePerSecond === undefined ||
    capacityPerSecond === undefined ||
    seconds === undefined ||
    treatmentLoss === undefined ||
    input.interval === undefined
  ) {
    return { status: 'unavailable', missing, invalid }
  }

  const sourceCubicMetres = sourcePerSecond * seconds
  const treatmentCapacityCubicMetres = capacityPerSecond * seconds
  const processLossCubicMetres = sourceCubicMetres * treatmentLoss
  const potentialCubicMetres = sourceCubicMetres - processLossCubicMetres
  const outputCubicMetres = Math.min(potentialCubicMetres, treatmentCapacityCubicMetres)
  const unmetTreatmentCubicMetres = potentialCubicMetres - outputCubicMetres

  const report: Extract<WaterTreatmentReport, { status: 'ready' }> = {
    status: 'ready',
    outputResourceId: potableWaterResourceId,
      interval: input.interval,
    sourceCubicMetres,
    processLossCubicMetres,
    potentialCubicMetres,
    treatmentCapacityCubicMetres,
    outputCubicMetres,
    unmetTreatmentCubicMetres,
  }

  if (distributionLoss !== undefined) {
    const lossCubicMetres = outputCubicMetres * distributionLoss
    report.distribution = {
      lossFraction: distributionLoss,
      lossCubicMetres,
      deliveredCubicMetres: outputCubicMetres - lossCubicMetres,
    }
  }
  if (stock !== undefined) {
    report.stockCubicMetres = stock
  }
  if (storageCapacity !== undefined) {
    report.storageCapacityCubicMetres = storageCapacity
  }
  if (stock !== undefined && storageCapacity !== undefined) {
    report.storageExceeded = stock > storageCapacity
  }
  if (consumptionPerSecond !== undefined) {
    const consumptionCubicMetres = consumptionPerSecond * seconds
    const delivered = report.distribution?.deliveredCubicMetres ?? outputCubicMetres
    report.consumptionCubicMetres = consumptionCubicMetres
    report.unmetDemandCubicMetres = Math.max(0, consumptionCubicMetres - delivered)
  }
  return report
}

function readFlow(
  value: WaterFlow | undefined,
  field: WaterTreatmentField,
  required: boolean,
  missing: WaterTreatmentField[],
  invalid: WaterTreatmentField[],
): number | undefined {
  if (value === undefined) {
    if (required) {
      missing.push(field)
    }
    return undefined
  }
  if (!Number.isFinite(value.value) || value.value < 0) {
    invalid.push(field)
    return undefined
  }
  const perSecond = convertTo(value.value, value.unitId, 'unit:m3-s')
  if (perSecond === undefined) {
    invalid.push(field)
    return undefined
  }
  return perSecond
}

function readVolume(value: WaterVolume | undefined, field: WaterTreatmentField, invalid: WaterTreatmentField[]): number | undefined {
  if (value === undefined) {
    return undefined
  }
  if (!Number.isFinite(value.value) || value.value < 0) {
    invalid.push(field)
    return undefined
  }
  const cubicMetres = convertTo(value.value, value.unitId, 'unit:m3')
  if (cubicMetres === undefined) {
    invalid.push(field)
    return undefined
  }
  return cubicMetres
}

function readInterval(value: WaterInterval | undefined, missing: WaterTreatmentField[], invalid: WaterTreatmentField[]): number | undefined {
  if (value === undefined) {
    missing.push('interval')
    return undefined
  }
  if (!Number.isFinite(value.value) || value.value <= 0) {
    invalid.push('interval')
    return undefined
  }
  const seconds = convertTo(value.value, value.unitId, 'unit:s')
  if (seconds === undefined || seconds <= 0) {
    invalid.push('interval')
    return undefined
  }
  return seconds
}

function readFraction(
  value: number | undefined,
  field: WaterTreatmentField,
  required: boolean,
  missing: WaterTreatmentField[],
  invalid: WaterTreatmentField[],
): number | undefined {
  if (value === undefined) {
    if (required) {
      missing.push(field)
    }
    return undefined
  }
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    invalid.push(field)
    return undefined
  }
  return value
}

function convertTo(value: number, fromId: string, toId: string): number | undefined {
  const from = findUnit(builtinQuantityLibrary, fromId)
  const to = findUnit(builtinQuantityLibrary, toId)
  if (!from || !to) {
    return undefined
  }
  const converted = convertValue(value, from, to)
  return converted.ok ? converted.value : undefined
}
