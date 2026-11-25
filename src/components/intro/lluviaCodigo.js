/* Lluvia de código: líneas reales de esta web caen en capas (tamaño = profundidad),
   con cortes de glitch; después todo se comprime hacia el centro y las letras
   finales se resuelven en `tandem` justo donde está el texto de la intro.
   Canvas 2D, sin dependencias. Devuelve una promesa que se resuelve al terminar. */

const CODIGO = [
  "import { useLang } from '../i18n.jsx'",
  'export default function Hero() {',
  "const { t } = useLang()",
  '--tinta: #0E0E10;',
  '--crema: #F3F0EA;',
  '--acento: #E8552D;',
  "gsap.to(logo, { x, y, scale, ease: 'expo.inOut' })",
  '<h1 className="hero__titulo">',
  'Elevamos negocios.',
  "const lenis = new Lenis({ duration: 1.1 })",
  'useFrame((state, delta) => {',
  "  g.rotation.y = damp(g.rotation.y, rotY, 4, delta)",
  '})',
  "<Canvas flat dpr={[1, 2]} camera={{ fov: 32 }}>",
  'const geo = new THREE.ExtrudeGeometry(shapes, { depth })',
  "await fetch('/api/presupuesto', { method: 'POST' })",
  "if (!lead.email) return error('Falta el email')",
  "const respuesta = await bot.responder(mensaje)",
  "dashboard.render({ ventas, clientes, tiempo })",
  '.boton:active { transform: scale(0.97); }',
  'font-family: "Helvetica Neue", Helvetica;',
  "transition: transform 380ms var(--ease-out);",
  "@media (prefers-reduced-motion: reduce) {",
  "<a href=\"#contacto\">Pedir presupuesto</a>",
  "const p = Math.min(1, -r.top / recorrido)",
  "automatizar(flujo, { cada: '1h' })",
  "npm run build",
  "git commit -m \"tandem: v1\"",
  "deploy --prod",
  "return <Tandem />",
]

const SIGNOS = '<>/{}[]=;:_-+*#01()'

export function lluviaCodigo(canvas, { objetivos, duracion = 1.6, convergencia = 0.75 }) {
  const ctx = canvas.getContext('2d')
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const W = canvas.clientWidth
  const H = canvas.clientHeight
  canvas.width = W * dpr
  canvas.height = H * dpr
  ctx.scale(dpr, dpr)

  const fuente = (px) => `400 ${px}px "JetBrains Mono", ui-monospace, monospace`
  const carriles = Math.max(10, Math.round(W / 70))
  const lineas = []
  for (let i = 0; i < carriles; i++) {
    const tam = 10 + Math.pow(Math.random(), 1.6) * 20 // muchas chicas (lejos), pocas grandes (cerca)
    const vel = 500 + (tam / 30) * 1900 + Math.random() * 400
    const x = Math.random() * W - 60
    const paso = tam * 1.7
    const cuantas = Math.ceil(H / paso) + 4
    for (let k = 0; k < cuantas; k++) {
      lineas.push({
        x,
        y: -k * paso - Math.random() * H * 0.8,
        tam,
        vel,
        texto: CODIGO[(Math.random() * CODIGO.length) | 0],
        naranja: Math.random() < 0.08,
        alfa: 0.25 + (tam / 30) * 0.75,
      })
    }
  }

  const centroY = objetivos.length ? objetivos[0].y + objetivos[0].h / 2 : H / 2
  const finales = objetivos.map((o) => ({ ...o, actual: SIGNOS[(Math.random() * SIGNOS.length) | 0] }))
  const total = duracion + convergencia

  return new Promise((resolver) => {
    let inicio = null
    let ultimo = 0
    const cuadro = (ahora) => {
      if (inicio === null) { inicio = ahora; ultimo = ahora }
      const t = (ahora - inicio) / 1000
      const dt = Math.min(0.05, (ahora - ultimo) / 1000)
      ultimo = ahora
      const k = Math.max(0, Math.min(1, (t - duracion) / convergencia)) // 0 → 1 en la convergencia
      const kSuave = k * k * (3 - 2 * k)

      // Estela: no se borra del todo, queda el rastro de movimiento
      ctx.fillStyle = `rgba(14, 14, 16, ${0.32 + kSuave * 0.5})`
      ctx.fillRect(0, 0, W, H)

      ctx.textBaseline = 'top'
      for (const l of lineas) {
        l.y += l.vel * dt * (1 + kSuave * 1.5)
        if (l.y > H + 20 && k === 0) l.y -= H + 260 + Math.random() * 200
        // Convergencia: todo se aplasta hacia la línea central y se apaga
        const y = l.y + (centroY - l.y) * kSuave * 0.92
        const alfa = l.alfa * (1 - kSuave)
        if (alfa < 0.02 || y < -40 || y > H + 40) continue
        ctx.font = fuente(l.tam)
        ctx.fillStyle = l.naranja ? `rgba(232, 85, 45, ${alfa})` : `rgba(243, 240, 234, ${alfa})`
        // Glitch: de vez en cuando una línea salta de lado
        const salto = Math.random() < 0.015 ? (Math.random() - 0.5) * 80 : 0
        ctx.fillText(l.texto, l.x + salto, y)
      }

      // Las letras finales: aparecen en la convergencia y se resuelven en `tandem`
      if (k > 0) {
        finales.forEach((f, i) => {
          const resuelta = k > 0.35 + (i / finales.length) * 0.5
          if (!resuelta && Math.random() < 0.5) f.actual = SIGNOS[(Math.random() * SIGNOS.length) | 0]
          ctx.font = fuente(f.tamFuente)
          ctx.fillStyle = `rgba(243, 240, 234, ${Math.min(1, k * 2.2)})`
          ctx.fillText(resuelta ? f.letra : f.actual, f.x, f.y + f.offsetTop)
        })
      }

      if (t < total) requestAnimationFrame(cuadro)
      else resolver()
    }
    requestAnimationFrame(cuadro)
  })
}
