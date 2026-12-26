# Producción · Tandem (web propia)

- Stack: React 19 + Vite 8, GSAP, Lenis, Three.js puro (solo en el 3D del hero). Landing de una página, ES/EN (`src/i18n.jsx`).
- Dominio: tandemstudiodev.com (sin www; www y http redirigen con 301). Canonical, `og:url`, `og:image`, JSON-LD y `sitemap.xml` apuntan ahí.
- Hosting: cPanel (servidor chir204.websitehostserver.net, LiteSpeed/Apache), carpeta `public_html`. Publicado el 27/11/2026; última subida el 20/12/2026.
- Deploy: `npm run build`, comprimir el contenido de `dist/` (incluye `.htaccess` y `api/`) en un ZIP, subirlo a `public_html` desde el Administrador de archivos y "Extraer" (reemplaza lo anterior). Borrar el ZIP después.
- Formulario: `public/api/contacto.php` (PHP del hosting). Valida en servidor, honeypot `bot-field`, solo acepta el origen propio, máximo 5 envíos por hora por IP, envía con `mail()` desde contact@tandemstudiodev.com a tandemstudiodev@gmail.com con Reply-To del cliente. Pendiente: prueba real de envío y revisar que no caiga en spam (SPF/DKIM en cPanel → Email Deliverability).
- Contacto: email público `contact@tandemstudiodev.com` (casilla en cPanel, con reenvío a tandemstudiodev@gmail.com). WhatsApp y redes pendientes (`WHATSAPP` y `REDES` en `src/lib/contacto.js`).
- Cabeceras y caché: `public/.htaccess` (HTTPS, sin www, HSTS, CSP con hash del script inline de `index.html`, nosniff, referrer, permissions, compresión, caché larga para archivos con hash). Si se toca ese script inline, recalcular el hash de la CSP.
- 404: `public/404.html` vía `ErrorDocument` (devuelve 404 real, comprobado).
- Variables de entorno: ninguna por ahora.
- Analítica: pendiente (recomendado Umami o Plausible, sin cookies).
- Textos legales: pendiente política de privacidad y aviso legal (borrador a revisar por un profesional).
- Backups: código en GitHub. Sin base de datos.

## Rendimiento (20/12/2026)
- PageSpeed Insights en producción: celular 99 · 100 · 100 · 100 (FCP 0,9 s, LCP 1,6 s, TBT 0 ms, CLS 0); escritorio 100 · 100 · 100 · 100 (LCP 0,4 s).
- Tecla de la intro: ya no es 3D en tiempo real. Se modela y renderiza en Blender (Cycles) con `blender/escena.py` y `blender/componer.py`, que generan las fotos webp en `public/intro/` (escritorio 2400/1600, celular 1080/720), 3 recortes de la tecla hundida y `src/components/intro/teclaFotos.js`. La foto se precarga desde el script inline de `index.html` y antes se ve una versión borrosa de 300 bytes (en el CSS): no hay pantalla en blanco.
- 3D del hero en three.js puro (sin React Three Fiber ni drei) y entorno generado con `RoomEnvironment` (sin HDRI): el paquete pasó de 362 KB a 165 KB comprimido y se descarga en tiempo libre.
- Newsreader fijada en tamaño óptico 72 y recortada a latín: 64 KB → 21 KB.
- Las secciones debajo del hero se montan en un segundo paso (al quedar libre el navegador o al scrollear): la primera carga calcula la mitad de estilos y layout.
- Para cambiar la tecla: editar `blender/escena.py`, `pip install bpy` y correr `blender/lote.sh` (unos 60 min con 2 núcleos), después `python3 blender/componer.py` y subir la versión (`V`) para que la caché no sirva la vieja.

## Checklist (skill backend-produccion-web)
- Hecho: 1 responsive (320–1920 sin scroll horizontal), 2 velocidad (PageSpeed en producción 99/100), 3 formulario (envío real probado el 26/12/2026), 5 imágenes, 6 página 404, 7 HTTPS, 8 dominio, 9 favicon/manifest, cabeceras de seguridad (comprobadas en producción), `npm audit` 0 vulnerabilidades.
- Pendiente: 4 enlaces, 10 emails (SPF/DKIM), 11 cookies (no hace falta si la analítica no usa cookies), 13 aviso legal, 14 analítica, 15 accesos en gestor de contraseñas. La política de privacidad (12) está publicada pero la tiene que revisar un profesional; si se suma analítica u otro servicio, actualizarla.

## Seguridad (26/12/2026, auditoría con Fable)
- Riesgo general bajo. Arreglado: límite de envíos con candado (`flock`) + tope global de 30/h en `~/.tandem-limite` (fuera de public_html), limpieza de tipos y caracteres de control en `contacto.php`, sin `X-Powered-By`, asunto RFC 2047, errores 422 con el campo rechazado y mensaje propio para 429, ancla mal formada sin romper la página, CSP sin `'unsafe-inline'` (estilos de 404 y legales en `estatico-v1.css`), COOP, `X-Frame-Options: DENY`, bloqueo de archivos olvidados (zip, md, log, map…).
- Política de privacidad en `/privacidad.html` y `/privacy.html`, enlazada bajo el botón del formulario y en el footer.
- Pruebas: Chromium con la CSP de producción en 320–1440, intro, hero, navegación, formulario contra PHP real (422, envío, 429). Safari (iPhone) revisado a mano el 26/12/2026 sin problemas; repetirlo tras cada cambio de CSP.
- Primer envío real: comprobar que exista `~/.tandem-limite` (si no se puede crear, usa una carpeta en /tmp).
