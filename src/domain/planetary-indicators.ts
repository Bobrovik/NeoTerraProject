import type { ConflictEvent } from './conflict-events'

export type PlanetaryGroupId =
  | 'population'
  | 'resources'
  | 'energy'
  | 'food'
  | 'environment'
  | 'conflicts'
  | 'wellbeing'

export type PlanetaryIndicatorDef = {
  id: string
  group: PlanetaryGroupId
  label: string
  unit: string
  source: string
  sourceUrl: string
  worldBankCode?: string
  historyPoints?: number
  criticalAbove?: number
  criticalBelow?: number
  format?: 'integer' | 'compact' | 'percent' | 'decimal'
}

export const planetaryIndicatorDefs: PlanetaryIndicatorDef[] = [
  {
    id: 'population-total',
    group: 'population',
    label: 'Global population',
    unit: 'people',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/SP.POP.TOTL',
    worldBankCode: 'SP.POP.TOTL',
    historyPoints: 12,
    format: 'compact',
  },
  {
    id: 'birth-rate',
    group: 'population',
    label: 'Birth rate',
    unit: 'per 1,000 people',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/SP.DYN.CBRT.IN',
    worldBankCode: 'SP.DYN.CBRT.IN',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'death-rate',
    group: 'population',
    label: 'Death rate',
    unit: 'per 1,000 people',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/SP.DYN.CDRT.IN',
    worldBankCode: 'SP.DYN.CDRT.IN',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'population-growth',
    group: 'population',
    label: 'Population growth',
    unit: '% per year',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/SP.POP.GROW',
    worldBankCode: 'SP.POP.GROW',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'freshwater-withdrawal',
    group: 'resources',
    label: 'Freshwater withdrawals',
    unit: '% of internal resources',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/ER.H2O.FWTL.ZS',
    worldBankCode: 'ER.H2O.FWTL.ZS',
    historyPoints: 8,
    format: 'decimal',
    criticalAbove: 75,
  },
  {
    id: 'renewable-freshwater',
    group: 'resources',
    label: 'Renewable freshwater',
    unit: 'm³ per person',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/ER.H2O.INTR.PC',
    worldBankCode: 'ER.H2O.INTR.PC',
    historyPoints: 8,
    format: 'compact',
    criticalBelow: 1700,
  },
  {
    id: 'material-extraction',
    group: 'resources',
    label: 'Material extraction',
    unit: '',
    source: '—',
    sourceUrl: 'https://www.resourcepanel.org/',
  },
  {
    id: 'electricity-use',
    group: 'energy',
    label: 'Electricity use',
    unit: 'kWh per capita',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC',
    worldBankCode: 'EG.USE.ELEC.KH.PC',
    historyPoints: 10,
    format: 'compact',
  },
  {
    id: 'renewable-energy-share',
    group: 'energy',
    label: 'Renewable energy',
    unit: '% of final energy',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/EG.FEC.RNEW.ZS',
    worldBankCode: 'EG.FEC.RNEW.ZS',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'energy-use',
    group: 'energy',
    label: 'Energy consumption',
    unit: 'kg oil eq. per capita',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/EG.USE.PCAP.KG.OE',
    worldBankCode: 'EG.USE.PCAP.KG.OE',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'electricity-production',
    group: 'energy',
    label: 'Global electricity production',
    unit: '',
    source: '—',
    sourceUrl: 'https://www.iea.org/',
  },
  {
    id: 'food-production',
    group: 'food',
    label: 'Food production index',
    unit: 'index (2014–2016 = 100)',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/AG.PRD.FOOD.XD',
    worldBankCode: 'AG.PRD.FOOD.XD',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'undernourishment',
    group: 'food',
    label: 'Undernourishment',
    unit: '% of population',
    source: 'World Bank / FAO',
    sourceUrl: 'https://data.worldbank.org/indicator/SN.ITK.DEFC.ZS',
    worldBankCode: 'SN.ITK.DEFC.ZS',
    historyPoints: 10,
    format: 'decimal',
    criticalAbove: 10,
  },
  {
    id: 'crop-production',
    group: 'food',
    label: 'Crop production index',
    unit: 'index (2014–2016 = 100)',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/AG.PRD.CROP.XD',
    worldBankCode: 'AG.PRD.CROP.XD',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'co2-emissions',
    group: 'environment',
    label: 'CO₂ emissions',
    unit: 'kt',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/EN.ATM.CO2E.KT',
    worldBankCode: 'EN.ATM.CO2E.KT',
    historyPoints: 10,
    format: 'compact',
  },
  {
    id: 'atmospheric-co2',
    group: 'environment',
    label: 'Atmospheric CO₂',
    unit: 'ppm (Mauna Loa annual mean)',
    source: 'NOAA GML',
    sourceUrl: 'https://gml.noaa.gov/ccgg/trends/',
  },
  {
    id: 'air-pollution',
    group: 'environment',
    label: 'PM2.5 exposure',
    unit: 'µg/m³',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3',
    worldBankCode: 'EN.ATM.PM25.MC.M3',
    historyPoints: 8,
    format: 'decimal',
    criticalAbove: 35,
  },
  {
    id: 'forest-cover',
    group: 'environment',
    label: 'Forest cover',
    unit: '% of land area',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/AG.LND.FRST.ZS',
    worldBankCode: 'AG.LND.FRST.ZS',
    historyPoints: 10,
    format: 'decimal',
  },
  {
    id: 'climate-disasters',
    group: 'environment',
    label: 'People affected by disasters',
    unit: 'millions per year',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/EN.CLC.MDAT.ZS',
    worldBankCode: 'EN.CLC.MDAT.ZS',
    historyPoints: 8,
    format: 'decimal',
    criticalAbove: 100,
  },
  {
    id: 'conflict-events',
    group: 'conflicts',
    label: 'Recorded conflict events',
    unit: 'events in dataset',
    source: 'UCDP',
    sourceUrl: 'https://ucdp.uu.se/',
  },
  {
    id: 'conflict-deaths',
    group: 'conflicts',
    label: 'Conflict-related deaths',
    unit: 'best estimate in dataset',
    source: 'UCDP',
    sourceUrl: 'https://ucdp.uu.se/',
  },
  {
    id: 'displacement',
    group: 'conflicts',
    label: 'Refugees',
    unit: 'people',
    source: 'World Bank / UNHCR',
    sourceUrl: 'https://data.worldbank.org/indicator/SM.POP.REFG.OR',
    worldBankCode: 'SM.POP.REFG.OR',
    historyPoints: 8,
    format: 'compact',
  },
  {
    id: 'clean-water',
    group: 'wellbeing',
    label: 'Safely managed drinking water',
    unit: '% of population',
    source: 'World Bank / WHO',
    sourceUrl: 'https://data.worldbank.org/indicator/SH.H2O.BASW.ZS',
    worldBankCode: 'SH.H2O.BASW.ZS',
    historyPoints: 8,
    format: 'decimal',
    criticalBelow: 50,
  },
  {
    id: 'health-coverage',
    group: 'wellbeing',
    label: 'Universal health coverage',
    unit: 'index (0–100)',
    source: 'World Bank / WHO',
    sourceUrl: 'https://data.worldbank.org/indicator/SH.UHC.CONS.ZS',
    worldBankCode: 'SH.UHC.CONS.ZS',
    historyPoints: 8,
    format: 'decimal',
    criticalBelow: 50,
  },
  {
    id: 'adult-literacy',
    group: 'wellbeing',
    label: 'Adult literacy',
    unit: '% ages 15+',
    source: 'World Bank',
    sourceUrl: 'https://data.worldbank.org/indicator/SE.ADT.LITR.ZS',
    worldBankCode: 'SE.ADT.LITR.ZS',
    historyPoints: 8,
    format: 'decimal',
  },
  {
    id: 'housing',
    group: 'wellbeing',
    label: 'Housing indicators',
    unit: '',
    source: '—',
    sourceUrl: 'https://data.worldbank.org/',
  },
]

