import { catalogFailure, type CatalogMessageCode } from './catalog-message'

export const resourceCatalogVersion = 1 as const

export type CatalogCardKind = 'resource' | 'source' | 'consumer'

export type CardStatus = 'draft' | 'verified' | 'archived'

export type Scarcity =
  | 'surplus'
  | 'sufficient'
  | 'limited-access'
  | 'scarce'
  | 'critically-scarce'
  | 'unknown'

export type Priority = 'P1' | 'P2' | 'P3' | 'P4'

export const resourceClasses = ['stock', 'material', 'product', 'infrastructure', 'capacity', 'ecosystem', 'information'] as const

export type ResourceClass = (typeof resourceClasses)[number]

export const civilizationModels = ['present', 'future', 'both'] as const

export type CivilizationModel = (typeof civilizationModels)[number]

export const scienceVerifications = ['unverified', 'partially-verified', 'verified'] as const

export type ScienceVerification = (typeof scienceVerifications)[number]

export const completenessLevels = ['identity', 'described', 'linked', 'measured'] as const

export type CatalogCompleteness = (typeof completenessLevels)[number]

export const quantityKinds = [
  'mass',
  'volume',
  'density',
  'power',
  'energy',
  'productionRate',
  'consumptionRate',
  'reserve',
  'area',
  'count',
  'efficiency',
] as const

export type QuantityKind = (typeof quantityKinds)[number]

export const characteristicAspects = ['property', 'quality', 'requirement', 'metric', 'operation'] as const

export type CharacteristicAspect = (typeof characteristicAspects)[number]

export type EvidenceStudyType =
  | 'paper'
  | 'government-statistics'
  | 'study'
  | 'technical-documentation'
  | 'other'

export type EvidenceVerification = 'unreviewed' | 'preliminary' | 'verified'

export type Evidence = {
  id: string
  title: string
  author: string
  year: number | null
  url: string | null
  studyType: EvidenceStudyType
  supports: string
  verification: EvidenceVerification
}

export const valueOrigins = ['measured', 'experimental', 'calculated', 'model', 'regulatory', 'design'] as const

export type ValueOrigin = (typeof valueOrigins)[number]

export type ConditionReading = {
  value: number
  unitId: string
}

export type MeasuredQuantity = {
  id: string
  name: string
  value: number | null
  unit: string
  quantityKind?: QuantityKind
  propertyId?: string
  unitId?: string
  valueOrigin?: ValueOrigin
  method?: string
  uncertainty?: number
  lower?: number
  upper?: number
  textValue?: string
  conditionTemperature?: ConditionReading
  conditionPressure?: ConditionReading
  measuredAt?: string
  periodStart?: string
  periodEnd?: string
  conditions?: string
  evidenceId?: string
  aspect?: CharacteristicAspect
}

export type RegionalAvailability = {
  id: string
  availability?: MeasuredQuantity
  supplyDeficit?: MeasuredQuantity
}

export type ResourceAccounts = {
  physicalAbundance?: MeasuredQuantity
  totalReserves?: MeasuredQuantity
  recoverableReserves?: MeasuredQuantity
  regional: RegionalAvailability[]
  supplyDeficit?: MeasuredQuantity
}

export type SourceProfile = {
  productionVolume?: MeasuredQuantity
  outputPerTime?: MeasuredQuantity
  maxCapacity?: MeasuredQuantity
  energyCost?: MeasuredQuantity
  efficiency?: MeasuredQuantity
  footprint?: MeasuredQuantity
  operations?: string
  continuous?: boolean
  naturalConditions?: string
}

export type ConsumerProfile = {
  quantityUsed?: MeasuredQuantity
  timeUnit?: string
  peakLoad?: MeasuredQuantity
  averageLoad?: MeasuredQuantity
  served?: number | null
  operations?: string
  wasteProcessing?: string
  byproducts?: string
}

export type CatalogImage = {
  kind: 'icon' | 'photo' | 'diagram'
  url: string
}

export type CatalogCard = {
  id: string
  kind: CatalogCardKind
  name: string
  nameRu?: string
  category: string
  subcategory?: string
  summary: string
  resourceClass?: ResourceClass
  civilization?: CivilizationModel
  applications?: string[]
  verification?: ScienceVerification
  image?: CatalogImage
  status: CardStatus
  scarcity: Scarcity
  priority: Priority
  createdAt: string
  updatedAt: string
  quantities: MeasuredQuantity[]
  evidence: Evidence[]
  accounts?: ResourceAccounts
  sourceProfile?: SourceProfile
  consumerProfile?: ConsumerProfile
}

