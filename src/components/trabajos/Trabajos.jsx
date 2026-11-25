import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import TituloCodigo from '../TituloCodigo.jsx'
import './Trabajos.css'

/* Trabajos: carrusel de proyectos, web por web. Cada proyecto es una ventana
   de navegador grande; los vecinos asoman a los costados. Se pasa con las
   flechas, el teclado, arrastrando o tocando las ramas de arriba. Si un
   proyecto tiene varias pantallas, son pestañas del navegador. Al llegar a
   un proyecto (o cambiar de pestaña) la captura se "compila": de píxeles
   gruesos a nítida. */

// Capturas: src/assets/trabajos/<id>.webp, <id>-1.webp, …
const IMAGENES = import.meta.glob('../../assets/trabajos/*.{webp,jpg,png}', { eager: true, import: 'default' })
const tallo = (ruta) => ruta.split('/').pop().split('.')[0]
// Versión liviana para celulares: <nombre>@960.webp
const chica = (k) => IMAGENES[k.replace(/\.webp$/, '@960.webp')]
const capturasDe = (id) => Object.entries(IMAGENES)
  .filter(([k]) => !k.includes('@') && (tallo(k) === id || tallo(k).startsWith(id + '-')))
  .sort(([a], [b]) => tallo(a).localeCompare(tallo(b)))
  .map(([k, v]) => ({ src: v, chica: chica(k) }))

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Pinta la imagen "a cover" en el canvas con un tamaño de píxel dado */
function pintar(ctx, img, ancho, alto, pixel, izquierda) {
  const ew = Math.max(1, Math.ceil(ancho / pixel))
  const eh = Math.max(1, Math.ceil(alto / pixel))
  const chico = pintar.lienzo || (pintar.lienzo = document.createElement('canvas'))
  chico.width = ew
  chico.height = eh
  const c = chico.getContext('2d')
  const escala = Math.max(ew / img.naturalWidth, eh / img.naturalHeight)
  const w = img.naturalWidth * escala
  const h = img.naturalHeight * escala
  c.drawImage(img, izquierda ? 0 : (ew - w) / 2, 0, w, h)
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, ancho, alto)
  ctx.drawImage(chico, 0, 0, ew, eh, 0, 0, ancho, alto)
}
const PASOS = [56, 40, 28, 20, 14, 10, 7, 5, 3, 2]

function Pantalla({ capturas, actual, activa, izquierda }) {
  const lienzo = useRef(null)
  const imgs = useRef([])
  const [compilando, setCompilando] = useState(false)

  useEffect(() => {
    const cv = lienzo.current
    const img = imgs.current[actual]
    if (!activa || !cv || !img || reducido()) return
    let cancelado = false
    let t
    const correr = () => {
      if (cancelado) return
      const r = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.round(r.width * dpr)
      cv.height = Math.round(r.height * dpr)
      const ctx = cv.getContext('2d')
      setCompilando(true)
      let i = 0
      const paso = () => {
        if (cancelado) return
        pintar(ctx, img, cv.width, cv.height, PASOS[i] * dpr, izquierda)
        i++
        if (i < PASOS.length) t = setTimeout(paso, 30 + i * 6)
        else t = setTimeout(() => !cancelado && setCompilando(false), 50)
      }
      paso()
    }
    if (img.complete && img.naturalWidth) correr()
    else img.addEventListener('load', correr, { once: true })
    return () => { cancelado = true; clearTimeout(t); setCompilando(false) }
  }, [actual, activa, izquierda])

  return (
    <div className={`trab__pantalla${compilando ? ' is-compilando' : ''}`}>
      {capturas.map((c, i) => (
        <img
          key={c.src}
          ref={(el) => { imgs.current[i] = el }}
          className={`trab__captura${i === actual ? ' is-activa' : ''}`}
          style={izquierda ? { objectPosition: 'left top' } : undefined}
          src={c.src}
          srcSet={c.chica ? `${c.chica} 960w, ${c.src} 1904w` : undefined}
          sizes="(max-width: 900px) 86vw, min(1120px, 78vw)"
          width="1904"
          height="830"
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
        />
      ))}
      <canvas ref={lienzo} className="trab__lienzo" aria-hidden="true" />
    </div>
  )
}

function Diapositiva({ item, activa, onElegir, tr }) {
  const [pantalla, setPantalla] = useState(0)
  useEffect(() => { if (!activa) setPantalla(0) }, [activa])
  const ruta = item.rutas?.[pantalla] ?? ''
  const varias = item.capturas.length > 1

  return (
    <div
      className={`trab__diapo${activa ? ' is-activa' : ''}`}
      aria-hidden={!activa}
      onClick={activa ? undefined : onElegir}
    >
      <div className="trab__ventana">
        <div className="trab__barra">
          <span className="trab__puntos" aria-hidden="true"><i /><i /><i /></span>
          {varias ? (
            <div className="trab__pestanas" role="tablist" aria-label={tr.pantallas}>
              {item.vistas.map((v, i) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={i === pantalla}
                  tabIndex={activa ? 0 : -1}
                  className={i === pantalla ? 'is-activa' : undefined}
                  onClick={() => setPantalla(i)}
                >{v}</button>
              ))}
            </div>
          ) : null}
          <span className="trab__url" aria-hidden="true">{(item.dominio ?? '') + ruta}</span>
        </div>
        <Pantalla capturas={item.capturas} actual={pantalla} activa={activa} izquierda={item.encuadre?.startsWith('left')} />
      </div>
    </div>
  )
}

