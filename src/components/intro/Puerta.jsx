import { useEffect, useRef, useState } from 'react'
import { FOTOS, MEDIA_MOVIL } from './teclaFotos.js'
import './tecla-lqip.css'
import './Puerta.css'

/* Primera pantalla: la tecla que "enciende" la web.
   Es una foto renderizada en Blender (Cycles). Al presionarla se muestran
   recortes con la tecla hundida, uno tras otro. */

// [cuadro, ms]: baja, toca fondo, rebota y vuelve
const SECUENCIA = [[1, 0], [2, 28], [3, 56], [2, 150], [1, 185], [0, 220], [1, 262], [0, 300]]

function useFormato() {
  const [movil, setMovil] = useState(() => typeof window !== 'undefined' && window.matchMedia(MEDIA_MOVIL).matches)
  useEffect(() => {
    const mq = window.matchMedia(MEDIA_MOVIL)
    const cambio = () => setMovil(mq.matches)
    mq.addEventListener('change', cambio)
    return () => mq.removeEventListener('change', cambio)
  }, [])
  return movil ? FOTOS.m : FOTOS.d
}

const pct = (v) => `${(v * 100).toFixed(3)}%`
const caja = (c) => ({ left: pct(c.x), top: pct(c.y), width: pct(c.w), height: pct(c.h) })

export default function Puerta({ estadoTecla, onPresionar, textos, saliendo }) {
  const boton = useRef(null)
  const foto = useRef(null)
  const img = useRef(null)
  const [lista, setLista] = useState(false)
  const formato = useFormato()
  const tactil = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  useEffect(() => { boton.current?.focus({ preventScroll: true, focusVisible: false }) }, [])

  // La foto aparece recién cuando está decodificada: de lo borroso a lo nítido, sin saltos
  useEffect(() => {
    const el = img.current
    if (!el) return
    let vivo = true
    const mostrar = () => { if (vivo) setLista(true) }
    const listo = () => (el.decode ? el.decode().catch(() => {}) : Promise.resolve()).then(mostrar)
    if (el.complete && el.naturalWidth) listo()
    else el.addEventListener('load', listo, { once: true })
    el.addEventListener('error', mostrar, { once: true })
    return () => { vivo = false }
  }, [])

  // La intro llama a invalidar() al presionar: reproducimos los cuadros
  useEffect(() => {
    const tiempos = []
    estadoTecla.current.invalidar = () => {
      for (const [n, ms] of SECUENCIA) tiempos.push(setTimeout(() => { if (foto.current) foto.current.dataset.cuadro = n }, ms))
    }
    return () => { tiempos.forEach(clearTimeout); estadoTecla.current.invalidar = null }
  }, [estadoTecla])

  return (
    <div className={`puerta${lista ? ' puerta--lista' : ''}${saliendo ? ' puerta--saliendo' : ''}`}>
      <div className="puerta__marco puerta__foto" ref={foto} data-cuadro="0" aria-hidden="true">
        <picture>
          <source media={MEDIA_MOVIL} srcSet={FOTOS.m.srcset} sizes={FOTOS.m.sizes} />
          <img
            ref={img}
            className="puerta__img"
            srcSet={FOTOS.d.srcset}
            sizes={FOTOS.d.sizes}
            src={FOTOS.d.src}
            alt=""
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        {lista && formato.cuadros.map((c, i) => (
          <img
            key={`${formato.id}-${i}`}
            className={`puerta__cuadro puerta__cuadro--${i + 1}`}
            style={caja(c)}
            srcSet={c.srcset}
            sizes={c.sizes}
            src={c.src}
            alt=""
            decoding="async"
            fetchPriority="low"
          />
        ))}
        <div className="puerta__velo" />
      </div>

      <div className="luz" aria-hidden="true">
        <span className="luz__grano" />
      </div>

      <div className="puerta__marco puerta__controles">
        <button
          ref={boton}
          type="button"
          className="puerta__boton"
          style={caja(formato.boton)}
          aria-label={textos.aria}
          onClick={onPresionar}
        />
      </div>

      <p className="puerta__texto" aria-hidden="true">
        <span>&gt; {tactil ? textos.tocar : textos.clic}</span><span className="puerta__cursor" />
      </p>
    </div>
  )
}
