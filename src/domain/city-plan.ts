import type { CityObject, Reliability } from './types'

/** Closed set of zone and building functions. Commerce is not one of them. */
export const planFunctions = [
  'core',
  'residential',
  'research',
  'education',
  'healthcare',
  'culture',
  'food',
  'manufacturing',
  'energy',
  'water',
  'recycling',
  'transport',
  'ecology',
] as const

export type PlanFunction = (typeof planFunctions)[number]

export const planFunctionLabel: Record<PlanFunction, string> = {
  core: 'Central coordination',
  residential: 'Residential',
  research: 'Research',
  education: 'Education',
  healthcare: 'Healthcare',
  culture: 'Culture',
  food: 'Food production',
  manufacturing: 'Manufacturing',
  energy: 'Renewable energy',
  water: 'Water',
  recycling: 'Recycling',
  transport: 'Transport',
  ecology: 'Ecology and recreation',
}

export type PlanRing = {
  id: string
  name: string
  innerRadius: number
  outerRadius: number
  functionId: PlanFunction
}

export type PlanCell = {
  ringId: string
  sector: number
  functionId: PlanFunction
}

export type PlanReservation = {
  id: string
  ringId: string
  sector: number
  radius: number
  functionId: PlanFunction
  label: string
}

export type PlanRule = {
  id: string
  objectFunction: PlanFunction
  allowedZoneFunctions: PlanFunction[]
  severity: 'warning'
  reason: string
}

export type PlanProximityRule = {
  id: string
  objectFunction: PlanFunction
  nearFunction: PlanFunction
  maxMeters: number
  reason: string
}

export type CityPlan = {
  version: 1
  id: string
  name: string
  center: { x: number; z: number }
  sectorCount: number
  sectorOffsetRadians: number
  rings: PlanRing[]
  cells: PlanCell[]
  reservations: PlanReservation[]
  rules: PlanRule[]
  proximityRules: PlanProximityRule[]
  reliability: Reliability
}

export type PlanPoint = { x: number; z: number }

export type PlanLocation = {
  x: number
  z: number
  radius: number
  /** Radians from north toward east, in `[0, 2π)`. */
  angle: number
  sector: number
  ringId?: string
  outside: boolean
}

export type PlanningWarning = {
  objectId: string
  objectName: string
  objectFunction?: PlanFunction
  zoneFunction?: PlanFunction
  ruleId: string
  message: string
}

const TAU = Math.PI * 2
const referencePlanId = 'plan:fresco-reference'

/** Points used to describe one full circle. The polyline repeats the first point at the end. */
export const planCorridorSegments = 64

const reliabilityStatuses = new Set(['verified', 'engineering-fact', 'fresco-principle', 'hypothesis', 'demo'])

