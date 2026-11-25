# Tandem · DESIGN.md

Fuente de verdad del diseño. Toda sección nueva se construye leyendo este archivo.
Lo marcado como *(a confirmar)* es un supuesto del estudio pendiente de validar.

## Marca
- **Qué es:** estudio de desarrollo web y sistemas, con integración de inteligencia artificial y optimización de flujos.
- **Para quién:** negocios de todo el mundo que necesitan optimizar y subir la calidad de sus productos con webs y sistemas profesionales (dashboards, bots con IA, automatizaciones).
- **Acción principal:** pedir presupuesto. **Secundaria:** escribir por WhatsApp.
- **Tipo de web:** landing de una página, en español e inglés.
- **Modo:** Persuadir. **Tipo de negocio:** software / tech (caben 3D, shaders y efectos, con criterio).

## Personalidad
- Tono: serio y profesional.
- Expresión: expresiva pero equilibrada; la web es una demostración de lo que hace el estudio.
- Fondo: combinado, secciones crema y tinta que se alternan.
- 3 palabras: *(a confirmar)*

## Diales
| Dial | Valor | Qué implica |
|---|---|---|
| Variación | 6 | Moderno, con composiciones editoriales puntuales |
| Movimiento | 8 | Coreografía: secciones fijas, texto que se arma, 3D de alta calidad |
| Densidad | 3 | Mucho aire, espacios de 24 a 128 px |

## Color (kit de marca)
| Token | Hex | Uso |
|---|---|---|
| `--tinta` | #0E0E10 | Texto en claro, fondo de secciones oscuras |
| `--crema` | #F3F0EA | Fondo claro, texto en oscuro |
| `--acento` | #E8552D | Solo el punto del isotipo y detalles puntuales (foco, cursor de texto, un indicador). Nunca texto largo ni fondos grandes |
| `--superficie` | #EAE6DE | Paneles sobre crema |
| `--texto-suave` | #5C5853 | Texto secundario sobre crema |
| `--superficie-oscura` | #18181B | Paneles sobre tinta |
| `--texto-claro-suave` | #A8A49D | Texto secundario sobre tinta |

## Tipografía
- **Helvetica Neue** para todo (títulos, textos, interfaz). Pila: `"Helvetica Neue", Helvetica, "Switzer", Arial, sans-serif`. Switzer se descarga solo donde no hay Helvetica.
- **Newsreader itálica 400** (con tamaño óptico) solo para palabras clave dentro de un título. Máximo una por título.
- Títulos 700, interlineado 1.05, tracking -0.03 a -0.035em. Cuerpo 400, 16-18 px, interlineado 1.6.
- Escala: 12 · 14 · 16 · 18 · 24 · 32 · 48 · 72 · 96.
- **JetBrains Mono 400** solo para código real (entrada, etiquetas de los títulos, sección Proceso). Nunca como estética "tech" de relleno.

## Logo
- Logotipo "tandem" ("tan" en Helvetica bold + "dem" light) e isotipo "t." con el punto en acento.
- Aire mínimo alrededor: la altura de la "t". Mínimo 80 px de ancho; por debajo, isotipo.
- Negro sobre crema, crema sobre tinta. No deformar, rotar ni separar "tan" de "dem".

## Espaciado, radios y capas
- Escala base 4: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Margen lateral `clamp(16px, 4vw, 48px)`.
- Radios: 4 y 8 px en componentes; botones en píldora.
- Capas: header 50, menú 60, cursor 100.

