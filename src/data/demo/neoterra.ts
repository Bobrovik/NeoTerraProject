import type { City, CityObject, CitySystem, ObjectRepresentation, Reliability, ResourceFlow, Road, Vec3 } from '../../domain/types'
import { habitatElectricityResourceId } from '../../domain/habitat-geometry'
import { neoterraCityId } from '../../domain/city-plan'
import { potableWaterResourceId } from '../../domain/supply-geometry'
import { reservoirFacilityType, surfaceFreshwaterResourceId, waterSourceFacilityType } from '../../domain/water-storage'
import { neoterraDistributionObjectId, waterDistributionFacilityType } from '../../domain/water-distribution'
import { neoterraSurfaceConsumerObjectId, surfaceWaterConsumerFacilityType } from '../../domain/resource-economy'

const noted = (note: string): Reliability => ({
  status: 'demo',
  source: 'Local demonstration catalog',
  note,
  updatedAt: '2026-12-06',
})

function object(input: {
  id: string
  name: string
  categoryId: string
  facilityType: string
  description: string
  x: number
  z: number
  size: Vec3
  representation: ObjectRepresentation
  resourceRefs?: string[]
  systemIds?: string[]
}): CityObject {
  return {
    id: input.id,
    cityId: neoterraCityId,
    name: input.name,
    categoryId: input.categoryId,
    facilityType: input.facilityType,
    description: input.description,
    placement: {
      position: { x: input.x, y: input.size.y / 2, z: input.z },
      rotation: { x: 0, y: 0, z: 0 },
      size: input.size,
    },
    representation: input.representation,
    ...(input.resourceRefs ? { resourceRefs: input.resourceRefs } : {}),
    systemIds: input.systemIds ?? [],
    metrics: [],
    reliability: noted('Placed on the reference rings. No production or consumption rate is stored.'),
    documentIds: [],
  }
}

const box = (color: string): ObjectRepresentation => ({ kind: 'primitive', shape: 'box', color })

export const neoterraCity: City = {
  id: neoterraCityId,
  name: 'NeoTerra',
  summary: 'A circular demonstration layout on the reference plan. It stores no resource rates.',
  description:
    'NeoTerra arranges the current placeable facilities on the reference rings. The radii are NeoTerra defaults, not historical measurements. Electricity links are directions only. Water treatment is a citation, not a city-wide water balance. The globe marker is in the Atlantic and is not a surveyed site.',
  latitude: 5.2,
  longitude: -32.4,
  developmentStatus: 'schematic',
  reliability: noted('Demonstration layout. Coordinates are not a proposed construction site.'),
}

