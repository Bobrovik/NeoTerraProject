import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Camera, DoubleSide, InstancedMesh, LineSegments, MeshBasicMaterial, Object3D, Quaternion, ShaderMaterial, Vector3 } from 'three'
import { displayPose, globeRadiusForAltitude, observedHeading, type AircraftCategory, type AircraftFix, type AircraftState } from '../domain/aircraft'
import { latLonToVector3 } from '../domain/geo'

const MAX_AIRCRAFT = 12_000
const MAX_TRAIL_VERTICES = 480_000
const nose = new Vector3()
const radial = new Vector3()
const east = new Vector3()
const north = new Vector3()
const forward = new Vector3()
const pole = new Vector3(0, 1, 0)
const scratch = new Object3D()
const targetRotation = new Quaternion()
const cameraDirection = new Vector3()

export function AircraftLayer({
  aircraft,
  showTrails,
  category,
  selectedId,
  onSelect,
}: {
  aircraft: AircraftState[]
  showTrails: boolean
  category: AircraftCategory | 'all'
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const planes = useRef<InstancedMesh>(null)
  const markers = useRef<InstancedMesh>(null)
  const trails = useRef<LineSegments>(null)
  const aircraftRef = useRef(aircraft)
  const rotations = useRef(new Map<string, Quaternion>())
  const directedIds = useRef<string[]>([])
  const trailClock = useRef(0)
  const selectedRef = useRef(selectedId)
  aircraftRef.current = aircraft
  selectedRef.current = selectedId
  const planeGeometry = useMemo(planeShape, [])
  const markerGeometry = useMemo(() => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([
    0, 0, -0.7, 0.22, 0, 0.35, -0.22, 0, 0.35,
  ]), 3)), [])
  const planeMaterial = useMemo(() => new MeshBasicMaterial({ color: '#f7fbff', side: DoubleSide, transparent: true, opacity: 0.88, depthWrite: false }), [])
  const markerMaterial = useMemo(() => new MeshBasicMaterial({ color: '#d5e0e8', transparent: true, opacity: 0.62, depthWrite: false }), [])
  const trailGeometry = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(MAX_TRAIL_VERTICES * 3), 3))
    geometry.setAttribute('alpha', new BufferAttribute(new Float32Array(MAX_TRAIL_VERTICES), 1))
    geometry.setDrawRange(0, 0)
    return geometry
  }, [])
  const trailMaterial = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uOpacity: { value: 0.42 } },
    vertexShader: 'attribute float alpha; varying float vAlpha; void main() { vAlpha = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uOpacity; varying float vAlpha; void main() { gl_FragColor = vec4(0.93, 0.97, 1.0, vAlpha * uOpacity); }',
  }), [])
  useLayoutEffect(() => () => {
    planeGeometry.dispose()
    markerGeometry.dispose()
    planeMaterial.dispose()
    markerMaterial.dispose()
    trailGeometry.dispose()
    trailMaterial.dispose()
  }, [markerGeometry, markerMaterial, planeGeometry, planeMaterial, trailGeometry, trailMaterial])

  useFrame((state, delta) => {
    const now = Date.now()
    const distance = state.camera.position.length()
    const visible = aircraftRef.current.filter((item) => category === 'all' || item.category === category)
    const directed: AircraftState[] = []
    const undirected: AircraftState[] = []
    for (const item of visible) {
      if (!inFrontOfCamera(item, now, state.camera)) {
        continue
      }
      if (observedHeading(item) === null) {
        undirected.push(item)
      } else {
        directed.push(item)
      }
    }
    directedIds.current = directed.map((item) => item.id)
    place(planes.current, directed, now, rotations.current, true, selectedRef.current, distance)
    place(markers.current, undirected, now, rotations.current, false, selectedRef.current, distance)
    trailMaterial.uniforms.uOpacity.value = trailOpacity(distance)
    trailClock.current += delta
    if (!showTrails) {
      trails.current?.geometry.setDrawRange(0, 0)
      return
    }
    if (trailClock.current > 0.45) {
      trailClock.current = 0
      writeTrails(trails.current, visible, now, state.camera)
    }
  })

  return (
    <group>
      <instancedMesh
        ref={planes}
        args={[planeGeometry, planeMaterial, MAX_AIRCRAFT]}
        frustumCulled={false}
        renderOrder={6}
        onClick={(event) => {
          event.stopPropagation()
          const index = event.instanceId
          const id = index === undefined ? undefined : directedIds.current[index]
          if (id) {
            onSelect(id)
          }
        }}
      />
      <instancedMesh ref={markers} args={[markerGeometry, markerMaterial, MAX_AIRCRAFT]} frustumCulled={false} renderOrder={6} />
      <lineSegments ref={trails} geometry={trailGeometry} material={trailMaterial} frustumCulled={false} renderOrder={5} raycast={() => null} />
    </group>
  )
}

