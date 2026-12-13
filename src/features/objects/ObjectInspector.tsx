import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useReadyCatalog } from '../../data/useCatalog'
import type { LinkLimit, ObjectResourceRole } from '../../domain/balance'
import { buildingVisualKind } from '../../domain/civic-geometry'
import { planFunctionLabel, planObjectReport, objectPlanFunction } from '../../domain/city-plan'
import { LOCAL_FRAME_RADIUS_METERS, localHorizontalDistance, localToGeodetic } from '../../domain/geo'
import { createConnection, deleteConnection, draftFromSnapshot, updateObjectDetails } from '../../domain/layout'
import { EnergyRatesForm } from './EnergyRatesForm'
import { WaterStoragePanel } from './WaterStorageForm'
import { WaterDistributionPanel } from './WaterDistributionForm'
import { ResourceEconomyPanel } from './ResourceEconomyForm'
import { PopulationPanel } from './PopulationForm'
import { ProductionPanel } from './ProductionForm'
import { isResidentialHabitat } from '../../domain/habitat-geometry'
import { reportCitySurfaceEconomy } from '../../domain/resource-economy'
import { isReservoirFacility } from '../../domain/water-storage'
import {
  documentsForEntity,
  flowsForObject,
  getCategory,
  getCity,
  getDocument,
  getObject,
  getResourceType,
  getSystem,
  objectsForCity,
  tasksForObject,
} from '../../domain/queries'
import { ReliabilityBadge } from '../../shared/ui/ReliabilityBadge'
import { EmptyState } from '../../shared/ui/Status'
import controls from '../../shared/ui/controls.module.css'
import { cityBasePath, isCityEditorPath } from '../city/city-view'
import styles from './Inspector.module.css'