export const neoterraObjects: CityObject[] = [
  object({
    id: 'object:neoterra:distribution',
    name: 'Resource coordination',
    categoryId: 'category:distribution',
    facilityType: 'distribution-center',
    description: 'The distribution center at the plan center. The model is a visual shell. Placement stores no resource rate and no link.',
    x: 0,
    z: 0,
    size: { x: 10, y: 6, z: 10 },
    representation: {
      kind: 'model',
      url: '/models/distribution-center.glb',
      fallback: { shape: 'cylinder', color: '#d7e6e2' },
    },
    systemIds: ['system:neoterra:energy'],
  }),
  object({
    id: 'object:neoterra:healthcare',
    name: 'Care hall',
    categoryId: 'category:healthcare',
    facilityType: 'healthcare',
    description: 'A care facility in the central dome, within the stored distance of residential land. No resource rate is stored.',
    x: 28,
    z: 68,
    size: { x: 16, y: 6, z: 12 },
    representation: box('#d7b7c0'),
  }),
  object({
    id: 'object:neoterra:school-northeast',
    name: 'Northeast learning hall',
    categoryId: 'category:education',
    facilityType: 'education',
    description: 'A learning hall in a residential district. No resource rate is stored.',
    x: 444,
    z: 184,
    size: { x: 22, y: 8, z: 14 },
    representation: box('#b7c6d8'),
  }),
  object({
    id: 'object:neoterra:school-southwest',
    name: 'Southwest learning hall',
    categoryId: 'category:education',
    facilityType: 'education',
    description: 'A second learning hall in the opposite residential district. No resource rate is stored.',
    x: -444,
    z: -184,
    size: { x: 22, y: 8, z: 14 },
    representation: box('#b7c6d8'),
  }),
  object({
    id: 'object:neoterra:habitat-north',
    name: 'North habitat',
    categoryId: 'category:habitat',
    facilityType: 'habitat',
    description: 'A residential block in the north district. No occupancy and no consumption rate are stored.',
    x: 208,
    z: 500,
    size: { x: 12, y: 8, z: 10 },
    representation: box('#8fbfa8'),
    resourceRefs: [habitatElectricityResourceId],
    systemIds: ['system:neoterra:energy'],
  }),
  object({
    id: 'object:neoterra:habitat-east',
    name: 'East habitat',
    categoryId: 'category:habitat',
    facilityType: 'habitat',
    description: 'A residential block in the east district. No consumption rate is stored.',
    x: 500,
    z: -208,
    size: { x: 12, y: 8, z: 10 },
    representation: box('#8fbfa8'),
    resourceRefs: [habitatElectricityResourceId],
  }),
  object({
    id: 'object:neoterra:habitat-south',
    name: 'South habitat',
    categoryId: 'category:habitat',
    facilityType: 'habitat',
    description: 'A residential block in the south district. No consumption rate is stored.',
    x: -208,
    z: -500,
    size: { x: 12, y: 8, z: 10 },
    representation: box('#8fbfa8'),
    resourceRefs: [habitatElectricityResourceId],
  }),
  object({
    id: 'object:neoterra:habitat-west',
    name: 'West habitat',
    categoryId: 'category:habitat',
    facilityType: 'habitat',
    description: 'A residential block in the west district. No consumption rate is stored.',
    x: -500,
    z: 208,
    size: { x: 12, y: 8, z: 10 },
    representation: box('#8fbfa8'),
    resourceRefs: [habitatElectricityResourceId],
  }),
  object({
    id: 'object:neoterra:habitat-northeast-tower',
    name: 'Northeast habitat',
    categoryId: 'category:habitat',
    facilityType: 'habitat',
    description: 'A residential block on the tower belt. No consumption rate is stored.',
    x: 628,
    z: 260,
    size: { x: 12, y: 10, z: 10 },
    representation: box('#7eaf98'),
    resourceRefs: [habitatElectricityResourceId],
  }),
  object({
    id: 'object:neoterra:habitat-southwest-tower',
    name: 'Southwest habitat',
    categoryId: 'category:habitat',
    facilityType: 'habitat',
    description: 'A residential block on the opposite tower belt. No consumption rate is stored.',
    x: -628,
    z: -260,
    size: { x: 12, y: 10, z: 10 },
    representation: box('#7eaf98'),
    resourceRefs: [habitatElectricityResourceId],
  }),
  object({
    id: 'object:neoterra:agriculture-southeast',
    name: 'Southeast growing hall',
    categoryId: 'category:agriculture',
    facilityType: 'controlled-environment-agriculture',
    description: 'A growing hall on the agricultural belt. No yield is stored.',
    x: 756,
    z: -312,
    size: { x: 28, y: 5, z: 16 },
    representation: box('#7dcea0'),
  }),
  object({
    id: 'object:neoterra:agriculture-northwest',
    name: 'Northwest growing hall',
    categoryId: 'category:agriculture',
    facilityType: 'controlled-environment-agriculture',
    description: 'A second growing hall on the agricultural belt. No yield is stored.',
    x: -756,
    z: 312,
    size: { x: 28, y: 5, z: 16 },
    representation: box('#7dcea0'),
  }),
  object({
    id: 'object:neoterra:water',
    name: 'Water treatment',
    categoryId: 'category:water',
    facilityType: 'water-treatment',
    description: 'A treatment plant on the waterway. It cites potable water and stores no volume, no flow, and no treatment input.',
    x: 356,
    z: -860,
    size: { x: 18, y: 7, z: 14 },
    representation: box('#7eb6d6'),
    resourceRefs: [potableWaterResourceId],
  }),
  object({
    id: 'object:neoterra:surface-source',
    name: 'Surface water intake',
    categoryId: 'category:water',
    facilityType: waterSourceFacilityType,
    description: 'An intake on the waterway. It cites surface freshwater. No flow and no volume are stored until they are entered.',
    x: -356,
    z: -860,
    size: { x: 14, y: 3, z: 10 },
    representation: box('#6aa8c4'),
    resourceRefs: [surfaceFreshwaterResourceId],
  }),
  object({
    id: 'object:neoterra:reservoir',
    name: 'Surface water reservoir',
    categoryId: 'category:water',
    facilityType: reservoirFacilityType,
    description: 'A basin on the waterway. It cites surface freshwater. No stock and no capacity are stored until they are entered.',
    x: -860,
    z: -356,
    size: { x: 18, y: 3, z: 18 },
    representation: { kind: 'primitive', shape: 'cylinder', color: '#4f8eae' },
    resourceRefs: [surfaceFreshwaterResourceId],
  }),
  object({
    id: neoterraDistributionObjectId,
    name: 'Surface water distribution',
    categoryId: 'category:water',
    facilityType: waterDistributionFacilityType,
    description: 'A distribution node beside the reservoir. It cites surface freshwater. No input, capacity, or loss is stored until it is entered. The main is infrastructure, not a measured flow.',
    x: -876,
    z: -320,
    size: { x: 10, y: 4, z: 8 },
    representation: box('#5f97b4'),
    resourceRefs: [surfaceFreshwaterResourceId],
  }),
  object({
    id: neoterraSurfaceConsumerObjectId,
    name: 'Surface water consumer',
    categoryId: 'category:water',
    facilityType: surfaceWaterConsumerFacilityType,
    description: 'An offtake beside the distribution node. It cites surface freshwater. No demand and no consumption are stored until they are entered. A demand is not a delivery.',
    x: -900,
    z: -300,
    size: { x: 6, y: 3, z: 6 },
    representation: box('#7f9a8a'),
    resourceRefs: [surfaceFreshwaterResourceId],
  }),
  object({
    id: 'object:neoterra:solar-north',
    name: 'North solar field',
    categoryId: 'category:energy',
    facilityType: 'energy-source',
    description: 'A solar facility on the outer ecological belt. No production rate is stored.',
    x: 412,
    z: 996,
    size: { x: 14, y: 4, z: 10 },
    representation: box('#d4b483'),
    resourceRefs: [habitatElectricityResourceId],
    systemIds: ['system:neoterra:energy'],
  }),
  object({
    id: 'object:neoterra:solar-south',
    name: 'South solar field',
    categoryId: 'category:energy',
    facilityType: 'energy-source',
    description: 'A second solar facility on the outer belt. No production rate is stored.',
    x: -412,
    z: -996,
    size: { x: 14, y: 4, z: 10 },
    representation: box('#d4b483'),
    resourceRefs: [habitatElectricityResourceId],
  }),
  object({
    id: 'object:neoterra:workshop',
    name: 'Workshop',
    categoryId: 'category:production',
    facilityType: 'workshop',
    description: 'A workshop on the manufacturing cell of the research ring. No material rate is stored.',
    x: -76,
    z: 184,
    size: { x: 16, y: 7, z: 12 },
    representation: box('#d08a86'),
  }),
  object({
    id: 'object:neoterra:production',
    name: 'Production facility',
    categoryId: 'category:production',
    facilityType: 'production-facility',
    description: 'A production facility on the same manufacturing cell. No material rate is stored.',
    x: -100,
    z: 240,
    size: { x: 18, y: 9, z: 14 },
    representation: box('#c98478'),
  }),
]

