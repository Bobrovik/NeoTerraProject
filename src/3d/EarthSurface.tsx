import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { Component, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { BackSide, BufferGeometry, RepeatWrapping, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3, type Texture } from 'three'
import { latLonToVector3 } from '../domain/geo'
import { subsolarPoint } from '../domain/solar-position'
import { earthSphereGeometry } from './earth-geometry'

const DAY = '/textures/earth/earth-day.jpg'
const BUMP = '/textures/earth/earth-bump.png'
const WATER = '/textures/earth/earth-water.png'
const NIGHT = '/textures/earth/earth-lights.png'
const CLOUDS = '/textures/earth/earth-clouds.png'

function currentSunDirection(): Vector3 {
  const sun = subsolarPoint(new Date())
  const vector = latLonToVector3(sun.latitude, sun.longitude, 1)
  return new Vector3(vector.x, vector.y, vector.z)
}

const earthVertex = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const earthFragment = `
  uniform sampler2D dayMap;
  uniform sampler2D waterMap;
  uniform sampler2D nightMap;
  uniform vec3 sunDirection;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 sun = normalize(sunDirection);
    vec3 viewDir = normalize(vView);
    float incidence = dot(normalize(vNormal), sun);
    float daylight = smoothstep(-0.02, 0.08, incidence);
    float cityLights = smoothstep(0.02, -0.08, incidence);
    float twilight = smoothstep(-0.04, -0.008, incidence) * (1.0 - smoothstep(0.0, 0.035, incidence));
    vec3 dayColor = texture2D(dayMap, vUv).rgb;
    float sunFacing = pow(clamp(incidence, 0.0, 1.0), 0.5);
    vec3 dayLit = dayColor * (0.05 + 1.26 * daylight) * (0.86 + 0.14 * sunFacing);
    float peak = max(dayLit.r, max(dayLit.g, dayLit.b));
    dayLit /= 1.0 + max(peak - 0.9, 0.0) * 0.8;
    vec3 lightSample = texture2D(nightMap, vUv).rgb;
    float lum = dot(lightSample, vec3(0.2126, 0.7152, 0.0722));
    float mask = pow(smoothstep(0.08, 0.62, lum), 0.7);
    vec2 texel = vec2(2.0 / 2048.0, 2.0 / 1024.0);
    float nearby = 0.0;
    nearby += dot(texture2D(nightMap, vUv + vec2(texel.x, 0.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    nearby += dot(texture2D(nightMap, vUv - vec2(texel.x, 0.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    nearby += dot(texture2D(nightMap, vUv + vec2(0.0, texel.y)).rgb, vec3(0.2126, 0.7152, 0.0722));
    nearby += dot(texture2D(nightMap, vUv - vec2(0.0, texel.y)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float bloom = pow(smoothstep(0.12, 0.75, nearby * 0.25), 0.85);
    float ocean = texture2D(waterMap, vUv).r;
    float land = 1.0 - smoothstep(0.72, 0.95, ocean);
    vec3 city = vec3(1.0, 0.76, 0.42) * (mask * 1.15 + bloom * 0.38) * land * cityLights;
    vec3 geometric = normalize(vNormal);
    float specular = pow(max(dot(reflect(-sun, geometric), viewDir), 0.0), 160.0) * ocean * smoothstep(0.45, 0.85, incidence);
    vec3 color = dayLit + city;
    color += vec3(0.22, 0.4, 0.68) * daylight * sunFacing * 0.045;
    color += vec3(0.2, 0.32, 0.55) * twilight * 0.05;
    color += vec3(0.8, 0.86, 0.92) * specular * 0.18;
    gl_FragColor = vec4(color, 1.0);
  }
`

const atmosphereVertex = `
  varying vec3 vNormalView;
  varying vec3 vNormalWorld;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const cloudVertex = `
  uniform float uvShift;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vUv = uv + vec2(uvShift, 0.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const cloudFragment = `
  uniform sampler2D cloudMap;
  uniform vec3 sunDirection;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  void main() {
    vec4 cloud = texture2D(cloudMap, vUv);
    float daylight = smoothstep(0.02, 0.16, dot(normalize(vNormalWorld), normalize(sunDirection)));
    float alpha = cloud.a * daylight;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(cloud.rgb, alpha * 0.34);
  }
`

const atmosphereFragment = `
  uniform vec3 sunDirection;
  varying vec3 vNormalView;
  varying vec3 vNormalWorld;
  void main() {
    float facing = dot(normalize(vNormalView), vec3(0.0, 0.0, 1.0));
    float rim = pow(clamp(0.58 - facing, 0.0, 1.0), 4.0);
    float sun = smoothstep(0.05, 0.4, dot(normalize(vNormalWorld), normalize(sunDirection)));
    float alpha = rim * sun * 0.72;
    gl_FragColor = vec4(0.22, 0.46, 0.7, alpha);
  }
`

function useOwnedEarthGeometry(): BufferGeometry {
  const geometry = useMemo(() => {
    const next = earthSphereGeometry().clone()
    next.dispose = () => undefined
    return next
  }, [])
  useLayoutEffect(() => () => {
    BufferGeometry.prototype.dispose.call(geometry)
  }, [geometry])
  return geometry
}

function configureTextures(day: Texture, bump: Texture, water: Texture, night: Texture, clouds: Texture, anisotropy: number) {
  for (const texture of [day, night, clouds]) {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = anisotropy
  }
  bump.anisotropy = anisotropy
  water.anisotropy = anisotropy
}

export function SatelliteEarth({ showClouds }: { showClouds: boolean }) {
  const [day, bump, water, night, clouds] = useLoader(TextureLoader, [DAY, BUMP, WATER, NIGHT, CLOUDS])
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())
  useLayoutEffect(() => {
    configureTextures(day, bump, water, night, clouds, Math.min(anisotropy, 8))
  }, [anisotropy, bump, clouds, day, night, water])
  const geometry = useOwnedEarthGeometry()
  const sunDirection = useMemo(() => currentSunDirection(), [])
  useFrame(() => {
    const sun = subsolarPoint(new Date())
    const vector = latLonToVector3(sun.latitude, sun.longitude, 1)
    sunDirection.set(vector.x, vector.y, vector.z)
  })
  const material = useMemo(() => new ShaderMaterial({
    uniforms: {
      dayMap: { value: day },
      waterMap: { value: water },
      nightMap: { value: night },
      sunDirection: { value: sunDirection },
    },
    vertexShader: earthVertex,
    fragmentShader: earthFragment,
  }), [day, night, sunDirection, water])
  useLayoutEffect(() => () => material.dispose(), [material])
  return (
    <>
      <mesh geometry={geometry} material={material} raycast={() => null} />
      <Atmosphere geometry={geometry} sunDirection={sunDirection} />
      {showClouds ? <CloudShell geometry={geometry} map={clouds} sunDirection={sunDirection} /> : null}
    </>
  )
}

function Atmosphere({ geometry, sunDirection }: { geometry: BufferGeometry; sunDirection: Vector3 }) {
  const material = useMemo(() => new ShaderMaterial({
    uniforms: { sunDirection: { value: sunDirection } },
    vertexShader: atmosphereVertex,
    fragmentShader: atmosphereFragment,
    side: BackSide,
    transparent: true,
    depthWrite: false,
  }), [sunDirection])
  useLayoutEffect(() => () => material.dispose(), [material])
  return <mesh geometry={geometry} material={material} scale={1.028} renderOrder={0} raycast={() => null} />
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setReduced(media.matches)
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [])
  return reduced
}

