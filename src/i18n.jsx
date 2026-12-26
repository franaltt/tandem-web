import { createContext, useContext, useEffect, useState } from 'react'

const textos = {
  es: {
    saltar: 'Saltar al contenido',
    navAria: 'Secciones',
    nav: [
      { id: 'servicios', label: 'Servicios' },
      { id: 'proceso', label: 'Proceso' },
      { id: 'nosotros', label: 'Quiénes somos' },
      { id: 'trabajos', label: 'Trabajos' },
    ],
    cta: 'Pedir presupuesto',
    menuAbrir: 'Abrir menú',
    menuCerrar: 'Cerrar menú',
    idiomaAria: 'Cambiar idioma',
    inicioAria: 'Tandem, volver al inicio',
    saltarIntro: 'Saltar intro',
    puerta: { clic: 'clic para codear la web de Tandem', tocar: 'toca para codear la web de Tandem', aria: 'Entrar a la web de Tandem' },
    proceso: {
      titulo: 'Proceso',
      bajada: 'Diseño y código avanzan en paralelo, en tándem, hasta llegar a producción.',
      carriles: { diseno: 'diseño', codigo: 'código' },
      merge: 'merge → producción',
      entrega: 'Entrega',
      pasos: [
        { carril: 'main', commit: 'init: diagnóstico', titulo: 'Diagnóstico', texto: 'Una llamada para entender tu negocio, tus objetivos y lo que necesitas de verdad.', entrega: 'Objetivos y alcance' },
        { carril: 'main', commit: 'docs: propuesta', titulo: 'Propuesta', texto: 'Alcance, plazos y presupuesto claros, por escrito, antes de empezar.', entrega: 'Propuesta por escrito' },
        { carril: 'diseno', commit: 'feat(diseño): prototipo', titulo: 'Diseño', texto: 'Dirección visual y prototipo navegable, que revisas con nosotros antes de programar.', entrega: 'Prototipo aprobado' },
        { carril: 'codigo', commit: 'feat(código): desarrollo', titulo: 'Desarrollo', texto: 'Programamos la web o el sistema, con integraciones e IA donde suma.', entrega: 'Versión funcionando' },
        { carril: 'merge', commit: 'merge: lanzamiento', titulo: 'Lanzamiento', texto: 'Pruebas, publicación y una guía para que lo manejes sin depender de nadie.', entrega: 'En producción' },
        { carril: 'main', commit: 'chore: acompañamiento', titulo: 'Acompañamiento', texto: 'Soporte y mejoras después de publicar, para que siga rindiendo.', entrega: 'Soporte continuo' },
      ],
    },
    servicios: {
      titulo: 'Servicios',
      bajada: 'Cuatro formas de elevar tu negocio, combinables entre sí.',
      items: [
        { nombre: 'Desarrollo web', texto: 'Webs y tiendas online profesionales, rápidas y pensadas para convertir visitas en clientes.', incluye: ['Landing pages', 'Webs corporativas', 'Tiendas online (Shopify)'] },
        { nombre: 'Sistemas a medida', texto: 'Paneles y herramientas internas para ver y manejar tu negocio en un solo lugar.', incluye: ['Dashboards', 'Gestión interna', 'Reportes automáticos'] },
        { nombre: 'Bots con IA', texto: 'Asistentes que responden, califican y atienden a tus clientes las 24 horas.', incluye: ['WhatsApp e Instagram', 'Atención al cliente', 'IA integrada a tus procesos'] },
        { nombre: 'Automatización de flujos', texto: 'Conectamos tus herramientas para que las tareas repetitivas se hagan solas.', incluye: ['Integraciones', 'Formularios y CRM', 'Procesos sin trabajo manual'] },
      ],
      demo: 'Demostración',
      web: { url: 'tunegocio.com', cta: 'Comprar', listo: 'Pedido confirmado' },
      dash: { titulo: 'Resumen', kpis: ['Ventas', 'Pedidos', 'Clientes'], grafico: 'Últimos 30 días' },
      bot: {
        nombre: 'Asistente',
        estado: 'en línea',
        mensajes: [
          { de: 'cliente', texto: 'Hola, ¿tienen turno para el viernes?' },
          { de: 'bot', texto: '¡Hola! Sí: quedan 10:00 y 16:30. ¿Cuál te reservo?' },
          { de: 'cliente', texto: '16:30' },
          { de: 'bot', texto: 'Listo, reservado el viernes a las 16:30. Te llega la confirmación por email.' },
        ],
      },
      flujo: { nodos: ['Formulario web', 'CRM', 'Email de bienvenida', 'Reporte semanal'], estado: 'Nuevo cliente procesado' },
    },
    nosotros: {
      titulo: '¿Quiénes somos?',
      pendiente: 'por completar',
      personas: [
        { id: 'facu', variable: 'facundo', nombre: 'Facundo', apellido: 'Artia', archivo: 'equipo/facundo.js', ficha: [['rol', 'Founder'], ['origen', 'Uruguay'], ['estudios', 'Analista Técnico Informático, UDE'], ['foco', 'Sistemas a medida y automatizaciones']] },
        { id: 'francesco', variable: 'francesco', nombre: 'Francesco', apellido: 'Altomonte', archivo: 'equipo/francesco.js', ficha: [['rol', 'Founder'], ['origen', 'Argentina'], ['estudios', ['Ingeniería en Sistemas, UTN', 'Negocios Digitales, UADE']], ['foco', 'Desarrollo y diseño de webs y apps']] },
      ],
    },
    trabajos: {
      titulo: 'Trabajos',
      bajada: 'Proyectos que diseñamos y programamos de punta a punta.',
      ver: 'Ver sitio',
      nuevaPestana: '(se abre en otra pestaña)',
      anterior: 'Proyecto anterior',
      siguiente: 'Proyecto siguiente',
      carrusel: 'Proyectos',
      pantallas: 'Pantallas del proyecto',
      items: [
        { id: 'piero', comando: 'piero', nombre: 'Piero D\'Benedetto', tipo: 'Web de marca personal', dominio: 'pieroweb.netlify.app', url: 'https://pieroweb.netlify.app', entregas: ['Diseño a medida', 'Animaciones con scroll', 'Editable con IA'] },
        { id: 'ataraxia', comando: 'ataraxia', nombre: 'Ataraxia', tipo: 'Web y panel de gestión', dominio: 'ataraxia-demo.netlify.app', url: 'https://ataraxia-demo.netlify.app', entregas: ['Web pública', 'Panel de gestión', 'Agenda del equipo'], vistas: ['Web', 'Panel de gestión'], rutas: ['', '/#/agenda'] },
        { id: 'neurovital', comando: 'neuro-vital', nombre: 'Neuro Vital', tipo: 'Tienda online en Shopify', dominio: 'neurovitalstore.com.ar', url: 'https://neurovitalstore.com.ar', entregas: ['Tienda en Shopify', 'Secciones a medida', 'Pagos con Mercado Pago'] },
        { id: 'cadencia', comando: 'cadencia', nombre: 'Cadencia', tipo: 'Sistema de automatización de redes', dominio: 'localhost:4310', url: null, nota: 'Se instala en cada equipo', entregas: ['Calendario de publicaciones', 'Métricas y metas', 'Integración con Claude'], vistas: ['Inicio', 'Calendario', 'Publicaciones', 'Métricas'], rutas: ['/#/inicio', '/#/calendario', '/#/publicaciones', '/#/metricas'] },
        { id: 'zerpa', comando: 'miguel-zerpa', nombre: 'Miguel Zerpa', tipo: 'Web y catálogo para cotizar', dominio: 'zerpa-demo.netlify.app', url: 'https://zerpa-demo.netlify.app', entregas: ['Catálogo de productos', 'Buscador de piezas', 'Pedido de cotización'] },
        { id: 'conero', comando: 'conero', nombre: 'Conero Wellness', tipo: 'Web de club deportivo', dominio: 'conero-beta.netlify.app', url: 'https://conero-beta.netlify.app', entregas: ['Reserva de visitas', 'Horarios y abonos', 'Contacto por WhatsApp'] },
      ],
    },
    contacto: {
      titulo: 'Contacto',
      bajada: 'Cuéntanos qué necesitas y te respondemos con una propuesta y un presupuesto.',
      campos: {
        nombre: { label: 'Nombre', placeholder: 'Tu nombre' },
        email: { label: 'Email', placeholder: 'tu@email.com' },
        empresa: { label: 'Empresa o web', placeholder: 'Opcional' },
        mensaje: { label: 'Tu proyecto', placeholder: 'Qué quieres lograr, qué tienes hoy y para cuándo lo necesitas.' },
      },
      necesitaLabel: '¿Qué necesitas?',
      opciones: [
        { id: 'web', label: 'Web o tienda' },
        { id: 'sistema', label: 'Sistema a medida' },
        { id: 'bot', label: 'Bot con IA' },
        { id: 'automatizacion', label: 'Automatización' },
        { id: 'otro', label: 'Otra cosa' },
      ],
      errores: {
        nombre: 'Escribe tu nombre.',
        email: 'Revisa el email: falta la @ o el dominio.',
        mensaje: 'Cuéntanos un poco del proyecto.',
        envio: 'No se pudo enviar. Prueba de nuevo o escríbenos a contact@tandemstudiodev.com.',
        limite: 'Ya recibimos varias solicitudes desde tu conexión. Prueba en un rato o escríbenos a contact@tandemstudiodev.com.',
        emailServidor: 'Revisa el email: no parece una dirección válida.',
      },
      privacidad: { texto: 'Usamos tus datos solo para responderte.', enlace: 'Política de privacidad', href: '/privacidad.html' },
      enviar: 'Pedir presupuesto',
      enviando: 'Enviando…',
      whatsapp: 'Escribir por WhatsApp',
      archivo: 'solicitud.js',
      terminal: {
        comando: 'tandem enviar proyecto',
        validado: 'datos validados',
        enviado: 'solicitud enviada',
        gracias: (n) => `gracias${n ? ', ' + n : ''}. Te respondemos pronto.`,
      },
      otraVez: 'Enviar otra solicitud',
    },
    pie: {
      cta: '¿Tienes un proyecto en mente?',
      copiar: 'Copiar',
      copiado: 'Copiado',
      copiarAria: 'Copiar el email',
      secciones: 'Secciones',
      contacto: 'Contacto',
      redes: 'Redes',
      pronto: 'Próximamente',
      hecho: 'Diseñado y programado por nosotros.',
      privacidad: 'Privacidad',
      privacidadHref: '/privacidad.html',
      arriba: 'Volver arriba',
      pista: 'pasa el cursor',
      arribaFlotante: 'Volver arriba',
    },
    hero: {
      h1Aria: 'Elevamos negocios.',
      h1: ['Elevamos'],
      h1Acento: 'negocios',
      bajada: 'Estudio de desarrollo. Creamos webs profesionales y sistemas optimizados, con IA donde suma, para elevar la calidad de tu negocio.',
      cta: 'Pedir presupuesto',
      secundario: 'Ver servicios',
      scroll: 'scroll para compilar',
    },
  },
  en: {
    saltar: 'Skip to content',
    navAria: 'Sections',
    nav: [
      { id: 'servicios', label: 'Services' },
      { id: 'proceso', label: 'Process' },
      { id: 'nosotros', label: 'Who we are' },
      { id: 'trabajos', label: 'Work' },
    ],
    cta: 'Get a quote',
    menuAbrir: 'Open menu',
    menuCerrar: 'Close menu',
    idiomaAria: 'Change language',
    inicioAria: 'Tandem, back to top',
    saltarIntro: 'Skip intro',
    puerta: { clic: 'click to code the Tandem website', tocar: 'tap to code the Tandem website', aria: 'Enter the Tandem website' },
    proceso: {
      titulo: 'Process',
      bajada: 'Design and code move in parallel, in tandem, all the way to production.',
      carriles: { diseno: 'design', codigo: 'code' },
      merge: 'merge → production',
      entrega: 'Delivers',
      pasos: [
        { carril: 'main', commit: 'init: discovery', titulo: 'Discovery', texto: 'A call to understand your business, your goals and what you really need.', entrega: 'Goals and scope' },
        { carril: 'main', commit: 'docs: proposal', titulo: 'Proposal', texto: 'Clear scope, timeline and budget, in writing, before we start.', entrega: 'Written proposal' },
        { carril: 'diseno', commit: 'feat(design): prototype', titulo: 'Design', texto: 'Visual direction and a clickable prototype you review with us before we code.', entrega: 'Approved prototype' },
        { carril: 'codigo', commit: 'feat(code): build', titulo: 'Development', texto: 'We build the website or system, with integrations and AI where it adds value.', entrega: 'Working version' },
        { carril: 'merge', commit: 'merge: launch', titulo: 'Launch', texto: 'Testing, going live and a guide so you can run it without depending on anyone.', entrega: 'Live in production' },
        { carril: 'main', commit: 'chore: support', titulo: 'Ongoing support', texto: 'Support and improvements after launch, so it keeps performing.', entrega: 'Continuous support' },
      ],
    },
    servicios: {
      titulo: 'Services',
      bajada: 'Four ways to elevate your business, and they work together.',
      items: [
        { nombre: 'Web development', texto: 'Professional websites and online stores, fast and built to turn visitors into customers.', incluye: ['Landing pages', 'Company websites', 'Online stores (Shopify)'] },
        { nombre: 'Custom systems', texto: 'Dashboards and internal tools to see and run your business in one place.', incluye: ['Dashboards', 'Internal management', 'Automated reports'] },
        { nombre: 'AI bots', texto: 'Assistants that answer, qualify and look after your customers around the clock.', incluye: ['WhatsApp & Instagram', 'Customer support', 'AI built into your processes'] },
        { nombre: 'Workflow automation', texto: 'We connect your tools so repetitive tasks run on their own.', incluye: ['Integrations', 'Forms & CRM', 'No more manual work'] },
      ],
      demo: 'Demo',
      web: { url: 'yourbusiness.com', cta: 'Buy now', listo: 'Order confirmed' },
      dash: { titulo: 'Overview', kpis: ['Sales', 'Orders', 'Customers'], grafico: 'Last 30 days' },
      bot: {
        nombre: 'Assistant',
        estado: 'online',
        mensajes: [
          { de: 'cliente', texto: 'Hi, any appointments on Friday?' },
          { de: 'bot', texto: 'Hi! Yes: 10:00 and 16:30 are free. Which one should I book?' },
          { de: 'cliente', texto: '16:30' },
          { de: 'bot', texto: 'Done, booked for Friday at 16:30. A confirmation is on its way to your email.' },
        ],
      },
      flujo: { nodos: ['Web form', 'CRM', 'Welcome email', 'Weekly report'], estado: 'New customer processed' },
    },
    nosotros: {
      titulo: 'Who we are',
      pendiente: 'to be completed',
      personas: [
        { id: 'facu', variable: 'facundo', nombre: 'Facundo', apellido: 'Artia', archivo: 'team/facundo.js', ficha: [['role', 'Founder'], ['from', 'Uruguay'], ['studied', 'IT Technical Analyst, UDE'], ['focus', 'Custom systems and automation']] },
        { id: 'francesco', variable: 'francesco', nombre: 'Francesco', apellido: 'Altomonte', archivo: 'team/francesco.js', ficha: [['role', 'Founder'], ['from', 'Argentina'], ['studied', ['Systems Engineering, UTN', 'Digital Business, UADE']], ['focus', 'Web and app design and development']] },
      ],
    },
    trabajos: {
      titulo: 'Work',
      bajada: 'Projects we designed and built from start to finish.',
      ver: 'Visit site',
      nuevaPestana: '(opens in a new tab)',
      anterior: 'Previous project',
      siguiente: 'Next project',
      carrusel: 'Projects',
      pantallas: 'Project screens',
      items: [
        { id: 'piero', comando: 'piero', nombre: 'Piero D\'Benedetto', tipo: 'Personal brand website', dominio: 'pieroweb.netlify.app', url: 'https://pieroweb.netlify.app', entregas: ['Custom design', 'Scroll animations', 'Editable with AI'] },
        { id: 'ataraxia', comando: 'ataraxia', nombre: 'Ataraxia', tipo: 'Website and management dashboard', dominio: 'ataraxia-demo.netlify.app', url: 'https://ataraxia-demo.netlify.app', entregas: ['Public website', 'Management dashboard', 'Team schedule'], vistas: ['Website', 'Management dashboard'], rutas: ['', '/#/agenda'] },
        { id: 'neurovital', comando: 'neuro-vital', nombre: 'Neuro Vital', tipo: 'Shopify online store', dominio: 'neurovitalstore.com.ar', url: 'https://neurovitalstore.com.ar', entregas: ['Shopify store', 'Custom sections', 'Mercado Pago payments'] },
        { id: 'cadencia', comando: 'cadencia', nombre: 'Cadencia', tipo: 'Social media automation system', dominio: 'localhost:4310', url: null, nota: 'Installed on each computer', entregas: ['Publishing calendar', 'Metrics and goals', 'Claude integration'], vistas: ['Home', 'Calendar', 'Posts', 'Metrics'], rutas: ['/#/inicio', '/#/calendario', '/#/publicaciones', '/#/metricas'] },
        { id: 'zerpa', comando: 'miguel-zerpa', nombre: 'Miguel Zerpa', tipo: 'Website and quote catalog', dominio: 'zerpa-demo.netlify.app', url: 'https://zerpa-demo.netlify.app', entregas: ['Product catalog', 'Part search', 'Quote requests'] },
        { id: 'conero', comando: 'conero', nombre: 'Conero Wellness', tipo: 'Sports club website', dominio: 'conero-beta.netlify.app', url: 'https://conero-beta.netlify.app', entregas: ['Visit booking', 'Schedules and memberships', 'WhatsApp contact'] },
      ],
    },
    contacto: {
      titulo: 'Contact',
      bajada: 'Tell us what you need and we will reply with a proposal and a quote.',
      campos: {
        nombre: { label: 'Name', placeholder: 'Your name' },
        email: { label: 'Email', placeholder: 'you@email.com' },
        empresa: { label: 'Company or website', placeholder: 'Optional' },
        mensaje: { label: 'Your project', placeholder: 'What you want to achieve, what you have today and when you need it.' },
      },
      necesitaLabel: 'What do you need?',
      opciones: [
        { id: 'web', label: 'Website or store' },
        { id: 'sistema', label: 'Custom system' },
        { id: 'bot', label: 'AI bot' },
        { id: 'automatizacion', label: 'Automation' },
        { id: 'otro', label: 'Something else' },
      ],
      errores: {
        nombre: 'Please enter your name.',
        email: 'Check the email: the @ or the domain is missing.',
        mensaje: 'Tell us a little about the project.',
        envio: 'It could not be sent. Try again or email us at contact@tandemstudiodev.com.',
        limite: 'We already received several requests from your connection. Try again later or email us at contact@tandemstudiodev.com.',
        emailServidor: 'Check the email: it does not look like a valid address.',
      },
      privacidad: { texto: 'We only use your data to reply to you.', enlace: 'Privacy policy', href: '/privacy.html' },
      enviar: 'Get a quote',
      enviando: 'Sending…',
      whatsapp: 'Message us on WhatsApp',
      archivo: 'request.js',
      terminal: {
        comando: 'tandem send project',
        validado: 'data validated',
        enviado: 'request sent',
        gracias: (n) => `thanks${n ? ', ' + n : ''}. We will get back to you soon.`,
      },
      otraVez: 'Send another request',
    },
    pie: {
      cta: 'Have a project in mind?',
      copiar: 'Copy',
      copiado: 'Copied',
      copiarAria: 'Copy the email address',
      secciones: 'Sections',
      contacto: 'Contact',
      redes: 'Social',
      pronto: 'Coming soon',
      hecho: 'Designed and built by us.',
      privacidad: 'Privacy',
      privacidadHref: '/privacy.html',
      arriba: 'Back to top',
      pista: 'hover me',
      arribaFlotante: 'Back to top',
    },
    hero: {
      h1Aria: 'We elevate businesses.',
      h1: ['We elevate'],
      h1Acento: 'businesses',
      bajada: 'A development studio. We build professional websites and optimized systems, with AI where it adds value, to raise the quality of your business.',
      cta: 'Get a quote',
      secundario: 'See services',
      scroll: 'scroll to compile',
    },
  },
}

const LangContext = createContext(null)

const idiomaInicial = () => {
  try {
    const guardado = localStorage.getItem('tandem-idioma')
    if (guardado === 'es' || guardado === 'en') return guardado
  } catch {}
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export function LangProvider({ children }) {
  const [idioma, setIdioma] = useState(idiomaInicial)

  useEffect(() => {
    document.documentElement.lang = idioma
    document.title = idioma === 'en' ? 'Tandem · Web development, systems and AI' : 'Tandem · Desarrollo web, sistemas e IA'
    try { localStorage.setItem('tandem-idioma', idioma) } catch {}
  }, [idioma])

  return (
    <LangContext.Provider value={{ idioma, setIdioma, t: textos[idioma] }}>
      {children}
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