export type PlanetaryObservation = {
  year: number
  value: number
}

export type PlanetaryMetric = {
  id: string
  group: PlanetaryGroupId
  label: string
  value: number | null
  unit: string
  observationYear: number | null
  source: string
  sourceUrl: string
  retrievedAt?: string
  sourceUpdated?: string
  history: PlanetaryObservation[]
  critical: boolean
  unknown: boolean
}

export type PlanetaryStatusSnapshot = {
  metrics: PlanetaryMetric[]
  retrievedAt: string
  sourceUpdated?: string
}

export const planetaryStatusMaxAgeMs = 24 * 60 * 60 * 1000
export const planetaryHistoryPoints = 12

export type WorldBankWorldSeries = {
  indicatorId: string
  sourceUpdated: string
  points: PlanetaryObservation[]
}

export function parseWorldBankWorld(payload: unknown, indicatorId: string): WorldBankWorldSeries | { error: string } {
  if (!Array.isArray(payload) || payload.length < 2 || !payload[0] || typeof payload[0] !== 'object') {
    return { error: 'The World Bank response was not a dataset.' }
  }
  const sourceUpdated = (payload[0] as { lastupdated?: unknown }).lastupdated
  if (typeof sourceUpdated !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(sourceUpdated)) {
    return { error: 'The World Bank response has no update date.' }
  }
  if (!Array.isArray(payload[1])) {
    return { error: 'The World Bank response has no rows.' }
  }
  const points: PlanetaryObservation[] = []
  for (const row of payload[1]) {
    if (!row || typeof row !== 'object') {
      continue
    }
    const record = row as { countryiso3code?: unknown; date?: unknown; value?: unknown }
    if (record.countryiso3code !== 'WLD' && record.countryiso3code !== '1W') {
      const country = (row as { country?: { id?: unknown } }).country?.id
      if (country !== '1W' && country !== 'WLD') {
        continue
      }
    }
    const year = typeof record.date === 'string' ? Number(record.date) : Number.NaN
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      continue
    }
    if (typeof record.value !== 'number' || !Number.isFinite(record.value)) {
      continue
    }
    points.push({ year, value: record.value })
  }
  points.sort((left, right) => left.year - right.year)
  return { indicatorId, sourceUpdated, points }
}

