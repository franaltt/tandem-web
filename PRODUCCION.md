# Producción · Tandem (web propia)

- Stack: React 19 + Vite 8, GSAP, Lenis, Three.js (R3F + drei). Landing de una página, ES/EN (`src/i18n.jsx`).
- Dominio y DNS: pendiente (a nombre de Tandem). Cuando esté: canonical, `og:url`, `og:image` absoluta y `sitemap.xml` (+ línea `Sitemap:` en `public/robots.txt`).
- Hosting y deploy: pensado para Netlify (deploy desde GitHub, build `npm run build`, carpeta `dist`).
- Formulario: Netlify Forms (`contacto`, formulario estático en `index.html` + POST desde `src/lib/contacto.js`), honeypot `bot-field`, límites de largo, timeout de 12 s. En desarrollo simula el envío. Pendiente: activar el aviso por email en Netlify y Turnstile si llega spam.
- Contacto: email `tandemstudiodev@gmail.com`. WhatsApp y redes pendientes (`WHATSAPP` y `REDES` en `src/lib/contacto.js`).
- Cabeceras: `public/_headers` (HSTS, CSP con hash del script inline de `index.html`, nosniff, referrer, permissions, caché larga para `/assets` y `/fonts`). Si se toca ese script inline, recalcular el hash de la CSP.
- 404: `public/404.html` (Netlify la sirve con código 404 real).
- Variables de entorno: ninguna por ahora.
- Analítica: pendiente (recomendado Umami o Plausible, sin cookies).
- Textos legales: pendiente política de privacidad y aviso legal (borrador a revisar por un profesional).
- Backups: código en GitHub. Sin base de datos.

## Rendimiento (Lighthouse local, 25/11/2026)
- SEO 100 · Accesibilidad 100 · Buenas prácticas 100.
- Rendimiento: el 3D domina el bloqueo del hilo principal. Medido sin GPU (render por software) no es representativo; sin WebGL da 80 en móvil. Medir con PageSpeed Insights sobre la URL publicada.
- Hecho: tecla 3D con render bajo demanda y textura de madera pre-generada (antes se calculaba en cada visita), 3D del hero que se descarga en tiempo libre y solo dibuja al scrollear, capturas de Trabajos con versión de 960 px y carga diferida, menos resolución de sombras en celulares.

## Checklist (skill backend-produccion-web)
- Hecho: 1 responsive (320–1440 sin scroll horizontal), 5 imágenes, 6 página 404, 9 favicon/manifest, cabeceras de seguridad, `npm audit` 0 vulnerabilidades.
- Pendiente: 2 velocidad en producción, 3 formulario en producción, 4 enlaces, 7 HTTPS, 8 dominio, 10 emails, 11 cookies (no hace falta si la analítica no usa cookies), 12 privacidad, 13 aviso legal, 14 analítica, 15 accesos en gestor de contraseñas.
