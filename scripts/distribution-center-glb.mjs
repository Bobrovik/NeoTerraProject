import { writeFileSync } from 'node:fs'

const shell = { positions: [], indices: [] }
const glass = { positions: [], indices: [] }

function add(target, positions, indices) {
  const offset = target.positions.length / 3
  target.positions.push(...positions)
  target.indices.push(...indices.map((index) => index + offset))
}

function cylinder(target, radius, y0, y1, segments, colorGroup = target) {
  const positions = []
  const indices = []
  for (let step = 0; step <= segments; step += 1) {
    const angle = (step / segments) * Math.PI * 2
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    positions.push(x, y0, z, x, y1, z)
  }
  for (let step = 0; step < segments; step += 1) {
    const a = step * 2
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  add(colorGroup, positions, indices)
}

function disc(target, radius, y, segments) {
  const positions = [0, y, 0]
  const indices = []
  for (let step = 0; step <= segments; step += 1) {
    const angle = (step / segments) * Math.PI * 2
    positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
  }
  for (let step = 1; step <= segments; step += 1) {
    indices.push(0, step, step + 1)
  }
  add(target, positions, indices)
}

function dome(target, radius, yBase, segments, rings) {
  const positions = []
  const indices = []
  for (let ring = 0; ring <= rings; ring += 1) {
    const phi = (ring / rings) * (Math.PI / 2)
    const y = yBase + Math.sin(phi) * radius
    const band = Math.cos(phi) * radius
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2
      positions.push(Math.cos(angle) * band, y, Math.sin(angle) * band)
    }
  }
  const stride = segments + 1
  for (let ring = 0; ring < rings; ring += 1) {
    for (let step = 0; step < segments; step += 1) {
      const a = ring * stride + step
      indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
    }
  }
  add(target, positions, indices)
}

function petal(target, angle, inner, outer, thickness, y) {
  const dx = Math.cos(angle)
  const dz = Math.sin(angle)
  const px = -dz
  const pz = dx
  const half = thickness / 2
  const corners = [
    [dx * inner + px * half, y, dz * inner + pz * half],
    [dx * outer + px * half, y, dz * outer + pz * half],
    [dx * outer - px * half, y, dz * outer - pz * half],
    [dx * inner - px * half, y, dz * inner - pz * half],
    [dx * inner + px * half, y + 0.35, dz * inner + pz * half],
    [dx * outer + px * half, y + 0.55, dz * outer + pz * half],
    [dx * outer - px * half, y + 0.55, dz * outer - pz * half],
    [dx * inner - px * half, y + 0.35, dz * inner - pz * half],
  ]
  const positions = corners.flat()
  const faces = [
    [0, 1, 2], [0, 2, 3],
    [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1],
    [1, 5, 6], [1, 6, 2],
    [2, 6, 7], [2, 7, 3],
    [3, 7, 4], [3, 4, 0],
  ]
  add(target, positions, faces.flat())
}

disc(shell, 5, 0.05, 48)
cylinder(shell, 5, 0, 0.35, 48)
cylinder(shell, 3.4, 0.35, 1.7, 40)
cylinder(shell, 4.2, 1.55, 1.85, 40)
dome(shell, 3.15, 1.7, 40, 10)
disc(glass, 1.15, 4.7, 24)
for (let petalIndex = 0; petalIndex < 8; petalIndex += 1) {
  petal(shell, (petalIndex / 8) * Math.PI * 2, 3.2, 4.8, 0.55, 0.35)
}

const groups = [shell, glass]
let byteOffset = 0
const bufferParts = []
const accessors = []
const bufferViews = []
const primitives = []

for (const group of groups) {
  const positions = new Float32Array(group.positions)
  const indices = new Uint16Array(group.indices)
  const positionBytes = Buffer.from(positions.buffer)
  const indexBytes = Buffer.from(indices.buffer)
  bufferViews.push({ buffer: 0, byteOffset, byteLength: positionBytes.length, target: 34962 })
  const positionView = bufferViews.length - 1
  byteOffset += positionBytes.length
  bufferViews.push({ buffer: 0, byteOffset, byteLength: indexBytes.length, target: 34963 })
  const indexView = bufferViews.length - 1
  byteOffset += indexBytes.length
  bufferParts.push(positionBytes, indexBytes)
  let min = [Infinity, Infinity, Infinity]
  let max = [-Infinity, -Infinity, -Infinity]
  for (let index = 0; index < positions.length; index += 3) {
    min = min.map((value, axis) => Math.min(value, positions[index + axis]))
    max = max.map((value, axis) => Math.max(value, positions[index + axis]))
  }
  accessors.push({ bufferView: positionView, componentType: 5126, count: positions.length / 3, type: 'VEC3', min, max })
  const positionAccessor = accessors.length - 1
  accessors.push({ bufferView: indexView, componentType: 5123, count: indices.length, type: 'SCALAR' })
  const indexAccessor = accessors.length - 1
  primitives.push({
    attributes: { POSITION: positionAccessor },
    indices: indexAccessor,
    material: primitives.length,
  })
}

const bin = Buffer.concat(bufferParts)
const json = Buffer.from(JSON.stringify({
  asset: { version: '2.0', generator: 'NeoTerra distribution center' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, name: 'Distribution center' }],
  meshes: [{ primitives }],
  materials: [
    { name: 'Shell', pbrMetallicRoughness: { baseColorFactor: [0.82, 0.9, 0.88, 1], metallicFactor: 0.04, roughnessFactor: 0.42 } },
    { name: 'Oculus', pbrMetallicRoughness: { baseColorFactor: [0.55, 0.84, 0.88, 1], metallicFactor: 0.02, roughnessFactor: 0.12 } },
  ],
  accessors,
  bufferViews,
  buffers: [{ byteLength: bin.length }],
}))
const jsonPadded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)])
const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)])
const header = Buffer.alloc(12)
header.write('glTF', 0)
header.writeUInt32LE(2, 4)
header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + binPadded.length, 8)
const jsonHeader = Buffer.alloc(8)
jsonHeader.writeUInt32LE(jsonPadded.length, 0)
jsonHeader.write('JSON', 4)
const binHeader = Buffer.alloc(8)
binHeader.writeUInt32LE(binPadded.length, 0)
binHeader.write('BIN\0', 4)
writeFileSync(new URL('../public/models/distribution-center.glb', import.meta.url), Buffer.concat([header, jsonHeader, jsonPadded, binHeader, binPadded]))
