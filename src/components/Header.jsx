import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLang } from '../i18n.jsx'
import { getLenis, irA } from '../lib/scroll.js'
import Logo from './Logo.jsx'
import './Header.css'

const UMBRAL_COMPACTO = 80

export default function Header({ resto }) {
  const { idioma, setIdioma, t } = useLang()
  const [compacto, setCompacto] = useState(false)
  const [tema, setTema] = useState('claro')
  const [activa, setActiva] = useState(null)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [indicador, setIndicador] = useState({ x: 0, w: 0, visible: false })
  const [hover, setHover] = useState(null)

  const pildoraRef = useRef(null)
  const linksRef = useRef({})
  const botonMenuRef = useRef(null)
  const menuRef = useRef(null)

  /* Compactar al bajar + tema según la sección que queda debajo del header */
  useEffect(() => {
    const leer = () => {
      setCompacto(window.scrollY > UMBRAL_COMPACTO)
      const y = 36
      const secciones = document.querySelectorAll('main [data-tema], footer[data-tema]')
      for (const s of secciones) {
        const r = s.getBoundingClientRect()
        if (r.top <= y && r.bottom > y) { setTema(s.dataset.tema); break }
      }
    }
    leer()
    window.addEventListener('scroll', leer, { passive: true })
    window.addEventListener('resize', leer)
    return () => {
      window.removeEventListener('scroll', leer)
      window.removeEventListener('resize', leer)
    }
  }, [])

  /* Sección activa: la que cruza el centro de la pantalla */
  useEffect(() => {
    const ids = t.nav.map((n) => n.id)
    const obs = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => { if (e.isIntersecting) setActiva(e.target.id) })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ids.forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el) })
    const arriba = () => { if (window.scrollY < window.innerHeight * 0.4) setActiva(null) }
    window.addEventListener('scroll', arriba, { passive: true })
    return () => { obs.disconnect(); window.removeEventListener('scroll', arriba) }
  }, [t.nav, resto])

  /* Indicador que se desliza dentro de la píldora (hover manda sobre activa) */
  const medir = useCallback(() => {
    const id = hover ?? activa
    const link = id && linksRef.current[id]
    const pildora = pildoraRef.current
    if (!link || !pildora) { setIndicador((i) => ({ ...i, visible: false })); return }
    const a = link.getBoundingClientRect()
    const p = pildora.getBoundingClientRect()
    setIndicador({ x: a.left - p.left, w: a.width, visible: true })
  }, [hover, activa])

  useLayoutEffect(() => { medir() }, [medir, idioma, compacto])
  useEffect(() => {
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [medir])

  /* Menú mobile: bloquear scroll, Escape para cerrar, foco */
  useEffect(() => {
    const lenis = getLenis()
    if (menuAbierto) {
      lenis?.stop()
      document.body.style.overflow = 'hidden'
      menuRef.current?.querySelector('a')?.focus()
      const esc = (e) => { if (e.key === 'Escape') cerrarMenu() }
      window.addEventListener('keydown', esc)
      return () => window.removeEventListener('keydown', esc)
    }
    lenis?.start()
    document.body.style.overflow = ''
  }, [menuAbierto])

  const cerrarMenu = () => {
    setMenuAbierto(false)
    botonMenuRef.current?.focus()
  }

  const navegar = (e, id) => {
    e.preventDefault()
    setMenuAbierto(false)
    requestAnimationFrame(() => irA(id))
  }

  const cambiarIdioma = () => setIdioma(idioma === 'es' ? 'en' : 'es')

  return (
    <>
      <a className="saltar" href="#contenido">{t.saltar}</a>

      <header
        className={`header${compacto ? ' header--compacto' : ''}${menuAbierto ? ' header--menu' : ''}`}
        data-tema={menuAbierto ? 'oscuro' : tema}
      >
        <div className="header__fila">
          <a href="#inicio" className="header__logo" aria-label={t.inicioAria} onClick={(e) => navegar(e, 'inicio')}>
            <Logo compacto={compacto && !menuAbierto} />
          </a>

          <nav className="header__nav" aria-label={t.navAria}>
            <ul className="pildora" ref={pildoraRef} onMouseLeave={() => setHover(null)}>
              <span
                className="pildora__indicador"
                aria-hidden="true"
                style={{
                  transform: `translateX(${indicador.x}px)`,
                  width: indicador.w,
                  opacity: indicador.visible ? 1 : 0,
                }}
              />
              {t.nav.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    ref={(el) => { linksRef.current[item.id] = el }}
                    className={`pildora__link${(hover ?? activa) === item.id ? ' es-marcado' : ''}`}
                    aria-current={activa === item.id ? 'true' : undefined}
                    onMouseEnter={() => setHover(item.id)}
                    onFocus={() => setHover(item.id)}
                    onBlur={() => setHover(null)}
                    onClick={(e) => navegar(e, item.id)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header__acciones">
            <button type="button" className="idioma" onClick={cambiarIdioma} aria-label={t.idiomaAria}>
              <span className={idioma === 'es' ? 'es-activo' : ''}>ES</span>
              <span className="idioma__barra" aria-hidden="true">/</span>
              <span className={idioma === 'en' ? 'es-activo' : ''}>EN</span>
            </button>

            <a href="#contacto" className="cta" onClick={(e) => navegar(e, 'contacto')}>
              <span className="cta__texto">{t.cta}</span>
              <span className="cta__punto" aria-hidden="true" />
            </a>

            <button
              type="button"
              ref={botonMenuRef}
              className="menu-boton"
              aria-expanded={menuAbierto}
              aria-controls="menu-mobile"
              aria-label={menuAbierto ? t.menuCerrar : t.menuAbrir}
              onClick={() => setMenuAbierto((v) => !v)}
            >
              <span /><span />
            </button>
          </div>
        </div>
      </header>

      <div
        id="menu-mobile"
        ref={menuRef}
        className={`menu-mobile${menuAbierto ? ' menu-mobile--abierto' : ''}`}
        aria-hidden={!menuAbierto}
        inert={!menuAbierto}
      >
        <nav aria-label={t.navAria}>
          <ul>
            {t.nav.map((item, i) => (
              <li key={item.id} style={{ '--i': i }}>
                <a href={`#${item.id}`} onClick={(e) => navegar(e, item.id)}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="menu-mobile__pie" style={{ '--i': t.nav.length }}>
          <a href="#contacto" className="cta cta--grande" onClick={(e) => navegar(e, 'contacto')}>
            <span className="cta__texto">{t.cta}</span>
            <span className="cta__punto" aria-hidden="true" />
          </a>
          <button type="button" className="idioma" onClick={cambiarIdioma} aria-label={t.idiomaAria}>
            <span className={idioma === 'es' ? 'es-activo' : ''}>ES</span>
            <span className="idioma__barra" aria-hidden="true">/</span>
            <span className={idioma === 'en' ? 'es-activo' : ''}>EN</span>
          </button>
        </div>
      </div>
    </>
  )
}