## Movimiento
- Curvas: `--ease-out` para entrar/salir, `--ease-in-out` para mover. Nunca ease-in.
- Interfaz por debajo de 300 ms; salidas al 60-70 % de la entrada.
- GSAP (ScrollTrigger, SplitText) + Lenis. Three.js / React Three Fiber para el 3D.
- `prefers-reduced-motion`: se quitan desplazamientos y se mantienen los fundidos.
- **Concepto: código en tándem.** La web se programa frente al visitante, con código real.
- **Puerta** (antes de la entrada): la tecla 3D en tinta con la "t." grabada, sobre su base crema, apoyada en una mesa de roble claro (veta y relieve generados en código, repetición espejada sin costuras) con luz de ventana real: un foco proyecta las franjas de la persiana sobre la mesa y la tecla. Realismo: HDRI de interior (CC0, `src/assets/hdri-interior.js`) para reflejos, tecla con cuchara cilíndrica y grano de PBT, sombras de contacto (no flota), cable trenzado que sale de la base. La tecla queda quieta: solo se mueve al presionarla. El texto va arriba de la tecla; reacciona al mouse y se levanta en hover. Texto en mono: `> clic para codear la web de Tandem` (en táctil, "toca"). Se presiona con clic, Enter o Espacio: la tecla se hunde, la tinta se expande en círculo desde ella y cae una lluvia de código real de esta web (capas por profundidad, líneas naranjas, glitch) que converge en `tandem` y sigue la entrada. Sin WebGL: tecla plana en CSS.
- **Luz de estudio** (`styles/luz.css`, clases `.luz`): sombras de persiana que se mecen, luz cálida con viñeta y grano de papel, en multiplicar. En el hero y la puerta.
- **Entrada** (una vez por sesión, saltable con Escape o "Saltar intro"; después de la puerta arranca desde la separación de tan/dem): cursor naranja → escribe `tandem` en mono → "tan" y "dem" se encastran en el logotipo → el cursor queda como punto → el logo vuela al header mientras la tinta se barre hacia arriba. ~3 s. Reduced motion: aparece el logo y se funde.
- **Títulos que compilan** (firma de toda la web): `<h2>` y `</h2>` en mono naranja, letras que se resuelven de izquierda a derecha, ~650 ms, una sola vez. Sin saltos de layout; texto real en aria-label.
- **Proceso**: el efecto protagonista, código a la izquierda y la interfaz construyéndose a la derecha, manejado por el scroll.
- **Hero — "de código a producto"**: titular gigante centrado: "Elevamos / *negocios*" (EN "We elevate / *businesses*"), con el punto final naranja redondo (no el punto cuadrado de Helvetica). La bajada dice el cómo: webs profesionales y sistemas optimizados, con IA donde suma. El primer pantallazo es solo tipografía. Al bajar (escenario fijo, 240vh): el texto se va y aparece la "t." del isotipo en 3D como malla de líneas (el código), que sigue al mouse; se llena desde la base hasta quedar sólida (el producto), gira de frente y la cámara entra en el asta; la tinta cubre la pantalla y se pasa a Servicios. En celular la t va arriba y el texto abajo. Carga diferida; sin WebGL queda solo la tipografía.
- **Servicios** (tinta, sigue a la zambullida del hero): índice tipográfico gigante con escenario fijo (420vh). Al bajar se activa un servicio por vez: el nombre pasa a crema, se despliega su descripción y lo que incluye, y a la derecha se arma su pantalla viva en una ventana "Demostración" (tienda que se arma y vende · dashboard con datos · bot respondiendo un turno · formulario→CRM→email/reporte). Clic en un nombre lleva a su tramo. En celular: apilado, cada pantalla se anima al entrar en vista.
- **Proceso** (crema): historial de git en tándem. Seis commits (Diagnóstico, Propuesta, Diseño, Desarrollo, Lanzamiento, Acompañamiento); la línea principal se abre en dos ramas, diseño (tinta) y código (naranja), que avanzan en paralelo y se fusionan en "merge → producción". El gráfico se dibuja con el scroll (llega al 60% de la pantalla) y cada commit se enciende al llegar; los que faltan quedan atenuados pero legibles. Sin plazos hasta tener cifras reales.
- Momentos del resto de las secciones: se definen al construir cada una.

## Voz
- Frases cortas y concretas, sin metáforas ni relleno.
- Botones con verbo: "Pedir presupuesto", "Escribir por WhatsApp".
- Nada inventado: sin clientes, cifras ni testimonios que no sean reales.

## Prohibido para Tandem
- Gradientes violeta/azul, glassmorphism, emojis como íconos, grillas de cards iguales.
- Estética "hecha con IA" aunque el estudio trabaje con IA.
- El acento naranja en bloques grandes o como color de texto.

## Secciones
1. Entrada + Header — *hechos*
2. Hero — *hecho, en revisión* (dato de la primera pantalla a confirmar: hoy "Remoto · Clientes en todo el mundo · Español e inglés") Fondo: grilla de puntos de editor que se desvanece hacia los bordes, con linterna naranja que sigue al cursor (reemplazó las sombras de persiana).
3. Servicios — *hecho, en revisión*
4. Proceso — *hecho, en revisión*
5. ¿Quiénes somos? — hecha, en revisión. Fotos individuales (Facu con luz desde la derecha, Francesco desde la izquierda) en B/N detrás del logo; con el scroll se acerca uno, se encienden sus luces naranjas (parpadeo de tubo) y su ficha se escribe como objeto JS; después el otro; al final los dos encendidos detrás del logo. Fondo #050404 (el negro de las fotos). Datos del mini CV pendientes
6. Trabajos — hecha, en revisión. Carrusel web por web: ventana de navegador grande centrada con los vecinos asomando; se pasa con flechas (contador 01 / 04), teclado ←/→, arrastrando o con las ramas tipo git (`* ataraxia`). Proyectos con varias pantallas = pestañas del navegador (Ataraxia: Web / Panel de gestión; Cadencia: Inicio / Métricas / Publicaciones). Cada captura se compila (píxeles gruesos → nítida) al llegar o cambiar de pestaña. Debajo: nombre, tipo, entregas en píldoras y Ver sitio. Sin autoplay. Capturas en src/assets/trabajos/<id>.webp, <id>-1.webp… (Piero, Ataraxia y Neuro Vital: pendientes en alta)
7. Contacto — hecha, en revisión. Tinta. Formulario real (nombre, email, empresa o web, ¿qué necesitas? en píldoras-checkbox, tu proyecto) que escribe en vivo `const proyecto = {…}` en un editor de código a la derecha (línea del campo enfocado resaltada); al enviar, la terminal corre `tandem enviar proyecto` → ✓ datos validados → ✓ solicitud enviada → gracias. Errores en línea, foco al primer error, aviso por aria-live. WhatsApp y envío real en src/lib/contacto.js: número pendiente (botón oculto mientras sea null) y envío sin conectar hasta la etapa de backend (en desarrollo simula; en producción falla a propósito)
8. Footer — hecho, en revisión. Tinta. Email grande (mailto + Copiar), secciones, redes (IG, TikTok, LinkedIn, Facebook; URLs en REDES de src/lib/contacto.js, sin URL el ícono queda atenuado y no es enlace). Logotipo "tandem" hecho de caracteres de código en canvas (src/components/pie/logoCodigo.js): se compila de izquierda a derecha al entrar, los caracteres mutan solos y el cursor es una linterna que los enciende en naranja y revela el código de fondo. Abajo: © año, "Diseñado y programado por nosotros." y Volver arriba. El header toma el tema del footer
