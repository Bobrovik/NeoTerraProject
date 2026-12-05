import { Html } from '@react-three/drei'
import { useLayoutEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry, Shape, ShapeGeometry } from 'three'
import type { PlanCellDraw, PlanDraw, PlanPoint } from '../domain/city-plan'
import type { PlanFunction } from '../domain/city-plan'

const zoneColor: Record<PlanFunction, string> = {
  core: '#7eb6d6',
  research: '#6aa8c4',
  culture: '#b7a6d4',
  residential: '#7eae93',
  food: '#c2a85a',
  water: '#6e9ec4',
  energy: '#d4b483',
  ecology: '#6d9478',
  transport: '#8e9aa6',
  manufacturing: '#c48a82',
  education: '#8eadd0',
  healthcare: '#c498a4',
  recycling: '#7eaea0',
}

export function PlanOverlay({
  draw,
  selectedRingId,
  selectedSector,
  onSelectCell,
}: {
  draw: PlanDraw
  selectedRingId?: string
  selectedSector?: number
  onSelectCell?: (ringId: string, sector: number) => void
}) {
  return (
    <group>
      {draw.cells.map((cell) => (
        <ZoneFill
          key={`${cell.ringId}:${cell.sector}`}
          cell={cell}
          selected={cell.ringId === selectedRingId && cell.sector === selectedSector}
          onSelect={onSelectCell ? () => onSelectCell(cell.ringId, cell.sector) : undefined}
        />
      ))}
      {draw.ringLines.map((line) => <PlanPolyline key={line.id} points={line.points} color="#9fd4ef" />)}
      {draw.rays.map((ray) => <PlanPolyline key={`sector:${ray.sector}`} points={ray.points} color="#d5e7f2" />)}
      <mesh position={[draw.center.x, 0.3, draw.center.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 3.4, 40]} />
        <meshBasicMaterial color="#e7f6ff" transparent opacity={0.95} depthWrite={false} />
      </mesh>
      {draw.labels.map((label) => (
        <Html key={`${label.text}:${label.point.x}:${label.point.z}`} position={[label.point.x, 1.2, label.point.z]} center zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
          <span style={{ color: '#d7eaf3', fontSize: '11px', letterSpacing: '0.04em', textShadow: '0 1px 2px #05070d', whiteSpace: 'nowrap' }}>{label.text}</span>
        </Html>
      ))}
    </group>
  )
}

function ZoneFill({ cell, selected, onSelect }: { cell: PlanCellDraw; selected: boolean; onSelect?: () => void }) {
  const geometry = useMemo(() => shapeFromOutline(cell.outline), [cell.outline])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh
      geometry={geometry}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, selected ? 0.12 : 0.04, 0]}
      onClick={onSelect ? (event) => {
        event.stopPropagation()
        onSelect()
      } : undefined}
    >
      <meshBasicMaterial color={zoneColor[cell.functionId]} transparent opacity={selected ? 0.46 : 0.2} depthWrite={false} />
    </mesh>
  )
}

function PlanPolyline({ points, color }: { points: PlanPoint[]; color: string }) {
  const geometry = useMemo(() => {
    const count = Math.max(points.length - 1, 0)
    const positions = new Float32Array(count * 6)
    for (let index = 0; index < count; index += 1) {
      const from = points[index]
      const to = points[index + 1]
      if (!from || !to) {
        continue
      }
      const offset = index * 6
      positions[offset] = from.x
      positions[offset + 1] = 0.22
      positions[offset + 2] = from.z
      positions[offset + 3] = to.x
      positions[offset + 4] = 0.22
      positions[offset + 5] = to.z
    }
    const next = new BufferGeometry()
    next.setAttribute('position', new BufferAttribute(positions, 3))
    return next
  }, [points])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  if (points.length < 2) {
    return null
  }
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={color} transparent opacity={0.9} />
    </lineSegments>
  )
}

function shapeFromOutline(outline: PlanPoint[]): ShapeGeometry {
  const shape = new Shape()
  outline.forEach((point, index) => {
    const x = point.x
    const y = -point.z
    if (index === 0) {
      shape.moveTo(x, y)
    } else {
      shape.lineTo(x, y)
    }
  })
  shape.closePath()
  return new ShapeGeometry(shape)
}
