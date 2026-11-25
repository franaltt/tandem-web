import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import { getLenis } from '../../lib/scroll.js'
import TituloCodigo from '../TituloCodigo.jsx'
import { PANTALLAS } from './Pantallas.jsx'
import './Servicios.css'
import './Pantallas.css'

/* Servicios: índice tipográfico gigante con escenario fijo.
   Al bajar se activa un servicio por vez y su pantalla viva se arma al costado.
   En celular no hay escenario fijo: cada servicio va apilado con su pantalla. */

export default function Servicios() {
  const { t } = useLang()
  const s = t.servicios
  const raiz = useRef(null)
  const [activo, setActivo] = useState(0)
  const [enVista, setEnVista] = useState(false)
  const [movil, setMovil] = useState(() => window.matchMedia('(max-width: 900px)').matches)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)')
    const cambiar = () => setMovil(mq.matches)
    mq.addEventListener('change', cambiar)
    return () => mq.removeEventListener('change', cambiar)
  }, [])

  // Escritorio: el progreso dentro de la sección elige el servicio activo
  useEffect(() => {
    if (movil) return
    const el = raiz.current
    let raf = 0
    const leer = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const recorrido = r.height - window.innerHeight
      const p = Math.min(0.999, Math.max(0, -r.top / recorrido))
      el.style.setProperty('--p', p.toFixed(4))
      setActivo(Math.floor(p * s.items.length))
      setEnVista(r.top < window.innerHeight && r.bottom > 0)
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(leer) }
    leer()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); cancelAnimationFrame(raf) }
  }, [movil, s.items.length])

  // Clic en un nombre: baja hasta su tramo
  const ir = (i) => {
    const el = raiz.current
    const top = el.getBoundingClientRect().top + window.scrollY
    const recorrido = el.offsetHeight - window.innerHeight
    const destino = top + recorrido * ((i + 0.5) / s.items.length)
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(destino)
    else window.scrollTo({ top: destino, behavior: 'smooth' })
  }

  return (
    <section id="servicios" data-tema="oscuro" ref={raiz} className={`servicios${movil ? ' servicios--movil' : ''}`}>
      <div className="servicios__escenario">
        <div className="servicios__grilla">
          <div className="servicios__indice">
            <header className="servicios__cabecera">
              <TituloCodigo className="servicios__titulo">{s.titulo}</TituloCodigo>
              <p className="servicios__bajada">{s.bajada}</p>
            </header>

            <ol className="servicios__lista">
              {s.items.map((item, i) => {
                const esActivo = movil || i === activo
                const { C, textos } = PANTALLAS[i]
                return (
                  <li key={item.nombre} className={`servicio${esActivo ? ' servicio--activo' : ''}`}>
                    <h3 className="servicio__nombre">
                      {movil ? item.nombre : (
                        <button type="button" onClick={() => ir(i)} aria-current={i === activo ? 'true' : undefined}>{item.nombre}</button>
                      )}
                    </h3>
                    <div className="servicio__detalle" aria-hidden={!esActivo}>
                      <div>
                        <p className="servicio__texto">{item.texto}</p>
                        <ul className="servicio__incluye">
                          {item.incluye.map((x) => <li key={x}>{x}</li>)}
                        </ul>
                      </div>
                    </div>
                    {movil && (
                      <PantallaMovil>
                        {(visible) => <C t={s[textos]} activa={visible} />}
                      </PantallaMovil>
                    )}
                  </li>
                )
              })}
            </ol>

            {!movil && (
              <div className="servicios__progreso" aria-hidden="true">
                {s.items.map((_, i) => <span key={i} className={i <= activo ? 'on' : ''} />)}
              </div>
            )}
          </div>

          {!movil && (
            <div className="servicios__pantalla" aria-hidden="true">
              <div className="ventana">
                <div className="ventana__barra"><i /><i /><i /><span>{s.demo}</span></div>
                <div className="ventana__cuerpo">
                  {PANTALLAS.map(({ C, textos }, i) => (
                    <div key={i} className={`ventana__vista${i === activo ? ' ventana__vista--activa' : ''}`}>
                      <C t={s[textos]} activa={enVista && i === activo} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* En celular cada pantalla se anima solo cuando entra en vista */
function PantallaMovil({ children }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 })
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  return (
    <div className="servicio__pantalla" ref={ref} aria-hidden="true">
      <div className="ventana"><div className="ventana__barra"><i /><i /><i /></div><div className="ventana__cuerpo">{children(visible)}</div></div>
    </div>
  )
}