export function referenceCityPlan(): CityPlan {
  const rings: PlanRing[] = [
    { id: 'ring:core', name: 'Central dome', innerRadius: 0, outerRadius: 80, functionId: 'core' },
    { id: 'ring:transport', name: 'Access', innerRadius: 80, outerRadius: 140, functionId: 'transport' },
    { id: 'ring:research', name: 'Research', innerRadius: 140, outerRadius: 320, functionId: 'research' },
    { id: 'ring:culture', name: 'Culture', innerRadius: 320, outerRadius: 420, functionId: 'culture' },
    { id: 'ring:residential', name: 'Residential districts', innerRadius: 420, outerRadius: 620, functionId: 'residential' },
    { id: 'ring:towers', name: 'Residential towers', innerRadius: 620, outerRadius: 740, functionId: 'residential' },
    { id: 'ring:food', name: 'Agriculture', innerRadius: 740, outerRadius: 900, functionId: 'food' },
    { id: 'ring:water', name: 'Waterway', innerRadius: 900, outerRadius: 960, functionId: 'water' },
    { id: 'ring:outer', name: 'Ecology and renewable energy', innerRadius: 960, outerRadius: 1200, functionId: 'ecology' },
  ]
  return {
    version: 1,
    id: referencePlanId,
    name: 'Reference circular city',
    center: { x: 0, z: 0 },
    sectorCount: 8,
    sectorOffsetRadians: 0,
    rings,
    cells: [],
    reservations: Array.from({ length: 8 }, (_, sector) => ({
      id: `reservation:access:${sector}`,
      ringId: 'ring:transport',
      sector,
      radius: 110,
      functionId: 'transport' as const,
      label: `Access ${sector + 1}`,
    })),
    rules: [
      { id: 'rule:residential', objectFunction: 'residential', allowedZoneFunctions: ['residential'], severity: 'warning', reason: 'A home belongs in a residential belt.' },
      { id: 'rule:energy', objectFunction: 'energy', allowedZoneFunctions: ['energy', 'ecology'], severity: 'warning', reason: 'Generation belongs in an energy zone. The reference outer belt is ecology and also allows renewable energy.' },
      { id: 'rule:food', objectFunction: 'food', allowedZoneFunctions: ['food'], severity: 'warning', reason: 'Growing belongs in the agricultural belt.' },
      { id: 'rule:research', objectFunction: 'research', allowedZoneFunctions: ['research', 'core'], severity: 'warning', reason: 'Research belongs in the research rings or the core.' },
      { id: 'rule:education', objectFunction: 'education', allowedZoneFunctions: ['education', 'core', 'residential'], severity: 'warning', reason: 'Learning belongs in the core, a learning cell, or a residential district.' },
      { id: 'rule:healthcare', objectFunction: 'healthcare', allowedZoneFunctions: ['healthcare', 'core'], severity: 'warning', reason: 'Care belongs in the core or a care cell.' },
      { id: 'rule:culture', objectFunction: 'culture', allowedZoneFunctions: ['culture'], severity: 'warning', reason: 'A cultural building belongs on the cultural band.' },
      { id: 'rule:manufacturing', objectFunction: 'manufacturing', allowedZoneFunctions: ['manufacturing'], severity: 'warning', reason: 'The reference rings do not include a manufacturing cell, so this warns until one is assigned.' },
      { id: 'rule:water', objectFunction: 'water', allowedZoneFunctions: ['water'], severity: 'warning', reason: 'Water works belong on the waterway.' },
      { id: 'rule:recycling', objectFunction: 'recycling', allowedZoneFunctions: ['recycling', 'manufacturing'], severity: 'warning', reason: 'Recovery belongs in a recovery or manufacturing cell.' },
      { id: 'rule:ecology', objectFunction: 'ecology', allowedZoneFunctions: ['ecology'], severity: 'warning', reason: 'Open land stays on an ecology cell.' },
    ],
    proximityRules: [
      { id: 'proximity:healthcare', objectFunction: 'healthcare', nearFunction: 'residential', maxMeters: 400, reason: 'Care should stay within the stored distance of residential land.' },
      { id: 'proximity:education', objectFunction: 'education', nearFunction: 'residential', maxMeters: 400, reason: 'Learning should stay within the stored distance of residential land.' },
    ],
    reliability: {
      status: 'fresco-principle',
      note: 'The radii, eight sectors, and 400 m distance are NeoTerra defaults. They are not measurements from Jacque Fresco or The Venus Project.',
    },
  }
}

export const neoterraCityId = 'city:neoterra'

/** Reference rings, plus one manufacturing cell. The reference template has no manufacturing band. */
export function neoterraCityPlan(): CityPlan {
  const plan = setCellFunction(referenceCityPlan(), 'ring:research', 7, 'manufacturing')
  return {
    ...plan,
    id: 'plan:neoterra',
    name: 'NeoTerra demonstration',
    reliability: {
      status: 'demo',
      note: 'The reference radii are NeoTerra defaults. Sector 7 of the research ring is assigned to manufacturing so the workshop and the production facility sit on a manufacturing cell.',
    },
  }
}

