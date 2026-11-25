import { Component, Suspense, lazy, useEffect, useRef } from 'react'
import { T } from '../Logo.jsx'
import './Puerta.css'

const Tecla3D = lazy(() => import('./Tecla3D.jsx'))

/* Sin WebGL: una tecla plana en CSS con el isotipo */
const TeclaPlana = () => (
  <span className="puerta__plana" aria-hidden="true">
    <svg viewBox="-26 -714 579 754"><path d={T} fill="var(--crema)" /><circle cx="425" cy="-88" r="88" fill="var(--acento)" /></svg>
  </span>
)
class Respaldo extends Component {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() { return this.state.error ? <TeclaPlana /> : this.props.children }
}

/* Primera pantalla: la tecla que "enciende" la web */
export default function Puerta({ estadoTecla, onPresionar, textos, saliendo }) {
  const boton = useRef(null)
  const tactil = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  useEffect(() => { boton.current?.focus({ preventScroll: true, focusVisible: false }) }, [])

  const hover = (v) => { estadoTecla.current.hover = v }

  return (
    <div className={`puerta${saliendo ? ' puerta--saliendo' : ''}`}>
      {/* La persiana ahora es luz 3D real; acá solo el grano y la viñeta */}
      <div className="luz" aria-hidden="true">
        <span className="luz__grano" />
      </div>

      <div className="puerta__escena" aria-hidden="true">
        <Respaldo>
          <Suspense fallback={null}>
            <Tecla3D estado={estadoTecla} />
          </Suspense>
        </Respaldo>
      </div>

      <button
        ref={boton}
        type="button"
        className="puerta__boton"
        aria-label={textos.aria}
        onClick={onPresionar}
        onPointerEnter={() => hover(true)}
        onPointerLeave={() => hover(false)}
        onFocus={() => hover(true)}
        onBlur={() => hover(false)}
      />

      <p className="puerta__texto" aria-hidden="true">
        <span>&gt; {tactil ? textos.tocar : textos.clic}</span><span className="puerta__cursor" />
      </p>
    </div>
  )
}
