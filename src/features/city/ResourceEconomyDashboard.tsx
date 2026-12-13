import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { builtinResources } from '../../domain/civilization-resources'
import type { CityDraft } from '../../domain/layout'
import {
  presentResourceDashboard,
  type DashboardReading,
  type LifecycleLink,
  type ResourceDashboardRow,
} from '../../domain/resource-dashboard'
import { surfaceFreshwaterResourceId } from '../../domain/water-storage'
import type { ResourceFlow } from '../../domain/types'
import controls from '../../shared/ui/controls.module.css'
import styles from './ResourceEconomyDashboard.module.css'

const catalog = builtinResources.map((item) => ({ id: item.id, name: item.name }))

export function ResourceEconomyDashboard({ cityId, draft, flows }: { cityId: string; draft: CityDraft; flows: readonly ResourceFlow[] }) {
  const dashboard = useMemo(() => presentResourceDashboard({ draft, flows, catalog }), [draft, flows])
  const [selectedId, setSelectedId] = useState(surfaceFreshwaterResourceId)
  const selected = dashboard.resources.find((row) => row.resourceTypeId === selectedId) ?? dashboard.resources[0]

  return (
    <div className={styles.board}>
      <header className={styles.header}>
        <h2>Resource economy</h2>
        <p className={controls.muted}>This view reads the electricity day balance, the surface-freshwater reports, and any stored production process. It does not allocate, and it does not write the city. A missing figure stays unset. A dashed connection is not a delivered quantity. A production building is not production. Food, heat, waste, and materials are not calculated.</p>
        <ul className={styles.legend} aria-label="Relationship legend">
          <li><span className={styles.arrow}>→</span> Operational flow, with a calculated quantity</li>
          <li><span className={styles.dashed}>—</span> Infrastructure, configuration, demand, or allocation. No operational quantity</li>
          <li><span className={styles.gap}>·</span> Planned. The connection is not in the city</li>
        </ul>
      </header>
      <section className={styles.cards} aria-label="City overview">
        <Card label="Population" reading={dashboard.population.people} unit="people" note={dashboard.population.missingHeadcount > 0 ? `${dashboard.population.missingHeadcount} record${dashboard.population.missingHeadcount === 1 ? '' : 's'} ha${dashboard.population.missingHeadcount === 1 ? 's' : 've'} no headcount. That is not zero, and buildings are not people.` : 'Entered headcounts only. Buildings are not people.'} />
        <Card label="Residential buildings" reading={{ state: 'value', value: dashboard.population.habitatCount }} unit="habitats" note="A count of buildings. It is not a headcount." />
        <Card label="Configured demands" reading={{ state: 'value', value: dashboard.demandCount }} unit={dashboard.demandCount === 1 ? 'record' : 'records'} note="A count of demand records. It is not a quantity." />
        <Card label="Residential request" reading={dashboard.residentialRequested} unit="m³" note="Surface freshwater only, and only when that allocation is ready." />
        <Card label="Essential request" reading={dashboard.essentialRequested} unit="m³" note="Surface freshwater only. Essential is a label, not a priority." />
        <Card label="Production processes" reading={{ state: 'value', value: dashboard.production.processCount }} unit={dashboard.production.processCount === 1 ? 'process' : 'processes'} note={`${dashboard.production.facilityCount} buildings can hold a process. The count of buildings is not output.`} />
      </section>
      <section>
        <h3>Production</h3>
        {dashboard.production.lines.length === 0 ? <p className={controls.muted}>Production is not configured. A workshop or a production facility does not create a recipe.</p> : (
          <ul className={styles.list}>
            {dashboard.production.lines.map((line) => (
              <li key={line.id}>
                <ObjectLink cityId={cityId} objectId={line.objectId} name={line.objectName} />
                <span>{line.processType}. {line.status}. {line.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={styles.split}>
        <div>
          <h3>Population records</h3>
          {dashboard.population.records.length === 0 ? <p className={controls.muted}>No population record is stored.</p> : (
            <ul className={styles.list}>
              {dashboard.population.records.map((record) => (
                <li key={record.id}>
                  <ObjectLink cityId={cityId} objectId={record.objectId} name={record.objectName} />
                  <span>{readingText(record.count, 'people')}</span>
                </li>
              ))}
            </ul>
          )}
          <h3>Essential services</h3>
          {dashboard.services.length === 0 ? <p className={controls.muted}>No healthcare or education building is stored.</p> : (
            <ul className={styles.list}>
              {dashboard.services.map((service) => (
                <li key={service.objectId}>
                  <ObjectLink cityId={cityId} objectId={service.objectId} name={`${service.objectName} (${service.facilityType})`} />
                  <span>{readingText(service.requested, service.unitId)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3>Readiness</h3>
          <ul className={styles.list}>
            {dashboard.resources.filter((row) => row.resourceTypeId === 'resource:electricity' || row.resourceTypeId === surfaceFreshwaterResourceId || row.resourceTypeId === 'resource:potable-water').map((row) => (
              <li key={row.resourceTypeId}>
                <span>{row.name}</span>
                <Status status={row.status} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section>
        <h3>Resources</h3>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Supply</th>
                <th>Requested</th>
                <th>Allocated or delivered</th>
                <th>Consumption</th>
                <th>Unmet</th>
                <th>Remaining</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.resources.map((row) => (
                <tr key={row.resourceTypeId} className={row.resourceTypeId === selected?.resourceTypeId ? styles.selected : undefined} onClick={() => setSelectedId(row.resourceTypeId)}>
                  <th scope="row">{row.name}<span className={styles.id}>{row.resourceTypeId}</span></th>
                  <td>{readingText(row.supply, row.unit)}</td>
                  <td>{readingText(row.requested, row.unit)}</td>
                  <td>{readingText(row.allocated, row.unit)}</td>
                  <td>{readingText(row.consumption, row.unit)}</td>
                  <td>{readingText(row.unmet, row.unit)}</td>
                  <td>{readingText(row.remaining, row.unit)}</td>
                  <td><Status status={row.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected ? <ResourceDetail cityId={cityId} row={selected} /> : null}
    </div>
  )
}

function ResourceDetail({ cityId, row }: { cityId: string; row: ResourceDashboardRow }) {
  const [stageId, setStageId] = useState(row.stages[0]?.id)
  const selectedStage = row.stages.find((stage) => stage.id === stageId)
  return (
    <section className={styles.detail} aria-label={`${row.name} detail`}>
      <h3>{row.name}</h3>
      <p>{row.statusReason}</p>
      {row.productionDetail ? <p>{row.productionDetail}</p> : null}
      <p className={controls.muted}>Unit: {row.unit ?? 'Not set'}. Interval: {row.interval ?? 'Not set'}.</p>
      <h3>Lifecycle</h3>
      <Lifecycle row={row} selectedId={stageId} onSelect={setStageId} />
      <h3>Infrastructure</h3>
      {row.infrastructure.length === 0 ? <p className={controls.muted}>No infrastructure account is stored for this resource.</p> : (
        <ul className={styles.list}>
          {row.infrastructure.map((item) => <li key={item.name}><span>{item.name}</span><span>{item.state}. {item.detail}</span></li>)}
        </ul>
      )}
      <h3>Demand and allocation</h3>
      <Comparison requested={row.requested} allocated={row.allocated} unit={row.unit} />
      {row.demands.length === 0 ? <p className={controls.muted}>No demand record cites this resource.</p> : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr><th>Consumer</th><th>Basis</th><th>Priority</th><th>Requested</th><th>Allocated</th><th>Consumption</th><th>Unmet</th></tr>
            </thead>
            <tbody>
              {row.demands.map((demand) => (
                <tr key={demand.id}>
                  <th scope="row"><ObjectLink cityId={cityId} objectId={demand.objectId} name={demand.objectName} /></th>
                  <td>{demand.basis}{demand.category ? ` · ${demand.category}` : ''}</td>
                  <td>{demand.priority === undefined ? 'Not set' : String(demand.priority)}</td>
                  <td>{readingText(demand.requested, row.unit)}</td>
                  <td>{readingText(demand.allocated, row.unit)}</td>
                  <td>{readingText(demand.consumption, row.unit)}</td>
                  <td>{readingText(demand.unmet, row.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h3>Accounting</h3>
      {row.checks.length === 0 ? <p className={controls.muted}>No accounting check is defined for this resource.</p> : (
        <ul className={styles.list}>
          {row.checks.map((check) => (
            <li key={check.id}>
              <span>{check.label}</span>
              <span>{check.status}. {check.detail}</span>
            </li>
          ))}
        </ul>
      )}
      {selectedStage ? (
        <div>
          <h3>{selectedStage.label}</h3>
          <p>{selectedStage.detail}</p>
          {selectedStage.objectIds.length === 0 ? <p className={controls.muted}>No city object is stored for this stage.</p> : (
            <ul className={styles.list}>
              {selectedStage.objectIds.map((objectId) => (
                <li key={objectId}><ObjectLink cityId={cityId} objectId={objectId} name={objectId} /></li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
      <h3>Metrics</h3>
      {row.metrics.length === 0 ? <p className={controls.muted}>No metric is defined for this resource.</p> : (
        <ul className={styles.metrics}>
          {row.metrics.map((item) => (
            <li key={item.id}>
              <strong>{item.label}</strong>
              <span>{readingText(item.reading, item.unit)}</span>
              <span className={controls.muted}>{item.formula}. Interval: {item.interval}. Source: {item.source}.</span>
              {item.reading.state !== 'value' ? <span className={controls.muted}>{item.reading.reason}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Lifecycle({ row, selectedId, onSelect }: { row: ResourceDashboardRow; selectedId?: string; onSelect: (id: ResourceDashboardRow['stages'][number]['id']) => void }) {
  return (
    <ol className={styles.lifecycle}>
      {row.stages.map((stage, index) => {
        const link = row.links.find((item) => item.from === stage.id)
        return (
          <li key={stage.id}>
            <button type="button" className={stage.id === selectedId ? `${styles.stage} ${styles.stageSelected}` : styles.stage} data-state={stage.state} onClick={() => onSelect(stage.id)}>
              <span>{stage.label}</span>
              <small>{stage.state}</small>
              <span className={styles.stageDetail}>{stage.detail}</span>
            </button>
            {index < row.stages.length - 1 ? <Connector link={link} /> : null}
          </li>
        )
      })}
    </ol>
  )
}

function Connector({ link }: { link?: LifecycleLink }) {
  if (!link?.drawn) return <span className={styles.gap} title={link?.detail}>{link?.kind === 'planned' ? 'planned' : '·'}<span className={styles.sr}>{link?.detail}</span></span>
  return <span className={link.operational ? styles.arrow : styles.dashed} title={link.detail}>{link.operational ? '→' : '—'} {link.kind}<span className={styles.sr}>{link.detail}</span></span>
}

function Comparison({ requested, allocated, unit }: { requested: DashboardReading; allocated: DashboardReading; unit?: string }) {
  if (requested.state !== 'value' || allocated.state !== 'value') {
    return <p className={controls.muted}>No demand-versus-allocation bar. {requested.state !== 'value' ? reasonOf(requested) : reasonOf(allocated)}</p>
  }
  if (requested.value === 0 && allocated.value === 0) {
    return <p>Requested 0 {unit}. Allocated 0 {unit}. Both are entered results, not missing data.</p>
  }
  const scale = Math.max(requested.value, allocated.value)
  return (
    <div className={styles.bars} aria-label="Requested demand and allocated supply">
      <Bar label="Requested" value={requested.value} scale={scale} unit={unit} />
      <Bar label="Allocated or delivered" value={allocated.value} scale={scale} unit={unit} />
    </div>
  )
}

function Bar({ label, value, scale, unit }: { label: string; value: number; scale: number; unit?: string }) {
  const width = scale === 0 ? 0 : Math.max(0, Math.min(100, (value / scale) * 100))
  return (
    <div>
      <span>{label}: {formatNumber(value)} {unit}</span>
      <div className={styles.track}><div className={styles.fill} style={{ width: `${width}%` }} /></div>
    </div>
  )
}

function Card({ label, reading, unit, note }: { label: string; reading: DashboardReading; unit?: string; note: string }) {
  return (
    <article className={styles.card}>
      <h3>{label}</h3>
      <p className={styles.figure}>{readingText(reading, unit)}</p>
      <p className={controls.muted}>{reading.state === 'value' ? note : reasonOf(reading)}</p>
    </article>
  )
}

function Status({ status }: { status: ResourceDashboardRow['status'] }) {
  return <span className={styles.status} data-status={status}>{status}</span>
}

function ObjectLink({ cityId, objectId, name }: { cityId: string; objectId: string; name: string }) {
  return <Link to={{ pathname: `/editor/${cityId}/objects/${objectId}`, search: '?view=economy' }}>{name}</Link>
}

function readingText(reading: DashboardReading, unit?: string): string {
  if (reading.state === 'value' || reading.state === 'partial') {
    const text = `${formatNumber(reading.value)}${unit ? ` ${unit}` : ''}`
    return reading.state === 'partial' ? `${text} (partial)` : text
  }
  if (reading.state === 'unset') return 'Not set'
  if (reading.state === 'not-implemented') return 'Not implemented'
  return 'Not calculated'
}

function reasonOf(reading: DashboardReading): string {
  return reading.state === 'value' ? '' : reading.reason
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return String(Math.round(value * 1000) / 1000)
}
