import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three'
import {
  illustrativeSatellites,
  orbitPath,
  orbitPosition,
  type IllustrativeSatellite,
} from '../domain/satellite-tracking'

const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const scratchA = new Vector3()
const scratchB = new Vector3()
const scratchC = new Vector3()

export function SatelliteLayer({
  selectedId,
  onSelect,
}: {
  selectedId: string | null
  onSelect: (id: string | null) => void
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  return (
    <group>
      {illustrativeSatellites.map((satellite) => (
        <OrbitTrack key={`path-${satellite.id}`} satellite={satellite} />
      ))}
      {illustrativeSatellites.map((satellite) => (
        <TrackedSatellite
          key={satellite.id}
          satellite={satellite}
          selected={satellite.id === selectedId}
          highlighted={satellite.id === hoveredId || satellite.id === selectedId}
          onHover={(active) => setHoveredId(active ? satellite.id : null)}
          onSelect={() => onSelect(satellite.id === selectedId ? null : satellite.id)}
        />
      ))}
    </group>
  )
}

function OrbitTrack({ satellite }: { satellite: IllustrativeSatellite }) {
  const positions = useMemo(() => orbitPath(satellite), [satellite])
  const geometry = useMemo(() => {
    const next = new BufferGeometry()
    next.setAttribute('position', new BufferAttribute(positions, 3))
    return next
  }, [positions])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineLoop geometry={geometry} renderOrder={6} raycast={() => null}>
      <lineBasicMaterial color="#5eb9d6" transparent opacity={0.38} depthTest depthWrite={false} />
    </lineLoop>
  )
}

function TrackedSatellite({
  satellite,
  selected,
  highlighted,
  onHover,
  onSelect,
}: {
  satellite: IllustrativeSatellite
  selected: boolean
  highlighted: boolean
  onHover: (active: boolean) => void
  onSelect: () => void
}) {
  const group = useRef<Group>(null)
  const body = useRef<Mesh>(null)
  const elapsed = useRef(0)
  useFrame((_, delta) => {
    elapsed.current += delta
    const current = orbitPosition(satellite, reducedMotion ? 0 : elapsed.current)
    const ahead = orbitPosition(satellite, (reducedMotion ? 0 : elapsed.current) + 18)
    if (!group.current) {
      return
    }
    group.current.position.set(current.x, current.y, current.z)
    scratchA.set(ahead.x - current.x, ahead.y - current.y, ahead.z - current.z).normalize()
    scratchB.set(current.x, current.y, current.z).normalize()
    scratchC.crossVectors(scratchB, scratchA).normalize()
    const matrix = new Matrix4().makeBasis(scratchA, scratchC, scratchB)
    group.current.quaternion.setFromRotationMatrix(matrix)
    if (body.current) {
      const material = body.current.material as MeshStandardMaterial
      material.emissiveIntensity = highlighted ? 0.9 : 0.35
    }
  })
  const scale = satellite.orbitClass === 'GEO' ? 1.35 : satellite.orbitClass === 'MEO' ? 1.1 : 1
  return (
    <group ref={group}>
      <group
        scale={scale}
        onClick={(event) => {
          event.stopPropagation()
          onSelect()
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          onHover(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          onHover(false)
          document.body.style.cursor = ''
        }}
      >
        <mesh ref={body}>
          <boxGeometry args={[0.018, 0.012, 0.012]} />
          <meshStandardMaterial color="#9ab6c8" emissive="#7ee7ff" emissiveIntensity={0.35} metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.014]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.03, 0.004, 0.018]} />
          <meshStandardMaterial color="#25313b" emissive="#42c8f5" emissiveIntensity={0.25} metalness={0.4} roughness={0.4} side={DoubleSide} />
        </mesh>
        <mesh position={[0, 0, -0.014]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.03, 0.004, 0.018]} />
          <meshStandardMaterial color="#25313b" emissive="#42c8f5" emissiveIntensity={0.25} metalness={0.4} roughness={0.4} side={DoubleSide} />
        </mesh>
        {selected ? (
          <mesh raycast={() => null}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshBasicMaterial color="#e32636" transparent opacity={0.18} depthWrite={false} />
          </mesh>
        ) : null}
      </group>
      {highlighted ? (
        <Html center distanceFactor={0.42} style={{ pointerEvents: 'none' }}>
          <span
            style={{
              padding: '2px 6px',
              border: '1px solid rgba(66, 200, 245, 0.65)',
              background: 'rgba(5, 10, 16, 0.82)',
              color: selected ? '#ffd5da' : '#d5e0e8',
              fontFamily: 'var(--mono, monospace)',
              fontSize: 10,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {satellite.id}
          </span>
        </Html>
      ) : null}
    </group>
  )
}