export type CatalogLink =
  | { id: string; role: 'produces'; sourceId: string; resourceId: string }
  | { id: string; role: 'uses'; consumerId: string; resourceId: string }
  | { id: string; role: 'related'; fromId: string; toId: string }
  | { id: string; role: 'depends-on'; fromId: string; toId: string }

export type CatalogCardPatch = {
  id: string
  name?: string
  nameRu?: string
  category?: string
  subcategory?: string
  summary?: string
  resourceClass?: ResourceClass
  civilization?: CivilizationModel
  applications?: string[]
  verification?: ScienceVerification
  status?: CardStatus
  scarcity?: Scarcity
  priority?: Priority
  quantities?: MeasuredQuantity[]
  evidence?: Evidence[]
}

export type ResourceCatalog = {
  version: typeof resourceCatalogVersion
  cards: CatalogCard[]
  links: CatalogLink[]
  overrides?: CatalogCardPatch[]
}

export type CatalogParseContext = {
  resourceIds?: ReadonlySet<string>
}

export type CatalogRead = { ok: true; catalog: ResourceCatalog } | { ok: false; message: CatalogMessageCode }

export const catalogListPath = '/catalog'

export function emptyResourceCatalog(): ResourceCatalog {
  return { version: resourceCatalogVersion, cards: [], links: [] }
}

export function createCatalogCard(input: {
  id: string
  kind: CatalogCardKind
  name: string
  createdAt: string
  category?: string
  summary?: string
  scarcity: Scarcity
  priority: Priority
}): CatalogCard {
  return {
    id: input.id,
    kind: input.kind,
    name: input.name,
    category: input.category ?? '',
    summary: input.summary ?? '',
    status: 'draft',
    scarcity: input.scarcity,
    priority: input.priority,
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
    quantities: [],
    evidence: [],
  }
}

export function deleteCatalogCard(catalog: ResourceCatalog, cardId: string): { ok: true; catalog: ResourceCatalog } | { ok: false; message: CatalogMessageCode } {
  if (!catalog.cards.some((card) => card.id === cardId)) {
    return catalogFailure('catalog.missing-card')
  }
  return {
    ok: true,
    catalog: {
      version: catalog.version,
      cards: catalog.cards.filter((card) => card.id !== cardId),
      links: catalog.links.filter((link) => !linkCitesCard(link, cardId)),
    },
  }
}

export function deletionChoice(
  choice: 'delete' | 'cancel',
  catalog: ResourceCatalog,
  cardId: string,
): { ok: true; cancelled: boolean; catalog: ResourceCatalog } | { ok: false; message: CatalogMessageCode } {
  if (choice === 'cancel') {
    return { ok: true, cancelled: true, catalog }
  }
  const removed = deleteCatalogCard(catalog, cardId)
  if (!removed.ok) {
    return removed
  }
  return { ok: true, cancelled: false, catalog: removed.catalog }
}

function linkCitesCard(link: CatalogLink, cardId: string): boolean {
  switch (link.role) {
    case 'produces':
      return link.sourceId === cardId || link.resourceId === cardId
    case 'uses':
      return link.consumerId === cardId || link.resourceId === cardId
    case 'related':
    case 'depends-on':
      return link.fromId === cardId || link.toId === cardId
  }
}

const patchFields = ['name', 'nameRu', 'category', 'subcategory', 'summary', 'resourceClass', 'civilization', 'applications', 'verification', 'status', 'scarcity', 'priority', 'quantities', 'evidence'] as const

export function applyCardPatch(base: CatalogCard, patch: CatalogCardPatch): CatalogCard {
  const next: CatalogCard = {
    ...base,
    quantities: base.quantities.map((item) => ({ ...item })),
    evidence: base.evidence.map((item) => ({ ...item })),
    applications: base.applications ? [...base.applications] : undefined,
  }
  const source = patch as Record<string, unknown>
  for (const key of patchFields) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) {
      continue
    }
    if (key === 'applications') {
      next.applications = [...(patch.applications ?? [])]
    } else if (key === 'quantities') {
      next.quantities = (patch.quantities ?? []).map((item) => ({ ...item }))
    } else if (key === 'evidence') {
      next.evidence = (patch.evidence ?? []).map((item) => ({ ...item }))
    } else {
      Object.assign(next, { [key]: source[key] })
    }
  }
  return next
}

