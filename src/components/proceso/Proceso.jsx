import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import TituloCodigo from '../TituloCodigo.jsx'
import './Proceso.css'

/* Proceso como historial de git: una línea principal que se abre en dos ramas
   (diseño y código) que avanzan en paralelo y se fusionan en el lanzamiento.
   El gráfico se dibuja con el scroll; cada commit se enciende al llegar. */

const hash = (txt) => {
  let h = 2166136261
  for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7)
}

export default function Proceso() {
  const { t } = useLang()
  const pr = t.proceso
  const historial = useRef(null)
  const titulos = useRef([])
  const [geo, setGeo] = useState(null)
  const [avance, setAvance] = useState(-1) // y (px) hasta donde llegó la línea

  /* Geometría del gráfico: posición de cada commit y trazado de las ramas */
  const medir = useCallback(() => {
    const cont = historial.current
    if (!cont) return
    const ancho = parseFloat(getComputedStyle(cont).getPropertyValue('--grafico')) || 140
    const base = cont.getBoundingClientRect().top
    const ys = titulos.current.map((el) => {
      const r = el.getBoundingClientRect()
      return r.top - base + Math.min(r.height, 56) / 2
    })
    const x = { main: ancho / 2, merge: ancho / 2, diseno: ancho * 0.2, codigo: ancho * 0.8 }
    const [y0, y1, y2, y3, y4, y5] = ys
    const curva = (xa, ya, xb, yb) => `C ${xa} ${(ya + yb) / 2}, ${xb} ${(ya + yb) / 2}, ${xb} ${yb}`
    const abre = y1 + Math.min(90, (y2 - y1) * 0.55)
    const cierra = y4 - Math.min(90, (y4 - y3) * 0.55)
    const tramos = [
      { d: `M ${x.main} ${y0} L ${x.main} ${y1}`, a: y0, b: y1 },
      { d: `M ${x.main} ${y1} ${curva(x.main, y1, x.diseno, abre)} L ${x.diseno} ${cierra} ${curva(x.diseno, cierra, x.main, y4)}`, a: y1, b: y4, carril: 'diseno' },
      { d: `M ${x.main} ${y1} ${curva(x.main, y1, x.codigo, abre)} L ${x.codigo} ${cierra} ${curva(x.codigo, cierra, x.main, y4)}`, a: y1, b: y4, carril: 'codigo' },
      { d: `M ${x.main} ${y4} L ${x.main} ${y5 + 40}`, a: y4, b: y5 + 40 },
    ]
    const nodos = pr.pasos.map((p, i) => ({ x: x[p.carril], y: ys[i], carril: p.carril }))
    const etiquetas = [
      { txt: pr.carriles.diseno, x: x.diseno, y: abre + 26, lado: 'izq' },
      { txt: pr.carriles.codigo, x: x.codigo, y: abre + 26, lado: 'der' },
    ]
    setGeo({ ancho, alto: cont.offsetHeight, tramos, nodos, etiquetas, x, ys, abre, cierra })
  }, [pr])

  useLayoutEffect(() => { medir() }, [medir])
  useEffect(() => {
    const ro = new ResizeObserver(medir)
    ro.observe(historial.current)
    document.fonts?.ready.then(medir)
    return () => ro.disconnect()
  }, [medir])

  /* Avance: la línea llega hasta el 60% de la pantalla */
  useEffect(() => {
    let raf = 0
    const leer = () => {
      raf = 0
      const r = historial.current.getBoundingClientRect()
      setAvance(window.innerHeight * 0.6 - r.top)
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(leer) }
    leer()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); cancelAnimationFrame(raf) }
  }, [])

  /* Cabezas: dónde está la punta de cada línea a la altura de lectura */
  const suave = (k) => k * k * (3 - 2 * k)
  const cabezas = []
  if (geo) {
    const { x, ys, abre, cierra } = geo
    const y = avance
    const enRama = (xr) => {
      if (y <= abre) return x.main + (xr - x.main) * suave(Math.max(0, (y - ys[1]) / (abre - ys[1])))
      if (y <= cierra) return xr
      return xr + (x.main - xr) * suave(Math.min(1, (y - cierra) / (ys[4] - cierra)))
    }
    if (y > ys[0] && y < ys[1]) cabezas.push({ x: x.main, y, carril: 'main' })
    else if (y >= ys[1] && y < ys[4]) {
      cabezas.push({ x: enRama(x.diseno), y, carril: 'diseno' })
      cabezas.push({ x: enRama(x.codigo), y, carril: 'codigo' })
    } else if (y >= ys[4] && y < ys[5] + 40) cabezas.push({ x: x.main, y, carril: 'main' })
  }

  return (
    <section id="proceso" data-tema="claro" className="proceso">
      <div className="luz" aria-hidden="true"><span className="luz__grano" /></div>
      <div className="proceso__contenido">
        <header className="proceso__cabecera">
          <TituloCodigo className="proceso__titulo">{pr.titulo}</TituloCodigo>
          <p className="proceso__bajada">{pr.bajada}</p>
        </header>

        <div className="proceso__historial" ref={historial}>
          {geo && (
            <svg className="proceso__grafico" width={geo.ancho} height={geo.alto} aria-hidden="true">
              {/* Las líneas de color se recortan a la altura de lectura: todas avanzan al mismo ritmo que el scroll */}
              <defs>
                <clipPath id="proceso-corte"><rect x="-20" y="-20" width={geo.ancho + 40} height={Math.max(0, avance + 20)} /></clipPath>
              </defs>
              {geo.tramos.map((tr, i) => <path key={`f${i}`} className="proceso__rama-fondo" d={tr.d} />)}
              <g clipPath="url(#proceso-corte)">
                {geo.tramos.map((tr, i) => (
                  <path key={`r${i}`} className={`proceso__rama${tr.carril ? ` proceso__rama--${tr.carril}` : ''}`} d={tr.d} />
                ))}
              </g>
              {cabezas.map((c) => <circle key={c.carril} className={`proceso__cabeza proceso__cabeza--${c.carril}`} cx={c.x} cy={c.y} r="4.5" />)}
            </svg>
          )}
          {geo?.etiquetas.map((e) => (
            <span key={e.txt} className={`proceso__carril proceso__carril--${e.lado}`} style={{ left: e.x, top: e.y }} aria-hidden="true">{e.txt}</span>
          ))}
          {geo?.nodos.map((n, i) => (
            <span
              key={i}
              className={`proceso__nodo proceso__nodo--${n.carril}${avance >= n.y ? ' on' : ''}`}
              style={{ left: n.x, top: n.y }}
              aria-hidden="true"
            />
          ))}

          <ol className="proceso__pasos">
            {pr.pasos.map((p, i) => (
              <li key={p.titulo} className={`paso paso--${p.carril}${geo && avance >= geo.nodos[i].y ? ' paso--on' : ''}`}>
                <p className="paso__commit" aria-hidden="true">
                  <span className="paso__hash">{hash(p.commit)}</span> {p.commit}
                  {p.carril === 'merge' && <span className="paso__merge">{pr.merge}</span>}
                </p>
                <h3 className="paso__titulo" ref={(el) => { titulos.current[i] = el }}>{p.titulo}</h3>
                <p className="paso__texto">{p.texto}</p>
                <p className="paso__entrega"><span>{pr.entrega}</span>{p.entrega}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
