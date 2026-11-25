import { createElement, useEffect, useRef, useState } from 'react'
import './TituloCodigo.css'

/* Título que "compila": aparece entre etiquetas de código, las letras se
   resuelven de izquierda a derecha y las etiquetas se desvanecen.
   El texto real queda siempre accesible (aria-label) y no hay saltos de layout. */

const SIGNOS = '<>/{}[]=;:_-+*#01'
const DURACION = 650

export default function TituloCodigo({ as = 'h2', children, className = '', ...resto }) {
  const texto = String(children)
  const ref = useRef(null)
  const [estado, setEstado] = useState('espera') // espera → compilando → listo
  const [visible, setVisible] = useState(texto)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducido) { setEstado('listo'); return }
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      obs.disconnect()
      setEstado('compilando')
    }, { rootMargin: '0px 0px -15% 0px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (estado !== 'compilando') { setVisible(texto); return }
    let raf
    const inicio = performance.now()
    const letras = texto.split('')
    const paso = (ahora) => {
      const t = ahora - inicio
      const avance = Math.min(1, Math.max(0, (t - 120) / (DURACION - 200)))
      const resueltas = Math.floor(avance * letras.length)
      setVisible(letras.map((c, i) => (
        i < resueltas || c === ' ' ? c : SIGNOS[(Math.random() * SIGNOS.length) | 0]
      )).join(''))
      if (t < DURACION) raf = requestAnimationFrame(paso)
      else setEstado('listo')
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [estado, texto])

  return createElement(
    as,
    { ...resto, ref, className: `titulo-codigo titulo-codigo--${estado} ${className}`, 'aria-label': texto },
    <>
      <span className="titulo-codigo__ancla" aria-hidden="true">
        <span className="titulo-codigo__tag titulo-codigo__tag--abre">{`<${as}>`}</span>
      </span>
      <span className="titulo-codigo__texto" aria-hidden="true">
        {/* El texto final reserva el espacio; encima se dibuja el que compila */}
        <span className="titulo-codigo__reserva">{texto}</span>
        <span className="titulo-codigo__vivo">{visible}</span>
      </span>
      <span className="titulo-codigo__ancla" aria-hidden="true">
        <span className="titulo-codigo__tag titulo-codigo__tag--cierra">{`</${as}>`}</span>
      </span>
    </>,
  )
}
