import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, SoftShadows, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { T } from '../Logo.jsx'
import hdriInterior from '../../assets/hdri-interior.js'
import maderaColor from '../../assets/madera-color.webp'
import maderaRelieve from '../../assets/madera-relieve.webp'

/* Tecla mecánica sobre una mesa de roble, con luz de ventana.
   Quieta: solo se mueve al presionarla.
   estado.current: { presionar (lo pide la puerta), presion (tiempo del clic en el reloj 3D) } */

const tinta = '#0E0E10'
const crema = '#F3F0EA'
const acento = '#E8552D'
const MESA_Y = -0.96
// En celulares: sombras y resolución un poco más livianas (casi no se nota y carga más rápido)
const CHICO = typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches

function aTextura(canvas, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  // Espejado: la repetición no deja costuras visibles
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping
  tex.anisotropy = 8
  return tex
}

/* Roble claro: vetas largas con deformación orgánica, fibras finas y "figura" de
   anillos. Se generó una vez con ruido fBm (color + relieve) y se guardó como
   imagen: calcularlo en cada visita costaba segundos de CPU en celulares. */
function useMadera() {
  const [mapa, relieve] = useTexture([maderaColor, maderaRelieve])
  return useMemo(() => {
    for (const t of [mapa, relieve]) {
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
      t.anisotropy = 8
      t.repeat.set(5, 5)
    }
    mapa.colorSpace = THREE.SRGBColorSpace
    mapa.needsUpdate = relieve.needsUpdate = true
    return { mapa, relieve }
  }, [mapa, relieve])
}

/* Grano fino de plástico PBT (relieve de la tecla, casi imperceptible pero da tacto) */
function texturaGrano() {
  const N = 256
  const c = document.createElement('canvas'); c.width = c.height = N
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(N, N)
  for (let i = 0; i < N * N; i++) {
    const v = 128 + (Math.random() - 0.5) * 90
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const tex = aTextura(c, false)
  tex.repeat.set(5, 5)
  return tex
}

/* Trenzado del cable (relieve en diagonal) */
function texturaTrenzado() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = '#d0d0d0'; ctx.lineWidth = 5
  for (let i = -64; i < 128; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 64, 64); ctx.stroke() }
  ctx.strokeStyle = '#404040'; ctx.lineWidth = 3
  for (let i = -64; i < 128; i += 16) { ctx.beginPath(); ctx.moveTo(i + 64, 0); ctx.lineTo(i, 64); ctx.stroke() }
  const tex = aTextura(c, false)
  tex.repeat.set(48, 1)
  return tex
}

/* Franjas de persiana para el foco (luz proyectada) */
function texturaPersiana() {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 512, 512)
  ctx.filter = 'blur(7px)'
  ctx.fillStyle = '#5a5248'
  for (let y = -20; y < 540; y += 64) ctx.fillRect(-20, y, 552, 24)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ── Geometrías ── */

/* Cuerpo de tecla: se angosta hacia arriba y la cara superior tiene la "cuchara" cilíndrica de una tecla real */
const CUCHARA = 0.045
const cuchara = (x) => CUCHARA * (1 - Math.min(1, (x / 0.8) ** 2))
function geometriaTecla() {
  const g = new RoundedBoxGeometry(2, 1.05, 2, 12, 0.2)
  const pos = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const k = (v.y + 0.525) / 1.05
    const angosta = 1 - 0.2 * k
    v.x *= angosta
    v.z *= angosta
    const peso = Math.min(1, Math.max(0, (v.y - 0.33) / 0.195))
    v.y -= cuchara(v.x) * peso * peso * (3 - 2 * peso)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/* La leyenda sigue la curva de la cuchara */
function geometriaLeyenda() {
  const g = new THREE.PlaneGeometry(1.15, 1.15, 24, 1)
  g.rotateX(-Math.PI / 2)
  g.rotateY(Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, 0.5265 - cuchara(pos.getX(i)))
  g.computeVertexNormals()
  return g
}

function texturaLeyenda() {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const ctx = c.getContext('2d')
  ctx.translate(512, 512)
  ctx.scale(0.84, 0.84)
  ctx.translate(-264, 335)
  ctx.fillStyle = crema
  ctx.fill(new Path2D(T))
  ctx.fillStyle = acento
  ctx.beginPath(); ctx.arc(425, -88, 88, 0, Math.PI * 2); ctx.fill()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/* ── Escena ── */

function Mesa() {
  const { mapa, relieve } = useMadera()
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0.42]} position={[0, MESA_Y, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial map={mapa} bumpMap={relieve} bumpScale={1.2} roughness={0.55} envMapIntensity={0.35} />
    </mesh>
  )
}

function Cable() {
  const geo = useMemo(() => {
    // Coordenadas locales de la tecla: la mesa está en y = -0.25 (base apoyada)
    const piso = -0.23 + 0.075
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 0.0, -1.3),
      new THREE.Vector3(0.45, -0.08, -1.7),
      new THREE.Vector3(0.7, piso, -2.4),
      new THREE.Vector3(1.8, piso, -3.4),
      new THREE.Vector3(2.5, piso, -5),
      new THREE.Vector3(2.0, piso, -7.4),
      new THREE.Vector3(3.4, piso, -11),
    ])
    return new THREE.TubeGeometry(curva, 220, 0.075, 18, false)
  }, [])
  const trenzado = useMemo(texturaTrenzado, [])
  return (
    <>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#18181B" roughness={0.78} normalMap={trenzado} normalScale={[0.3, 0.3]} envMapIntensity={0.7} />
      </mesh>
      {/* Ficha donde entra el cable */}
      <mesh position={[0.4, 0.0, -1.3]} castShadow>
        <boxGeometry args={[0.34, 0.18, 0.18]} />
        <meshStandardMaterial color="#2A2A2E" roughness={0.45} metalness={0.2} />
      </mesh>
    </>
  )
}

