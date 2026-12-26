import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../i18n.jsx'
import TituloCodigo from '../TituloCodigo.jsx'
import { enlaceWhatsApp, enviarSolicitud } from '../../lib/contacto.js'
import './Contacto.css'

/* Contacto: el formulario escribe en vivo el objeto del proyecto en un editor
   de código; al enviarlo, la terminal de abajo corre el "deploy" de la
   solicitud. Los campos son inputs reales y accesibles; el editor es solo
   un reflejo visual (aria-hidden). */

const VACIO = { nombre: '', email: '', empresa: '', necesita: [], mensaje: '', 'bot-field': '' }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const recortar = (txt, max) => (txt.length > max ? txt.slice(0, max - 1) + '…' : txt)
const comillas = (txt) => txt.replace(/\s+/g, ' ').replace(/"/g, '\\"')

function validar(d, err) {
  const e = {}
  if (!d.nombre.trim()) e.nombre = err.nombre
  if (!EMAIL.test(d.email.trim())) e.email = err.email
  if (d.mensaje.trim().length < 10) e.mensaje = err.mensaje
  return e
}

/* Línea del editor: número + contenido; la del campo enfocado se resalta */
function Linea({ n, activa, children }) {
  return (
    <div className={`ed__linea${activa ? ' is-activa' : ''}`}>
      <span className="ed__num">{n}</span>
      <span className="ed__codigo">{children}</span>
    </div>
  )
}

function Valor({ txt, max = 30, activo }) {
  const vacio = !txt
  return (
    <>
      <span className={vacio ? 'tk--vacio' : 'tk--texto'}>"{vacio ? '' : comillas(recortar(txt, max))}</span>
      {activo ? <span className="ed__cursor" /> : null}
      <span className={vacio ? 'tk--vacio' : 'tk--texto'}>"</span>
    </>
  )
}

function Editor({ d, foco, archivo, estado, c, error }) {
  const p = (k) => <span className="tk--prop">{k}</span>
  const coma = <span className="tk--punt">,</span>
  const lineas = [
    <span className="tk--coment">// {archivo}</span>,
    <><span className="tk--res">const</span> <span className="tk--var">proyecto</span> <span className="tk--punt">= {'{'}</span></>,
    <>{'  '}{p('nombre')}<span className="tk--punt">: </span><Valor txt={d.nombre} activo={foco === 'nombre'} />{coma}</>,
    <>{'  '}{p('email')}<span className="tk--punt">: </span><Valor txt={d.email} activo={foco === 'email'} />{coma}</>,
    <>{'  '}{p('empresa')}<span className="tk--punt">: </span><Valor txt={d.empresa} activo={foco === 'empresa'} />{coma}</>,
    <>{'  '}{p('necesita')}<span className="tk--punt">: [</span>{d.necesita.map((n, i) => (
      <span key={n}><span className="tk--texto">"{n}"</span>{i < d.necesita.length - 1 ? <span className="tk--punt">, </span> : null}</span>
    ))}<span className="tk--punt">]</span>{coma}</>,
    <>{'  '}{p('mensaje')}<span className="tk--punt">: </span><Valor txt={d.mensaje} max={34} activo={foco === 'mensaje'} />{coma}</>,
    <span className="tk--punt">{'}'}</span>,
    <>&nbsp;</>,
    <><span className="tk--res">await</span> <span className="tk--var">tandem</span><span className="tk--punt">.</span><span className="tk--fn">enviar</span><span className="tk--punt">(</span><span className="tk--var">proyecto</span><span className="tk--punt">)</span></>,
  ]
  const activas = { nombre: 3, email: 4, empresa: 5, necesita: 6, mensaje: 7 }

  return (
    <div className="ed" aria-hidden="true">
      <div className="ed__pestanas">
        <span className="ed__puntos"><i /><i /><i /></span>
        <span className="ed__pestana">{archivo}</span>
      </div>
      <div className="ed__cuerpo">
        {lineas.map((l, i) => <Linea key={i} n={i + 1} activa={activas[foco] === i + 1}>{l}</Linea>)}
      </div>
      <Terminal estado={estado} c={c} error={error} nombre={d.nombre.trim().split(' ')[0]} />
    </div>
  )
}

/* Terminal: espera con el cursor; al enviar, corre las líneas una por una */
function Terminal({ estado, c, error, nombre }) {
  const [paso, setPaso] = useState(0)
  useEffect(() => {
    if (estado === 'enviando') { setPaso(1); return }
    if (estado === 'listo') {
      setPaso(2)
      const t = setTimeout(() => setPaso(3), 260)
      return () => clearTimeout(t)
    }
    setPaso(0)
  }, [estado])
  return (
    <div className="ed__terminal">
      <p className="ed__t-titulo">terminal</p>
      <p className="ed__t-linea">
        <span className="tk--res">$</span>{paso ? ' ' + c.terminal.comando : ''}
        {paso === 0 || paso === 1 ? <span className="ed__cursor ed__cursor--parpadea" /> : null}
      </p>
      {paso >= 2 ? <p className="ed__t-linea ed__t-ok"><span className="ed__check">✓</span> {c.terminal.validado}</p> : null}
      {paso >= 3 ? <p className="ed__t-linea ed__t-ok"><span className="ed__check">✓</span> {c.terminal.enviado}</p> : null}
      {paso >= 3 ? <p className="ed__t-linea ed__t-fin"><span className="ed__vivo" /> {c.terminal.gracias(nombre)}</p> : null}
      {estado === 'error' ? <p className="ed__t-linea ed__t-error">✕ {error}</p> : null}
    </div>
  )
}

export default function Contacto() {
  const { t, idioma } = useLang()
  const c = t.contacto
  const [d, setD] = useState(VACIO)
  const [foco, setFoco] = useState(null)
  const [tocados, setTocados] = useState({})
  const [errores, setErrores] = useState({})
  const [estado, setEstado] = useState('editando') // editando → enviando → listo | error
  const [motivo, setMotivo] = useState('envio') // texto del error: envio | limite
  const [enfocar, setEnfocar] = useState(null) // campo a enfocar cuando el servidor lo rechaza
  const refs = { nombre: useRef(null), email: useRef(null), mensaje: useRef(null) }

  const cambiar = (k) => (e) => {
    const v = e.target.value
    setD((x) => ({ ...x, [k]: v }))
    if (errores[k]) setErrores((x) => ({ ...x, [k]: validar({ ...d, [k]: v }, c.errores)[k] }))
  }
  const alSalir = (k) => () => {
    setFoco(null)
    setTocados((x) => ({ ...x, [k]: true }))
    if (k in refs) setErrores((x) => ({ ...x, [k]: validar(d, c.errores)[k] }))
  }
  const alternar = (id) => setD((x) => ({
    ...x,
    necesita: x.necesita.includes(id) ? x.necesita.filter((n) => n !== id) : [...x.necesita, id],
  }))

  const enviar = async (e) => {
    e.preventDefault()
    const e2 = validar(d, c.errores)
    setErrores(e2)
    setTocados({ nombre: true, email: true, mensaje: true })
    const primero = ['nombre', 'email', 'mensaje'].find((k) => e2[k])
    if (primero) { refs[primero].current?.focus(); return }
    setEstado('enviando')
    try {
      await enviarSolicitud({ ...d, idioma })
      setEstado('listo')
    } catch (err) {
      // El servidor rechazó un campo que pasó la validación del navegador
      // (por ejemplo, un email con acentos): se marca ese campo
      if (err?.status === 422 && err.campo in refs) {
        const texto = err.campo === 'email' ? c.errores.emailServidor : c.errores[err.campo]
        setErrores((x) => ({ ...x, [err.campo]: texto }))
        setTocados((x) => ({ ...x, [err.campo]: true }))
        setEstado('editando')
        setEnfocar(err.campo)
        return
      }
      setMotivo(err?.status === 429 ? 'limite' : 'envio')
      setEstado('error')
    }
  }

  // Se enfoca después del render que vuelve a habilitar los campos
  useEffect(() => {
    if (enfocar && estado === 'editando') { refs[enfocar].current?.focus(); setEnfocar(null) }
  }, [enfocar, estado]) // eslint-disable-line react-hooks/exhaustive-deps

  const reiniciar = () => { setD(VACIO); setTocados({}); setErrores({}); setEstado('editando') }

  const wa = enlaceWhatsApp(d.mensaje || c.bajada)
  const bloqueado = estado === 'enviando' || estado === 'listo'

  const campo = (k, extra = {}) => {
    const err = tocados[k] && errores[k]
    const Tag = k === 'mensaje' ? 'textarea' : 'input'
    return (
      <div className={`campo campo--${k}${err ? ' campo--error' : ''}`}>
        <label htmlFor={`c-${k}`}>{c.campos[k].label}</label>
        <Tag
          id={`c-${k}`}
          ref={refs[k]}
          name={k}
          value={d[k]}
          placeholder={c.campos[k].placeholder}
          onChange={cambiar(k)}
          onFocus={() => setFoco(k)}
          onBlur={alSalir(k)}
          disabled={bloqueado}
          aria-invalid={err ? 'true' : undefined}
          aria-describedby={err ? `c-${k}-error` : undefined}
          {...extra}
        />
        {err ? <p className="campo__error" id={`c-${k}-error`}>{err}</p> : null}
      </div>
    )
  }

  return (
    <section id="contacto" data-tema="oscuro" className="contacto" aria-labelledby="contacto-titulo">
      <div className="contacto__interior">
        <header className="contacto__cabecera">
          <TituloCodigo id="contacto-titulo" className="contacto__titulo">{c.titulo}</TituloCodigo>
          <p className="contacto__bajada">{c.bajada}</p>
        </header>

        <form className="contacto__form" onSubmit={enviar} noValidate>
          {/* Trampa para bots: invisible para personas */}
          <p className="visualmente-oculto" aria-hidden="true">
            <label>No completar <input name="bot-field" tabIndex={-1} autoComplete="off" value={d['bot-field']} onChange={cambiar('bot-field')} /></label>
          </p>
          <div className="contacto__campos">
            <div className="contacto__fila">
              {campo('nombre', { autoComplete: 'name', required: true, maxLength: 80 })}
              {campo('email', { type: 'email', autoComplete: 'email', inputMode: 'email', required: true, maxLength: 120 })}
            </div>
            {campo('empresa', { autoComplete: 'organization', maxLength: 120 })}

            <fieldset className="opciones" disabled={bloqueado} onFocus={() => setFoco('necesita')} onBlur={() => setFoco(null)}>
              <legend>{c.necesitaLabel}</legend>
              <div className="opciones__lista">
                {c.opciones.map((o) => (
                  <label key={o.id} className={`opcion${d.necesita.includes(o.id) ? ' is-on' : ''}`}>
                    <input type="checkbox" checked={d.necesita.includes(o.id)} onChange={() => alternar(o.id)} />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {campo('mensaje', { rows: 4, required: true, maxLength: 3000 })}
          </div>

          <Editor d={d} foco={foco} archivo={c.archivo} estado={estado} c={c} error={c.errores[motivo]} />

          <div className="contacto__acciones">
            {estado === 'listo' ? (
              <button type="button" className="boton-c boton-c--secundario" onClick={reiniciar}>{c.otraVez}</button>
            ) : (
              <button type="submit" className="boton-c boton-c--primario" disabled={estado === 'enviando'}>
                {estado === 'enviando' ? c.enviando : c.enviar}
                <span className="boton-c__punto" aria-hidden="true" />
              </button>
            )}
            {wa ? (
              <a className="boton-c boton-c--secundario" href={wa} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a>
            ) : null}
            <p className="visualmente-oculto" role="status" aria-live="polite">
              {estado === 'listo' ? c.terminal.gracias(d.nombre.trim().split(' ')[0]) : estado === 'error' ? c.errores[motivo] : ''}
            </p>
          </div>
          <p className="contacto__privacidad">
            {c.privacidad.texto} <a href={c.privacidad.href}>{c.privacidad.enlace}</a>
          </p>
        </form>
      </div>
    </section>
  )
}
