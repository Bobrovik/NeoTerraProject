import { useLayoutEffect, useRef, useState } from 'react'
import {
  brandFrame,
  contourPath,
  frameTopLine,
  musicDeckContour,
  offsetContour,
  skyCorner,
  toolbarEndContours,
  type BrandBox,
  type ContourPoint,
} from './hud-contour'
import styles from './HudContour.module.css'

type ContourKind = 'header' | 'frame' | 'toolbar'

function strokePair(points: ContourPoint[]) {
  return { main: contourPath(points), echo: contourPath(offsetContour(points, 2)) }
}

export function HudContour({ kind }: { kind: ContourKind }) {
  const ref = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [brand, setBrand] = useState<{ logo: BrandBox; text: BrandBox } | null>(null)

  useLayoutEffect(() => {
    const host = ref.current?.parentElement
    if (!host) {
      return
    }
    const read = () => {
      setBox({ w: host.clientWidth, h: host.clientHeight })
      if (kind !== 'header') {
        return
      }
      const logo = host.querySelector('[class*=emblem]')
      const text = host.querySelector('[class*=identityText]')
      if (!logo || !text) {
        return
      }
      const origin = host.getBoundingClientRect()
      const measure = (element: Element): BrandBox => {
        const rect = element.getBoundingClientRect()
        return { x: rect.left - origin.left, width: rect.width, bottom: rect.bottom - origin.top }
      }
      setBrand({ logo: measure(logo), text: measure(text) })
    }
    const observer = new ResizeObserver(read)
    read()
    observer.observe(host)
    const logo = host.querySelector('[class*=emblem]')
    const text = host.querySelector('[class*=identityText]')
    if (logo) {
      observer.observe(logo)
    }
    if (text) {
      observer.observe(text)
    }
    return () => observer.disconnect()
  }, [kind])

  const ready = box.w > 8 && box.h > 8
  const paths = ready ? pathsFor(kind, box.w, box.h, brand) : []

  return (
    <svg ref={ref} className={styles.contour} data-kind={kind} aria-hidden="true">
      {paths.map((path) => (
        <g key={path.main}>
          <path d={path.echo} />
          <path d={path.main} data-hot="true" data-travel={path.travel ? 'true' : undefined} />
          {path.red ? <path d={path.red} data-red="true" /> : null}
        </g>
      ))}
    </svg>
  )
}

export function CanvasSkyLine() {
  const ref = useRef<SVGSVGElement>(null)
  const [line, setLine] = useState('')
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const layout = ref.current?.parentElement
    if (!layout) {
      return
    }
    const read = () => {
      const aside = layout.querySelector('aside')
      const box = layout.getBoundingClientRect()
      const asideLeft = aside ? aside.getBoundingClientRect().left - box.left : box.width
      const span = window.innerWidth - box.left
      const viewRight = Math.max(48, asideLeft - 12)
      const points = skyCorner(viewRight, span).map((point) => ({ x: point.x, y: point.y + 8 }))
      setWidth(span)
      setLine(contourPath(points))
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(layout)
    window.addEventListener('resize', read)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', read)
    }
  }, [])

  return (
    <svg ref={ref} className={styles.sky} width={width} height={24} aria-hidden="true">
      <path d={line} data-hot="true" />
    </svg>
  )
}

export function MusicDeckLine() {
  const ref = useRef<SVGSVGElement>(null)
  const [figure, setFigure] = useState<{ solid: string; x1: number; x2: number; y: number } | null>(null)

  useLayoutEffect(() => {
    const deck = ref.current?.parentElement
    if (!deck) {
      return
    }
    const read = () => {
      const title = deck.querySelector('p')
      const wave = deck.querySelector('canvas')
      const play = deck.querySelector('button')
      if (!title || !wave || !play) {
        return
      }
      const origin = deck.getBoundingClientRect()
      const titleBox = title.getBoundingClientRect()
      const waveBox = wave.getBoundingClientRect()
      const playBox = play.getBoundingClientRect()
      const contour = musicDeckContour(titleBox.width, waveBox.width, playBox.left - origin.left)
      const end = contour.points[contour.points.length - 1]
      setFigure({ solid: contourPath(contour.points), x1: end.x, x2: contour.fadeTo, y: end.y })
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(deck)
    return () => observer.disconnect()
  }, [])

  return (
    <svg ref={ref} className={styles.contour} aria-hidden="true">
      {figure ? (
        <>
          <defs>
            <linearGradient id="deck-fade" gradientUnits="userSpaceOnUse" x1={figure.x1} x2={figure.x2} y1={figure.y} y2={figure.y}>
              <stop offset="0%" stopColor="#7ee7ff" stopOpacity="1" />
              <stop offset="100%" stopColor="#7ee7ff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={figure.solid} data-hot="true" />
          <line x1={figure.x1} x2={figure.x2} y1={figure.y} y2={figure.y} stroke="url(#deck-fade)" />
        </>
      ) : null}
    </svg>
  )
}

function pathsFor(kind: ContourKind, width: number, height: number, brand: { logo: BrandBox; text: BrandBox } | null) {
  if (kind === 'header' && brand) {
    const contour = brandFrame(width, height, brand.logo, brand.text)
    return [
      { ...strokePair(contour.steps), red: contourPath(contour.steps.slice(1, 3)), travel: false },
      { ...strokePair(contour.branch), red: undefined, travel: false },
    ]
  }
  if (kind === 'frame') {
    return [{ ...strokePair(frameTopLine(width)), red: undefined, travel: false }]
  }
  const ends = toolbarEndContours(width, height)
  return [
    { ...strokePair(ends.left), red: undefined, travel: false },
    { ...strokePair(ends.right), red: undefined, travel: false },
  ]
}
