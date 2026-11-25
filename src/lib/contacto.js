/* Datos de contacto y envío del formulario.
   WHATSAPP: número en formato internacional, solo dígitos (ej. '393331234567').
   Mientras sea null, el botón de WhatsApp no se muestra. */
export const WHATSAPP = null

export const EMAIL = 'tandemstudiodev@gmail.com'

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

/* Envío con Netlify Forms: el formulario estático de index.html declara los
   campos; acá se manda el mismo nombre de formulario por POST a "/".
   Netlify filtra el spam con el honeypot (bot-field) y avisa por email.
   En desarrollo no hay Netlify: se simula la respuesta para ver la animación. */
export async function enviarSolicitud(datos) {
  if (import.meta.env.DEV) {
    await new Promise((r) => setTimeout(r, 900))
    return { ok: true }
  }
  const cuerpo = new URLSearchParams({
    'form-name': 'contacto',
    ...datos,
    necesita: (datos.necesita || []).join(', '),
  })
  const control = new AbortController()
  const corte = setTimeout(() => control.abort(), 12000)
  try {
    const r = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: cuerpo.toString(),
      signal: control.signal,
    })
    if (!r.ok) throw new Error('Envío rechazado')
    return { ok: true }
  } finally {
    clearTimeout(corte)
  }
}