export function validateCityPlan(value: unknown): string[] {
  if (!value || typeof value !== 'object') {
    return ['A city plan must be an object.']
  }
  const plan = value as CityPlan
  const issues: string[] = []
  if (plan.version !== 1) {
    issues.push('A city plan must use version 1.')
  }
  if (typeof plan.id !== 'string' || plan.id.length === 0) {
    issues.push('A city plan needs an id.')
  }
  if (typeof plan.name !== 'string') {
    issues.push('A city plan needs a name.')
  }
  if (!isPoint(plan.center)) {
    issues.push('A city plan center must be finite meters.')
  }
  if (!Number.isInteger(plan.sectorCount) || plan.sectorCount < 1) {
    issues.push('A city plan needs a sector count of at least 1.')
  }
  if (!isFiniteNumber(plan.sectorOffsetRadians)) {
    issues.push('A city plan sector offset must be a finite angle.')
  }
  if (!Array.isArray(plan.rings) || plan.rings.length === 0) {
    issues.push('A city plan needs at least one ring.')
  } else {
    const ids = new Set<string>()
    const ordered = [...plan.rings].sort((a, b) => a.innerRadius - b.innerRadius)
    ordered.forEach((ring, index) => {
      if (!ring || typeof ring.id !== 'string' || ids.has(ring.id)) {
        issues.push('Each ring needs its own id.')
      } else {
        ids.add(ring.id)
      }
      if (!isFiniteNumber(ring.innerRadius) || !isFiniteNumber(ring.outerRadius) || ring.innerRadius < 0 || ring.innerRadius >= ring.outerRadius) {
        issues.push(`Ring ${ring?.id ?? index} needs an inner radius below its outer radius.`)
      }
      if (!isPlanFunction(ring.functionId)) {
        issues.push(`Ring ${ring?.id ?? index} uses an unknown function.`)
      }
      const previous = ordered[index - 1]
      if (previous && previous.outerRadius > ring.innerRadius) {
        issues.push(`Ring ${ring.id} overlaps ${previous.id}.`)
      }
    })
  }
  const ringIds = new Set(Array.isArray(plan.rings) ? plan.rings.map((ring) => ring.id) : [])
  const sectorCount = Number.isInteger(plan.sectorCount) ? plan.sectorCount : 0
  if (!Array.isArray(plan.cells)) {
    issues.push('A city plan needs a cell list.')
  } else {
    for (const cell of plan.cells) {
      if (!ringIds.has(cell?.ringId) || !Number.isInteger(cell.sector) || cell.sector < 0 || cell.sector >= sectorCount || !isPlanFunction(cell.functionId)) {
        issues.push('A plan cell must name a ring, a sector, and a function.')
      }
    }
  }
  if (!Array.isArray(plan.reservations)) {
    issues.push('A city plan needs a reservation list.')
  } else {
    for (const reservation of plan.reservations) {
      if (!ringIds.has(reservation?.ringId) || !Number.isInteger(reservation.sector) || reservation.sector < 0 || reservation.sector >= sectorCount || !isFiniteNumber(reservation.radius) || reservation.radius < 0 || !isPlanFunction(reservation.functionId) || typeof reservation.id !== 'string' || typeof reservation.label !== 'string') {
        issues.push('A plan reservation must name a ring, a sector, a radius, and a function.')
      }
    }
  }
  if (!Array.isArray(plan.rules)) {
    issues.push('A city plan needs a rule list.')
  } else {
    for (const rule of plan.rules) {
      if (!isPlanFunction(rule?.objectFunction) || rule.severity !== 'warning' || typeof rule.reason !== 'string' || !Array.isArray(rule.allowedZoneFunctions) || rule.allowedZoneFunctions.length === 0 || rule.allowedZoneFunctions.some((item) => !isPlanFunction(item))) {
        issues.push('A plan rule must warn, name a function, and list allowed zones.')
      }
    }
  }
  if (!Array.isArray(plan.proximityRules)) {
    issues.push('A city plan needs a proximity rule list.')
  } else {
    for (const rule of plan.proximityRules) {
      if (!isPlanFunction(rule?.objectFunction) || !isPlanFunction(rule.nearFunction) || !isFiniteNumber(rule.maxMeters) || rule.maxMeters < 0 || typeof rule.reason !== 'string' || typeof rule.id !== 'string') {
        issues.push('A proximity rule needs two functions and a distance in meters.')
      }
    }
  }
  if (!plan.reliability || typeof plan.reliability !== 'object' || !reliabilityStatuses.has(plan.reliability.status)) {
    issues.push('A city plan needs a known reliability status.')
  }
  return issues
}

