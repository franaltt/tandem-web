import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { T } from '../Logo.jsx'

/* "De código a producto": la "t." del isotipo nace como malla de líneas
   (el código) flotando sobre el titular. Al bajar se llena desde abajo hasta
   quedar sólida, gira de frente y la cámara entra en la t: la tinta cubre la
   pantalla y la web pasa a Servicios. */

const PROF = 150
const PUNTO = { x: 425, y: -88, r: 88 }
const CAJA = { x0: 14, x1: 513, y0: -674, y1: 4 } // "t." en coordenadas del logo
const C = { x: (CAJA.x0 + CAJA.x1) / 2, y: (CAJA.y0 + CAJA.y1) / 2 }
const ALTO = CAJA.y1 - CAJA.y0
const ASTA = new THREE.Vector3(153 - C.x, -(-400) + C.y, PROF / 2) // frente del asta de la t, local

const tinta = new THREE.Color('#0E0E10')
const acento = new THREE.Color('#E8552D')

const suave = (x) => x * x * (3 - 2 * x)
const tramo = (p, a, b) => suave(Math.min(1, Math.max(0, (p - a) / (b - a))))
const lerp = (a, b, t) => a + (b - a) * t

/* Dos juegos de geometría:
   - "alambre": la versión facetada de siempre, solo para dibujar las líneas
     (el código), así la malla se ve igual que antes.
   - "sólida": curvas con muchos segmentos y bordes redondeados (bisel amplio
     y suave), con normales suavizadas para que la luz corra por los cantos. */
const BISEL = { grosor: 18, tam: 12, desfase: -6, segmentos: 8 }

// suaviza las normales salvo en quiebres de más de 36°
const suavizar = (geo) => toCreasedNormals(geo, Math.PI / 5)

function geometrias() {
  {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${T}"/></svg>`
    const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => p.toShapes(true))

    // Alambre (igual que antes)
    const tAlambre = new THREE.ExtrudeGeometry(shapes, {
      depth: PROF, bevelEnabled: true, bevelThickness: 8, bevelSize: 6, bevelSegments: 2, curveSegments: 10,
    })
    tAlambre.scale(1, -1, -1)
    tAlambre.translate(-C.x, C.y, PROF / 2)
    const puntoAlambre = new THREE.CylinderGeometry(PUNTO.r, PUNTO.r, PROF, 28, 1)
    puntoAlambre.rotateX(Math.PI / 2)
    puntoAlambre.translate(PUNTO.x - C.x, -PUNTO.y + C.y, 0)

    // Sólida: mismo contorno y profundidad total, pero redondeada
    const prof = PROF - BISEL.grosor * 2
    const opciones = {
      depth: prof, bevelEnabled: true, bevelThickness: BISEL.grosor, bevelSize: BISEL.tam,
      bevelOffset: BISEL.desfase, bevelSegments: BISEL.segmentos, curveSegments: 48,
    }
    let t = new THREE.ExtrudeGeometry(shapes, opciones)
    t.scale(1, -1, -1)
    t.translate(-C.x, C.y, prof / 2)
    t = suavizar(t)

    const circulo = new THREE.Shape().absarc(0, 0, PUNTO.r, 0, Math.PI * 2, false)
    let punto = new THREE.ExtrudeGeometry(circulo, { ...opciones, curveSegments: 72 })
    punto.translate(PUNTO.x - C.x, -PUNTO.y + C.y, -prof / 2)
    punto = suavizar(punto)

    return { t, punto, tAlambre, puntoAlambre }
  }
}

function aristas(geometry, color) {
  const g = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geometry, 1))
  const m = new LineMaterial({ color, linewidth: 1.25, transparent: true, opacity: 0, depthTest: false })
  const l = new LineSegments2(g, m)
  l.renderOrder = 2
  return l
}