export function catalogCompleteness(card: CatalogCard, links: readonly CatalogLink[] = []): CatalogCompleteness {
  const described = card.summary.trim() !== ''
    && (card.nameRu?.trim() ?? '') !== ''
    && card.resourceClass !== undefined
    && card.civilization !== undefined
    && (card.applications?.length ?? 0) > 0
  const linked = links.some((link) => (
    (link.role === 'related' || link.role === 'depends-on') && (link.fromId === card.id || link.toId === card.id)
  ))
  const measured = card.quantities.some((quantity) => quantity.value !== null || (quantity.textValue?.trim() ?? '') !== '')
  if (measured) {
    return 'measured'
  }
  if (described && linked) {
    return 'linked'
  }
  if (described) {
    return 'described'
  }
  return 'identity'
}

export function parseResourceCatalog(value: unknown, context: CatalogParseContext = {}): CatalogRead {
  if (!isRecord(value)) {
    return catalogFailure('catalog.not-object')
  }
  if (value.version !== resourceCatalogVersion) {
    return catalogFailure('catalog.version')
  }
  if (!Array.isArray(value.cards) || !Array.isArray(value.links)) {
    return catalogFailure('catalog.missing-lists')
  }
  const cards: CatalogCard[] = []
  const seenCards = new Set<string>()
  for (const entry of value.cards) {
    const card = parseCard(entry)
    if (!card.ok) {
      return card
    }
    if (seenCards.has(card.card.id)) {
      return catalogFailure('catalog.repeat-card')
    }
    seenCards.add(card.card.id)
    cards.push(card.card)
  }
  const overrides = parseOverrides(value.overrides)
  if (!overrides.ok) {
    return overrides
  }
  const links: CatalogLink[] = []
  const seenLinks = new Set<string>()
  for (const entry of value.links) {
    const link = parseLink(entry, cards, context.resourceIds)
    if (!link.ok) {
      return link
    }
    if (seenLinks.has(link.link.id)) {
      return catalogFailure('catalog.repeat-link')
    }
    seenLinks.add(link.link.id)
    links.push(link.link)
  }
  const catalog: ResourceCatalog = { version: resourceCatalogVersion, cards, links }
  if (overrides.overrides.length > 0) {
    catalog.overrides = overrides.overrides
  }
  return { ok: true, catalog }
}

function parseCard(value: unknown): { ok: true; card: CatalogCard } | { ok: false; message: CatalogMessageCode } {
  if (!isRecord(value)) {
    return catalogFailure('card.not-object')
  }
  const id = readId(value.id)
  const name = readText(value.name)
  const category = readText(value.category)
  const summary = readText(value.summary)
  const createdAt = readId(value.createdAt)
  const updatedAt = readId(value.updatedAt)
  if (!id || name === undefined || category === undefined || summary === undefined || !createdAt || !updatedAt) {
    return catalogFailure('card.missing-text')
  }
  if (!isCardKind(value.kind) || !isCardStatus(value.status) || !isScarcity(value.scarcity) || !isPriority(value.priority)) {
    return catalogFailure('card.unsupported-status')
  }
  const evidence = parseEvidenceList(value.evidence)
  if (!evidence.ok) {
    return evidence
  }
  const quantities = parseQuantityList(value.quantities, evidence.ids)
  if (!quantities.ok) {
    return quantities
  }
  const accounts = parseAccounts(value.accounts, evidence.ids)
  if (!accounts.ok) {
    return accounts
  }
  const sourceProfile = parseSourceProfile(value.sourceProfile, evidence.ids)
  if (!sourceProfile.ok) {
    return sourceProfile
  }
  const consumerProfile = parseConsumerProfile(value.consumerProfile, evidence.ids)
  if (!consumerProfile.ok) {
    return consumerProfile
  }
  if (sourceProfile.profile && value.kind !== 'source') {
    return catalogFailure('card.source-profile')
  }
  if (consumerProfile.profile && value.kind !== 'consumer') {
    return catalogFailure('card.consumer-profile')
  }
  const image = parseImage(value.image)
  if (!image.ok) {
    return image
  }
  const subcategory = readOptionalString(value, 'subcategory')
  const nameRu = readOptionalString(value, 'nameRu')
  const legacyPlace = [readOptionalString(value, 'cityId'), readOptionalString(value, 'regionId'), readOptionalString(value, 'regionLabel')]
  if (!subcategory.ok || !nameRu.ok || legacyPlace.some((field) => !field.ok)) {
    return catalogFailure('card.bad-text')
  }
  const applications = readStringList(value.applications)
  if (!applications.ok) {
    return catalogFailure('card.bad-text')
  }
  if ((value.resourceClass !== undefined && !isResourceClass(value.resourceClass))
    || (value.civilization !== undefined && !isCivilization(value.civilization))
    || (value.verification !== undefined && !isScienceVerification(value.verification))) {
    return catalogFailure('card.bad-classification')
  }
  const card: CatalogCard = {
    id,
    kind: value.kind,
    name,
    category,
    summary,
    status: value.status,
    scarcity: value.scarcity,
    priority: value.priority,
    createdAt,
    updatedAt,
    quantities: quantities.quantities,
    evidence: evidence.evidence,
  }
  assignOptional(card, {
    nameRu: nameRu.value,
    subcategory: subcategory.value,
    resourceClass: isResourceClass(value.resourceClass) ? value.resourceClass : undefined,
    civilization: isCivilization(value.civilization) ? value.civilization : undefined,
    applications: applications.values,
    verification: isScienceVerification(value.verification) ? value.verification : undefined,
    image: image.image,
    accounts: accounts.accounts,
    sourceProfile: sourceProfile.profile,
    consumerProfile: consumerProfile.profile,
  })
  return { ok: true, card }
}

