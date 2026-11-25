import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import { T, AN, DEM } from '../Logo.jsx'
import TituloCodigo from '../TituloCodigo.jsx'
import facu from '../../assets/nosotros/facu.webp'
import facu720 from '../../assets/nosotros/facu-720.webp'
import francesco from '../../assets/nosotros/francesco.webp'
import francesco720 from '../../assets/nosotros/francesco-720.webp'
import './Nosotros.css'

/* ¿Quiénes somos?: los dos en blanco y negro detrás del logo. Con el scroll
   se acerca uno, se le encienden las luces naranjas y su ficha se escribe
   como código; después se apaga y pasa lo mismo con el otro. Al final, los
   dos encendidos detrás del logo. */

const FOTOS = {
  facu: { src: facu, srcSet: `${facu720} 720w, ${facu} 1122w` },
  francesco: { src: francesco, srcSet: `${francesco720} 720w, ${francesco} 1122w` },
}

const suave = (k) => k * k * (3 - 2 * k)
const tramo = (p, a, b) => suave(Math.min(1, Math.max(0, (p - a) / (b - a))))

/* Ficha en forma de objeto JS, partida en tokens para poder colorearla
   mientras se escribe letra por letra */
function tokensFicha(persona, pendiente) {
  const tk = [
    { txt: '// ' + persona.archivo + '\n', c: 'coment', v: 16 },
    { txt: persona.nombre, c: 'nombre', v: 60 },
    { txt: '\n', c: '', v: 0 },
    { txt: persona.apellido, c: 'nombre apellido', v: 60 },
    { txt: '\n', c: '', v: 0 },
    { txt: 'const ', c: 'clave-res', v: 14 },
    { txt: persona.variable, c: 'var', v: 14 },
    { txt: ' = {\n', c: 'punt', v: 14 },
  ]
  persona.ficha.forEach(([k, val]) => {
    tk.push({ txt: '  ' + k, c: 'prop', v: 14 })
    if (Array.isArray(val)) {
      // varios valores: se escriben como lista, uno por línea
      tk.push({ txt: ': [\n', c: 'punt', v: 14 })
      val.forEach((item) => {
        tk.push({ txt: `    "${item}"`, c: 'texto', v: 14 })
        tk.push({ txt: ',\n', c: 'punt', v: 14 })
      })
      tk.push({ txt: '  ],\n', c: 'punt', v: 14 })
      return
    }
    tk.push({ txt: ': ', c: 'punt', v: 14 })
    tk.push({ txt: `"${val ?? pendiente}"`, c: val ? 'texto' : 'texto pendiente', v: 14 })
    tk.push({ txt: ',\n', c: 'punt', v: 14 })
  })
  tk.push({ txt: '}', c: 'punt', v: 14 })
  return tk
}

/* Cantidad de letras escritas: arranca de cero cada vez que la ficha se activa */
function useTipeo(tokens, activo) {
  const total = useMemo(() => tokens.reduce((n, t) => n + t.txt.length, 0), [tokens])
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!activo) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(total); return }
    // tiempo de cada letra según el token al que pertenece
    const tiempos = []
    let acum = 380 // espera a que se enciendan las luces
    tokens.forEach((t) => { for (let i = 0; i < t.txt.length; i++) { acum += t.v; tiempos.push(acum) } })
    let raf
    const inicio = performance.now()
    setN(0)
    const paso = (ahora) => {
      const t = ahora - inicio
      let k = 0
      while (k < tiempos.length && tiempos[k] <= t) k++
      setN(k)
      if (k < total) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [activo, tokens, total])
  return [n, total]
}

