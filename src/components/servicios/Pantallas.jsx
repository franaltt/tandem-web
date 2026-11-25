import { useEffect, useState } from 'react'

/* Pantallas vivas de cada servicio (HTML/CSS/SVG, sin imágenes).
   Cada una avanza por pasos mientras está activa y vuelve a empezar. */

/* Secuenciador: devuelve el paso actual; se reinicia al activarse */
export function usePasos(activa, total, ms) {
  const [paso, setPaso] = useState(0)
  useEffect(() => {
    if (!activa) { setPaso(0); return }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPaso(total - 2); return }
    let p = 0
    setPaso(0)
    const id = setInterval(() => { p = (p + 1) % total; setPaso(p) }, ms)
    return () => clearInterval(id)
  }, [activa, total, ms])
  return paso
}

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
const on = (paso, n) => (paso >= n ? ' on' : '')

/* 1. Una tienda que se arma y vende */
export function PantallaWeb({ t, activa }) {
  const p = usePasos(activa, 11, 520)
  return (
    <div className="pv-web">
      <div className="pv-web__url"><span className="pv-web__candado" />{t.url}</div>
      <div className={`pv-web__nav pv-arma${on(p, 1)}`}><b /><i /><i /><i /><em /></div>
      <div className="pv-web__hero">
        <div className={`pv-web__textos pv-arma${on(p, 2)}`}><b /><b /><i /><span className={`pv-web__cta${on(p, 7)}`}>{t.cta}</span></div>
        <div className={`pv-web__foto pv-arma${on(p, 3)}`}><span /></div>
      </div>
      <div className="pv-web__grilla">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`pv-web__producto pv-arma${on(p, 4)}`} style={{ '--i': i }}><span /><b /><i /></div>)}
      </div>
      <span className={`pv-web__cursor${on(p, 5)}${on(p, 6).replace('on', 'mueve')}${p === 7 ? ' clic' : ''}`} />
      <div className={`pv-web__aviso${on(p, 8)}`}><Check />{t.listo}</div>
    </div>
  )
}

/* 2. Un dashboard con datos en movimiento */
export function PantallaDashboard({ t, activa }) {
  const p = usePasos(activa, 11, 560)
  const valores = p >= 7 ? ['51.340', '1.312', '338'] : ['48.920', '1.284', '326']
  return (
    <div className="pv-dash">
      <aside className={`pv-dash__lateral pv-arma${on(p, 1)}`}><span /><i /><i /><i /><i /></aside>
      <div className="pv-dash__cuerpo">
        <p className={`pv-dash__titulo pv-arma${on(p, 1)}`}>{t.titulo}</p>
        <div className="pv-dash__kpis">
          {t.kpis.map((k, i) => (
            <div key={k} className={`pv-dash__kpi pv-arma${on(p, 2)}`} style={{ '--i': i }}>
              <span>{k}</span>
              <strong className={p === 7 ? 'sube' : ''}>{i === 0 ? '€ ' : ''}{valores[i]}</strong>
              <em>+{[12, 8, 15][i]}%</em>
            </div>
          ))}
        </div>
        <div className={`pv-dash__grafico pv-arma${on(p, 3)}`}>
          <span className="pv-dash__etiqueta">{t.grafico}</span>
          <svg viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true">
            <path className={`pv-dash__area${on(p, 5)}`} d="M0 92 C 30 88, 45 70, 70 72 S 110 60, 130 62 S 170 40, 195 44 S 240 22, 260 26 S 290 12, 300 10 L 300 110 L 0 110 Z" />
            <path className={`pv-dash__linea${on(p, 4)}`} d="M0 92 C 30 88, 45 70, 70 72 S 110 60, 130 62 S 170 40, 195 44 S 240 22, 260 26 S 290 12, 300 10" pathLength="1" />
            <circle className={`pv-dash__punto${on(p, 5)}`} cx="300" cy="10" r="4" />
          </svg>
          <div className="pv-dash__barras">{[42, 58, 50, 70, 64, 82, 76].map((h, i) => <b key={i} className={on(p, 6).trim()} style={{ '--h': h, '--i': i }} />)}</div>
        </div>
      </div>
    </div>
  )
}

/* 3. Un bot respondiendo en el chat */
export function PantallaBot({ t, activa }) {
  const p = usePasos(activa, 12, 700)
  // pasos: 1 cliente · 2 escribe · 3 bot · 4 cliente · 5 escribe · 6 bot
  const visible = [1, 3, 4, 6]
  return (
    <div className="pv-bot">
      <div className="pv-bot__cabecera">
        <span className="pv-bot__avatar">t.</span>
        <div><b>{t.nombre}</b><small>{t.estado}</small></div>
      </div>
      <div className="pv-bot__chat">
        {t.mensajes.map((m, i) => (
          <div key={i} className={`pv-bot__msj pv-bot__msj--${m.de}${on(p, visible[i])}`}>{m.texto}</div>
        ))}
        <div className={`pv-bot__escribe${p === 2 || p === 5 ? ' on' : ''}`}><i /><i /><i /></div>
      </div>
    </div>
  )
}

/* 4. Herramientas conectadas: un dato recorre el flujo solo */
export function PantallaFlujo({ t, activa }) {
  const p = usePasos(activa, 10, 620)
  return (
    <div className="pv-flujo">
      <svg className="pv-flujo__lineas" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M110 75 C 170 75, 150 150, 200 150" />
        <path d="M200 150 C 250 150, 230 75, 290 75" />
        <path d="M200 150 C 250 150, 230 225, 290 225" />
        <path className={`pv-flujo__pulso${on(p, 2)}`} d="M110 75 C 170 75, 150 150, 200 150" pathLength="1" />
        <path className={`pv-flujo__pulso${on(p, 4)}`} d="M200 150 C 250 150, 230 75, 290 75" pathLength="1" />
        <path className={`pv-flujo__pulso${on(p, 4)}`} d="M200 150 C 250 150, 230 225, 290 225" pathLength="1" />
      </svg>
      {t.nodos.map((n, i) => (
        <div key={n} className={`pv-flujo__nodo pv-flujo__nodo--${i}${on(p, [1, 3, 5, 5][i])}`}>
          <span className="pv-flujo__icono"><Check /></span>{n}
        </div>
      ))}
      <div className={`pv-flujo__estado${on(p, 6)}`}><Check />{t.estado}</div>
    </div>
  )
}

export const PANTALLAS = [
  { C: PantallaWeb, textos: 'web' },
  { C: PantallaDashboard, textos: 'dash' },
  { C: PantallaBot, textos: 'bot' },
  { C: PantallaFlujo, textos: 'flujo' },
]