function parseOverrides(value: unknown): { ok: true; overrides: CatalogCardPatch[] } | { ok: false; message: CatalogMessageCode } {
  if (value === undefined) {
    return { ok: true, overrides: [] }
  }
  if (!Array.isArray(value)) {
    return catalogFailure('catalog.bad-override')
  }
  const overrides: CatalogCardPatch[] = []
  const seen = new Set<string>()
  for (const entry of value) {
    const patch = parseOverride(entry)
    if (!patch.ok) {
      return patch
    }
    if (seen.has(patch.patch.id)) {
      return catalogFailure('catalog.repeat-card')
    }
    seen.add(patch.patch.id)
    overrides.push(patch.patch)
  }
  return { ok: true, overrides }
}

function parseOverride(value: unknown): { ok: true; patch: CatalogCardPatch } | { ok: false; message: CatalogMessageCode } {
  if (!isRecord(value)) {
    return catalogFailure('catalog.bad-override')
  }
  const id = readId(value.id)
  if (!id) {
    return catalogFailure('catalog.bad-override')
  }
  const patch: CatalogCardPatch = { id }
  const textKeys = ['name', 'nameRu', 'category', 'subcategory', 'summary'] as const
  for (const key of textKeys) {
    if (!(key in value)) {
      continue
    }
    if (typeof value[key] !== 'string') {
      return catalogFailure('catalog.bad-override')
    }
    patch[key] = value[key]
  }
  if ('resourceClass' in value) {
    if (!isResourceClass(value.resourceClass)) {
      return catalogFailure('catalog.bad-override')
    }
    patch.resourceClass = value.resourceClass
  }
  if ('civilization' in value) {
    if (!isCivilization(value.civilization)) {
      return catalogFailure('catalog.bad-override')
    }
    patch.civilization = value.civilization
  }
  if ('verification' in value) {
    if (!isScienceVerification(value.verification)) {
      return catalogFailure('catalog.bad-override')
    }
    patch.verification = value.verification
  }
  if ('status' in value) {
    if (!isCardStatus(value.status)) {
      return catalogFailure('catalog.bad-override')
    }
    patch.status = value.status
  }
  if ('scarcity' in value) {
    if (!isScarcity(value.scarcity)) {
      return catalogFailure('catalog.bad-override')
    }
    patch.scarcity = value.scarcity
  }
  if ('priority' in value) {
    if (!isPriority(value.priority)) {
      return catalogFailure('catalog.bad-override')
    }
    patch.priority = value.priority
  }
  if ('applications' in value) {
    const applications = readStringList(value.applications)
    if (!applications.ok || !applications.values) {
      return catalogFailure('catalog.bad-override')
    }
    patch.applications = applications.values
  }
  const evidence = 'evidence' in value ? parseEvidenceList(value.evidence) : { ok: true as const, evidence: undefined, ids: new Set<string>() }
  if (!evidence.ok) {
    return catalogFailure('catalog.bad-override')
  }
  if (evidence.evidence) {
    patch.evidence = evidence.evidence
  }
  if ('quantities' in value) {
    const quantities = parseQuantityList(value.quantities, evidence.ids)
    if (!quantities.ok) {
      return catalogFailure('catalog.bad-override')
    }
    patch.quantities = quantities.quantities
  }
  return { ok: true, patch }
}

