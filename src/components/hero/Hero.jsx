import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import { irA } from '../../lib/scroll.js'
import './Hero.css'

const rango = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)))
const entraSale = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
// crece, se pasa un poco y se asienta
const conRebote = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) }

export default function Hero() {
  const { t } = useLang()
  const h = t.hero
  const raiz = useRef(null)
  const grilla = useRef(null)
  const tituloRef = useRef(null)
  const viajero = useRef(null)
  const tinta = useRef(null)
  const [entra, setEntra] = useState(false)
  // Entrada: después de la intro (o enseguida si no hay intro)
  useEffect(() => {
    const arrancar = () => setEntra(true)
    if (document.documentElement.classList.contains('intro-activa')) {
      window.addEventListener('tandem:intro-fin', arrancar, { once: true })
      return () => window.removeEventListener('tandem:intro-fin', arrancar)
    }
    const id = setTimeout(arrancar, 120)
    return () => clearTimeout(id)
  }, [])

  // Momento de scroll: el escenario queda fijo mientras la sección avanza.
  // El titular se va, el punto naranja viaja al centro y crece, y desde
  // adentro del punto se abre la tinta que da paso a Servicios.
  useEffect(() => {
    const el = raiz.current
    const punto = el.querySelector('.hero__punto')
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let origen = null // centro y diámetro del punto del titular, en px del escenario
    let D = 160 // diámetro final del punto

    const medir = () => {
      const esc = el.querySelector('.hero__escenario').getBoundingClientRect()
      const r = punto.getBoundingClientRect()
      const p = parseFloat(el.style.getPropertyValue('--p')) || 0
      // el texto sube 120 px * p: se descuenta para tener la posición de reposo
      origen = { x: r.left - esc.left + r.width / 2, y: r.top - esc.top + r.height / 2 + p * 120, d: r.width }
      D = Math.round(Math.min(220, Math.max(120, Math.min(window.innerWidth, window.innerHeight) * 0.3)))
      viajero.current.style.width = viajero.current.style.height = `${D}px`
    }

    // El scroll marca el objetivo; lo que se ve lo persigue con inercia
    // (así la animación no va pegada al dedo y se siente blanda)
    let objetivo = 0
    let actual = 0
    let antes = 0

    const objetivoScroll = () => {
      const r = el.getBoundingClientRect()
      const recorrido = r.height - window.innerHeight
      return Math.min(1, Math.max(0, -r.top / recorrido))
    }

    const dibujar = (p) => {
      el.style.setProperty('--p', p.toFixed(4))
      el.classList.toggle('hero--movido', p > 0.001)
      el.classList.toggle('hero--salio', p > 0.3)
      // Cuando la tinta ya cubre la pantalla, el header pasa a modo oscuro
      el.dataset.tema = p > 0.84 ? 'oscuro' : 'claro'

      const vw = window.innerWidth, vh = window.innerHeight
      const b = entraSale(rango(p, 0.36, 0.86))
      if (reducido) {
        tinta.current.style.opacity = b
        return
      }
      // En reposo no se dibuja nada: se mide recién cuando empieza el scroll
      // (así la posición ya incluye la entrada del titular)
      if (p <= 0.001) { origen = null; return }
      if (!origen) medir()
      const t = rango(p, 0.04, 0.42)
      const a = entraSale(t)
      // viaje en arco: la x se adelanta a la y
      const ax = 1 - Math.pow(1 - t, 2.2)
      const x = origen.x + (vw / 2 - origen.x) * entraSale(ax)
      const y = origen.y + (vh / 2 - origen.y) * a
      const g = conRebote(rango(p, 0.15, 0.45))
      const s = origen.d / D + (1 - origen.d / D) * g
      viajero.current.style.transform = `translate3d(${x - D / 2}px, ${y - D / 2}px, 0) scale(${s})`
      const radio = b * (Math.hypot(vw, vh) / 2 + 8)
      tinta.current.style.clipPath = `circle(${radio.toFixed(1)}px at ${vw / 2}px ${vh / 2}px)`
    }

    const paso = (ahora) => {
      const dt = Math.min(0.05, (ahora - (antes || ahora)) / 1000)
      antes = ahora
      actual += (objetivo - actual) * (1 - Math.exp(-dt * 7))
      if (Math.abs(objetivo - actual) < 0.0004) actual = objetivo
      dibujar(actual)
      raf = actual === objetivo ? 0 : requestAnimationFrame(paso)
      if (!raf) antes = 0
    }
    const pedir = () => {
      objetivo = objetivoScroll()
      if (reducido) { actual = objetivo; dibujar(actual); return }
      if (!raf) raf = requestAnimationFrame(paso)
    }
    const remedir = () => { origen = null; actual = objetivo = objetivoScroll(); dibujar(actual) }

    remedir()
    document.fonts?.ready.then(remedir)
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', remedir)
    return () => {
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', remedir)
      cancelAnimationFrame(raf)
    }
  }, [])

  // Linterna: posición del cursor sobre la grilla (sin re-render)
  const linterna = (e) => {
    const el = grilla.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
    el.classList.add('is-linterna')
  }
  const apagarLinterna = () => grilla.current?.classList.remove('is-linterna')

  let n = 0
  return (
    <section id="inicio" data-tema="claro" ref={raiz} className={`hero${entra ? ' hero--entra' : ''}`}>
      <div className="hero__escenario" onPointerMove={linterna} onPointerLeave={apagarLinterna}>
        {/* Fondo: grilla de puntos de editor que se desvanece hacia los bordes;
            cerca del cursor los puntos se encienden en naranja */}
        <div className="hero__grilla" ref={grilla} aria-hidden="true" />
        {/* Luz de estudio: viñeta cálida y grano de papel */}
        <div className="luz hero__luz" aria-hidden="true">
          <span className="luz__grano" />
        </div>

        <p className="hero__scroll" aria-hidden="true">
          <span className="hero__scroll-texto">&gt; {h.scroll}</span><span className="hero__cursor" />
        </p>

        {/* El punto del titular, suelto: viaja al centro y crece al scrollear */}
        <span className="hero__viajero" ref={viajero} aria-hidden="true" />
        <div className="hero__tinta" ref={tinta} aria-hidden="true" />

        <div className="hero__texto">
          <h1 className="hero__titulo" aria-label={h.h1Aria} ref={tituloRef}>
            {h.h1.map((linea, l) => (
              <span key={l} className="hero__linea" aria-hidden="true">
                {linea.split(' ').map((w, i) => (
                  <span key={i}>
                    <span className="hero__mascara"><span className="hero__pieza" style={{ '--i': n++ }}>{w}</span></span>{' '}
                  </span>
                ))}
              </span>
            ))}
            <span className="hero__linea" aria-hidden="true">
              <span className="hero__mascara">
                <span className="hero__pieza" style={{ '--i': n++ }}>
                  <span className="acento-serif">{h.h1Acento}</span><span className="hero__punto" />
                </span>
              </span>
            </span>
          </h1>

          <p className="hero__bajada">{h.bajada}</p>

          <div className="hero__acciones">
            <a href="#contacto" className="boton boton--primario" onClick={(e) => { e.preventDefault(); irA('contacto') }}>
              {h.cta}<span className="boton__punto" aria-hidden="true" />
            </a>
            <a href="#servicios" className="boton boton--secundario" onClick={(e) => { e.preventDefault(); irA('servicios') }}>
              {h.secundario}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v11M3 8.5 8 13.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            </a>
          </div>

        </div>
      </div>
    </section>
  )
}
