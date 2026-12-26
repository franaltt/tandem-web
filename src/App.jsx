import { startTransition, useEffect, useState } from 'react'
import { LangProvider } from './i18n.jsx'
import { getLenis, iniciarScroll } from './lib/scroll.js'
import Header from './components/Header.jsx'
import Intro from './components/Intro.jsx'
import Hero from './components/hero/Hero.jsx'
import Servicios from './components/servicios/Servicios.jsx'
import Proceso from './components/proceso/Proceso.jsx'
import Nosotros from './components/nosotros/Nosotros.jsx'
import Trabajos from './components/trabajos/Trabajos.jsx'
import Contacto from './components/contacto/Contacto.jsx'
import Pie from './components/pie/Pie.jsx'
import VolverArriba from './components/VolverArriba.jsx'

/* Lo que está debajo del hero se monta en un segundo paso, cuando el navegador
   queda libre (o apenas se scrollea): la primera carga calcula la mitad. */
function useResto() {
  const [listo, setListo] = useState(() => !!location.hash)
  useEffect(() => {
    if (listo) return
    const eventos = ['scroll', 'wheel', 'touchmove']
    // ojo: los ids de requestIdleCallback y de setTimeout son espacios distintos;
    // cancelar uno con la función del otro puede borrar un temporizador ajeno
    const ocioso = 'requestIdleCallback' in window
    let id = 0
    const montar = () => {
      quitar()
      startTransition(() => setListo(true))
    }
    function quitar() {
      eventos.forEach((e) => window.removeEventListener(e, montar))
      if (ocioso) cancelIdleCallback(id)
      else clearTimeout(id)
    }
    eventos.forEach((e) => window.addEventListener(e, montar, { passive: true }))
    id = ocioso ? requestIdleCallback(montar, { timeout: 1200 }) : setTimeout(montar, 400)
    return quitar
  }, [listo])
  return listo
}

export default function App() {
  useEffect(() => { iniciarScroll() }, [])
  const resto = useResto()

  // Entrar con un ancla (/#contacto): ir directo a esa sección
  useEffect(() => {
    let id = ''
    try { id = decodeURIComponent(location.hash.slice(1)) } catch { /* ancla mal formada: se ignora */ }
    const el = resto && id && document.getElementById(id)
    if (!el || document.documentElement.classList.contains('intro-activa')) return
    requestAnimationFrame(() => getLenis()?.scrollTo(el, { immediate: true, force: true }))
  }, [resto])

  return (
    <LangProvider>
      <Intro />
      <Header resto={resto} />
      <main id="contenido" tabIndex={-1}>
        <Hero />
        {resto && (
          <>
            <Servicios />
            <Proceso />
            <Nosotros />
            <Trabajos />
            <Contacto />
          </>
        )}
      </main>
      {resto && (
        <>
          <Pie />
          <VolverArriba />
        </>
      )}
    </LangProvider>
  )
}
