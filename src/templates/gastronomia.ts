import { FACEBOOK_ICON, FACEBOOK_URL, INSTAGRAM_ICON, INSTAGRAM_URL, LOGO_URL, SITE_URL, socialIcons, METRICOOL_TRACKER, WHATSAPP_ICON, WHATSAPP_DISPLAY, WHATSAPP_NUMBER, WA_MSG, waLink, whatsappFloat, FONTS_HEAD, yearSpan, esc, clientLogos } from '../lib/site'

// Página /paltas-para-gastronomia: para que aparezca el sitio cuando un restaurante,
// café o barra de sushi busca proveedor de paltas. Se genera como archivo fijo al
// publicar (ver vite.config.ts), igual que el inicio.
// Datos que confirmó Tomás el 22/12/2026: pedido mínimo de 5 kilos; siempre hay palta
// Hass, y si aparece otra variedad se ofrece aparte y se aclara en el momento. Zonas,
// días y origen: los mismos de la FAQ del inicio (src/templates/home.ts).

const PATH = '/paltas-para-gastronomia'
const TITLE = 'Paltas Hass para gastronomía en Buenos Aires | Puesto de Palta'
const DESCRIPTION = 'Paltas Hass para restaurantes, cafés y sushi en Buenos Aires. Maduración a pedido, mínimo de 5 kilos y entregas de lunes a sábado. Pedí por WhatsApp.'
const SHARE_IMAGE = 'https://res.cloudinary.com/dxlunrd1f/image/upload/c_fill,w_1200,h_630,q_auto:good,f_jpg/puesto-de-palta/galeria/foto-sushi-palta.jpg'
const IMG = (name: string) => `https://res.cloudinary.com/dxlunrd1f/image/upload/f_auto,q_auto,c_fill,w_800,h_600/puesto-de-palta/galeria/${name}`

const FAQ_GASTRO: Array<[string, string]> = [
  ['¿Cuál es el pedido mínimo?', '5 kilos por pedido.'],
  ['¿Qué palta trabajan?', 'Palta Hass, siempre: nunca deja de haber. A veces aparece otra variedad a buen precio; en ese caso te la ofrecemos aparte, como oferta, y te lo aclaramos en el momento del pedido.'],
  ['¿Cómo elijo el punto de maduración?', 'Nos decís para cuándo la necesitás (para usar hoy, en un par de días o para el fin de semana) y preparamos el pedido para que llegue en ese punto.'],
  ['¿Qué días entregan?', 'De lunes a sábado, feriados incluidos. No entregamos los domingos, el 25 de diciembre ni el 1 de enero.'],
  ['¿A qué zonas llegan?', 'Zona norte, Capital Federal, zona sur y parte de zona oeste, siempre dentro de Buenos Aires. Si tenés dudas con tu dirección, escribinos por WhatsApp y te confirmamos qué día llegamos.'],
  ['¿De dónde vienen las paltas?', 'En temporada, de producción nacional. Fuera de temporada trabajamos palta chilena, peruana y brasilera, de zonas con el clima justo para una buena palta.'],
  ['¿Cómo hago el primer pedido?', `Por WhatsApp al ${WHATSAPP_DISPLAY}. Contanos qué negocio tenés, cuántos kilos necesitás, para cuándo y en qué zona estás, y te confirmamos el día de entrega.`],
]