export function isCityPlan(value: unknown): value is CityPlan {
  return validateCityPlan(value).length === 0
}

export function locatePlanPoint(plan: CityPlan, x: number, z: number): PlanLocation {
  const dx = x - plan.center.x
  const dz = z - plan.center.z
  const radius = Math.hypot(dx, dz)
  const angle = wrapAngle(Math.atan2(dx, dz))
  const sector = sectorIndex(plan, angle)
  const ring = plan.rings.find((item) => radius >= item.innerRadius && radius < item.outerRadius)
  return { x, z, radius, angle, sector, ...(ring ? { ringId: ring.id } : {}), outside: !ring }
}

export function cellFunction(plan: CityPlan, location: PlanLocation): PlanFunction | undefined {
  if (!location.ringId) {
    return undefined
  }
  const override = plan.cells.find((cell) => cell.ringId === location.ringId && cell.sector === location.sector)
  if (override) {
    return override.functionId
  }
  return plan.rings.find((ring) => ring.id === location.ringId)?.functionId
}

export function ringCorridor(plan: CityPlan, ringId: string, radius: number): PlanPoint[] {
  const ring = plan.rings.find((item) => item.id === ringId)
  if (!ring) {
    return []
  }
  const points: PlanPoint[] = []
  for (let step = 0; step < planCorridorSegments; step += 1) {
    const angle = plan.sectorOffsetRadians + (TAU * step) / planCorridorSegments
    points.push(pointOnRay(plan, radius, angle))
  }
  const first = points[0]
  if (first) {
    points.push({ ...first })
  }
  return points
}

export function sectorRay(plan: CityPlan, sector: number, innerRadius: number, outerRadius: number): PlanPoint[] {
  const sweep = TAU / plan.sectorCount
  const angle = plan.sectorOffsetRadians + sector * sweep
  return [pointOnRay(plan, innerRadius, angle), pointOnRay(plan, outerRadius, angle)]
}

export function cellOutline(plan: CityPlan, ringId: string, sector: number): PlanPoint[] {
  const ring = plan.rings.find((item) => item.id === ringId)
  if (!ring || sector < 0 || sector >= plan.sectorCount) {
    return []
  }
  const sweep = TAU / plan.sectorCount
  const start = plan.sectorOffsetRadians + sector * sweep
  const steps = Math.max(4, Math.round(planCorridorSegments / plan.sectorCount))
  const outer: PlanPoint[] = []
  const inner: PlanPoint[] = []
  for (let step = 0; step <= steps; step += 1) {
    const angle = start + (sweep * step) / steps
    outer.push(pointOnRay(plan, ring.outerRadius, angle))
    inner.push(pointOnRay(plan, ring.innerRadius, angle))
  }
  return [...outer, ...inner.reverse()]
}

