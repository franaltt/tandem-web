import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { T, AN, DEM } from './Logo.jsx'
import { getLenis } from '../lib/scroll.js'
import { useLang } from '../i18n.jsx'
import Puerta from './intro/Puerta.jsx'
import { lluviaCodigo } from './intro/lluviaCodigo.js'
import './Intro.css'

/* Entrada:
   0. la puerta: una tecla 3D con la "t." — al presionarla, la tinta se expande
      desde la tecla y cae una lluvia de código real que converge en `tandem`
   1-2. (sin puerta) el cursor titila y escribe `tan` `dem` en código
   3. las dos mitades se separan, se compilan en el logotipo y se encastran ("clic")
   4. el cursor viaja y se transforma en el punto     5. el logo vuela al header
   mientras la tinta se barre hacia arriba con una línea de compilación.
   Una vez por sesión (la clase la pone index.html antes de pintar). */

export default function Intro() {
  const { t } = useLang()
  const [activa, setActiva] = useState(() => document.documentElement.classList.contains('intro-activa'))
  const raiz = useRef(null)
  const tl = useRef(null)
  const [fase, setFase] = useState('puerta') // puerta → marcha
  const [puertaSale, setPuertaSale] = useState(false)
  const faseRef = useRef('puerta')
  const estadoTecla = useRef({ hover: false, presionar: false, presion: null })
  const presionarRef = useRef(() => {})

  useLayoutEffect(() => {
    if (!activa) return
    const html = document.documentElement
    const q = gsap.utils.selector(raiz)
    const [mTan] = q('.intro__m-tan')
    const [mDem] = q('.intro__m-dem')
    const [codigo] = q('.intro__codigo')
    const [cursor] = q('.intro__cursor')
    const [logo] = q('.intro__logo')
    const [sTan] = q('.intro__s-tan')
    const [sDem] = q('.intro__s-dem')
    const [punto] = q('.intro__punto')
    const [fondo] = q('.intro__fondo')
    const [linea] = q('.intro__linea')
    const [saltar] = q('.intro__saltar')
    const [circulo] = q('.intro__circulo')
    const [lienzo] = q('.intro__lluvia')
    let saltado = false

    getLenis()?.stop()
    window.scrollTo(0, 0)

    const avisarHero = () => window.dispatchEvent(new Event('tandem:intro-fin'))
    const terminar = () => {
      avisarHero()
      try { sessionStorage.setItem('tandem-intro', '1') } catch {}
      html.classList.remove('intro-activa')
      getLenis()?.start()
      setActiva(false)
    }

    /* Geometría en vivo (todo se mide, nada fijo) */
    const escena = () => raiz.current.getBoundingClientRect()
    const cursorJunto = (el) => {
      const r = el.getBoundingClientRect(), c = codigo.getBoundingClientRect(), e = escena()
      const alto = c.height * 0.9
      return { left: r.right - e.left + c.height * 0.06, top: c.top - e.top + (c.height - alto) / 2, height: alto }
    }
    const enPunto = () => {
      const r = punto.getBoundingClientRect(), e = escena()
      return { left: r.left - e.left, top: r.top - e.top, width: r.width, height: r.height }
    }
    const vuelo = () => {
      const destino = document.querySelector('.header__logo .logo svg')
      const o = logo.getBoundingClientRect()
      const d = destino?.getBoundingClientRect()
      if (!d || !o.height) return { x: 0, y: -40, scale: 1 }
      return { x: d.left - o.left, y: d.top - o.top, scale: d.height / o.height }
    }
    const separacion = () => codigo.getBoundingClientRect().height * 0.42

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = gsap.context(() => {
      if (reducido) {
        gsap.set([codigo, cursor, linea], { autoAlpha: 0 })
        gsap.set([sTan, sDem], { autoAlpha: 1 })
        tl.current = gsap.timeline({ onComplete: terminar, paused: true })
          .fromTo(logo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 })
          .addLabel('vuelo', '+=0.6')
          .to(raiz.current, { autoAlpha: 0, duration: 0.4 }, 'vuelo')
        return
      }

      gsap.set(logo, { autoAlpha: 1 })
      gsap.set([sTan, sDem], { autoAlpha: 0 })
      gsap.set(saltar, { autoAlpha: 1 })
      gsap.set(linea, { autoAlpha: 0, top: '100%' })
      gsap.set([circulo, lienzo], { autoAlpha: 0 })
      gsap.set(cursor, { ...cursorJunto(mTan), width: 6, borderRadius: 2, autoAlpha: 0 })

      const t1 = gsap.timeline({ onComplete: terminar, paused: true })
      tl.current = t1

      // 1. El cursor titila
      t1.to(saltar, { autoAlpha: 1, duration: 0.4 }, 0.4)
        .to(cursor, { opacity: 0, duration: 0.14, repeat: 3, yoyo: true, ease: 'steps(1)' }, 0.15)

      // 2. Escribe `tan` + `dem`
      'tandem'.split('').forEach((_, i) => {
        t1.call(() => {
          mTan.textContent = 'tandem'.slice(0, Math.min(i + 1, 3))
          mDem.textContent = i >= 3 ? 'tandem'.slice(3, i + 1) : ''
          gsap.set(cursor, cursorJunto(i >= 3 ? mDem : mTan))
        }, null, 0.8 + i * 0.09)
      })

      // 3a. Las dos mitades se separan
      t1.addLabel('separa', 0.8 + 6 * 0.09 + 0.35)
        .to(mTan, { x: () => -separacion(), duration: 0.55, ease: 'power3.inOut' }, 'separa')
        .to(mDem, { x: () => separacion(), duration: 0.55, ease: 'power3.inOut' }, 'separa')
        .to(cursor, { x: () => separacion(), duration: 0.55, ease: 'power3.inOut' }, 'separa')

      // 3b. Cada mitad se compila en su peso del logotipo (tan bold, dem light)
        .addLabel('compila', 'separa+=0.6')
        .fromTo(sTan, { autoAlpha: 0, x: () => -separacion(), filter: 'blur(8px)' },
          { autoAlpha: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out' }, 'compila')
        .fromTo(sDem, { autoAlpha: 0, x: () => separacion(), filter: 'blur(8px)' },
          { autoAlpha: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out' }, 'compila+=0.08')
        .to([mTan, mDem], { autoAlpha: 0, filter: 'blur(8px)', duration: 0.35, ease: 'power2.out' }, 'compila')

      // 3c. Se encastran: clic
        .addLabel('encastre', 'compila+=0.55')
        .to(sTan, { x: 0, duration: 0.5, ease: 'power4.in' }, 'encastre')
        .to(sDem, { x: 0, duration: 0.5, ease: 'power4.in' }, 'encastre')
        .to(cursor, { x: 0, duration: 0.5, ease: 'power4.in' }, 'encastre')
        .fromTo(logo, { scale: 1 }, { scale: 1.035, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.out', transformOrigin: '50% 60%' }, 'encastre+=0.5')

      // 4. El cursor viaja y se transforma en el punto
        .addLabel('punto', 'encastre+=0.75')
        .to(cursor, {
          left: () => enPunto().left, top: () => enPunto().top,
          width: () => enPunto().width, height: () => enPunto().height,
          borderRadius: '50%', x: 0, duration: 0.6, ease: 'expo.inOut',
        }, 'punto')

      // 5. Vuelo al header + barrido de tinta con línea de compilación
        .addLabel('vuelo', 'punto+=0.85')
        .to(saltar, { autoAlpha: 0, duration: 0.2 }, 'vuelo')
        .to(cursor, { scale: 0, duration: 0.35, ease: 'power2.in' }, 'vuelo')
        .to(logo, {
          x: () => vuelo().x, y: () => vuelo().y, scale: () => vuelo().scale,
          transformOrigin: '0% 0%', duration: 1.15, ease: 'expo.inOut',
        }, 'vuelo+=0.05')
        .set(linea, { autoAlpha: 1 }, 'vuelo+=0.15')
        .to(fondo, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.3, ease: 'expo.inOut' }, 'vuelo+=0.15')
        .to(linea, { top: '0%', duration: 1.3, ease: 'expo.inOut' }, 'vuelo+=0.15')
        .to(linea, { autoAlpha: 0, duration: 0.25 }, '>-0.2')
        .call(avisarHero, null, 'vuelo+=0.55')
    }, raiz)

    /* Letras de `tandem` en pantalla: destino exacto de la lluvia */
    const objetivosLetras = () => {
      const fs = parseFloat(getComputedStyle(codigo).fontSize)
      const e = escena()
      return [mTan, mDem].flatMap((nodo) => {
        const txt = nodo.firstChild
        return [...nodo.textContent].map((letra, i) => {
          const r = document.createRange()
          r.setStart(txt, i); r.setEnd(txt, i + 1)
          const b = r.getBoundingClientRect()
          return { letra, x: b.left - e.left, y: b.top - e.top, h: b.height, tamFuente: fs, offsetTop: 0 }
        })
      })
    }

    /* Después de la lluvia (o del salto): sigue la entrada de siempre desde la separación */
    const seguir = () => {
      if (saltado) return
      faseRef.current = 'marcha'
      mTan.textContent = 'tan'
      mDem.textContent = 'dem'
      gsap.set(codigo, { autoAlpha: 1 })
      gsap.to(lienzo, { autoAlpha: 0, duration: 0.25 })
      gsap.set(cursor, { ...cursorJunto(mDem), width: 6, borderRadius: 2, autoAlpha: 1 })
      gsap.to(saltar, { autoAlpha: 1, duration: 0.3 })
      tl.current.play('separa')
    }

    presionarRef.current = async () => {
      if (faseRef.current !== 'puerta') return
      faseRef.current = 'presionada'
      estadoTecla.current.presionar = true
      estadoTecla.current.invalidar?.()
      if (reducido) {
        setFase('marcha')
        faseRef.current = 'marcha'
        tl.current.play()
        return
      }
      // La tinta se expande en círculo desde la tecla
      const b = raiz.current.querySelector('.puerta__boton')?.getBoundingClientRect()
      const e = escena()
      const cx = b ? b.left + b.width / 2 - e.left : e.width / 2
      const cy = b ? b.top + b.height / 2 - e.top : e.height / 2
      const R = Math.hypot(Math.max(cx, e.width - cx), Math.max(cy, e.height - cy)) + 20
      mTan.textContent = 'tan'
      mDem.textContent = 'dem'
      gsap.set(codigo, { autoAlpha: 0 })
      gsap.set(cursor, { autoAlpha: 0 })
      await gsap.fromTo(circulo,
        { clipPath: `circle(0px at ${cx}px ${cy}px)`, autoAlpha: 1 },
        { clipPath: `circle(${R}px at ${cx}px ${cy}px)`, duration: 0.7, delay: 0.18, ease: 'expo.in' })
      if (saltado) return
      setPuertaSale(true)
      setFase('marcha')
      // Lluvia de código que converge en `tandem`
      try { await document.fonts.load('400 20px "JetBrains Mono"') } catch {}
      gsap.set(lienzo, { autoAlpha: 1 })
      await lluviaCodigo(lienzo, { objetivos: objetivosLetras() })
      seguir()
    }

    const saltarIntro = () => {
      const t1 = tl.current
      if (!t1) return
      if (faseRef.current !== 'marcha') {
        // Saltar desde la puerta o la lluvia: directo al vuelo del logo
        saltado = true
        faseRef.current = 'marcha'
        setPuertaSale(true)
        setFase('marcha')
        gsap.set([lienzo, codigo, cursor], { autoAlpha: 0 })
        gsap.set(circulo, { autoAlpha: 1, clipPath: 'none' })
        t1.seek('vuelo').play()
        return
      }
      if (t1.time() < t1.labels.vuelo) t1.seek('vuelo')
    }
    const teclas = (e) => {
      if (e.key === 'Escape') saltarIntro()
      else if ((e.key === 'Enter' || e.key === ' ') && faseRef.current === 'marcha') saltarIntro()
    }
    const clicSaltar = () => { if (faseRef.current === 'marcha') saltarIntro() }
    window.addEventListener('keydown', teclas)
    raiz.current.addEventListener('click', clicSaltar)
    raiz.current.querySelector('.intro__saltar').addEventListener('click', (ev) => { ev.stopPropagation(); saltarIntro() })

    return () => {
      window.removeEventListener('keydown', teclas)
      ctx.revert()
    }
  }, [activa])

  if (!activa) return null

  return (
    <div className={`intro intro--${fase}`} ref={raiz}>
      <div className="intro__fondo" aria-hidden="true" />
      <div className="intro__linea" aria-hidden="true" />
      {fase === 'puerta' || !puertaSale ? (
        <Puerta
          estadoTecla={estadoTecla}
          onPresionar={() => presionarRef.current()}
          textos={t.puerta}
          saliendo={puertaSale}
        />
      ) : null}
      <div className="intro__circulo" aria-hidden="true" />
      <canvas className="intro__lluvia" aria-hidden="true" />
      <div className="intro__escena" aria-hidden="true">
        <div className="intro__codigo">
          <span className="intro__m-tan" />
          <span className="intro__m-dem" />
        </div>
        <div className="intro__logo">
          <svg className="intro__s-tan" viewBox="-26 -801.9 1398 852.7" focusable="false">
            <path d={T} /><path d={AN} />
          </svg>
          <svg className="intro__s-dem" viewBox="1372 -801.9 2138 852.7" focusable="false">
            <path d={DEM} />
            <circle className="intro__punto" cx="3370" cy="-88" r="88" />
          </svg>
        </div>
      </div>
      <span className="intro__cursor" aria-hidden="true" />
      <button type="button" className="intro__saltar">{t.saltarIntro}</button>
    </div>
  )
}