function parseLink(value: unknown, cards: CatalogCard[], knownResourceIds?: ReadonlySet<string>): { ok: true; link: CatalogLink } | { ok: false; message: CatalogMessageCode } {
  if (!isRecord(value) || (value.role !== 'produces' && value.role !== 'uses' && value.role !== 'related' && value.role !== 'depends-on')) {
    return catalogFailure('link.role')
  }
  const id = readId(value.id)
  if (!id) {
    return catalogFailure('link.missing-id')
  }
  if (value.role === 'related' || value.role === 'depends-on') {
    const fromId = readId(value.fromId)
    const toId = readId(value.toId)
    if (!fromId || !toId) {
      return catalogFailure('link.missing-id')
    }
    if (!isKnownResource(cards, fromId, knownResourceIds) || !isKnownResource(cards, toId, knownResourceIds)) {
      return catalogFailure('link.missing-peer')
    }
    return { ok: true, link: { id, role: value.role, fromId, toId } }
  }
  const resourceId = readId(value.resourceId)
  if (!resourceId) {
    return catalogFailure('link.missing-id')
  }
  const resource = cards.find((card) => card.id === resourceId)
  const knownResource = knownResourceIds?.has(resourceId) === true
  if ((!resource || resource.kind !== 'resource') && !knownResource) {
    return catalogFailure('link.missing-resource')
  }
  if (value.role === 'produces') {
    const sourceId = readId(value.sourceId)
    const source = sourceId ? cards.find((card) => card.id === sourceId) : undefined
    if (!sourceId || !source || source.kind !== 'source') {
      return catalogFailure('link.missing-source')
    }
    return { ok: true, link: { id, role: 'produces', sourceId, resourceId } }
  }
  const consumerId = readId(value.consumerId)
  const consumer = consumerId ? cards.find((card) => card.id === consumerId) : undefined
  if (!consumerId || !consumer || consumer.kind !== 'consumer') {
    return catalogFailure('link.missing-consumer')
  }
  return { ok: true, link: { id, role: 'uses', consumerId, resourceId } }
}

function parseEvidenceList(value: unknown): { ok: true; evidence: Evidence[]; ids: Set<string> } | { ok: false; message: CatalogMessageCode } {
  if (!Array.isArray(value)) {
    return catalogFailure('evidence.missing-list')
  }
  const evidence: Evidence[] = []
  const ids = new Set<string>()
  for (const entry of value) {
    const parsed = parseEvidence(entry)
    if (!parsed.ok) {
      return parsed
    }
    if (ids.has(parsed.evidence.id)) {
      return catalogFailure('evidence.repeat')
    }
    ids.add(parsed.evidence.id)
    evidence.push(parsed.evidence)
  }
  return { ok: true, evidence, ids }
}

function parseEvidence(value: unknown): { ok: true; evidence: Evidence } | { ok: false; message: CatalogMessageCode } {
  if (!isRecord(value)) {
    return catalogFailure('evidence.not-object')
  }
  const id = readId(value.id)
  const title = readText(value.title)
  const author = readText(value.author)
  const supports = readText(value.supports)
  if (!id || title === undefined || author === undefined || supports === undefined) {
    return catalogFailure('evidence.missing-text')
  }
  if (!isStudyType(value.studyType) || !isVerification(value.verification)) {
    return catalogFailure('evidence.unsupported')
  }
  const year = value.year === undefined ? null : readNullableNumber(value.year)
  const url = value.url === undefined || value.url === null ? null : readText(value.url)
  if (year === undefined || url === undefined) {
    return catalogFailure('evidence.bad-year')
  }
  return {
    ok: true,
    evidence: { id, title, author, year, url, studyType: value.studyType, supports, verification: value.verification },
  }
}

function parseQuantityList(value: unknown, evidenceIds: Set<string>): { ok: true; quantities: MeasuredQuantity[] } | { ok: false; message: CatalogMessageCode } {
  if (!Array.isArray(value)) {
    return catalogFailure('quantity.missing-list')
  }
  const quantities: MeasuredQuantity[] = []
  const ids = new Set<string>()
  for (const entry of value) {
    const parsed = parseQuantity(entry, evidenceIds)
    if (!parsed.ok) {
      return parsed
    }
    if (ids.has(parsed.quantity.id)) {
      return catalogFailure('quantity.repeat')
    }
    ids.add(parsed.quantity.id)
    quantities.push(parsed.quantity)
  }
  return { ok: true, quantities }
}

