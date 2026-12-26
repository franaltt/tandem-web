/* Datos de contacto y envío del formulario.
   WHATSAPP: número en formato internacional, solo dígitos (ej. '393331234567').
   Mientras sea null, el botón de WhatsApp no se muestra. */
export const WHATSAPP = null

export const EMAIL = 'contact@tandemstudiodev.com'

/* Redes: completar con la URL de cada perfil. Mientras sea null, el ícono
   se muestra pero no es un enlace. */
export const REDES = {
  instagram: null,
  tiktok: null,
  linkedin: null,
  facebook: null,
}

export const enlaceWhatsApp = (texto) =>
  WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}` : null

/* Envío al script PHP del hosting (public/api/contacto.php): valida, frena
   bots y manda el aviso por email. En desarrollo no hay PHP: se simula. */
export async function enviarSolicitud(datos) {
  if (import.meta.env.DEV) {
    await new Promise((r) => setTimeout(r, 900))
    return { ok: true }
  }
  const control = new AbortController()
  const corte = setTimeout(() => control.abort(), 12000)
  try {
    const r = await fetch('/api/contacto.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
      signal: control.signal,
    })
    if (!r.ok) {
      // el servidor dice qué campo rechazó (422) o si se pasó del límite (429)
      const cuerpo = await r.json().catch(() => ({}))
      throw Object.assign(new Error('Envío rechazado'), { status: r.status, campo: cuerpo.campo })
    }
    return { ok: true }
  } finally {
    clearTimeout(corte)
  }
}