function place(mesh: InstancedMesh | null, items: AircraftState[], now: number, rotations: Map<string, Quaternion>, alignHeading: boolean, selectedId: string | null, distance: number) {
  if (!mesh) {
    return
  }
  const count = Math.min(items.length, MAX_AIRCRAFT)
  mesh.count = count
  for (let index = 0; index < count; index += 1) {
    const item = items[index]
    const pose = displayPose(item, now)
    const position = latLonToVector3(pose.latitude, pose.longitude, globeRadiusForAltitude(pose.altitudeMeters) + 0.004)
    scratch.position.set(position.x, position.y, position.z)
    scratch.scale.setScalar(markerScale(distance, alignHeading, item.id === selectedId))
    const heading = alignHeading ? observedHeading(item) : null
    if (heading === null) {
      scratch.quaternion.identity()
    } else {
      orient(position, heading, targetRotation)
      const current = rotations.get(item.id) ?? targetRotation.clone()
      current.slerp(targetRotation, 0.2)
      rotations.set(item.id, current)
      scratch.quaternion.copy(current)
    }
    scratch.updateMatrix()
    mesh.setMatrixAt(index, scratch.matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
}

function writeTrails(lines: LineSegments | null, items: AircraftState[], now: number, camera: Camera) {
  if (!lines) {
    return
  }
  const position = lines.geometry.getAttribute('position') as BufferAttribute
  const alpha = lines.geometry.getAttribute('alpha') as BufferAttribute
  const ranked = items
    .map((item) => ({ item, facing: facing(item, now, camera) }))
    .filter((entry) => entry.facing > 0.02 && entry.item.fixes.length > 0)
    .sort((a, b) => b.facing - a.facing)
  let vertex = 0
  for (const entry of ranked) {
    const samples = trailPoints(entry.item, now)
    if (samples.length < 2) {
      continue
    }
    const needed = (samples.length - 1) * 2
    if (vertex + needed > position.count) {
      continue
    }
    vertex = appendTrail(position, alpha, vertex, samples)
  }
  position.needsUpdate = true
  alpha.needsUpdate = true
  lines.geometry.setDrawRange(0, vertex)
}

function trailPoints(item: AircraftState, now: number): Array<AircraftFix & { estimated: boolean }> {
  const observed = item.fixes.map((fix) => ({ ...fix, estimated: false }))
  const pose = displayPose(item, now)
  const last = observed.at(-1)
  if (!pose.estimated || !last) {
    return observed
  }
  return [...observed, { latitude: pose.latitude, longitude: pose.longitude, altitudeMeters: pose.altitudeMeters, timeMs: now, estimated: true }]
}

const arcFrom = new Vector3()
const arcTo = new Vector3()
const arcLeft = new Vector3()
const arcRight = new Vector3()

function appendTrail(position: BufferAttribute, alpha: BufferAttribute, start: number, samples: Array<AircraftFix & { estimated: boolean }>): number {
  let vertex = start
  const span = samples.length - 1
  for (let step = 1; step < samples.length; step += 1) {
    const from = samples[step - 1]
    const to = samples[step]
    const fromAlong = (step - 1) / span
    const toAlong = step / span
    const pieces = arcPieces(from, to)
    for (let piece = 1; piece <= pieces; piece += 1) {
      if (vertex + 2 > position.count) {
        return vertex
      }
      const previousT = (piece - 1) / pieces
      const nextT = piece / pieces
      placeArc(position, alpha, vertex, from, to, previousT, fromAlong + (toAlong - fromAlong) * previousT)
      placeArc(position, alpha, vertex + 1, from, to, nextT, fromAlong + (toAlong - fromAlong) * nextT)
      vertex += 2
    }
  }
  return vertex
}

function arcPieces(from: AircraftFix, to: AircraftFix): number {
  const start = latLonToVector3(from.latitude, from.longitude, 1)
  const end = latLonToVector3(to.latitude, to.longitude, 1)
  arcFrom.set(start.x, start.y, start.z)
  arcTo.set(end.x, end.y, end.z)
  const angle = arcFrom.angleTo(arcTo)
  return angle > 0.02 ? 3 : 1
}

function placeArc(position: BufferAttribute, alpha: BufferAttribute, index: number, from: AircraftFix, to: AircraftFix, t: number, along: number) {
  const start = latLonToVector3(from.latitude, from.longitude, 1)
  const end = latLonToVector3(to.latitude, to.longitude, 1)
  arcLeft.set(start.x, start.y, start.z)
  arcRight.set(end.x, end.y, end.z)
  const angle = arcLeft.angleTo(arcRight)
  if (angle < 1e-5) {
    arcLeft.lerp(arcRight, t)
  } else {
    const sin = Math.sin(angle)
    const left = Math.sin((1 - t) * angle) / sin
    const right = Math.sin(t * angle) / sin
    arcLeft.multiplyScalar(left).addScaledVector(arcRight, right)
  }
  const altitude = (from.altitudeMeters ?? 0) + ((to.altitudeMeters ?? from.altitudeMeters ?? 0) - (from.altitudeMeters ?? 0)) * t
  const radius = globeRadiusForAltitude(altitude) + 0.003
  arcLeft.normalize().multiplyScalar(radius)
  position.setXYZ(index, arcLeft.x, arcLeft.y, arcLeft.z)
  alpha.setX(index, along * along)
}

function markerScale(distance: number, directed: boolean, selected: boolean): number {
  const closeness = 1 - Math.min(1, Math.max(0, (distance - 1.5) / 4.5))
  const zoom = 0.42 + closeness * 0.85
  const base = directed ? 0.007 : 0.0035
  return base * zoom * (selected ? 1.55 : 1)
}

function trailOpacity(distance: number): number {
  const closeness = 1 - Math.min(1, Math.max(0, (distance - 1.5) / 4.5))
  return 0.22 + closeness * 0.5
}

function inFrontOfCamera(item: AircraftState, now: number, camera: Camera): boolean {
  return facing(item, now, camera) > 0.04
}

function facing(item: AircraftState, now: number, camera: Camera): number {
  const pose = displayPose(item, now)
  const position = latLonToVector3(pose.latitude, pose.longitude, 1)
  cameraDirection.copy(camera.position).normalize()
  const length = Math.hypot(position.x, position.y, position.z) || 1
  return (position.x * cameraDirection.x + position.y * cameraDirection.y + position.z * cameraDirection.z) / length
}

function orient(position: { x: number; y: number; z: number }, headingDegrees: number, output: Quaternion) {
  radial.set(position.x, position.y, position.z).normalize()
  east.crossVectors(pole, radial)
  if (east.lengthSq() < 1e-6) {
    output.identity()
    return
  }
  east.normalize()
  north.crossVectors(radial, east).normalize()
  const heading = headingDegrees * (Math.PI / 180)
  forward.copy(north).multiplyScalar(Math.cos(heading)).addScaledVector(east, Math.sin(heading))
  nose.copy(radial).add(forward)
  scratch.up.copy(radial)
  scratch.position.set(position.x, position.y, position.z)
  scratch.lookAt(nose)
  output.copy(scratch.quaternion)
}

function planeShape(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([
    0, 0, -1.4, 0.16, 0, 0.15, -0.16, 0, 0.15,
    0, 0.12, -0.2, 0, -0.04, 0.2, 0, 0, -1.2,
    -1.15, 0, 0.25, 1.15, 0, 0.25, 0, 0, -0.15,
    -0.34, 0, 0.85, 0.34, 0, 0.85, 0, 0.08, 0.45,
  ]), 3))
  return geometry
}