function parseQuantity(value: unknown, evidenceIds: Set<string>): { ok: true; quantity: MeasuredQuantity } | { ok: false; message: CatalogMessageCode } {
  if (!isRecord(value)) {
    return catalogFailure('quantity.not-object')
  }
  const id = readId(value.id)
  const name = readText(value.name)
  const unit = readText(value.unit)
  const propertyId = readOptionalString(value, 'propertyId')
  const unitId = readOptionalString(value, 'unitId')
  const hasKind = isQuantityKind(value.quantityKind)
  const hasProperty = propertyId.ok && propertyId.value !== undefined && unitId.ok && unitId.value !== undefined
  if (!id || name === undefined || unit === undefined || !propertyId.ok || !unitId.ok || (!hasKind && !hasProperty)) {
    return catalogFailure('quantity.missing-fields')
  }
  if ('quantityKind' in value && value.quantityKind !== undefined && !hasKind) {
    return catalogFailure('quantity.missing-fields')
  }
  if (!('value' in value)) {
    return catalogFailure('quantity.bad-value')
  }
  const amount = readNullableNumber(value.value)
  if (amount === undefined) {
    return catalogFailure('quantity.bad-value')
  }
  const measuredAt = readOptionalString(value, 'measuredAt')
  const periodStart = readOptionalString(value, 'periodStart')
  const periodEnd = readOptionalString(value, 'periodEnd')
  const conditions = readOptionalString(value, 'conditions')
  const evidenceId = readOptionalString(value, 'evidenceId')
  if (!measuredAt.ok || !periodStart.ok || !periodEnd.ok || !conditions.ok || !evidenceId.ok) {
    return catalogFailure('quantity.bad-text')
  }
  if (evidenceId.value !== undefined && !evidenceIds.has(evidenceId.value)) {
    return catalogFailure('quantity.missing-evidence')
  }
  if ('aspect' in value && value.aspect !== undefined && !isCharacteristicAspect(value.aspect)) {
    return catalogFailure('quantity.bad-aspect')
  }
  const method = readOptionalString(value, 'method')
  const textValue = readOptionalString(value, 'textValue')
  const uncertainty = readOptionalFinite(value, 'uncertainty')
  const lower = readOptionalFinite(value, 'lower')
  const upper = readOptionalFinite(value, 'upper')
  const origin = readOptionalOrigin(value)
  const conditionTemperature = readCondition(value, 'conditionTemperature')
  const conditionPressure = readCondition(value, 'conditionPressure')
  if (!method.ok || !textValue.ok || !uncertainty.ok || !lower.ok || !upper.ok || !origin.ok || !conditionTemperature.ok || !conditionPressure.ok) {
    return catalogFailure('quantity.bad-text')
  }
  if (lower.value !== undefined && upper.value !== undefined && upper.value < lower.value) {
    return catalogFailure('quantity.bad-value')
  }
  const quantity: MeasuredQuantity = { id, name, value: amount, unit }
  assignOptional(quantity, {
    quantityKind: hasKind ? value.quantityKind : undefined,
    propertyId: propertyId.value,
    unitId: unitId.value,
    valueOrigin: origin.value,
    method: method.value,
    uncertainty: uncertainty.value,
    lower: lower.value,
    upper: upper.value,
    textValue: textValue.value,
    conditionTemperature: conditionTemperature.value,
    conditionPressure: conditionPressure.value,
    measuredAt: measuredAt.value,
    periodStart: periodStart.value,
    periodEnd: periodEnd.value,
    conditions: conditions.value,
    evidenceId: evidenceId.value,
    aspect: isCharacteristicAspect(value.aspect) ? value.aspect : undefined,
  })
  return { ok: true, quantity }
}

function parseAccounts(value: unknown, evidenceIds: Set<string>): { ok: true; accounts?: ResourceAccounts } | { ok: false; message: CatalogMessageCode } {
  if (value === undefined) {
    return { ok: true }
  }
  if (!isRecord(value) || !Array.isArray(value.regional)) {
    return catalogFailure('accounts.unusable')
  }
  const regional: RegionalAvailability[] = []
  for (const entry of value.regional) {
    const parsed = parseRegion(entry, evidenceIds)
    if (!parsed.ok) {
      return parsed
    }
    regional.push(parsed.region)
  }
  const accounts: ResourceAccounts = { regional }
  const fields = ['physicalAbundance', 'totalReserves', 'recoverableReserves', 'supplyDeficit'] as const
  for (const field of fields) {
    const parsed = parseOptionalQuantity(value[field], evidenceIds)
    if (!parsed.ok) {
      return parsed
    }
    if (parsed.quantity) {
      accounts[field] = parsed.quantity
    }
  }
  return { ok: true, accounts }
}

