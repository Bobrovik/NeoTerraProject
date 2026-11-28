import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import type { GLTFLoader } from 'three-stdlib'
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Group,
  type Material,
} from 'three'
import styles from './PlanetLogo.module.css'

const logoUrl = '/models/logo.glb'
const dracoDecoderPath = 'https://www.gstatic.com/draco/versioned/decoders/1.5.5/'
const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const arrayTypes = {
  Float32Array,
  Int8Array,
  Int16Array,
  Int32Array,
  Uint8Array,
  Uint16Array,
  Uint32Array,
}

type DracoModule = {
  TRIANGULAR_MESH: number
  DT_FLOAT32: number
  DT_INT8: number
  DT_INT16: number
  DT_INT32: number
  DT_UINT8: number
  DT_UINT16: number
  DT_UINT32: number
  HEAPF32: Float32Array
  Decoder: new () => DracoDecoder
  DecoderBuffer: new () => DracoBuffer
  Mesh: new () => DracoMesh
  destroy: (value: DracoBuffer | DracoDecoder | DracoMesh) => void
  _malloc: (bytes: number) => number
  _free: (pointer: number) => void
}

type DracoDecoder = {
  GetEncodedGeometryType: (buffer: DracoBuffer) => number
  DecodeBufferToMesh: (buffer: DracoBuffer, mesh: DracoMesh) => { ok: () => boolean; error_msg: () => string }
  GetAttributeByUniqueId: (mesh: DracoMesh, id: number) => DracoAttribute
  GetTrianglesUInt32Array: (mesh: DracoMesh, byteLength: number, pointer: number) => void
  GetAttributeDataArrayForAllPoints: (
    mesh: DracoMesh,
    attribute: DracoAttribute,
    type: number,
    byteLength: number,
    pointer: number,
  ) => void
}

type DracoBuffer = { Init: (data: Int8Array, byteLength: number) => void }
type DracoMesh = { ptr: number; num_faces: () => number; num_points: () => number }
type DracoAttribute = { num_components: () => number }

export function PlanetLogo({ placement = 'frame' }: { placement?: 'frame' | 'brand' }) {
  return (
    <div className={placement === 'brand' ? styles.brand : styles.logo} aria-hidden="true">
      <LogoBoundary>
        <Canvas
          camera={{ position: [0, 0.05, 2.6], fov: 32 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true }}
          onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[2, 3, 2]} intensity={1.1} />
          <Suspense fallback={null}>
            <LogoModel />
          </Suspense>
        </Canvas>
      </LogoBoundary>
    </div>
  )
}

function LogoModel() {
  const gltf = useGLTF(logoUrl, false, true, attachLogoDecoder)
  const group = useRef<Group>(null)
  const fitted = useMemo(() => fitLogo(gltf.scene), [gltf.scene])

  useEffect(() => {
    const materials = fitted.materials
    return () => {
      for (const material of materials) {
        material.dispose()
      }
    }
  }, [fitted])

  useFrame((state, delta) => {
    const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 2.2)
    const shimmer = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 6.1 + 1.2)
    const mix = reducedMotion ? 0.7 : pulse * 0.8 + shimmer * 0.2
    if (group.current && !reducedMotion) {
      group.current.rotation.y += delta * 0.55
    }
    for (const material of fitted.materials) {
      material.emissiveIntensity = 0.2 + 0.6 * mix
      material.opacity = 0.72 + 0.28 * mix
    }
  })

  return (
    <group ref={group}>
      <group position={fitted.position} scale={fitted.scale}>
        <primitive object={fitted.scene} />
      </group>
    </group>
  )
}

let logoDecoder: LogoDracoDecoder | null = null

function attachLogoDecoder(loader: GLTFLoader) {
  logoDecoder ??= new LogoDracoDecoder()
  loader.setDRACOLoader(logoDecoder as never)
}

class LogoDracoDecoder {
  private modulePromise: Promise<DracoModule> | null = null

  preload() {
    this.modulePromise ??= loadDracoModule()
    return this.modulePromise
  }

  decodeDracoFile(
    buffer: ArrayBuffer,
    callback: (geometry: BufferGeometry) => void,
    attributeIDs: Record<string, number>,
    attributeTypes: Record<string, string>,
  ) {
    void this.preload()
      .then((draco) => callback(decodeLogoGeometry(draco, buffer, attributeIDs, attributeTypes)))
      .catch((error: unknown) => {
        console.error(error)
      })
  }
}