/* Escena en three.js puro (sin React Three Fiber): el paquete pesa la mitad */
function crearEscena(lienzo, estado) {
  const movil = window.matchMedia('(max-width: 768px)').matches
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, movil ? 1.5 : 2))
  renderer.localClippingEnabled = true
  const escena = new THREE.Scene()
  const camara = new THREE.PerspectiveCamera(32, 1, 0.05, 1000)
  camara.position.set(0, 0, 10)
  const altoVista = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * 10

  // Reflejos de interior generados en el momento (sin descargar un HDRI)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  escena.environment = entorno
  escena.environmentIntensity = 0.13

  const ambiente = new THREE.AmbientLight(0xffffff, 0.25)
  // luz principal cálida arriba a la izquierda y un contraluz que dibuja los cantos redondeados
  const direccional = new THREE.DirectionalLight('#FFF6EC', 2.4); direccional.position.set(-4, 6, 8)
  const contraluz = new THREE.DirectionalLight('#FFE2CC', 1.6); contraluz.position.set(6, 3, -5)
  escena.add(ambiente, direccional, contraluz)

  const geo = geometrias()
  const corte = new THREE.Plane(new THREE.Vector3(0, -1, 0), -100)
  const caja = new THREE.Box3()
  const mats = {
    // Satinado, como un objeto impreso y pintado: brillo suave en los cantos, nada de espejo
    t: new THREE.MeshPhysicalMaterial({
      color: tinta, emissive: tinta, emissiveIntensity: 0, roughness: 0.58, metalness: 0,
      clearcoat: 0.22, clearcoatRoughness: 0.3,
      clippingPlanes: [corte],
    }),
    punto: new THREE.MeshPhysicalMaterial({
      color: acento, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.35, clippingPlanes: [corte],
    }),
  }
  const grupo = new THREE.Group()
  const lineasT = aristas(geo.tAlambre, tinta)
  const lineasP = aristas(geo.puntoAlambre, acento)
  grupo.add(new THREE.Mesh(geo.t, mats.t), new THREE.Mesh(geo.punto, mats.punto), lineasT, lineasP)
  escena.add(grupo)

  const medir = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    lineasT.material.resolution.set(w, h)
    lineasP.material.resolution.set(w, h)
  }
  const obs = new ResizeObserver(medir)
  obs.observe(lienzo)
  medir()

  const cuadro = (ahora, delta) => {
    const e = estado.current
    if (e.inicio === null && e.iniciar) e.inicio = ahora
    const entrada = e.reducido ? 1 : tramo(e.inicio === null ? 0 : ahora - e.inicio, 0, 1.6)
    const p = e.scroll
    const g = grupo

    const vp = { height: altoVista, width: altoVista * camara.aspect, aspect: camara.aspect }
    // Tamaño y lugar: centrada sobre el titular (posición medida en el DOM)
    // Tamaño: nunca más alto que el espacio libre debajo del header (si no, se corta arriba)
    const libre = e.libre ?? { cy: 0.55, alto: 0.7 }
    const altoMundo = vp.height * Math.min(e.titulo.alto, libre.alto)
    const k = altoMundo / ALTO
    const yTitulo = (0.5 - e.titulo.cy) * vp.height
    const yLibre = (0.5 - libre.cy) * vp.height
    const xTitulo = vp.width * (vp.aspect > 1 ? 0.06 : 0)

    const aparece = tramo(p, 0.01, 0.14) // la malla se dibuja cuando empezás a bajar
    const llenado = tramo(p, 0.12, 0.5) // código → producto
    const frente = tramo(p, 0.3, 0.6) // gira de frente
    const zambullida = tramo(p, 0.58, 0.92) // la cámara entra en la t

    // Rotación: de 3/4 con flotación → de frente
    const idle = e.reducido ? 0 : Math.sin(ahora * 0.5) * 0.12
    const rotY = lerp(-0.55 + idle, 0, frente)
    const rotX = lerp(0.12, 0, frente)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, rotY - (1 - aparece) * 1.1, 4, delta)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rotX, 4, delta)

    // Escala y posición: crece hasta que el asta cubre la pantalla
    const escalaFinal = (vp.width * 1.6) / (140 * k)
    const S = lerp(lerp(0.8, 1, aparece), escalaFinal, Math.pow(zambullida, 3))
    g.scale.setScalar(k * S)
    const destino = ASTA.clone().multiplyScalar(-k * S)
    // Aparece donde estaba el titular y se acomoda al centro del espacio libre
    const base = new THREE.Vector3(xTitulo * (1 - aparece), lerp(yTitulo, yLibre, aparece), 0)
    g.position.lerpVectors(base, destino, zambullida)

    // Llenado: un plano de corte sube desde la base de la t
    caja.setFromObject(g)
    const yCorte = lerp(caja.min.y - 0.01, caja.max.y + 0.01, llenado)
    corte.constant = yCorte
    const visible = llenado > 0.001
    mats.t.visible = visible
    mats.punto.visible = visible

    // Al entrar en la t, la luz se apaga y el asta queda exactamente en tinta
    ambiente.intensity = lerp(0.25, 0, zambullida)
    direccional.intensity = lerp(2.4, 0, zambullida)
    contraluz.intensity = lerp(1.6, 0, zambullida)
    escena.environmentIntensity = lerp(0.13, 0, zambullida)
    mats.t.emissiveIntensity = zambullida

    // Las líneas (el código) se apagan del todo cuando ya es producto
    const opLineas = entrada * aparece * (1 - tramo(p, 0.42, 0.6))
    g.visible = aparece > 0.001
    lineasT.material.opacity = opLineas
    lineasP.material.opacity = opLineas
  }

  const t0 = performance.now()
  let raf = 0
  let antes = 0
  const bucle = (ahora) => {
    raf = requestAnimationFrame(bucle)
    const delta = Math.min((ahora - antes) / 1000, 0.1)
    antes = ahora
    cuadro((ahora - t0) / 1000, delta)
    renderer.render(escena, camara)
  }
  return {
    activar(si) {
      cancelAnimationFrame(raf)
      if (si) { antes = performance.now(); raf = requestAnimationFrame(bucle) }
    },
    destruir() {
      cancelAnimationFrame(raf)
      obs.disconnect()
      escena.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
      entorno.dispose()
      renderer.dispose()
    },
  }
}

export default function HeroIsotipo3D({ estado, activo }) {
  const lienzo = useRef(null)
  const escena = useRef(null)
  useEffect(() => {
    escena.current = crearEscena(lienzo.current, estado)
    return () => { escena.current.destruir(); escena.current = null }
  }, [estado])
  useEffect(() => { escena.current?.activar(activo) }, [activo])
  return <canvas ref={lienzo} className="hero-3d__canvas" />
}