export function setCellFunction(plan: CityPlan, ringId: string, sector: number, functionId: PlanFunction): CityPlan {
  const ring = plan.rings.find((item) => item.id === ringId)
  if (!ring || !Number.isInteger(sector) || sector < 0 || sector >= plan.sectorCount) {
    return plan
  }
  const cells = plan.cells.filter((cell) => cell.ringId !== ringId || cell.sector !== sector)
  if (functionId !== ring.functionId) {
    cells.push({ ringId, sector, functionId })
  }
  return { ...plan, cells }
}

export type PlanDrawOptions = {
  rings: boolean
  sectors: boolean
  zones: boolean
  labels: boolean
}

export type PlanCellDraw = {
  ringId: string
  ringName: string
  sector: number
  functionId: PlanFunction
  outline: PlanPoint[]
  label: PlanPoint
}

export type PlanDraw = {
  center: PlanPoint
  ringLines: { id: string; points: PlanPoint[] }[]
  rays: { sector: number; points: PlanPoint[] }[]
  cells: PlanCellDraw[]
  labels: { text: string; point: PlanPoint }[]
}

export function planOverlay(plan: CityPlan, options: PlanDrawOptions): PlanDraw {
  const outerRadius = Math.max(...plan.rings.map((ring) => ring.outerRadius))
  const innerRadius = Math.min(...plan.rings.map((ring) => ring.innerRadius))
  const ringLines = options.rings
    ? plan.rings.flatMap((ring) => {
        const lines = [{ id: `${ring.id}:outer`, points: ringCorridor(plan, ring.id, ring.outerRadius) }]
        if (ring.innerRadius > 0 && ring.innerRadius === innerRadius) {
          lines.unshift({ id: `${ring.id}:inner`, points: ringCorridor(plan, ring.id, ring.innerRadius) })
        }
        return lines
      })
    : []
  const rays = options.sectors
    ? Array.from({ length: plan.sectorCount }, (_, sector) => ({
        sector,
        points: sectorRay(plan, sector, innerRadius, outerRadius),
      }))
    : []
  const cells = options.zones || options.labels
    ? plan.rings.flatMap((ring) => Array.from({ length: plan.sectorCount }, (_, sector) => {
        const midRadius = (ring.innerRadius + ring.outerRadius) / 2
        const sweep = TAU / plan.sectorCount
        const angle = plan.sectorOffsetRadians + (sector + 0.5) * sweep
        const label = pointOnRay(plan, midRadius, angle)
        const location = locatePlanPoint(plan, label.x, label.z)
        return {
          ringId: ring.id,
          ringName: ring.name,
          sector,
          functionId: cellFunction(plan, location) ?? ring.functionId,
          outline: cellOutline(plan, ring.id, sector),
          label,
        }
      }))
    : []
  const labels = options.labels
    ? [
        ...cells.filter((cell) => cell.sector === 0).map((cell) => ({ text: cell.ringName, point: cell.label })),
        ...Array.from({ length: plan.sectorCount }, (_, sector) => ({
          text: `S${sector}`,
          point: pointOnRay(plan, outerRadius + Math.max(12, outerRadius * 0.03), plan.sectorOffsetRadians + (sector + 0.5) * (TAU / plan.sectorCount)),
        })),
      ]
    : []
  return {
    center: { x: plan.center.x, z: plan.center.z },
    ringLines,
    rays,
    cells: options.zones ? cells : [],
    labels,
  }
}

export function planObjectReport(plan: CityPlan | undefined, object: Pick<CityObject, 'id' | 'name' | 'facilityType' | 'categoryId' | 'placement'>): {
  objectFunction?: PlanFunction
  ringId?: string
  ringName?: string
  sector?: number
  zoneFunction?: PlanFunction
  outside: boolean
  warnings: PlanningWarning[]
} {
  const objectFunction = objectPlanFunction(object)
  if (!plan) {
    return { ...(objectFunction ? { objectFunction } : {}), outside: false, warnings: [] }
  }
  const location = locatePlanPoint(plan, object.placement.position.x, object.placement.position.z)
  const ring = plan.rings.find((item) => item.id === location.ringId)
  const zoneFunction = cellFunction(plan, location)
  return {
    ...(objectFunction ? { objectFunction } : {}),
    ...(location.ringId ? { ringId: location.ringId } : {}),
    ...(ring ? { ringName: ring.name } : {}),
    sector: location.sector,
    ...(zoneFunction ? { zoneFunction } : {}),
    outside: location.outside,
    warnings: planningWarnings(plan, [object]).filter((warning) => warning.objectId === object.id),
  }
}