export const neoterraEnergy: CitySystem = {
  id: 'system:neoterra:energy',
  cityId: neoterraCityId,
  kind: 'energy',
  name: 'NeoTerra electricity directions',
  description: 'Direction records from the north solar field through the distribution center to the north habitat. No quantity, limit, or balance is stored. This is not a water system.',
  memberObjectIds: ['object:neoterra:solar-north', 'object:neoterra:distribution', 'object:neoterra:habitat-north'],
  reliability: noted('Direction only. Quantity is absent.'),
  documentIds: [],
}

export const neoterraFlows: ResourceFlow[] = [
  {
    id: 'flow:neoterra:energy:solar-hub',
    systemId: 'system:neoterra:energy',
    resourceTypeId: 'resource:electricity',
    sourceObjectId: 'object:neoterra:solar-north',
    targetObjectId: 'object:neoterra:distribution',
    reliability: noted('Direction only. Quantity is absent.'),
  },
  {
    id: 'flow:neoterra:energy:hub-north',
    systemId: 'system:neoterra:energy',
    resourceTypeId: 'resource:electricity',
    sourceObjectId: 'object:neoterra:distribution',
    targetObjectId: 'object:neoterra:habitat-north',
    reliability: noted('Direction only. Quantity is absent.'),
  },
]

function ring(radius: number): Road['points'] {
  const count = 8
  const points = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2
    return { kind: 'control' as const, x: Math.round(radius * Math.sin(angle)), z: Math.round(radius * Math.cos(angle)) }
  })
  return [...points, points[0]!]
}

function radial(angle: number): Road['points'] {
  return [40, 140, 420, 740, 1100].map((radius) => ({
    kind: 'control' as const,
    x: Math.round(radius * Math.sin(angle)),
    z: Math.round(radius * Math.cos(angle)),
  }))
}

export const neoterraRoads: Road[] = [
  { id: 'road:neoterra:access', cityId: neoterraCityId, points: ring(110) },
  { id: 'road:neoterra:north', cityId: neoterraCityId, points: radial(0) },
  { id: 'road:neoterra:east', cityId: neoterraCityId, points: radial(Math.PI / 2) },
  { id: 'road:neoterra:south', cityId: neoterraCityId, points: radial(Math.PI) },
  { id: 'road:neoterra:west', cityId: neoterraCityId, points: radial(-Math.PI / 2) },
]
