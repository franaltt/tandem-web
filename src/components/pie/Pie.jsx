import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import { EMAIL, REDES } from '../../lib/contacto.js'
import { getLenis, irA } from '../../lib/scroll.js'
import { iniciarLogoCodigo } from './logoCodigo.js'
import './Pie.css'

/* Footer: email grande para escribirnos (con copiar), secciones, redes y el
   logotipo hecho de caracteres de código que reacciona al cursor. */

const ICONOS = {
  instagram: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" /></svg>
  ),
  tiktok: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.4 2.3 1.9 3.9 4.2 4.1v3.3c-1.6 0-3-.5-4.2-1.3v6.3a6.1 6.1 0 1 1-6.1-6.1c.3 0 .6 0 .9.1v3.4a2.8 2.8 0 1 0 1.9 2.6V3h3.3z" /></svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="8.2" cy="8.3" r="1.25" fill="currentColor" /><path fill="currentColor" d="M7.1 10.3h2.2V17H7.1zM11 10.3h2.1v.9c.4-.6 1.1-1.1 2.3-1.1 1.8 0 2.7 1.1 2.7 3.2V17h-2.2v-3.4c0-1-.4-1.5-1.2-1.5-.9 0-1.5.6-1.5 1.7V17H11z" /></svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.6h2.6l.4-3.1h-3V8.4c0-.9.3-1.5 1.5-1.5h1.6V4.1c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.3H7.8v3.1h2.6V21h3.1z" /></svg>
  ),
}
const NOMBRES = { instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', facebook: 'Facebook' }

export default function Pie() {
  const { t } = useLang()
  const p = t.pie
  const lienzo = useRef(null)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return iniciarLogoCodigo(lienzo.current, { reducido })
  }, [])

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1800)
    } catch { /* sin permiso de portapapeles: queda el enlace mailto */ }
  }

  const navegar = (e, id) => { e.preventDefault(); irA(id) }
  const arriba = () => {
    const l = getLenis()
    if (l) l.scrollTo(0)
    else window.scrollTo({ top: 0 })
    document.getElementById('contenido')?.focus({ preventScroll: true })
  }

  const secciones = [...t.nav, { id: 'contacto', label: p.contacto }]

  return (
    <footer className="pie" data-tema="oscuro">
      <div className="pie__interior">
        <div className="pie__arriba">
          <div className="pie__contacto">
            <p className="pie__cta">{p.cta}</p>
            <div className="pie__email-fila">
              <a className="pie__email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
              <button type="button" className="pie__copiar" onClick={copiar} aria-label={p.copiarAria}>
                <span aria-hidden="true">{copiado ? '✓ ' : ''}</span>{copiado ? p.copiado : p.copiar}
              </button>
              <span className="visualmente-oculto" role="status" aria-live="polite">{copiado ? p.copiado : ''}</span>
            </div>
          </div>

          <nav className="pie__col" aria-label={p.secciones}>
            <p className="pie__titulo">{p.secciones}</p>
            <ul>
              {secciones.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} onClick={(e) => navegar(e, s.id)}>{s.label}</a></li>
              ))}
            </ul>
          </nav>

          <div className="pie__col">
            <p className="pie__titulo">{p.redes}</p>
            <ul className="pie__redes">
              {Object.keys(ICONOS).map((red) => (
                <li key={red}>
                  {REDES[red] ? (
                    <a href={REDES[red]} target="_blank" rel="noopener noreferrer" aria-label={NOMBRES[red]}>{ICONOS[red]}</a>
                  ) : (
                    <span className="pie__red-pronto" title={`${NOMBRES[red]} · ${p.pronto}`}>
                      {ICONOS[red]}<span className="visualmente-oculto">{NOMBRES[red]} ({p.pronto})</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pie__logo">
          <canvas ref={lienzo} className="pie__lienzo" aria-hidden="true" />
          <span className="visualmente-oculto">Tandem</span>
          <span className="pie__pista" aria-hidden="true">// {p.pista}</span>
        </div>

        <div className="pie__abajo">
          <p>© {new Date().getFullYear()} Tandem · {p.hecho} · <a className="pie__legal" href={p.privacidadHref}>{p.privacidad}</a></p>
          <button type="button" className="pie__arriba-boton" onClick={arriba}>{p.arriba} <span aria-hidden="true">↑</span></button>
        </div>
      </div>
    </footer>
  )
}