function Ficha({ persona, pendiente, activa }) {
  const tokens = useMemo(() => tokensFicha(persona, pendiente), [persona, pendiente])
  const [n, total] = useTipeo(tokens, activa)
  let antes = 0
  return (
    <div className={`nos__ficha nos__ficha--${persona.id}${activa ? ' is-activa' : ''}`}>
      {/* Versión legible para lectores de pantalla */}
      <div className="visualmente-oculto">
        <h3>{persona.nombre} {persona.apellido}</h3>
        <dl>
          {persona.ficha.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{Array.isArray(v) ? v.join('; ') : v ?? pendiente}</dd></div>
          ))}
        </dl>
      </div>
      <pre className="nos__codigo" aria-hidden="true">
        {tokens.map((t, i) => {
          const desde = antes
          antes += t.txt.length
          const vis = Math.max(0, Math.min(t.txt.length, n - desde))
          const cursor = n >= desde && n < antes
          return (
            <span key={i} className={t.c ? t.c.split(' ').map((c) => 'tk--' + c).join(' ') : undefined}>
              {t.txt.slice(0, vis)}
              {cursor ? <span className="nos__cursor" /> : null}
              <span className="tk__reserva">{t.txt.slice(vis)}</span>
            </span>
          )
        })}
        {n >= total ? <span className="nos__cursor nos__cursor--fin" /> : null}
      </pre>
    </div>
  )
}

export default function Nosotros() {
  const { t } = useLang()
  const nos = t.nosotros
  const raiz = useRef(null)
  const escenario = useRef(null)
  const [fase, setFase] = useState('intro') // intro → facu → francesco → final

  useEffect(() => {
    const el = raiz.current
    const esc = escenario.current
    let raf = 0
    const leer = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const recorrido = r.height - window.innerHeight
      const p = Math.min(1, Math.max(0, -r.top / recorrido))
      const kFacu = tramo(p, 0.1, 0.22) - tramo(p, 0.44, 0.54)
      const kFran = tramo(p, 0.48, 0.6) - tramo(p, 0.8, 0.9)
      const logo = 1 - tramo(p, 0.05, 0.15) + tramo(p, 0.84, 0.94)
      esc.style.setProperty('--k-facu', kFacu.toFixed(4))
      esc.style.setProperty('--k-fran', kFran.toFixed(4))
      esc.style.setProperty('--logo', logo.toFixed(4))
      setFase(p < 0.15 ? 'intro' : p < 0.49 ? 'facu' : p < 0.85 ? 'francesco' : 'final')
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(leer) }
    leer()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); cancelAnimationFrame(raf) }
  }, [])

  const encendida = (id) => fase === id || fase === 'final'

  return (
    <section id="nosotros" data-tema="oscuro" ref={raiz} className="nosotros" aria-labelledby="nosotros-titulo">
      <div className="nos__escenario" ref={escenario}>
        {nos.personas.map((p) => (
          <figure key={p.id} className={`nos__persona nos__persona--${p.id}${encendida(p.id) ? ' is-on' : ''}`}>
            <span className="nos__halo" aria-hidden="true" />
            <div className="nos__marco">
              <img className="nos__foto nos__foto--bn" src={FOTOS[p.id].src} srcSet={FOTOS[p.id].srcSet}
                sizes="(max-width: 900px) 64vw, 36vw" width="1122" height="1402" alt={`${p.nombre} ${p.apellido}`} loading="lazy" decoding="async" />
              <img className="nos__foto nos__foto--color" src={FOTOS[p.id].src} srcSet={FOTOS[p.id].srcSet}
                sizes="(max-width: 900px) 64vw, 36vw" width="1122" height="1402" alt="" aria-hidden="true" loading="lazy" decoding="async" />
            </div>
          </figure>
        ))}

        <div className="nos__portada">
          <TituloCodigo id="nosotros-titulo" className="nos__titulo">{nos.titulo}</TituloCodigo>
          <svg className="nos__logo" viewBox="-26 -801.9 3279.6 852.7" role="img" aria-label="Tandem">
            <path d={T} />
            <path d={AN + ' ' + DEM} />
          </svg>
        </div>

        {nos.personas.map((p) => (
          <Ficha key={p.id} persona={p} pendiente={nos.pendiente} activa={fase === p.id} />
        ))}
      </div>
    </section>
  )
}
