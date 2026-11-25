import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n.jsx'
import { getLenis } from '../lib/scroll.js'
import './VolverArriba.css'

/* Botón flotante para volver arriba, en clave de código: un anillo que se
   llena con el avance de la página y, al pasar el mouse, se abre en una
   píldora que muestra la llamada `scrollTo(0)` y el porcentaje leído.
   Aparece después de la primera pantalla y se esconde cuando el footer
   (que ya tiene su propio "Volver arriba") está a la vista. */

const R = 21
const PERIMETRO = 2 * Math.PI * R

export default function VolverArriba() {
  const { t } = useLang()
  const anillo = useRef(null)
  const [visible, setVisible] = useState(false)
  const [pct, setPct] = useState(0)

  useEffect(() => {
    let raf = 0
    let footerVisible = false
    const footer = document.querySelector('footer')
    const obs = footer ? new IntersectionObserver(([e]) => { footerVisible = e.isIntersecting; leer() }, { threshold: 0.05 }) : null
    if (footer) obs.observe(footer)

    function leer() {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      if (anillo.current) anillo.current.style.strokeDashoffset = String(PERIMETRO * (1 - p))
      setPct(Math.round(p * 100))
      const intro = document.documentElement.classList.contains('intro-activa')
      setVisible(!intro && window.scrollY > window.innerHeight * 1.2 && !footerVisible)
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(leer) }
    leer()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => {
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
      cancelAnimationFrame(raf)
      obs?.disconnect()
    }
  }, [])

  const subir = () => {
    const l = getLenis()
    if (l) l.scrollTo(0, { duration: 1.4 })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
    document.getElementById('contenido')?.focus({ preventScroll: true })
  }

  return (
    <button
      type="button"
      className={`arriba${visible ? ' is-visible' : ''}`}
      onClick={subir}
      aria-label={t.pie.arribaFlotante}
      tabIndex={visible ? 0 : -1}
    >
      <span className="arriba__codigo" aria-hidden="true">
        <span className="arriba__fn">scrollTo</span>(<span className="arriba__num">0</span>)
        <span className="arriba__pct">// {pct}%</span>
      </span>
      <span className="arriba__icono" aria-hidden="true">
        <svg viewBox="0 0 48 48">
          <circle className="arriba__pista" cx="24" cy="24" r={R} />
          <circle ref={anillo} className="arriba__anillo" cx="24" cy="24" r={R} strokeDasharray={PERIMETRO} strokeDashoffset={PERIMETRO} />
        </svg>
        <span className="arriba__flecha">↑</span>
      </span>
    </button>
  )
}
