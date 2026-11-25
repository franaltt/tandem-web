import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import { irA } from '../../lib/scroll.js'
import './Hero.css'

const HeroIsotipo3D = lazy(() => import('./HeroIsotipo3D.jsx'))

/* Si WebGL falla, el hero queda solo con tipografía */
class Respaldo3D extends Component {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() { return this.state.error ? null : this.props.children }
}

export default function Hero() {
  const { t } = useLang()
  const h = t.hero
  const raiz = useRef(null)
  const grilla = useRef(null)
  const estado3D = useRef({ iniciar: false, inicio: null, scroll: 0, reducido: false, titulo: { cy: 0.4, alto: 0.6 } })
  const tituloRef = useRef(null)
  const [entra, setEntra] = useState(false)
  const [visible, setVisible] = useState(true)
  // El 3D se descarga cuando el navegador está libre (o al primer scroll) y
  // solo dibuja cuando la página se movió: arriba de todo la "t." no se ve.
  const [cargar3D, setCargar3D] = useState(false)
  const [movido, setMovido] = useState(false)
  const movidoRef = useRef(false)

  useEffect(() => {
    if (!entra) return
    const ric = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200))
    const cic = window.cancelIdleCallback || clearTimeout
    const id = ric(() => setCargar3D(true), { timeout: 3000 })
    return () => cic(id)
  }, [entra])

  // Entrada: después de la intro (o enseguida si no hay intro)
  useEffect(() => {
    estado3D.current.reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const arrancar = () => { estado3D.current.iniciar = true; setEntra(true) }
    if (document.documentElement.classList.contains('intro-activa')) {
      window.addEventListener('tandem:intro-fin', arrancar, { once: true })
      return () => window.removeEventListener('tandem:intro-fin', arrancar)
    }
    const id = setTimeout(arrancar, 120)
    return () => clearTimeout(id)
  }, [])

  // Momento de scroll: el escenario queda fijo mientras la sección avanza
  useEffect(() => {
    const el = raiz.current
    let raf = 0
    const leer = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const recorrido = r.height - window.innerHeight
      const p = Math.min(1, Math.max(0, -r.top / recorrido))
      estado3D.current.scroll = p
      const mov = p > 0.002
      if (mov !== movidoRef.current) {
        movidoRef.current = mov
        setMovido(mov)
        if (mov) setCargar3D(true)
      }
      el.style.setProperty('--p', p.toFixed(4))
      // Cuando la tinta ya cubre la pantalla, el header pasa a modo oscuro
      el.dataset.tema = p > 0.84 ? 'oscuro' : 'claro'
      el.classList.toggle('hero--salio', p > 0.3)
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(leer) }
    // Dónde está el titular (en fracciones de pantalla) para ubicar la "t." encima
    const medirTitulo = () => {
      const r = tituloRef.current?.getBoundingClientRect()
      if (!r) return
      const vh = window.innerHeight
      const escenarioTop = el.querySelector('.hero__escenario').getBoundingClientRect().top
      const top = r.top - escenarioTop
      // Espacio libre debajo del header (la "t." se acomoda ahí y nunca queda cortada)
      const header = document.querySelector('.header__fila')?.getBoundingClientRect().height ?? 88
      const margen = 24
      estado3D.current.libre = {
        cy: (header + (vh - header) / 2) / vh,
        alto: ((vh - header - margen * 2) * 0.82) / vh,
      }
      // La "t." aparece cuando el texto ya se fue: arranca donde estaba el titular
      estado3D.current.titulo = {
        cy: (top + r.height * 0.5) / vh,
        alto: Math.min(0.6, Math.max(0.36, (r.height * 1.3) / vh)),
      }
    }
    medirTitulo()
    document.fonts?.ready.then(medirTitulo)
    window.addEventListener('resize', medirTitulo)
    leer()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    obs.observe(el)
    return () => {
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
      window.removeEventListener('resize', medirTitulo)
      cancelAnimationFrame(raf)
      obs.disconnect()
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

        <div className="hero__tinta" aria-hidden="true" />

        <div className="hero-3d" aria-hidden="true">
          {cargar3D ? (
            <Respaldo3D>
              <Suspense fallback={null}>
                <HeroIsotipo3D estado={estado3D} activo={visible && movido} />
              </Suspense>
            </Respaldo3D>
          ) : null}
        </div>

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