export function metricFromSeries(def: PlanetaryIndicatorDef, series: WorldBankWorldSeries | undefined, retrievedAt: string): PlanetaryMetric {
  const latest = series?.points.at(-1)
  const history = series?.points ?? []
  const critical = latest ? isCritical(def, latest.value) : false
  return {
    id: def.id,
    group: def.group,
    label: def.label,
    value: latest?.value ?? null,
    unit: def.unit,
    observationYear: latest?.year ?? null,
    source: def.source,
    sourceUrl: def.sourceUrl,
    retrievedAt,
    ...(series?.sourceUpdated ? { sourceUpdated: series.sourceUpdated } : {}),
    history,
    critical,
    unknown: latest === undefined,
  }
}

export function staticUnknownMetric(def: PlanetaryIndicatorDef): PlanetaryMetric {
  return {
    id: def.id,
    group: def.group,
    label: def.label,
    value: null,
    unit: def.unit,
    observationYear: null,
    source: def.source,
    sourceUrl: def.sourceUrl,
    history: [],
    critical: false,
    unknown: true,
  }
}

export function conflictDeathsTotal(events: readonly ConflictEvent[]): number | null {
  let total = 0
  let seen = false
  for (const event of events) {
    if (event.deathsBest !== undefined && Number.isFinite(event.deathsBest)) {
      total += event.deathsBest
      seen = true
    }
  }
  return seen ? total : null
}

export function formatPlanetaryValue(value: number | null, format: PlanetaryIndicatorDef['format'] = 'decimal'): string {
  if (value === null || !Number.isFinite(value)) {
    return 'UNKNOWN'
  }
  switch (format) {
    case 'integer':
      return new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(value)
    case 'compact':
      return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(value)
    case 'percent':
      return `${new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(value)}%`
    default:
      return new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value)
  }
}

export const groupPrimaryMetricId: Record<PlanetaryGroupId, string> = {
  population: 'population-total',
  resources: 'renewable-freshwater',
  energy: 'renewable-energy-share',
  food: 'undernourishment',
  environment: 'atmospheric-co2',
  conflicts: 'conflict-events',
  wellbeing: 'clean-water',
}

export const groupLabels: Record<PlanetaryGroupId, string> = {
  population: 'Population',
  resources: 'Resources',
  energy: 'Energy',
  food: 'Food security',
  environment: 'Environment',
  conflicts: 'Conflicts',
  wellbeing: 'Wellbeing',
}

function isCritical(def: PlanetaryIndicatorDef, value: number): boolean {
  if (def.criticalAbove !== undefined && value >= def.criticalAbove) {
    return true
  }
  if (def.criticalBelow !== undefined && value <= def.criticalBelow) {
    return true
  }
  return false
}