# Producción · Tandem (web propia)

- Stack: React 19 + Vite 8, GSAP, Lenis, Three.js (R3F + drei). Landing de una página, ES/EN (`src/i18n.jsx`).
- Dominio: tandemstudiodev.com (sin www; www y http redirigen con 301). Canonical, `og:url`, `og:image`, JSON-LD y `sitemap.xml` apuntan ahí.
- Hosting: cPanel (servidor chir204.websitehostserver.net, LiteSpeed/Apache), carpeta `public_html`. Publicado el 27/11/2026.
- Deploy: `npm run build`, comprimir el contenido de `dist/` (incluye `.htaccess` y `api/`) en un ZIP, subirlo a `public_html` desde el Administrador de archivos y "Extraer" (reemplaza lo anterior). Borrar el ZIP después.
- Formulario: `public/api/contacto.php` (PHP del hosting). Valida en servidor, honeypot `bot-field`, solo acepta el origen propio, máximo 5 envíos por hora por IP, envía con `mail()` desde contact@tandemstudiodev.com a tandemstudiodev@gmail.com con Reply-To del cliente. Pendiente: prueba real de envío y revisar que no caiga en spam (SPF/DKIM en cPanel → Email Deliverability).
- Contacto: email público `contact@tandemstudiodev.com` (casilla en cPanel, con reenvío a tandemstudiodev@gmail.com). WhatsApp y redes pendientes (`WHATSAPP` y `REDES` en `src/lib/contacto.js`).
- Cabeceras y caché: `public/.htaccess` (HTTPS, sin www, HSTS, CSP con hash del script inline de `index.html`, nosniff, referrer, permissions, compresión, caché larga para archivos con hash). Si se toca ese script inline, recalcular el hash de la CSP.
- 404: `public/404.html` vía `ErrorDocument` (devuelve 404 real, comprobado).
- Variables de entorno: ninguna por ahora.
- Analítica: pendiente (recomendado Umami o Plausible, sin cookies).
- Textos legales: pendiente política de privacidad y aviso legal (borrador a revisar por un profesional).
- Backups: código en GitHub. Sin base de datos.

## Rendimiento (Lighthouse local, 25/11/2026)
- SEO 100 · Accesibilidad 100 · Buenas prácticas 100.
- Rendimiento: el 3D domina el bloqueo del hilo principal. Medido sin GPU (render por software) no es representativo; sin WebGL da 80 en móvil. Medir con PageSpeed Insights sobre la URL publicada.
- Hecho: tecla 3D con render bajo demanda y textura de madera pre-generada (antes se calculaba en cada visita), 3D del hero que se descarga en tiempo libre y solo dibuja al scrollear, capturas de Trabajos con versión de 960 px y carga diferida, menos resolución de sombras en celulares.

## Checklist (skill backend-produccion-web)
- Hecho: 1 responsive (320–1440 sin scroll horizontal), 5 imágenes, 6 página 404, 7 HTTPS, 8 dominio, 9 favicon/manifest, cabeceras de seguridad (comprobadas en producción), `npm audit` 0 vulnerabilidades.
- Pendiente: 2 velocidad en producción (PageSpeed), 3 prueba real del formulario, 4 enlaces, 10 emails (SPF/DKIM), 11 cookies (no hace falta si la analítica no usa cookies), 12 privacidad, 13 aviso legal, 14 analítica, 15 accesos en gestor de contraseñas.