function parseRegion(value: unknown, evidenceIds: Set<string>): { ok: true; region: RegionalAvailability } | { ok: false; message: CatalogMessageCode } {
  if (!isRecord(value)) {
    return catalogFailure('region.not-object')
  }
  const id = readId(value.id)
  if (!id) {
    return catalogFailure('region.missing-id')
  }
  const regionId = readOptionalString(value, 'regionId')
  const regionLabel = readOptionalString(value, 'regionLabel')
  if (!regionId.ok || !regionLabel.ok) {
    return catalogFailure('region.bad-text')
  }
  const availability = parseOptionalQuantity(value.availability, evidenceIds)
  const supplyDeficit = parseOptionalQuantity(value.supplyDeficit, evidenceIds)
  if (!availability.ok) {
    return availability
  }
  if (!supplyDeficit.ok) {
    return supplyDeficit
  }
  const region: RegionalAvailability = { id }
  assignOptional(region, {
    availability: availability.quantity,
    supplyDeficit: supplyDeficit.quantity,
  })
  return { ok: true, region }
}

function parseSourceProfile(value: unknown, evidenceIds: Set<string>): { ok: true; profile?: SourceProfile } | { ok: false; message: CatalogMessageCode } {
  if (value === undefined) {
    return { ok: true }
  }
  if (!isRecord(value)) {
    return catalogFailure('source.not-object')
  }
  const profile: SourceProfile = {}
  const fields = ['productionVolume', 'outputPerTime', 'maxCapacity', 'energyCost', 'efficiency', 'footprint'] as const
  for (const field of fields) {
    const parsed = parseOptionalQuantity(value[field], evidenceIds)
    if (!parsed.ok) {
      return parsed
    }
    if (parsed.quantity) {
      profile[field] = parsed.quantity
    }
  }
  const operations = readOptionalString(value, 'operations')
  const naturalConditions = readOptionalString(value, 'naturalConditions')
  if (!operations.ok || !naturalConditions.ok) {
    return catalogFailure('source.bad-text')
  }
  if ('continuous' in value && value.continuous !== undefined && typeof value.continuous !== 'boolean') {
    return catalogFailure('source.bad-continuous')
  }
  assignOptional(profile, {
    operations: operations.value,
    naturalConditions: naturalConditions.value,
    continuous: typeof value.continuous === 'boolean' ? value.continuous : undefined,
  })
  return { ok: true, profile }
}

function parseConsumerProfile(value: unknown, evidenceIds: Set<string>): { ok: true; profile?: ConsumerProfile } | { ok: false; message: CatalogMessageCode } {
  if (value === undefined) {
    return { ok: true }
  }
  if (!isRecord(value)) {
    return catalogFailure('consumer.not-object')
  }
  const profile: ConsumerProfile = {}
  const fields = ['quantityUsed', 'peakLoad', 'averageLoad'] as const
  for (const field of fields) {
    const parsed = parseOptionalQuantity(value[field], evidenceIds)
    if (!parsed.ok) {
      return parsed
    }
    if (parsed.quantity) {
      profile[field] = parsed.quantity
    }
  }
  const timeUnit = readOptionalString(value, 'timeUnit')
  const operations = readOptionalString(value, 'operations')
  const wasteProcessing = readOptionalString(value, 'wasteProcessing')
  const byproducts = readOptionalString(value, 'byproducts')
  if (!timeUnit.ok || !operations.ok || !wasteProcessing.ok || !byproducts.ok) {
    return catalogFailure('consumer.bad-text')
  }
  if ('served' in value && value.served !== undefined) {
    const served = readNullableNumber(value.served)
    if (served === undefined) {
      return catalogFailure('consumer.bad-served')
    }
    profile.served = served
  }
  assignOptional(profile, {
    timeUnit: timeUnit.value,
    operations: operations.value,
    wasteProcessing: wasteProcessing.value,
    byproducts: byproducts.value,
  })
  return { ok: true, profile }
}

function parseOptionalQuantity(value: unknown, evidenceIds: Set<string>): { ok: true; quantity?: MeasuredQuantity } | { ok: false; message: CatalogMessageCode } {
  if (value === undefined) {
    return { ok: true }
  }
  const parsed = parseQuantity(value, evidenceIds)
  if (!parsed.ok) {
    return parsed
  }
  return { ok: true, quantity: parsed.quantity }
}

