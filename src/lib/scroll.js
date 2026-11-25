import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

let lenis = null

export function iniciarScroll() {
  if (lenis) return lenis
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lenis = new Lenis({ duration: reducido ? 0 : 1.1, smoothWheel: !reducido })
  if (document.documentElement.classList.contains('intro-activa')) lenis.stop()
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)
  return lenis
}

export const getLenis = () => lenis

export function irA(id) {
  const destino = id === 'inicio' ? 0 : document.getElementById(id)
  if (destino === null) return
  if (lenis) lenis.scrollTo(destino, { offset: 0 })
  else if (destino === 0) window.scrollTo({ top: 0 })
  else destino.scrollIntoView()
}
