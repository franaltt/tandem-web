import { useEffect } from 'react'
import { LangProvider } from './i18n.jsx'
import { iniciarScroll } from './lib/scroll.js'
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

export default function App() {
  useEffect(() => { iniciarScroll() }, [])

  return (
    <LangProvider>
      <Intro />
      <Header />
      <main id="contenido" tabIndex={-1}>
        <Hero />
        <Servicios />
        <Proceso />
        <Nosotros />
        <Trabajos />
        <Contacto />
      </main>
      <Pie />
      <VolverArriba />
    </LangProvider>
  )
}
