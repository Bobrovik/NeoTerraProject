import { useEffect, useRef, useState } from 'react'
import { countries, type MapCountry, type MapRing } from '../../3d/borders'
import { conflictPrecisionColor, type ConflictEvent, type ConflictPrecision } from '../../domain/conflict-events'
import { rgbCss, type CountryShade } from '../../domain/country-shade'
import styles from './PlanetPage.module.css'

type View = { scale: number; x: number; y: number }

export function StatusMap({
  mode,
  shades,
  events,
  onSelectCountry,
  onSelectEvent,
}: {
  mode: 'population' | 'conflicts'
  shades: readonly CountryShade[]
  events: readonly ConflictEvent[]
  onSelectCountry: (country: MapCountry | null) => void
  onSelectEvent: (event: ConflictEvent | null) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null)

  useEffect(() => {
    const surface = canvas.current
    const context = surface?.getContext('2d')
    if (!surface || !context) {
      return
    }
    const width = surface.clientWidth
    const height = surface.clientHeight
    if (width < 2 || height < 2) {
      return
    }
    surface.width = Math.round(width)
    surface.height = Math.round(height)
    const shadeByIso = new Map(shades.map((shade) => [shade.iso, rgbCss(shade.color)]))
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, surface.width, surface.height)
    context.fillStyle = '#071018'
    context.fillRect(0, 0, surface.width, surface.height)
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y)
    for (const country of countries) {
      context.beginPath()
      traceRings(context, country.rings, surface.width, surface.height)
      context.fillStyle = mode === 'population' ? (shadeByIso.get(country.iso) ?? '#3a4248') : 'rgba(8, 16, 24, 0.2)'
      context.fill()
      context.strokeStyle = 'rgba(213, 224, 232, 0.45)'
      context.lineWidth = 1 / view.scale
      context.stroke()
    }
    if (mode === 'conflicts') {
      for (const event of events) {
        const [x, y] = project(event.longitude, event.latitude, surface.width, surface.height)
        context.fillStyle = conflictPrecisionColor[event.precision]
        const size = 3 / view.scale
        context.fillRect(x - size / 2, y - size / 2, size, size)
      }
    }
  }, [events, mode, shades, view])

  const zoomAt = (nextScale: number, anchorX: number, anchorY: number) => {
    setView((current) => {
      const scale = Math.min(8, Math.max(1, nextScale))
      const worldX = (anchorX - current.x) / current.scale
      const worldY = (anchorY - current.y) / current.scale
      return { scale, x: anchorX - worldX * scale, y: anchorY - worldY * scale }
    })
  }

  return (
    <div className={styles.statusMapFrame}>
      <canvas
        ref={canvas}
        className={styles.statusMap}
        role="img"
        aria-label={mode === 'conflicts' ? 'Recorded conflict events' : 'National population figures'}
        onWheel={(event) => {
          event.stopPropagation()
          const rect = event.currentTarget.getBoundingClientRect()
          const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15
          zoomAt(view.scale * factor, event.clientX - rect.left, event.clientY - rect.top)
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { x: event.clientX, y: event.clientY, view, moved: false }
        }}
        onPointerMove={(event) => {
          const current = drag.current
          if (!current) {
            return
          }
          const dx = event.clientX - current.x
          const dy = event.clientY - current.y
          if (Math.hypot(dx, dy) > 3) {
            current.moved = true
          }
          setView({ scale: current.view.scale, x: current.view.x + dx, y: current.view.y + dy })
        }}
        onPointerUp={(event) => {
          const current = drag.current
          drag.current = null
          if (!current || current.moved) {
            return
          }
          const surface = event.currentTarget
          const rect = surface.getBoundingClientRect()
          const localX = event.clientX - rect.left
          const localY = event.clientY - rect.top
          const [longitude, latitude] = unproject(localX, localY, surface.clientWidth, surface.clientHeight, view)
          if (mode === 'conflicts') {
            const hit = nearestEvent(events, surface.clientWidth, surface.clientHeight, view, localX, localY)
            if (hit) {
              onSelectEvent(hit)
              onSelectCountry(null)
              return
            }
          }
          onSelectEvent(null)
          onSelectCountry(countryAt(longitude, latitude))
        }}
      />
      <div className={styles.statusMapTools}>
        <button type="button" onClick={() => zoomAt(view.scale * 1.25, (canvas.current?.clientWidth ?? 0) / 2, (canvas.current?.clientHeight ?? 0) / 2)}>
          Zoom in
        </button>
        <button type="button" onClick={() => zoomAt(view.scale / 1.25, (canvas.current?.clientWidth ?? 0) / 2, (canvas.current?.clientHeight ?? 0) / 2)}>
          Zoom out
        </button>
      </div>
    </div>
  )
}

function traceRings(context: CanvasRenderingContext2D, rings: MapRing[], width: number, height: number) {
  for (const ring of rings) {
    let open = false
    for (let index = 0; index < ring.length; index += 1) {
      const [longitude, latitude] = ring[index]
      if (index > 0 && Math.abs(longitude - ring[index - 1][0]) > 180) {
        open = false
        continue
      }
      const [x, y] = project(longitude, latitude, width, height)
      if (!open) {
        context.moveTo(x, y)
        open = true
      } else {
        context.lineTo(x, y)
      }
    }
  }
}

function project(longitude: number, latitude: number, width: number, height: number): [number, number] {
  return [((longitude + 180) / 360) * width, ((90 - latitude) / 180) * height]
}

function unproject(x: number, y: number, width: number, height: number, view: View): [number, number] {
  const worldX = (x - view.x) / view.scale
  const worldY = (y - view.y) / view.scale
  return [(worldX / width) * 360 - 180, 90 - (worldY / height) * 180]
}

function countryAt(longitude: number, latitude: number): MapCountry | null {
  for (const country of countries) {
    if (country.rings.some((ring) => ringContains(ring, longitude, latitude))) {
      return country
    }
  }
  return null
}

function ringContains(ring: MapRing, longitude: number, latitude: number): boolean {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const [x1, y1] = ring[index]
    const [x0, y0] = ring[previous]
    if (Math.abs(x1 - x0) > 180) {
      continue
    }
    const crosses = (y0 > latitude) !== (y1 > latitude)
    if (crosses && longitude < ((x1 - x0) * (latitude - y0)) / (y1 - y0 || 1e-9) + x0) {
      inside = !inside
    }
  }
  return inside
}

function nearestEvent(
  events: readonly ConflictEvent[],
  width: number,
  height: number,
  view: View,
  localX: number,
  localY: number,
): ConflictEvent | null {
  let best: ConflictEvent | null = null
  let bestDistance = 10
  for (const event of events) {
    const [x, y] = project(event.longitude, event.latitude, width, height)
    const screenX = x * view.scale + view.x
    const screenY = y * view.scale + view.y
    const distance = Math.hypot(screenX - localX, screenY - localY)
    if (distance < bestDistance) {
      best = event
      bestDistance = distance
    }
  }
  return best
}

export const precisionLabels: Record<ConflictPrecision, string> = {
  exact: 'Exact',
  nearby: 'Nearby',
  'area-point': 'Area point',
  international: 'International',
}