function LuzVentana() {
  const mapa = useMemo(texturaPersiana, [])
  return (
    <spotLight
      position={[-7, 9, 3]}
      angle={0.55}
      penumbra={0.4}
      intensity={260}
      decay={2}
      color="#FFF8F0"
      map={mapa}
    />
  )
}

/* Sombra del objeto: luz direccional desde la misma ventana, con un encuadre
   ajustado a la tecla para que la sombra quede pegada y nítida en el contacto */
function LuzSombra() {
  return (
    <directionalLight
      position={[-5, 7, 2.5]}
      intensity={0.9}
      color="#FFF8F0"
      castShadow
      shadow-mapSize={CHICO ? [1024, 1024] : [2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
      shadow-camera-left={-4}
      shadow-camera-right={4}
      shadow-camera-top={4}
      shadow-camera-bottom={-4}
      shadow-camera-near={1}
      shadow-camera-far={20}
    />
  )
}

function Tecla({ estado }) {
  const tecla = useRef()
  const aspecto = useThree((s) => s.size.width / s.size.height)
  const escala = aspecto < 1 ? Math.max(0.5, aspecto * 1.05) : 1
  const piezas = useMemo(() => ({
    tecla: geometriaTecla(),
    leyenda: geometriaLeyenda(),
    texLeyenda: texturaLeyenda(),
    base: new RoundedBoxGeometry(2.55, 0.5, 2.55, 8, 0.16),
    encastre: new RoundedBoxGeometry(1.86, 0.012, 1.86, 6, 0.2),
    grano: texturaGrano(),
  }), [])

  // La escena es estática: se dibuja solo cuando hace falta (frameloop "demand").
  // La puerta llama a estado.current.invalidar() al presionar y, mientras dura
  // el rebote, cada cuadro pide el siguiente.
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    estado.current.invalidar = invalidate
    return () => { estado.current.invalidar = null }
  }, [estado, invalidate])

  // Solo la presión mueve la tecla: baja y rebota
  useFrame((state) => {
    const e = estado.current
    const ahora = state.clock.elapsedTime
    if (e.presionar && e.presion === null) e.presion = ahora
    let y = 0.1
    if (e.presion !== null) {
      const t = ahora - e.presion
      y = t < 0.08 ? 0.1 - 0.24 * (t / 0.08) : -0.14 + 0.24 * (1 - Math.exp(-(t - 0.08) * 7) * Math.cos((t - 0.08) * 18))
      if (t < 1.4) state.invalidate()
    }
    tecla.current.position.y = y
  })

  return (
    <group position={[0, MESA_Y + 0.23, 0]} scale={escala} rotation={[0, -0.5, 0]}>
      {/* Base (carcasa del switch) apoyada en la mesa */}
      <mesh geometry={piezas.base} castShadow receiveShadow>
        <meshPhysicalMaterial color="#ECE7DE" roughness={0.42} clearcoat={0.3} clearcoatRoughness={0.4} roughnessMap={piezas.grano} />
      </mesh>

      {/* Encastre: la ranura oscura donde entra la tecla */}
      <mesh geometry={piezas.encastre} position={[0, 0.252, 0]}>
        <meshStandardMaterial color="#3B342D" roughness={0.95} />
      </mesh>

      <group ref={tecla} position={[0, 0.1, 0]}>
        <group position={[0, 0.64, 0]}>
          <mesh geometry={piezas.tecla} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#0E0E10"
              roughness={0.58}
              roughnessMap={piezas.grano}
              bumpMap={piezas.grano}
              bumpScale={0.25}
              sheen={0.15}
              sheenColor="#2a2a2e"
              sheenRoughness={0.6}
              envMapIntensity={0.28}
            />
          </mesh>
          <mesh geometry={piezas.leyenda}>
            <meshStandardMaterial map={piezas.texLeyenda} transparent roughness={0.5} polygonOffset polygonOffsetFactor={-4} />
          </mesh>
        </group>
      </group>

      {/* Sombra de contacto bajo la tecla (sobre la base) */}
      <ContactShadows position={[0, 0.254, 0]} scale={2.7} far={0.35} blur={2.8} opacity={0.35} resolution={512} color="#1a1410" />
      <Cable />
    </group>
  )
}

export default function Tecla3D({ estado }) {
  return (
    <Canvas
      frameloop="demand"
      shadows="soft"
      dpr={[1, CHICO ? 1.5 : 2]}
      camera={{ position: [4.6, 5.8, 7.3], fov: 26 }}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
      onCreated={({ camera }) => camera.lookAt(0, -0.25, 0)}
    >
      {/* Sombras con penumbra real: nítidas en el contacto y suaves a medida que se alejan */}
      <SoftShadows size={22} samples={CHICO ? 8 : 14} focus={0.6} />
      <color attach="background" args={['#E6DCCB']} />
      <fog attach="fog" args={['#E6DCCB', 12, 26]} />
      <Environment files={hdriInterior} environmentIntensity={0.7} />
      <ambientLight intensity={0.15} />
      <LuzVentana />
      <LuzSombra />
      <Mesa />
      {/* Sombra de contacto de la base sobre la mesa: que apoye, no que flote */}
      <ContactShadows frames={1} position={[0, MESA_Y + 0.002, 0]} scale={6} far={0.9} blur={1.8} opacity={0.9} resolution={1024} color="#21180f" />
      <Tecla estado={estado} />
    </Canvas>
  )
}
