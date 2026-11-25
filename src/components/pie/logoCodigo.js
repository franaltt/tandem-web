import { T, AN, DEM } from '../Logo.jsx'

/* Logotipo de Tandem hecho de caracteres de código, en un canvas.
   - Una grilla monoespaciada cubre el ancho; las celdas dentro del logo son
     caracteres claros, las de afuera un campo de código casi invisible.
   - Al entrar en pantalla, el logo se "compila" de izquierda a derecha.
   - El cursor funciona como linterna: cerca de él los caracteres mutan,
     se encienden en naranja y aparece el código que había debajo. */

const CODIGO = '{}[]()<>=/;:+*-_.01tandem$#&|!?'
const DENSOS = '01{}[]<>$#&%@=+*/tandem'
const FONDO = 'const tandem = () => elevar(negocio); '
const VIEWBOX = { x: -26, y: -801.9, w: 3279.6, h: 852.7 }
const azar = (txt) => txt[(Math.random() * txt.length) | 0]

export function iniciarLogoCodigo(lienzo, { reducido = false } = {}) {
  const ctx = lienzo.getContext('2d')
  let ancho = 0, alto = 0, dpr = 1
  let celda = { w: 10, h: 16 }
  let cols = 0, filas = 0
  let celdas = [] // { dentro, char, base, t (cambio), revelada }
  let mouse = { x: -9999, y: -9999, activo: false }
  let inicioRevelado = 0
  let revelando = false
  let raf = 0
  let visible = false
  let ultimoTick = 0

  const fuente = () => `700 ${Math.round(celda.h * 0.8)}px "JetBrains Mono", ui-monospace, monospace`

  function medir() {
    const r = lienzo.getBoundingClientRect()
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    ancho = r.width
    alto = r.height
    lienzo.width = Math.round(ancho * dpr)
    lienzo.height = Math.round(alto * dpr)
    // celdas más chicas en pantallas chicas para que el logo se lea
    const h = ancho < 520 ? 7 : ancho < 900 ? 9 : 12
    celda = { w: h * 0.62, h }
    cols = Math.ceil(ancho / celda.w)
    filas = Math.ceil(alto / celda.h)

    // máscara del logo a la resolución de la grilla
    const m = document.createElement('canvas')
    m.width = cols
    m.height = filas
    const mc = m.getContext('2d')
    // escala en píxeles; después se pasa a celdas (que no son cuadradas)
    const sPx = Math.min((ancho * 0.97) / VIEWBOX.w, (alto * 0.86) / VIEWBOX.h)
    const sx = sPx / celda.w
    const sy = sPx / celda.h
    const ox = (cols - VIEWBOX.w * sx) / 2 - VIEWBOX.x * sx
    const oy = (filas - VIEWBOX.h * sy) / 2 - VIEWBOX.y * sy
    mc.setTransform(sx, 0, 0, sy, ox, oy)
    silueta = { sPx, ox: ox * celda.w, oy: oy * celda.h }
    mc.fillStyle = '#fff'
    mc.fill(new Path2D(T))
    mc.fill(new Path2D(AN + ' ' + DEM))
    const datos = mc.getImageData(0, 0, cols, filas).data

    celdas = new Array(cols * filas)
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const i = f * cols + c
        const dentro = datos[i * 4 + 3] > 110
        celdas[i] = {
          dentro,
          base: dentro ? azar(DENSOS) : FONDO[(c + f * 7) % FONDO.length],
          char: azar(CODIGO),
          calor: 0,
        }
      }
    }
  }

  let silueta = null // { sPx, ox, oy } en píxeles

  function dibujar(ahora) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, ancho, alto)
    const t0 = revelando ? (ahora - inicioRevelado) / 1400 : 2
    if (silueta && t0 > 0.75) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, (t0 - 0.75) / 0.4) * 0.07
      ctx.setTransform(dpr * silueta.sPx, 0, 0, dpr * silueta.sPx, dpr * silueta.ox, dpr * silueta.oy)
      ctx.fillStyle = '#F3F0EA'
      ctx.fill(new Path2D(T))
      ctx.fill(new Path2D(AN + ' ' + DEM))
      ctx.restore()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    ctx.font = fuente()
    ctx.textBaseline = 'top'
    const radio = Math.max(90, ancho * 0.09)
    const t = revelando ? (ahora - inicioRevelado) / 1400 : 2
    const frente = t * (cols + 30) - 15 // columna hasta donde ya compiló

    for (let f = 0; f < filas; f++) {
      const y = f * celda.h
      for (let c = 0; c < cols; c++) {
        const cel = celdas[f * cols + c]
        const x = c * celda.w
        // cercanía al cursor (0 lejos → 1 encima)
        let cerca = 0
        if (mouse.activo) {
          const dx = x + celda.w / 2 - mouse.x
          const dy = y + celda.h / 2 - mouse.y
          const d = Math.sqrt(dx * dx + dy * dy)
          if (d < radio) cerca = 1 - d / radio
        }
        cel.calor = Math.max(cel.calor * 0.92, cerca)

        const falta = c - frente
        if (falta > 0) continue // todavía no compiló esta columna
        const compilando = falta > -10

        if (cel.dentro) {
          const ch = compilando || cel.calor > 0.15 ? azar(DENSOS) : cel.base
          if (cel.calor > 0.05) {
            const k = cel.calor
            ctx.fillStyle = `rgb(${243 - k * 11}, ${240 - k * 155}, ${234 - k * 189})`
          } else ctx.fillStyle = compilando ? 'rgba(232,85,45,0.9)' : 'rgba(243,240,234,0.92)'
          ctx.fillText(ch, x, y)
        } else {
          const a = 0.06 + cel.calor * 0.5
          if (a < 0.065 && (c + f) % 2) continue
          ctx.fillStyle = cel.calor > 0.05 ? `rgba(232,85,45,${a})` : `rgba(243,240,234,${a})`
          ctx.fillText(cel.calor > 0.3 ? azar(CODIGO) : cel.base, x, y)
        }
      }
    }
    if (revelando && t >= 1.2) revelando = false
  }

  // Cada tanto, algunos caracteres del logo cambian solos (el código "vive")
  function mutar() {
    for (let i = 0; i < celdas.length * 0.01; i++) {
      const cel = celdas[(Math.random() * celdas.length) | 0]
      if (cel.dentro) cel.base = azar(DENSOS)
    }
  }

  function bucle(ahora) {
    raf = 0
    if (!visible) return
    const hayCalor = mouse.activo || celdas.some((c) => c.calor > 0.02)
    if (revelando || hayCalor || ahora - ultimoTick > 120) {
      if (ahora - ultimoTick > 120) { mutar(); ultimoTick = ahora }
      dibujar(ahora)
    }
    raf = requestAnimationFrame(bucle)
  }

  function revelar() {
    if (reducido) { dibujar(performance.now()); return }
    inicioRevelado = performance.now()
    revelando = true
  }

  // Eventos
  const mover = (e) => {
    const r = lienzo.getBoundingClientRect()
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top, activo: true }
  }
  const salir = () => { mouse.activo = false }
  lienzo.addEventListener('pointermove', mover)
  lienzo.addEventListener('pointerdown', mover)
  lienzo.addEventListener('pointerleave', salir)
  lienzo.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') salir() })

  let yaRevelado = false
  const obs = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible && !yaRevelado) { yaRevelado = true; revelar() }
    if (visible && !raf && !reducido) raf = requestAnimationFrame(bucle)
  }, { threshold: 0.25 })
  obs.observe(lienzo)

  const ro = new ResizeObserver(() => { medir(); dibujar(performance.now()) })
  ro.observe(lienzo)
  medir()
  if (reducido) { revelando = false; dibujar(performance.now()) }

  return () => {
    cancelAnimationFrame(raf)
    obs.disconnect()
    ro.disconnect()
    lienzo.removeEventListener('pointermove', mover)
    lienzo.removeEventListener('pointerdown', mover)
    lienzo.removeEventListener('pointerleave', salir)
  }
}