function parseImage(value: unknown): { ok: true; image?: CatalogImage } | { ok: false; message: CatalogMessageCode } {
  if (value === undefined) {
    return { ok: true }
  }
  if (!isRecord(value) || (value.kind !== 'icon' && value.kind !== 'photo' && value.kind !== 'diagram') || typeof value.url !== 'string') {
    return catalogFailure('image.unusable')
  }
  return { ok: true, image: { kind: value.kind, url: value.url } }
}

function assignOptional(target: object, fields: Record<string, unknown>): void {
  const record = target as Record<string, unknown>
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      record[key] = value
    }
  }
}

function readOptionalString(record: Record<string, unknown>, key: string): { ok: true; value?: string } | { ok: false } {
  if (!(key in record) || record[key] === undefined) {
    return { ok: true }
  }
  if (typeof record[key] !== 'string') {
    return { ok: false }
  }
  return { ok: true, value: record[key] }
}

function readId(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function readOptionalFinite(record: Record<string, unknown>, key: string): { ok: true; value?: number } | { ok: false } {
  if (!(key in record) || record[key] === undefined) {
    return { ok: true }
  }
  if (typeof record[key] !== 'number' || !Number.isFinite(record[key])) {
    return { ok: false }
  }
  return { ok: true, value: record[key] }
}

function readOptionalOrigin(record: Record<string, unknown>): { ok: true; value?: ValueOrigin } | { ok: false } {
  if (!('valueOrigin' in record) || record.valueOrigin === undefined) {
    return { ok: true }
  }
  if (typeof record.valueOrigin !== 'string' || !(valueOrigins as readonly string[]).includes(record.valueOrigin)) {
    return { ok: false }
  }
  return { ok: true, value: record.valueOrigin as ValueOrigin }
}

function readCondition(record: Record<string, unknown>, key: string): { ok: true; value?: ConditionReading } | { ok: false } {
  if (!(key in record) || record[key] === undefined) {
    return { ok: true }
  }
  if (!isRecord(record[key]) || typeof record[key].value !== 'number' || !Number.isFinite(record[key].value) || typeof record[key].unitId !== 'string' || record[key].unitId.length === 0) {
    return { ok: false }
  }
  return { ok: true, value: { value: record[key].value, unitId: record[key].unitId } }
}

function readNullableNumber(value: unknown): number | null | undefined {
  if (value === null) {
    return null
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  return undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCardKind(value: unknown): value is CatalogCardKind {
  return value === 'resource' || value === 'source' || value === 'consumer'
}

function isCardStatus(value: unknown): value is CardStatus {
  return value === 'draft' || value === 'verified' || value === 'archived'
}

function isScarcity(value: unknown): value is Scarcity {
  return value === 'surplus'
    || value === 'sufficient'
    || value === 'limited-access'
    || value === 'scarce'
    || value === 'critically-scarce'
    || value === 'unknown'
}

function isPriority(value: unknown): value is Priority {
  return value === 'P1' || value === 'P2' || value === 'P3' || value === 'P4'
}

function isResourceClass(value: unknown): value is ResourceClass {
  return typeof value === 'string' && (resourceClasses as readonly string[]).includes(value)
}

function isCivilization(value: unknown): value is CivilizationModel {
  return typeof value === 'string' && (civilizationModels as readonly string[]).includes(value)
}

function isScienceVerification(value: unknown): value is ScienceVerification {
  return typeof value === 'string' && (scienceVerifications as readonly string[]).includes(value)
}

function isKnownResource(cards: readonly CatalogCard[], id: string, knownResourceIds?: ReadonlySet<string>): boolean {
  const card = cards.find((item) => item.id === id)
  if (card) {
    return card.kind === 'resource'
  }
  return knownResourceIds?.has(id) === true
}

function readStringList(value: unknown): { ok: true; values?: string[] } | { ok: false } {
  if (value === undefined) {
    return { ok: true }
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    return { ok: false }
  }
  return { ok: true, values: value }
}

function isQuantityKind(value: unknown): value is QuantityKind {
  return typeof value === 'string' && (quantityKinds as readonly string[]).includes(value)
}

function isCharacteristicAspect(value: unknown): value is CharacteristicAspect {
  return typeof value === 'string' && (characteristicAspects as readonly string[]).includes(value)
}

function isStudyType(value: unknown): value is EvidenceStudyType {
  return value === 'paper'
    || value === 'government-statistics'
    || value === 'study'
    || value === 'technical-documentation'
    || value === 'other'
}

function isVerification(value: unknown): value is EvidenceVerification {
  return value === 'unreviewed' || value === 'preliminary' || value === 'verified'
}