async function loadDracoModule() {
  const response = await fetch(`${dracoDecoderPath}draco_decoder.js`)
  const source = await response.text()
  const factory = new Function(`${source}; return DracoDecoderModule;`) as () => (config: {
    onModuleLoaded: (module: DracoModule) => void
  }) => void
  return await new Promise<DracoModule>((resolve) => {
    factory()({ onModuleLoaded: resolve })
  })
}

function decodeLogoGeometry(
  draco: DracoModule,
  buffer: ArrayBuffer,
  attributeIDs: Record<string, number>,
  attributeTypes: Record<string, string>,
) {
  const decoder = new draco.Decoder()
  const decoderBuffer = new draco.DecoderBuffer()
  const bytes = new Int8Array(buffer)
  decoderBuffer.Init(bytes, bytes.byteLength)
  const mesh = new draco.Mesh()
  try {
    if (decoder.GetEncodedGeometryType(decoderBuffer) !== draco.TRIANGULAR_MESH) {
      throw new Error('logo.glb is not a triangular Draco mesh')
    }
    const status = decoder.DecodeBufferToMesh(decoderBuffer, mesh)
    if (!status.ok() || mesh.ptr === 0) {
      throw new Error(status.error_msg())
    }
    const geometry = new BufferGeometry()
    for (const name of Object.keys(attributeIDs)) {
      const attributeType = arrayTypes[attributeTypes[name] as keyof typeof arrayTypes]
      const attribute = decoder.GetAttributeByUniqueId(mesh, attributeIDs[name])
      geometry.setAttribute(name, decodeAttribute(draco, decoder, mesh, attributeType, attribute))
    }
    geometry.setIndex(decodeIndex(draco, decoder, mesh))
    return geometry
  } finally {
    draco.destroy(decoderBuffer)
    draco.destroy(decoder)
    draco.destroy(mesh)
  }
}

function decodeIndex(draco: DracoModule, decoder: DracoDecoder, mesh: DracoMesh) {
  const count = mesh.num_faces() * 3
  const byteLength = count * 4
  const pointer = draco._malloc(byteLength)
  decoder.GetTrianglesUInt32Array(mesh, byteLength, pointer)
  const index = new Uint32Array(draco.HEAPF32.buffer as ArrayBuffer, pointer, count).slice()
  draco._free(pointer)
  return new BufferAttribute(index, 1)
}

function decodeAttribute(
  draco: DracoModule,
  decoder: DracoDecoder,
  mesh: DracoMesh,
  attributeType: (typeof arrayTypes)[keyof typeof arrayTypes],
  attribute: DracoAttribute,
) {
  const itemSize = attribute.num_components()
  const count = mesh.num_points() * itemSize
  const byteLength = count * attributeType.BYTES_PER_ELEMENT
  const pointer = draco._malloc(byteLength)
  decoder.GetAttributeDataArrayForAllPoints(mesh, attribute, dracoDataType(draco, attributeType), byteLength, pointer)
  const values = new attributeType(draco.HEAPF32.buffer as ArrayBuffer, pointer, count).slice()
  draco._free(pointer)
  return new BufferAttribute(values, itemSize)
}

function dracoDataType(draco: DracoModule, attributeType: (typeof arrayTypes)[keyof typeof arrayTypes]) {
  switch (attributeType) {
    case Int8Array:
      return draco.DT_INT8
    case Int16Array:
      return draco.DT_INT16
    case Int32Array:
      return draco.DT_INT32
    case Uint8Array:
      return draco.DT_UINT8
    case Uint16Array:
      return draco.DT_UINT16
    case Uint32Array:
      return draco.DT_UINT32
    default:
      return draco.DT_FLOAT32
  }
}

function fitLogo(source: Group) {
  const scene = source.clone(true)
  const materials: MeshStandardMaterial[] = []
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) {
      return
    }
    const sources = Array.isArray(node.material) ? node.material : [node.material]
    const next = sources.map((material) => glowMaterial(material, materials))
    node.material = Array.isArray(node.material) ? next : next[0]
  })
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3())
  const span = Math.max(size.x, size.y, size.z) || 1
  const scale = 1.55 / span
  const center = bounds.getCenter(new Vector3())
  return {
    scene,
    materials,
    scale,
    position: [-center.x * scale, -center.y * scale, -center.z * scale] as [number, number, number],
  }
}

function glowMaterial(material: Material, bucket: MeshStandardMaterial[]): Material {
  const next = material.clone()
  if (next instanceof MeshStandardMaterial) {
    next.emissive = new Color('#9fd4ef')
    next.emissiveIntensity = 0.45
    next.side = DoubleSide
    next.transparent = true
    next.opacity = 1
    bucket.push(next)
  }
  return next
}

class LogoBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

useGLTF.preload(logoUrl, false, true, attachLogoDecoder)
