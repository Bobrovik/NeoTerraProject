import { Suspense, Component, useMemo, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { Box3, Vector3 } from 'three'
import type { SupplyTone } from '../domain/energy-view'
import { habitatParts, isResidentialHabitat } from '../domain/habitat-geometry'
import { isSolarFacility, solarParts } from '../domain/solar-geometry'
import { modelFit, primitiveFallback } from '../domain/model'
import type { CityObject, PrimitiveRepresentation, Vec3 } from '../domain/types'

const toneColor: Record<SupplyTone, string> = {
  supplied: '#6ea884',
  partial: '#d0b36a',
  deficit: '#d08a6a',
  generating: '#e0c56a',
}

type MeshProps = {
  object: CityObject
  selected: boolean
  energyTone?: SupplyTone
  onSelect: (objectId: string) => void
  onPointerDown?: () => void
}

export function CityObjectMesh(props: MeshProps) {
  const { object } = props
  if (isResidentialHabitat(object) && object.representation.kind !== 'model') {
    return <HabitatMesh {...props} />
  }
  if (isSolarFacility(object) && object.representation.kind !== 'model') {
    return <SolarMesh {...props} />
  }
  if (object.representation.kind !== 'model') {
    return <PrimitiveMesh {...props} appearance={object.representation} />
  }
  const appearance = primitiveFallback(object.representation)
  return (
    <ModelBoundary key={object.representation.url} fallback={<PrimitiveMesh {...props} appearance={appearance} />}>
      <Suspense fallback={<PrimitiveMesh {...props} appearance={appearance} />}>
        <ModelMesh {...props} url={object.representation.url} />
      </Suspense>
    </ModelBoundary>
  )
}

function HabitatMesh({ object, selected, energyTone, onSelect, onPointerDown }: MeshProps) {
  const { position, rotation, size } = object.placement
  const color = object.representation.kind === 'primitive' ? object.representation.color : primitiveFallback(object.representation).color
  const parts = habitatParts(size)
  const quiet = { raycast: () => undefined }
  return (
    <group position={[position.x, position.y, position.z]} rotation={[rotation.x, rotation.y, rotation.z]}>
      <mesh {...pointerProps(object.id, onSelect, onPointerDown)}>
        <boxGeometry args={[size.x, size.y, size.z]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh position={[0, parts.plinth.yOffset, 0]} {...quiet}>
        <boxGeometry args={[parts.plinth.x, parts.plinth.y, parts.plinth.z]} />
        <meshStandardMaterial color="#5e7d6c" roughness={0.86} />
      </mesh>
      <mesh position={[0, parts.body.yOffset, 0]} {...quiet}>
        <boxGeometry args={[parts.body.x, parts.body.y, parts.body.z]} />
        <meshStandardMaterial color={selected ? '#f4f7fb' : color} emissive={energyTone ? toneColor[energyTone] : '#000000'} emissiveIntensity={selected ? 0.35 : energyTone ? 0.35 : 0} roughness={0.74} />
      </mesh>
      {parts.floors.map((floor) => (
        <mesh key={`floor:${floor.yOffset}`} position={[0, floor.yOffset, 0]} {...quiet}>
          <boxGeometry args={[floor.x, floor.y, floor.z]} />
          <meshStandardMaterial color="#3f5c4e" roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, parts.roof.yOffset, 0]} {...quiet}>
        <boxGeometry args={[parts.roof.x, parts.roof.y, parts.roof.z]} />
        <meshStandardMaterial color="#5d7d6b" roughness={0.8} />
      </mesh>
      <mesh position={[0, parts.ridge.yOffset, 0]} {...quiet}>
        <boxGeometry args={[parts.ridge.x, parts.ridge.y, parts.ridge.z]} />
        <meshStandardMaterial color="#3e5648" roughness={0.78} />
      </mesh>
      {parts.windows.map((window) => (
        <mesh key={`${window.x}:${window.y}:${window.z}`} position={[window.x, window.y, window.z]} {...quiet}>
          <boxGeometry args={[window.width, window.height, window.depth]} />
          <meshStandardMaterial color="#d7e7f2" emissive="#9bb4c6" emissiveIntensity={0.18} roughness={0.28} metalness={0.04} />
        </mesh>
      ))}
      <mesh position={[parts.door.x, parts.door.y, parts.door.z]} {...quiet}>
        <boxGeometry args={[parts.door.width, parts.door.height, parts.door.depth]} />
        <meshStandardMaterial color="#2f4038" roughness={0.7} />
      </mesh>
      {selected ? <SelectionFrame size={size} /> : null}
      {energyTone ? <EnergyFrame size={size} color={toneColor[energyTone]} /> : null}
    </group>
  )
}

function SolarMesh({ object, selected, energyTone, onSelect, onPointerDown }: MeshProps) {
  const { position, rotation, size } = object.placement
  const parts = solarParts(size)
  const quiet = { raycast: () => undefined }
  const tone = energyTone ? toneColor[energyTone] : '#000000'
  return (
    <group position={[position.x, position.y, position.z]} rotation={[rotation.x, rotation.y, rotation.z]}>
      <mesh {...pointerProps(object.id, onSelect, onPointerDown)}>
        <boxGeometry args={[size.x, size.y, size.z]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh position={[parts.pad.xOffset, parts.pad.yOffset, parts.pad.zOffset]} {...quiet}>
        <boxGeometry args={[parts.pad.x, parts.pad.y, parts.pad.z]} />
        <meshStandardMaterial color="#8d8678" roughness={0.9} />
      </mesh>
      <mesh position={[parts.plant.xOffset, parts.plant.yOffset, parts.plant.zOffset]} {...quiet}>
        <boxGeometry args={[parts.plant.x, parts.plant.y, parts.plant.z]} />
        <meshStandardMaterial color={selected ? '#f4f7fb' : '#c4b49a'} emissive={tone} emissiveIntensity={selected ? 0.28 : energyTone ? 0.3 : 0} roughness={0.72} />
      </mesh>
      {parts.supports.map((support) => (
        <mesh key={`leg:${support.xOffset}:${support.zOffset}`} position={[support.xOffset, support.yOffset, support.zOffset]} {...quiet}>
          <boxGeometry args={[support.x, support.y, support.z]} />
          <meshStandardMaterial color="#6e756c" roughness={0.7} />
        </mesh>
      ))}
      {parts.arrays.map((panel) => (
        <mesh key={`panel:${panel.zOffset}`} position={[panel.xOffset, panel.yOffset, panel.zOffset]} rotation={[panel.tilt ?? 0, 0, 0]} {...quiet}>
          <boxGeometry args={[panel.x, panel.y, panel.z]} />
          <meshStandardMaterial color="#1d3d66" roughness={0.35} metalness={0.12} />
        </mesh>
      ))}
      {selected ? <SelectionFrame size={size} /> : null}
      {energyTone ? <EnergyFrame size={size} color={toneColor[energyTone]} /> : null}
    </group>
  )
}

function PrimitiveMesh({ object, selected, energyTone, onSelect, onPointerDown, appearance }: MeshProps & { appearance: PrimitiveRepresentation }) {
  const { position, rotation, size } = object.placement
  return (
    <mesh
      position={[position.x, position.y, position.z]}
      rotation={[rotation.x, rotation.y, rotation.z]}
      {...pointerProps(object.id, onSelect, onPointerDown)}
    >
      {appearance.shape === 'box' ? <boxGeometry args={[size.x, size.y, size.z]} /> : <cylinderGeometry args={[size.x / 2, size.x / 2, size.y, 28]} />}
      <meshStandardMaterial color={selected ? '#f4f7fb' : appearance.color} emissive={selected ? appearance.color : energyTone ? toneColor[energyTone] : '#000000'} emissiveIntensity={selected ? 0.45 : energyTone ? 0.4 : 0} roughness={0.72} />
      {energyTone ? <EnergyFrame size={size} color={toneColor[energyTone]} /> : null}
    </mesh>
  )
}

function ModelMesh({ object, selected, energyTone, onSelect, onPointerDown, url }: MeshProps & { url: string }) {
  const { position, rotation, size } = object.placement
  const gltf = useGLTF(url)
  const fitted = useMemo(() => {
    const clone = gltf.scene.clone(true)
    const bounds = new Box3().setFromObject(clone)
    const fit = modelFit(
      {
        min: { x: bounds.min.x, y: bounds.min.y, z: bounds.min.z },
        max: { x: bounds.max.x, y: bounds.max.y, z: bounds.max.z },
      },
      size,
    )
    return { clone, fit }
  }, [gltf.scene, size])

  return (
    <group position={[position.x, position.y, position.z]} rotation={[rotation.x, rotation.y, rotation.z]} {...pointerProps(object.id, onSelect, onPointerDown)}>
      <group position={[fitted.fit.offset.x, fitted.fit.offset.y, fitted.fit.offset.z]} scale={[fitted.fit.scale.x, fitted.fit.scale.y, fitted.fit.scale.z]}>
        <primitive object={fitted.clone} />
      </group>
      <mesh>
        <boxGeometry args={[size.x, size.y, size.z]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {selected ? <SelectionFrame size={size} /> : null}
      {energyTone ? <EnergyFrame size={size} color={toneColor[energyTone]} /> : null}
    </group>
  )
}

function EnergyFrame({ size, color }: { size: Vec3; color: string }) {
  return (
    <mesh scale={[size.x * 1.08, size.y * 1.08, size.z * 1.08]} raycast={() => null}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color} wireframe />
    </mesh>
  )
}

function SelectionFrame({ size }: { size: Vec3 }) {
  const box = useMemo(() => new Vector3(size.x, size.y, size.z), [size.x, size.y, size.z])
  return (
    <mesh scale={box}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#f4f7fb" wireframe />
    </mesh>
  )
}

function pointerProps(objectId: string, onSelect: (objectId: string) => void, onPointerDown?: () => void) {
  return {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      onSelect(objectId)
    },
    onPointerDown: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      onPointerDown?.()
    },
    onPointerOver: () => {
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      document.body.style.cursor = ''
    },
  }
}

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return this.props.fallback
    }
    return this.props.children
  }
}