export function gastronomiaHTML(): string {
  const wa = waLink(WA_MSG.gastronomia)
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${TITLE}</title>
  <meta name="description" content="${esc(DESCRIPTION)}">
  <link rel="canonical" href="${SITE_URL}${PATH}">
  <meta property="og:title" content="Paltas Hass para gastronomía — Puesto de Palta">
  <meta property="og:description" content="${esc(DESCRIPTION)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="es_AR">
  <meta property="og:site_name" content="Puesto de Palta">
  <meta property="og:image" content="${SHARE_IMAGE}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:url" content="${SITE_URL}${PATH}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0a0a0a">
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="512x512" href="/favicon-512.png">
  <link rel="apple-touch-icon" href="/favicon-512.png">
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Paltas Hass para gastronomía',
    serviceType: 'Distribución de paltas para restaurantes, cafés y gastronomía',
    description: DESCRIPTION,
    url: SITE_URL + PATH,
    provider: { '@type': 'Organization', name: 'Puesto de Palta', url: SITE_URL, telephone: '+' + WHATSAPP_NUMBER },
    areaServed: [
      { '@type': 'City', name: 'Ciudad Autónoma de Buenos Aires' },
      { '@type': 'AdministrativeArea', name: 'Zona Norte, Gran Buenos Aires' },
      { '@type': 'AdministrativeArea', name: 'Zona Sur, Gran Buenos Aires' },
      { '@type': 'AdministrativeArea', name: 'Zona Oeste, Gran Buenos Aires' },
    ],
    audience: { '@type': 'BusinessAudience', name: 'Restaurantes, cafés, barras de sushi y gastronomía' },
  }).replace(/</g, '\\u003c')}</script>
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_GASTRO.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }).replace(/</g, '\\u003c')}</script>
  ${FONTS_HEAD}
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body { font-family: 'Open Sans', sans-serif; background: #faf8f4; color: #0a0a0a; -webkit-font-smoothing: antialiased; }
    ::selection { background: #4a7c59; color: #faf8f4; }
    a { color: inherit; text-decoration: none; }
    img { max-width: 100%; display: block; }
    h1, h2, h3 { font-family: 'Libre Baskerville', serif; font-weight: 400; }

    /* Nav (igual que el blog) */
    .nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 100;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 48px; height: 72px;
      background: rgba(10,10,10,0.97); backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .nav-logo { display: flex; align-items: center; gap: 10px; font-family: 'Libre Baskerville', serif; font-size: 18px; color: #faf8f4; }
    .nav-logo-name span { color: #4a7c59; }
    .nav-logo img { width: 44px; height: 44px; object-fit: contain; }
    .nav-back {
      font-size: 12px; font-weight: 500; letter-spacing: 2px; text-transform: uppercase;
      color: rgba(250,248,244,0.5); display: flex; align-items: center; gap: 8px; transition: color 0.2s;
    }
    .nav-back:hover { color: #faf8f4; }
    .nav-back svg { width: 14px; height: 14px; fill: currentColor; }
    .nav-right { display: flex; align-items: center; gap: 28px; }
    .social-icons { display: flex; align-items: center; gap: 8px; }
    .social-icons a {
      width: 30px; height: 30px; border-radius: 50%;
      border: 1px solid rgba(250,248,244,0.25); color: rgba(250,248,244,0.75);
      display: flex; align-items: center; justify-content: center;
      transition: background 0.2s, border-color 0.2s, color 0.2s;
    }
    .social-icons a:hover { background: #4a7c59; border-color: #4a7c59; color: #faf8f4; }
    .social-icons svg { width: 14px; height: 14px; fill: currentColor; }

    /* Botones */
    .btn-wpp {
      display: inline-flex; align-items: center; gap: 10px;
      background: #4a7c59; color: #faf8f4; padding: 15px 26px; border-radius: 2px;
      font-size: 13px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase;
      transition: background 0.2s, transform 0.2s;
    }
    .btn-wpp:hover { background: #3f6e4d; transform: translateY(-2px); }
    .btn-wpp:focus-visible { outline: 3px solid #faf8f4; outline-offset: 3px; }
    .btn-wpp svg { width: 18px; height: 18px; fill: currentColor; }

    /* Arriba */
    .gastro-hero { margin-top: 72px; background: #0a0a0a; padding: 88px 48px 80px; text-align: center; }
    .eyebrow { font-size: 11px; font-weight: 600; letter-spacing: 5px; text-transform: uppercase; color: #6fa37d; display: block; margin-bottom: 20px; }
    .gastro-hero h1 { font-size: clamp(30px, 4.6vw, 54px); color: #faf8f4; line-height: 1.18; max-width: 900px; margin: 0 auto 20px; }
    .gastro-hero h1 em { font-style: italic; color: rgba(250,248,244,0.7); }
    .gastro-hero p { font-size: 16px; line-height: 1.7; color: rgba(250,248,244,0.75); max-width: 640px; margin: 0 auto; }
    .datos-hero { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin: 36px 0 40px; list-style: none; }
    .datos-hero li {
      border: 1px solid rgba(250,248,244,0.2); border-radius: 40px; padding: 9px 18px;
      font-size: 12px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; color: #faf8f4;
    }

    /* Secciones */
    .section { padding: 96px 48px; }
    .container { max-width: 1120px; margin: 0 auto; }
    .section-head { max-width: 680px; margin-bottom: 52px; }
    .section-head h2 { font-size: clamp(24px, 3vw, 36px); line-height: 1.25; margin-bottom: 14px; }
    .section-head p { font-size: 15px; line-height: 1.8; color: #444; }
    .label { font-size: 11px; font-weight: 600; letter-spacing: 4px; text-transform: uppercase; color: #3d6b4a; display: block; margin-bottom: 14px; }

    .ventajas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px; list-style: none; }
    .ventaja { border-top: 2px solid #4a7c59; padding-top: 22px; }
    .ventaja h3 { font-size: 19px; line-height: 1.35; margin-bottom: 10px; }
    .ventaja p { font-size: 14px; line-height: 1.75; color: #444; }

    .para-quien { display: grid; grid-template-columns: 1.1fr 1fr 1fr; gap: 28px; align-items: center; }
    .para-quien .texto h2 { font-size: clamp(24px, 3vw, 34px); line-height: 1.25; margin-bottom: 14px; }
    .para-quien .texto p { font-size: 15px; line-height: 1.8; color: #444; }
    .para-quien img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 4px; }

    .on-dark { background: #0a0a0a; color: #faf8f4; }
    .on-dark .label { color: #6fa37d; }
    .on-dark .section-head { margin-left: auto; margin-right: auto; text-align: center; }
    .on-dark .section-head p { color: rgba(250,248,244,0.7); }
    .logos-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px; align-items: center; }
    .logo-placeholder {
      aspect-ratio: 2/1; background: #e8e4dc; border: 1px solid rgba(0,0,0,0.06); border-radius: 10px;
      display: flex; align-items: center; justify-content: center; padding: 14px 18px;
    }
    .logo-placeholder img { max-width: 100%; max-height: 48px; width: auto; height: auto; object-fit: contain; }
    .mas { text-align: center; margin-top: 26px; color: rgba(250,248,244,0.65); font-size: 13px; letter-spacing: 1.5px; text-transform: uppercase; }

    .pasos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; list-style: none; counter-reset: paso; }
    .paso { background: #f0ece4; border-radius: 4px; padding: 30px 28px; counter-increment: paso; }
    .paso::before {
      content: counter(paso); display: inline-flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; border-radius: 50%; background: #4a7c59; color: #faf8f4;
      font-weight: 600; font-size: 14px; margin-bottom: 16px;
    }
    .paso h3 { font-size: 19px; margin-bottom: 8px; }
    .paso p { font-size: 14px; line-height: 1.75; color: #444; }

    .faq { max-width: 760px; }
    .faq details { border-bottom: 1px solid rgba(10,10,10,0.12); }
    .faq summary {
      cursor: pointer; list-style: none; padding: 20px 36px 20px 0; position: relative;
      font-size: 16px; font-weight: 600; line-height: 1.5;
    }
    .faq summary::-webkit-details-marker { display: none; }
    .faq summary::after { content: '+'; position: absolute; right: 4px; top: 16px; font-size: 22px; color: #4a7c59; }
    .faq details[open] summary::after { content: '–'; }
    .faq summary:focus-visible { outline: 2px solid #4a7c59; outline-offset: 2px; }
    .faq details p { font-size: 15px; line-height: 1.8; color: #444; padding: 0 0 22px; }

    .cierre { text-align: center; }
    .cierre h2 { font-size: clamp(26px, 3.4vw, 40px); margin-bottom: 14px; }
    .cierre p { font-size: 15px; color: rgba(250,248,244,0.75); margin-bottom: 32px; line-height: 1.7; }
    .cierre .tel { display: block; margin-top: 18px; font-size: 13px; letter-spacing: 1px; color: rgba(250,248,244,0.6); }

    /* Pie (igual que el blog) */
    .footer-mini { background: #0a0a0a; padding: 32px 48px; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.06); }
    .footer-mini-logo { font-family: 'Libre Baskerville', serif; font-size: 16px; color: #faf8f4; }
    .footer-mini-logo span { color: #6fa37d; }
    .footer-mini-logo img { display: inline-block; vertical-align: middle; width: 36px; height: 36px; object-fit: contain; margin-right: 8px; }
    .footer-mini-ig { white-space: nowrap; display: flex; align-items: center; gap: 8px; font-size: 12px; letter-spacing: 1px; color: rgba(250,248,244,0.7); transition: color 0.2s; }
    .footer-mini-ig:hover { color: #faf8f4; }
    .footer-mini-ig svg { width: 16px; height: 16px; fill: currentColor; }
    .footer-mini-social { display: flex; align-items: center; gap: 24px; }
    .footer-mini-copy { font-size: 12px; color: rgba(250,248,244,0.55); }

    @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } .btn-wpp:hover { transform: none; } }
    @media (max-width: 1024px) {
      .ventajas { grid-template-columns: repeat(2, 1fr); }
      .logos-grid { grid-template-columns: repeat(4, 1fr); }
      .para-quien { grid-template-columns: 1fr 1fr; }
      .para-quien .texto { grid-column: 1 / -1; }
    }
    @media (max-width: 640px) {
      .nav { padding: 0 24px; }
      .nav-logo-name { display: none; }
      .nav-right { gap: 16px; }
      .gastro-hero { padding: 60px 24px 56px; }
      .section { padding: 64px 24px; }
      .ventajas, .pasos { grid-template-columns: 1fr; }
      .logos-grid { grid-template-columns: repeat(2, 1fr); }
      .para-quien { grid-template-columns: 1fr; }
      .footer-mini { padding: 24px; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
    }
  </style>
  ${METRICOOL_TRACKER}
</head>
<body>

  <nav class="nav" aria-label="Principal">
    <a href="/" class="nav-logo">
      <img src="${LOGO_URL}" alt="Puesto de Palta" width="44" height="44" loading="eager">
      <span class="nav-logo-name" aria-hidden="true">Puesto de <span>Palta</span></span>
    </a>
    <div class="nav-right">
      ${socialIcons()}
      <a href="/" class="nav-back">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        Volver al inicio
      </a>
    </div>
  </nav>

  <header class="gastro-hero">
    <span class="eyebrow">Para gastronomía</span>
    <h1>Paltas Hass para restaurantes, cafés y <em>sushi.</em></h1>
    <p>Llegan en el punto que necesitás, el día que las vas a usar. Entregamos en zona norte, Capital, zona sur y parte de zona oeste de Buenos Aires.</p>
    <ul class="datos-hero">
      <li>Pedido mínimo: 5 kilos</li>
      <li>Lunes a sábado</li>
      <li>Maduración a pedido</li>
    </ul>
    <a href="${wa}" target="_blank" rel="noopener" class="btn-wpp">${WHATSAPP_ICON}Pedir para mi negocio</a>
  </header>

  <main>
    <section class="section" aria-labelledby="ventajas-titulo">
      <div class="container">
        <div class="section-head">
          <span class="label">Cómo trabajamos con tu cocina</span>
          <h2 id="ventajas-titulo">Lo que necesita una cocina que usa palta todos los días.</h2>
        </div>
        <ul class="ventajas">
          <li class="ventaja">
            <h3>Siempre hay Hass</h3>
            <p>Trabajamos palta Hass todo el año y nunca nos quedamos sin. Si aparece otra variedad a buen precio, te la ofrecemos aparte y te lo aclaramos en el momento.</p>
          </li>
          <li class="ventaja">
            <h3>En su punto, el día que la usás</h3>
            <p>Nos decís para cuándo la necesitás (hoy, en un par de días, el fin de semana) y preparamos el pedido para que llegue justo.</p>
          </li>
          <li class="ventaja">
            <h3>Desde 5 kilos</h3>
            <p>El pedido mínimo es de 5 kilos. Alcanza para un café chico y escala para una cocina que trabaja todo el día.</p>
          </li>
          <li class="ventaja">
            <h3>Entregas de lunes a sábado</h3>
            <p>Feriados incluidos. Solo no entregamos los domingos, el 25 de diciembre y el 1 de enero.</p>
          </li>
        </ul>
      </div>
    </section>

    <section class="section" style="padding-top: 0;" aria-labelledby="para-quien-titulo">
      <div class="container para-quien">
        <div class="texto">
          <span class="label">Para quién</span>
          <h2 id="para-quien-titulo">Restaurantes, cafés de especialidad, barras de sushi y más.</h2>
          <p>También hamburgueserías, panaderías, franquicias y verdulerías. Cada pedido se arma según lo que va a cocinar cada uno.</p>
        </div>
        <img src="${IMG('foto-sushi-palta.jpg')}" alt="Rolls de sushi con palta" width="800" height="600" loading="lazy">
        <img src="${IMG('foto-restaurante-turquesa.jpg')}" alt="Plato con palta servido en un restaurante" width="800" height="600" loading="lazy">
      </div>
    </section>

    <section class="section on-dark" aria-labelledby="clientes-titulo">
      <div class="container">
        <div class="section-head">
          <span class="label">Referencias</span>
          <h2 id="clientes-titulo">Confían en nosotros</h2>
          <p>Algunos de los restaurantes, cafés y espacios que ya trabajan con nuestras paltas.</p>
        </div>
        <div class="logos-grid">
        ${clientLogos()}
        </div>
        <p class="mas">Y varios más&hellip;</p>
      </div>
    </section>

    <section class="section" aria-labelledby="pasos-titulo">
      <div class="container">
        <div class="section-head">
          <span class="label">Cómo pedir</span>
          <h2 id="pasos-titulo">Tres pasos, todo por WhatsApp.</h2>
        </div>
        <ol class="pasos">
          <li class="paso">
            <h3>Escribinos</h3>
            <p>Contanos qué negocio tenés, cuántos kilos necesitás y en qué zona estás.</p>
          </li>
          <li class="paso">
            <h3>Elegimos el punto</h3>
            <p>Nos decís para cuándo las querés y las preparamos para que lleguen justo.</p>
          </li>
          <li class="paso">
            <h3>Te las llevamos</h3>
            <p>De lunes a sábado. Te confirmamos el día de entrega al tomar el pedido.</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="section" style="padding-top: 0;" aria-labelledby="faq-titulo">
      <div class="container">
        <div class="section-head">
          <span class="label">Preguntas frecuentes</span>
          <h2 id="faq-titulo">Lo que más nos preguntan los negocios.</h2>
        </div>
        <div class="faq">
          ${FAQ_GASTRO.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="section on-dark cierre" aria-labelledby="cierre-titulo">
      <div class="container">
        <h2 id="cierre-titulo">¿Arrancamos?</h2>
        <p>Escribinos por WhatsApp y armamos tu primer pedido.</p>
        <a href="${wa}" target="_blank" rel="noopener" class="btn-wpp">${WHATSAPP_ICON}Escribir por WhatsApp</a>
        <span class="tel">${WHATSAPP_DISPLAY} · Acassuso, zona norte</span>
      </div>
    </section>
  </main>

  <footer class="footer-mini">
    <a href="/" class="footer-mini-logo">
      <img src="${LOGO_URL}" alt="" width="36" height="36" loading="lazy">
      Puesto de <span>Palta</span>
    </a>
    <div class="footer-mini-social">
      <a href="/blog" class="footer-mini-ig">Blog Paltero</a>
      <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener" class="footer-mini-ig">
        ${INSTAGRAM_ICON}
        @puestodepalta
      </a>
      <a href="${FACEBOOK_URL}" target="_blank" rel="noopener" class="footer-mini-ig">
        ${FACEBOOK_ICON}
        Facebook
      </a>
    </div>
    <div class="footer-mini-copy">© ${yearSpan()} Puesto de Palta · Buenos Aires</div>
  </footer>

  ${whatsappFloat(WA_MSG.gastronomia)}

</body>
</html>`
}