export function ObjectInspector() {
  const { snapshot, tasks, drafts, editCity } = useReadyCatalog()
  const { cityId, objectId } = useParams()
  const location = useLocation()
  const editing = isCityEditorPath(location.pathname)
  const [searchParams] = useSearchParams()
  const [targetId, setTargetId] = useState('')
  const [resourceId, setResourceId] = useState(snapshot.resourceTypes[0]?.id ?? '')
  const [linkMessage, setLinkMessage] = useState<string | undefined>()
  const systemsMode = searchParams.get('view') === 'systems'
  const city = cityId ? getCity(snapshot, cityId) : undefined
  const object = objectId ? getObject(snapshot, objectId) : undefined

  if (!city || !object || object.cityId !== city.id) {
    return <EmptyState title="Object not found" detail="That object is not part of this city." />
  }

  const category = getCategory(snapshot, object.categoryId)
  const categoryFilter = searchParams.get('category')
  const hidden = Boolean(categoryFilter && categoryFilter !== object.categoryId)
  const flows = flowsForObject(snapshot, object.id)
  const documents = uniqueDocuments(snapshot, object.id, object.documentIds)
  const relatedTasks = tasksForObject(tasks, object.id)
  const search = searchParams.toString()
  const base = cityBasePath(editing, city.id)
  const cityDraft = drafts.find((draft) => draft.cityId === city.id) ?? draftFromSnapshot(snapshot, city.id)
  const electricityFlows = flows.filter((flow) => flow.resourceTypeId === 'resource:electricity')

  return (
    <div className={styles.block}>
      <Link className={controls.ghost} to={{ pathname: base, search: search ? `?${search}` : '' }}>
        Back to city
      </Link>
      <div className={controls.row}>
        <h2>{object.name}</h2>
        <ReliabilityBadge reliability={object.reliability} />
      </div>
      <p className={controls.muted}>{category?.name ?? object.categoryId}</p>
      {hidden ? <p className={styles.hidden}>This object is hidden by the current category filter.</p> : null}
      <p>{object.description}</p>
      <h3>Function</h3>
      <p>{functionLabel(object)}</p>
      <h3>Visual</h3>
      <p>{visualLabel(object)}</p>
      <h3>Resources</h3>
      <p className={controls.muted}>
        {object.resourceRefs && object.resourceRefs.length > 0 ? object.resourceRefs.join(', ') : 'No resource reference on this object.'}
      </p>
      <p className={controls.muted}>{object.id}</p>
      <PlanPlacement plan={cityDraft?.plan} object={object} />
      <LocalPosition cityLatitude={city.latitude} cityLongitude={city.longitude} x={object.placement.position.x} y={object.placement.position.y} z={object.placement.position.z} />
      {editing ? (
        <>
          <h3>Configuration</h3>
          <PropertyForm object={object} cityId={city.id} editCity={editCity} />
          <EnergyRatesForm
            cityId={city.id}
            objectId={object.id}
            facilityType={object.facilityType}
            categoryId={object.categoryId}
            flows={electricityFlows}
            role={cityDraft?.resourceRoles?.find((role) => role.objectId === object.id && role.resourceTypeId === 'resource:electricity')}
            limits={cityDraft?.linkLimits}
            editCity={editCity}
          />
        </>
      ) : (
        <ElectricityReadout
          role={cityDraft?.resourceRoles?.find((role) => role.objectId === object.id && role.resourceTypeId === 'resource:electricity')}
          flows={electricityFlows}
          limits={cityDraft?.linkLimits}
        />
      )}
      <WaterStoragePanel
        editing={editing}
        cityId={city.id}
        object={object}
        source={cityDraft?.waterSources?.find((item) => item.objectId === object.id)}
        reservoir={cityDraft?.reservoirs?.find((item) => item.objectId === object.id)}
        editCity={editCity}
      />
      <WaterDistributionPanel
        editing={editing}
        cityId={city.id}
        object={object}
        distribution={cityDraft?.waterDistribution?.find((item) => item.objectId === object.id)}
        reservoirRecords={cityDraft?.reservoirs}
        reservoirObjects={(cityDraft?.objects ?? []).filter(isReservoirFacility)}
        editCity={editCity}
      />
      <PopulationPanel
        editing={editing}
        cityId={city.id}
        object={object}
        population={cityDraft?.populations?.find((item) => item.objectId === object.id)}
        editCity={editCity}
      />
      <ResourceEconomyPanel
        editing={editing}
        cityId={city.id}
        object={object}
        demand={cityDraft?.resourceDemands?.find((item) => item.objectId === object.id)}
        consumption={cityDraft?.resourceConsumption?.find((item) => item.demandId === cityDraft.resourceDemands?.find((demand) => demand.objectId === object.id)?.id)}
        population={cityDraft?.populations?.find((item) => item.objectId === object.id)}
        serviceCategory={isResidentialHabitat(object) ? 'residential' : object.facilityType === 'healthcare' || object.facilityType === 'education' ? 'essential' : undefined}
        report={cityDraft ? reportCitySurfaceEconomy(cityDraft) : { status: 'unavailable', resourceTypeId: 'resource:water.surface-freshwater', missing: ['delivered-supply'] }}
        editCity={editCity}
      />
      <ProductionPanel
        key={object.id}
        editing={editing}
        cityId={city.id}
        object={object}
        process={cityDraft?.productionProcesses?.find((item) => item.objectId === object.id)}
        editCity={editCity}
      />
      {object.reliability.note ? <p className={controls.muted}>{object.reliability.note}</p> : null}
      {object.metrics.length > 0 ? (
        <section className={styles.block}>
          <h3>Characteristics</h3>
          {object.metrics.map((metric) => (
            <div key={metric.label} className={styles.metric}>
              <span>{metric.label}</span>
              <span>{metric.value}</span>
              <ReliabilityBadge reliability={metric.reliability} />
            </div>
          ))}
        </section>
      ) : null}
      <section className={styles.block}>
        <h3>Systems</h3>
        {object.systemIds.length === 0 ? <p className={controls.muted}>Not a member of a resource system.</p> : null}
        <ul className={styles.list}>
          {object.systemIds.map((systemId) => {
            const system = getSystem(snapshot, systemId)
            return (
              <li key={systemId}>
                <Link className={styles.item} to={`${base}/systems/${systemId}`}>
                  <strong>{system?.name ?? systemId}</strong>
                  <span className={controls.muted}>{system?.kind}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
      <section className={styles.block}>
        <h3>Connections</h3>
        <p className={controls.muted}>A link records direction and resource type. It does not mean the resource has been distributed.</p>
        {flows.length === 0 ? <p className={controls.muted}>No incoming or outgoing links.</p> : null}
        <ul className={styles.list}>
          {flows.map((flow) => {
            const resource = getResourceType(snapshot, flow.resourceTypeId)
            const source = getObject(snapshot, flow.sourceObjectId)
            const target = getObject(snapshot, flow.targetObjectId)
            const otherId = flow.sourceObjectId === object.id ? flow.targetObjectId : flow.sourceObjectId
            return (
              <li key={flow.id} className={styles.item}>
                <Link to={{ pathname: `${base}/objects/${otherId}`, search: search ? `?${search}` : '' }}>
                  <strong>{source?.name ?? flow.sourceObjectId} → {target?.name ?? flow.targetObjectId}</strong>
                </Link>
                <span className={controls.muted}>{resource?.name ?? flow.resourceTypeId} · {resource?.flowKind}</span>
                {editing && systemsMode ? (
                  <button type="button" className={controls.ghost} onClick={() => setLinkMessage(editCity(city.id, (draft) => deleteConnection(draft, flow.id)))}>
                    Delete link
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
        {editing && systemsMode ? (
          <form
            className={controls.stack}
            onSubmit={(event) => {
              event.preventDefault()
              setLinkMessage(editCity(city.id, (draft) => {
                const result = createConnection(
                  draft,
                  {
                    sourceObjectId: object.id,
                    targetObjectId: targetId,
                    resourceTypeId: resourceId,
                    flowId: `flow:${city.id.split(':')[1]}:${crypto.randomUUID()}`,
                  },
                  snapshot.resourceTypes,
                )
                return result.ok ? result.draft : { error: result.message }
              }))
            }}
          >
            <label className={controls.stack}>
              Recipient
              <select className={controls.select} value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                <option value="">Choose an object</option>
                {objectsForCity(snapshot, city.id).filter((item) => item.id !== object.id).map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className={controls.stack}>
              Resource
              <select className={controls.select} value={resourceId} onChange={(event) => setResourceId(event.target.value)}>
                {snapshot.resourceTypes.map((resource) => (
                  <option key={resource.id} value={resource.id}>{resource.name}</option>
                ))}
              </select>
            </label>
            <button className={controls.button} type="submit">Create link from this object</button>
            {linkMessage ? <span className={controls.error}>{linkMessage}</span> : null}
          </form>
        ) : null}
      </section>
      <section className={styles.block}>
        <h3>Documents</h3>
        {documents.length === 0 ? <p className={controls.muted}>No linked documents.</p> : null}
        <ul className={styles.list}>
          {documents.map((document) => (
            <li key={document.id}>
              <Link className={styles.item} to={`/documents/${document.id}`}>
                <strong>{document.title}</strong>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.block}>
        <h3>Tasks</h3>
        {relatedTasks.length === 0 ? <p className={controls.muted}>No tasks point at this object.</p> : null}
        <ul className={styles.list}>
          {relatedTasks.map((task) => (
            <li key={task.id} className={styles.item}>
              <strong>{task.title}</strong>
              <span className={controls.muted}>{task.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function functionLabel(object: { facilityType?: string; categoryId: string }): string {
  const planFunction = objectPlanFunction(object)
  if (!planFunction) {
    return object.facilityType ? `Facility ${object.facilityType}. It is not a plan function.` : 'No facility type.'
  }
  return `${planFunctionLabel[planFunction]}. Facility ${object.facilityType ?? 'from the category'}.`
}

function visualLabel(object: Parameters<typeof buildingVisualKind>[0]): string {
  const kind = buildingVisualKind(object)
  if (kind === 'model' && object.representation.kind === 'model') {
    return `Model ${object.representation.url}`
  }
  if (kind === 'primitive') {
    return 'Primitive box'
  }
  return `Procedural ${kind}`
}

function PlanPlacement({ plan, object }: { plan: Parameters<typeof planObjectReport>[0]; object: Parameters<typeof planObjectReport>[1] }) {
  const report = planObjectReport(plan, object)
  if (!plan && !report.objectFunction) {
    return null
  }
  return (
    <section className={styles.block}>
      <h3>Plan</h3>
      <p className={controls.muted}>
        {report.objectFunction ? planFunctionLabel[report.objectFunction] : 'No plan function is assigned to this building.'}
      </p>
      {plan ? (
        <p className={controls.muted}>
          {report.outside
            ? `Outside the masterplan. Sector ${report.sector ?? 0}.`
            : `${report.ringName ?? report.ringId}. Sector ${report.sector ?? 0}. Zone ${report.zoneFunction ? planFunctionLabel[report.zoneFunction] : 'unset'}.`}
        </p>
      ) : (
        <p className={controls.muted}>This city has no masterplan.</p>
      )}
      {report.warnings.map((warning) => <p key={warning.ruleId}>{warning.message}</p>)}
    </section>
  )
}

function describedRate(label: string, value: number | undefined, unit: string): string {
  if (value === undefined) {
    return `${label} not set`
  }
  return unit ? `${label} ${value} ${unit}` : `${label} ${value}`
}

function ElectricityReadout({
  role,
  flows,
  limits,
}: {
  role: ObjectResourceRole | undefined
  flows: ReturnType<typeof flowsForObject>
  limits: LinkLimit[] | undefined
}) {
  return (
    <section className={styles.block}>
      <h3>Electricity</h3>
      {role ? (
        <p>
          {describedRate('Production', role.produces, 'kWh/day')}. {describedRate('Demand', role.consumes, 'kWh/day')}. {describedRate('Storage', role.stores, 'kWh')}. {describedRate('Stored now', role.stock, 'kWh')}. {describedRate('Priority', role.priority, '')}.
        </p>
      ) : (
        <p>Power supply parameters not set for this object.</p>
      )}
      {flows.map((flow) => {
        const limit = limits?.find((item) => item.flowId === flow.id)
        return (
          <p key={flow.id} className={controls.muted}>
            {limit
              ? `Line capacity ${limit.capacity} kWh/day. Losses ${Math.round(limit.loss * 100)}%. ${limit.inService ? 'Enabled' : 'Disabled'}.`
              : 'Line limits not set.'}
          </p>
        )
      })}
    </section>
  )
}

function LocalPosition({ cityLatitude, cityLongitude, x, y, z }: { cityLatitude: number; cityLongitude: number; x: number; y: number; z: number }) {
  const geographic = localToGeodetic({ latitude: cityLatitude, longitude: cityLongitude }, { east: x, north: z })
  const fromOrigin = localHorizontalDistance({ x: 0, z: 0 }, { x, z })
  return (
    <>
      <p className={controls.muted}>
        Local position: {x.toFixed(1)} m east, {z.toFixed(1)} m north, {y.toFixed(1)} m up. Distances are the stored meters, not a camera scale.
      </p>
      {geographic ? (
        <p className={controls.muted}>
          WGS84 from the city origin: {geographic.latitude.toFixed(5)}°, {geographic.longitude.toFixed(5)}°.
          {fromOrigin > LOCAL_FRAME_RADIUS_METERS ? ' This point is farther than 20 km from the origin, outside the local approximation.' : ''}
        </p>
      ) : (
        <p className={controls.muted}>The local meter frame is not defined this close to a pole.</p>
      )}
    </>
  )
}

function PropertyForm({
  object,
  cityId,
  editCity,
}: {
  object: NonNullable<ReturnType<typeof getObject>>
  cityId: string
  editCity: ReturnType<typeof useReadyCatalog>['editCity']
}) {
  const [name, setName] = useState(object.name)
  const [description, setDescription] = useState(object.description)
  const [width, setWidth] = useState(String(object.placement.size.x))
  const [height, setHeight] = useState(String(object.placement.size.y))
  const [depth, setDepth] = useState(String(object.placement.size.z))
  const [message, setMessage] = useState<string | undefined>()

  useEffect(() => {
    setName(object.name)
    setDescription(object.description)
    setWidth(String(object.placement.size.x))
    setHeight(String(object.placement.size.y))
    setDepth(String(object.placement.size.z))
    setMessage(undefined)
  }, [object.id, object.name, object.description, object.placement.size.x, object.placement.size.y, object.placement.size.z])

  return (
    <form
      className={controls.stack}
      onSubmit={(event) => {
        event.preventDefault()
        const result = editCity(cityId, (draft) => updateObjectDetails(draft, object.id, {
          name,
          description,
          size: { x: Number(width), y: Number(height), z: Number(depth) },
        }))
        setMessage(result ?? 'Saved in this browser.')
      }}
    >
      <label className={controls.stack}>
        Name
        <input className={controls.field} value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className={controls.stack}>
        Description
        <textarea className={controls.area} value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <label className={controls.stack}>
        Width (m)
        <input className={controls.field} value={width} inputMode="decimal" onChange={(event) => setWidth(event.target.value)} />
      </label>
      <label className={controls.stack}>
        Height (m)
        <input className={controls.field} value={height} inputMode="decimal" onChange={(event) => setHeight(event.target.value)} />
      </label>
      <label className={controls.stack}>
        Depth (m)
        <input className={controls.field} value={depth} inputMode="decimal" onChange={(event) => setDepth(event.target.value)} />
      </label>
      <button className={controls.button} type="submit">Save properties</button>
      {message ? <span className={message.startsWith('Saved') ? controls.muted : controls.error}>{message}</span> : null}
    </form>
  )
}

function uniqueDocuments(snapshot: Parameters<typeof getDocument>[0], objectId: string, documentIds: string[]) {
  const fromLinks = documentsForEntity(snapshot, { kind: 'object', id: objectId })
  const fromIds = documentIds.flatMap((documentId) => {
    const document = getDocument(snapshot, documentId)
    return document ? [document] : []
  })
  const seen = new Set<string>()
  return [...fromLinks, ...fromIds].filter((document) => {
    if (seen.has(document.id)) {
      return false
    }
    seen.add(document.id)
    return true
  })
}