export function objectPlanFunction(object: { facilityType?: string; categoryId: string }): PlanFunction | undefined {
  if (object.facilityType === 'habitat' || (!object.facilityType && object.categoryId === 'category:habitat')) {
    return 'residential'
  }
  if (object.facilityType === 'energy-source' || (!object.facilityType && object.categoryId === 'category:energy')) {
    return 'energy'
  }
  if (object.facilityType === 'workshop' || object.facilityType === 'production-facility' || (!object.facilityType && object.categoryId === 'category:production')) {
    return 'manufacturing'
  }
  if (object.facilityType === 'healthcare' || (!object.facilityType && object.categoryId === 'category:healthcare')) {
    return 'healthcare'
  }
  if (object.facilityType === 'education' || (!object.facilityType && object.categoryId === 'category:education')) {
    return 'education'
  }
  if (object.facilityType === 'controlled-environment-agriculture' || (!object.facilityType && object.categoryId === 'category:agriculture')) {
    return 'food'
  }
  if (
    object.facilityType === 'water-treatment'
    || object.facilityType === 'water-source'
    || object.facilityType === 'reservoir'
    || object.facilityType === 'water-distribution'
    || object.facilityType === 'surface-water-consumer'
    || (!object.facilityType && object.categoryId === 'category:water')
  ) {
    return 'water'
  }
  if (object.facilityType && isPlanFunction(object.facilityType)) {
    return object.facilityType
  }
  return undefined
}

export function planningWarnings(plan: CityPlan | undefined, objects: readonly Pick<CityObject, 'id' | 'name' | 'facilityType' | 'categoryId' | 'placement'>[]): PlanningWarning[] {
  if (!plan) {
    return []
  }
  const warnings: PlanningWarning[] = []
  for (const object of objects) {
    const location = locatePlanPoint(plan, object.placement.position.x, object.placement.position.z)
    const objectFunction = objectPlanFunction(object)
    const zoneFunction = cellFunction(plan, location)
    if (location.outside) {
      warnings.push({
        objectId: object.id,
        objectName: object.name,
        ...(objectFunction ? { objectFunction } : {}),
        ruleId: 'outside-plan',
        message: `${object.name} is outside the masterplan. Its center is ${meters(location.radius)} m from the plan center.`,
      })
    }
    const rule = objectFunction ? plan.rules.find((item) => item.objectFunction === objectFunction) : undefined
    if (rule && zoneFunction && !rule.allowedZoneFunctions.includes(zoneFunction)) {
      warnings.push({
        objectId: object.id,
        objectName: object.name,
        objectFunction,
        zoneFunction,
        ruleId: rule.id,
        message: `${object.name} (${objectFunction}) is in a ${zoneFunction} zone. ${rule.reason}`,
      })
    }
    const proximity = objectFunction ? plan.proximityRules.find((item) => item.objectFunction === objectFunction) : undefined
    if (proximity) {
      const distance = nearestFunctionDistance(plan, object.placement.position.x, object.placement.position.z, proximity.nearFunction)
      if (distance === undefined) {
        warnings.push({
          objectId: object.id,
          objectName: object.name,
          objectFunction,
          ...(zoneFunction ? { zoneFunction } : {}),
          ruleId: proximity.id,
          message: `${object.name} (${objectFunction}) has no ${proximity.nearFunction} cell within reach. The plan has no ${proximity.nearFunction} land. ${proximity.reason}`,
        })
      } else if (distance > proximity.maxMeters) {
        warnings.push({
          objectId: object.id,
          objectName: object.name,
          objectFunction,
          ...(zoneFunction ? { zoneFunction } : {}),
          ruleId: proximity.id,
          message: `${object.name} (${objectFunction}) is ${meters(distance)} m from the nearest ${proximity.nearFunction} cell. The stored limit is ${meters(proximity.maxMeters)} m. ${proximity.reason}`,
        })
      }
    }
  }
  return warnings
}