export default function Trabajos() {
  const { t } = useLang()
  const tr = t.trabajos
  const items = useMemo(() => tr.items
    .map((it) => ({ ...it, capturas: capturasDe(it.id) }))
    .filter((it) => it.capturas.length), [tr.items])
  const [activo, setActivo] = useState(0)
  const pista = useRef(null)
  const arrastre = useRef(null)
  const recienArrastrado = useRef(false)
  const [dx, setDx] = useState(0)

  const ir = useCallback((i) => setActivo(Math.max(0, Math.min(items.length - 1, i))), [items.length])

  // Arrastrar o deslizar para pasar
  const bajar = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    arrastre.current = { x: e.clientX, y: e.clientY, id: e.pointerId, movido: false }
  }
  const mover = (e) => {
    const a = arrastre.current
    if (!a) return
    const d = e.clientX - a.x
    if (!a.movido && Math.abs(d) > 8 && Math.abs(d) > Math.abs(e.clientY - a.y)) {
      a.movido = true
      pista.current?.setPointerCapture?.(a.id)
    }
    if (a.movido) setDx(d)
  }
  const soltar = () => {
    const a = arrastre.current
    arrastre.current = null
    if (!a?.movido) return
    recienArrastrado.current = true
    setTimeout(() => { recienArrastrado.current = false }, 0)
    const umbral = Math.min(120, window.innerWidth * 0.12)
    if (dx < -umbral) ir(activo + 1)
    else if (dx > umbral) ir(activo - 1)
    setDx(0)
  }
  // Evita que el clic que termina un arrastre active una diapositiva vecina
  const capturarClic = (e) => { if (recienArrastrado.current) { e.stopPropagation(); e.preventDefault() } }

  const teclado = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(activo + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(activo - 1) }
  }

  useEffect(() => { setDx(0) }, [activo])

  const item = items[activo]
  const total = String(items.length).padStart(2, '0')

  return (
    <section
      id="trabajos"
      data-tema="claro"
      className="trabajos"
      aria-labelledby="trabajos-titulo"
      aria-roledescription="carrusel"
      onKeyDown={teclado}
    >
      <div className="luz" aria-hidden="true"><span className="luz__grano" /></div>

      <div className="trabajos__cabecera">
        <div>
          <TituloCodigo id="trabajos-titulo" className="trabajos__titulo">{tr.titulo}</TituloCodigo>
          <p className="trabajos__bajada">{tr.bajada}</p>
        </div>
        <div className="trab__controles">
          <p className="trab__contador" aria-hidden="true">
            <span>{String(activo + 1).padStart(2, '0')}</span> / {total}
          </p>
          <button type="button" className="trab__flecha" onClick={() => ir(activo - 1)} disabled={activo === 0} aria-label={tr.anterior}>←</button>
          <button type="button" className="trab__flecha" onClick={() => ir(activo + 1)} disabled={activo === items.length - 1} aria-label={tr.siguiente}>→</button>
        </div>
      </div>

      <ul className="trab__ramas" aria-label={tr.carrusel}>
        {items.map((it, i) => (
          <li key={it.id}>
            <button type="button" className={i === activo ? 'is-activa' : undefined} aria-current={i === activo ? 'true' : undefined} onClick={() => ir(i)}>
              {it.comando}
            </button>
          </li>
        ))}
      </ul>

      <div
        className="trab__escenario"
        ref={pista}
        onPointerDown={bajar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onClickCapture={capturarClic}
      >
        <div
          className={`trab__pista${dx ? ' is-arrastrando' : ''}`}
          style={{ '--i': activo, '--dx': `${dx}px` }}
        >
          {items.map((it, i) => (
            <Diapositiva key={it.id} item={it} activa={i === activo} onElegir={() => ir(i)} tr={tr} />
          ))}
        </div>
      </div>

      <div className="trab__info" key={item.id} aria-live="polite">
        <div className="trab__info-texto">
          <h3 className="trab__nombre">{item.nombre}</h3>
          <p className="trab__tipo">{item.tipo}</p>
        </div>
        <ul className="trab__entregas">
          {item.entregas.map((e) => <li key={e}>{e}</li>)}
        </ul>
        {item.url ? (
          <a className="trab__ver" href={item.url} target="_blank" rel="noopener noreferrer">
            {tr.ver} <span aria-hidden="true">↗</span><span className="visualmente-oculto"> {tr.nuevaPestana}</span>
          </a>
        ) : <p className="trab__nota">{item.nota}</p>}
      </div>
    </section>
  )
}