function CloudShell({ geometry, map, sunDirection }: { geometry: BufferGeometry; map: Texture; sunDirection: Vector3 }) {
  const reducedMotion = useReducedMotion()
  const material = useMemo(() => {
    map.wrapS = RepeatWrapping
    return new ShaderMaterial({
      uniforms: {
        cloudMap: { value: map },
        sunDirection: { value: sunDirection },
        uvShift: { value: 0 },
      },
      vertexShader: cloudVertex,
      fragmentShader: cloudFragment,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  }, [map, sunDirection])
  useLayoutEffect(() => () => material.dispose(), [material])
  useFrame((_, delta) => {
    if (!reducedMotion) {
      const shift = material.uniforms.uvShift
      if (shift) {
        shift.value = (Number(shift.value) + delta * 0.012 / (Math.PI * 2)) % 1
      }
    }
  })
  return <mesh geometry={geometry} material={material} scale={1.006} renderOrder={1} raycast={() => null} />
}

export class EarthBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return <PlainOcean />
    }
    return this.props.children
  }
}

export function PlainOcean() {
  const geometry = useOwnedEarthGeometry()
  return (
    <mesh geometry={geometry} raycast={() => null}>
      <meshStandardMaterial color="#0d4a66" roughness={0.9} metalness={0.04} />
    </mesh>
  )
}