function nearestFunctionDistance(plan: CityPlan, x: number, z: number, nearFunction: PlanFunction): number | undefined {
  let best: number | undefined
  for (const ring of plan.rings) {
    for (let sector = 0; sector < plan.sectorCount; sector += 1) {
      const override = plan.cells.find((cell) => cell.ringId === ring.id && cell.sector === sector)
      const functionId = override?.functionId ?? ring.functionId
      if (functionId !== nearFunction) {
        continue
      }
      const distance = distanceToSector(plan, x, z, ring, sector)
      best = best === undefined ? distance : Math.min(best, distance)
    }
  }
  return best
}

function distanceToSector(plan: CityPlan, x: number, z: number, ring: PlanRing, sector: number): number {
  const dx = x - plan.center.x
  const dz = z - plan.center.z
  const radius = Math.hypot(dx, dz)
  const angle = wrapAngle(Math.atan2(dx, dz))
  if (sectorIndex(plan, angle) === sector && radius >= ring.innerRadius && radius <= ring.outerRadius) {
    return 0
  }
  const sweep = TAU / plan.sectorCount
  const start = plan.sectorOffsetRadians + sector * sweep
  const end = start + sweep
  let best = Math.min(
    distanceToRadialSegment(dx, dz, start, ring.innerRadius, ring.outerRadius),
    distanceToRadialSegment(dx, dz, end, ring.innerRadius, ring.outerRadius),
  )
  if (sectorIndex(plan, angle) === sector) {
    const clamped = Math.min(ring.outerRadius, Math.max(ring.innerRadius, radius))
    best = Math.min(best, Math.abs(radius - clamped))
  }
  return best
}

function distanceToRadialSegment(dx: number, dz: number, angle: number, innerRadius: number, outerRadius: number): number {
  const dirX = Math.sin(angle)
  const dirZ = Math.cos(angle)
  const projection = dx * dirX + dz * dirZ
  const clamped = Math.min(outerRadius, Math.max(innerRadius, projection))
  return Math.hypot(dx - dirX * clamped, dz - dirZ * clamped)
}

function sectorIndex(plan: CityPlan, absoluteAngle: number): number {
  const shifted = wrapAngle(absoluteAngle - plan.sectorOffsetRadians)
  const sweep = TAU / plan.sectorCount
  const sector = Math.ceil(shifted / sweep - 1e-8) - 1
  if (sector < 0) {
    return 0
  }
  if (sector >= plan.sectorCount) {
    return plan.sectorCount - 1
  }
  return sector
}

function pointOnRay(plan: CityPlan, radius: number, angle: number): PlanPoint {
  return {
    x: plan.center.x + radius * Math.sin(angle),
    z: plan.center.z + radius * Math.cos(angle),
  }
}

function wrapAngle(radians: number): number {
  const turns = radians / TAU
  return (turns - Math.floor(turns)) * TAU
}

function meters(value: number): string {
  return String(Math.round(value * 10) / 10)
}

function isPlanFunction(value: unknown): value is PlanFunction {
  return typeof value === 'string' && planFunctions.includes(value as PlanFunction)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPoint(value: unknown): value is { x: number; z: number } {
  if (!value || typeof value !== 'object') {
    return false
  }
  const point = value as { x?: unknown; z?: unknown }
  return isFiniteNumber(point.x) && isFiniteNumber(point.z)
}
