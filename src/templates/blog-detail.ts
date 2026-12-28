import { FACEBOOK_ICON, FACEBOOK_URL, INSTAGRAM_ICON, INSTAGRAM_URL, LOGO_URL, OG_IMAGE, SITE_URL, socialIcons, METRICOOL_TRACKER, WA_MSG, waLink, whatsappFloat, WHATSAPP_ICON, FONTS_HEAD, yearSpan, esc, cld, IMG_HERO, IMG_SHARE, formatDateAR } from '../lib/site'
import type { ArticlePage } from '../lib/notion'

export function blogDetailHTML(article: ArticlePage): string {
  const { fecha, imageUrl, htmlContent, slug, related } = article
  const title = esc(article.title)
  const excerpt = esc(article.excerpt)
  const description = esc(article.description)
  const formattedDate = formatDateAR(fecha)
  const url = `${SITE_URL}/blog/${slug}`
  const heroUrl = cld(imageUrl, IMG_HERO)
  const shareUrl = imageUrl ? cld(imageUrl, IMG_SHARE) : OG_IMAGE
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    image: imageUrl ? [shareUrl] : [OG_IMAGE],
    datePublished: fecha || undefined,
    dateModified: article.lastEdited || fecha || undefined,
    mainEntityOfPage: url,
    url,
    inLanguage: 'es-AR',
    author: { '@type': 'Organization', name: 'Puesto de Palta', url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Puesto de Palta',
      logo: { '@type': 'ImageObject', url: 'https://res.cloudinary.com/dxlunrd1f/image/upload/v1773665883/puesto-de-palta/isologotipo.png' },
    },
  }).replace(/</g, '\\u003c')

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | Puesto de Palta</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="es_AR">
  <meta property="og:site_name" content="Puesto de Palta">
  <meta property="og:image" content="${esc(shareUrl)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:url" content="${url}">
  ${fecha ? `<meta property="article:published_time" content="${esc(fecha)}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0a0a0a">
  <script type="application/ld+json">${jsonLd}</script>
  ${heroUrl ? `<link rel="preload" as="image" href="${esc(heroUrl)}" fetchpriority="high">` : ''}
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="512x512" href="/favicon-512.png">
  <link rel="apple-touch-icon" href="/favicon-512.png">
  ${FONTS_HEAD}
  <!-- OneSignal Web SDK -->
  <script src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js" defer></script>
  <script>
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    OneSignalDeferred.push(async function(OneSignal) {
      await OneSignal.init({
        appId: "f79c1b7e-b2fc-4f3f-a7eb-fb0ba3dec26e",
      });
    });
  </script>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      font-family: 'Open Sans', sans-serif;
      background-color: #faf8f4;
      color: #0a0a0a;
      font-size: 16px;
      line-height: 1.7;
      -webkit-font-smoothing: antialiased;
    }
    ::selection { background: #4a7c59; color: #faf8f4; }
    img { max-width: 100%; height: auto; display: block; }
    a { color: inherit; text-decoration: none; }

    /* Navigation */
    .nav {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 48px;
      height: 72px;
      background: rgba(10, 10, 10, 0.97);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .nav-logo {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: 'Libre Baskerville', Georgia, serif;
      font-size: 18px;
      color: #faf8f4;
    }
    .nav-logo-name span { color: #4a7c59; }
    .nav-logo img {
      width: 44px;
      height: 44px;
      object-fit: contain;
    }
    .nav-back {
      font-size: 12px;
      font-weight: 500;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: rgba(250,248,244,0.7);
      display: flex;
      align-items: center;
      gap: 8px;
      transition: color 0.2s;
    }
    .nav-back:hover { color: #faf8f4; }
    .nav-back svg { width: 14px; height: 14px; fill: currentColor; }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 28px;
    }

    /* Íconos de Instagram y Facebook */
    .social-icons {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .social-icons a {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 1px solid rgba(250,248,244,0.25);
      color: rgba(250,248,244,0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s, border-color 0.2s, color 0.2s;
    }
    .social-icons a:hover {
      background: #4a7c59;
      border-color: #4a7c59;
      color: #faf8f4;
    }
    .social-icons svg {
      width: 14px;
      height: 14px;
      fill: currentColor;
    }
    .inline-social {
      margin-top: 36px;
      padding-top: 28px;
      border-top: 1px solid rgba(250,248,244,0.08);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .inline-social p {
      font-size: 13px;
      color: rgba(250,248,244,0.7);
    }
    .inline-social .social-icons a {
      width: 38px;
      height: 38px;
    }
    .inline-social .social-icons svg {
      width: 17px;
      height: 17px;
    }

    /* Hero */
    .blog-hero {
      margin-top: 72px;
      ${imageUrl ? `
      background: linear-gradient(to bottom, rgba(10,10,10,0.1), rgba(10,10,10,0.7)), url('${esc(heroUrl)}') center/cover no-repeat;
      min-height: 480px;
      display: flex;
      align-items: flex-end;
      padding-bottom: 60px;
      ` : `
      background: #0a0a0a;
      min-height: 280px;
      display: flex;
      align-items: flex-end;
      padding-bottom: 60px;
      `}
    }
    .blog-hero-content {
      max-width: 820px;
      margin: 0 auto;
      padding: 0 48px;
      width: 100%;
    }
    .blog-date {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 3px;
      text-transform: uppercase;
      color: #8fc29c;
      margin-bottom: 16px;
      display: block;
    }
    .blog-title {
      font-family: 'Libre Baskerville', Georgia, serif;
      font-size: clamp(28px, 4vw, 52px);
      font-weight: 400;
      line-height: 1.2;
      color: #faf8f4;
      margin-bottom: 16px;
    }
    .blog-excerpt-lead {
      font-size: 18px;
      color: rgba(250,248,244,0.65);
      font-style: italic;
      font-family: 'Libre Baskerville', serif;
      max-width: 580px;
    }

    /* Article body */
    .article-body {
      max-width: 720px;
      margin: 0 auto;
      padding: 72px 48px 100px;
      overflow-wrap: break-word;
    }

    /* Rich text styles */
    .blog-h1 {
      font-family: 'Libre Baskerville', serif;
      font-size: 32px;
      font-weight: 400;
      color: #0a0a0a;
      margin: 48px 0 20px;
      line-height: 1.3;
    }
    .blog-h2 {
      font-family: 'Libre Baskerville', serif;
      font-size: 26px;
      font-weight: 400;
      color: #0a0a0a;
      margin: 40px 0 16px;
      line-height: 1.35;
    }
    .blog-h3 {
      font-family: 'Libre Baskerville', serif;
      font-size: 21px;
      font-weight: 700;
      color: #0a0a0a;
      margin: 32px 0 12px;
    }
    .blog-p {
      font-size: 17px;
      line-height: 1.85;
      color: #2a2a2a;
      margin-bottom: 24px;
    }
    .blog-p strong { font-weight: 600; color: #0a0a0a; }
    .blog-p em { font-style: italic; color: #333; }
    .blog-p a { color: #4a7c59; border-bottom: 1px solid #4a7c59; transition: opacity 0.2s; }
    .blog-p a:hover { opacity: 0.7; }
    .blog-p code { background: #f0ede7; padding: 2px 6px; font-family: monospace; font-size: 14px; }
    .blog-quote {
      border-left: 3px solid #4a7c59;
      padding: 20px 28px;
      margin: 36px 0;
      font-family: 'Libre Baskerville', serif;
      font-style: italic;
      font-size: 20px;
      line-height: 1.65;
      color: #333;
      background: rgba(74,124,89,0.04);
    }
    .blog-li, .blog-li-num {
      font-size: 17px;
      line-height: 1.85;
      color: #2a2a2a;
      margin-left: 24px;
      margin-bottom: 8px;
    }
    .blog-divider {
      border: none;
      border-top: 1px solid #e0ddd7;
      margin: 48px 0;
    }
    .blog-figure {
      margin: 36px 0;
    }
    .blog-figure img {
      width: 100%;
      max-height: 500px;
      object-fit: cover;
    }
    .blog-figure figcaption {
      font-size: 13px;
      color: #999;
      text-align: center;
      margin-top: 10px;
      font-style: italic;
    }
    .blog-code {
      background: #0a0a0a;
      color: #faf8f4;
      padding: 20px 24px;
      overflow-x: auto;
      font-family: monospace;
      font-size: 14px;
      line-height: 1.6;
      margin: 28px 0;
    }

    /* Empty content */
    .article-empty {
      text-align: center;
      padding: 60px 0;
      color: #999;
      font-style: italic;
      font-family: 'Libre Baskerville', serif;
      font-size: 18px;
    }

    /* Back to blog */
    .article-back {
      max-width: 720px;
      margin: 0 auto;
      padding: 0 48px 80px;
      border-top: 1px solid #e0ddd7;
      padding-top: 40px;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #0a0a0a;
      border-bottom: 1px solid #0a0a0a;
      padding-bottom: 2px;
      transition: color 0.2s, border-color 0.2s;
    }
    .back-link:hover { color: #4a7c59; border-color: #4a7c59; }
    .back-link svg { width: 14px; height: 14px; fill: currentColor; }

    /* Suscripción inline */
    .inline-subs {
      max-width: 720px;
      margin: 0 auto 0;
      padding: 56px 48px;
      background: #0e0e0e;
      text-align: center;
    }
    .inline-subs .subs-label {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 4px;
      text-transform: uppercase;
      color: #6fa37d;
      display: block;
      margin-bottom: 14px;
    }
    .inline-subs h2 {
      font-family: 'Libre Baskerville', serif;
      font-size: clamp(20px, 3vw, 28px);
      font-weight: 400;
      color: #faf8f4;
      margin-bottom: 10px;
    }
    .inline-subs h2 em { font-style: italic; color: #6aaa82; }
    .inline-subs .subs-copy {
      font-size: 14px;
      color: rgba(250,248,244,0.7);
      margin-bottom: 28px;
      line-height: 1.6;
    }
    .inline-subs-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 0;
    }
    .inline-subs-option {
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 8px;
      padding: 28px 24px;
      text-align: left;
    }
    .inline-subs-option h3 {
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 1px;
      color: #faf8f4;
      margin-bottom: 8px;
      text-transform: uppercase;
    }
    .inline-subs-option p {
      font-size: 13px;
      color: rgba(250,248,244,0.7);
      margin-bottom: 18px;
      line-height: 1.55;
    }
    .inline-email-form { display: flex; gap: 8px; }
    .inline-email-input {
      flex: 1;
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.12);
      color: #faf8f4;
      padding: 10px 14px;
      font-size: 13px;
      border-radius: 4px;
      outline: none;
    }
    .inline-email-input::placeholder { color: rgba(250,248,244,0.3); }
    .inline-email-input:focus { border-color: #4a7c59; }
    .inline-email-btn {
      background: #4a7c59;
      color: #faf8f4;
      border: none;
      padding: 10px 18px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 1px;
      text-transform: uppercase;
      cursor: pointer;
      border-radius: 4px;
      transition: background 0.2s;
      white-space: nowrap;
    }
    .inline-email-btn:hover { background: #3d6b4a; }
    .inline-email-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .inline-push-btn {
      width: 100%;
      background: transparent;
      border: 1.5px solid rgba(250,248,244,0.25);
      color: #faf8f4;
      padding: 11px 18px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 1px;
      text-transform: uppercase;
      cursor: pointer;
      border-radius: 4px;
      transition: border-color 0.2s, background 0.2s;
    }
    .inline-push-btn:hover { border-color: #4a7c59; background: rgba(74,124,89,0.1); }
    .inline-push-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .inline-subs-success {
      display: none;
      font-size: 13px;
      color: #6aaa82;
      margin-top: 10px;
      font-weight: 500;
    }
    .inline-subs-success.show { display: block; }
    @media (max-width: 600px) {
      .inline-subs { padding: 40px 24px; }
      .inline-subs-grid { grid-template-columns: 1fr; }
      .inline-email-form { flex-direction: column; }
    }

    /* Footer mini */
    .footer-mini {
      background: #0a0a0a;
      padding: 32px 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .footer-mini-logo {
      font-family: 'Libre Baskerville', serif;
      font-size: 16px;
      color: #faf8f4;
    }
    .footer-mini-logo span { color: #6fa37d; }
    .footer-mini-logo img {
      display: inline-block;
      vertical-align: middle;
      width: 36px;
      height: 36px;
      object-fit: contain;
      margin-right: 8px;
    }
    .footer-mini-ig {
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      letter-spacing: 1px;
      color: rgba(250,248,244,0.7);
      transition: color 0.2s;
    }
    .footer-mini-ig:hover { color: #faf8f4; }
    .footer-mini-ig svg {
      width: 16px;
      height: 16px;
      fill: currentColor;
    }
    .footer-mini-social {
      display: flex;
      align-items: center;
      gap: 24px;
    }
    .footer-mini-copy {
      font-size: 12px;
      color: rgba(250,248,244,0.55);
    }
    .hp { position: absolute !important; left: -10000px !important; width: 1px; height: 1px; overflow: hidden; }
    .subs-msg { font-size: 12px; color: #e8a0a0; min-height: 16px; margin-top: 8px; }

    /* Caja del negocio (fuera del texto de la nota) */
    .negocio-box {
      max-width: 720px; margin: 0 auto 56px; padding: 28px 32px;
      background: #f1efe9; border-left: 3px solid #4a7c59;
      display: flex; align-items: center; justify-content: space-between; gap: 24px;
    }
    .negocio-box p { font-size: 15px; color: #333; line-height: 1.6; }
    .negocio-box p strong { color: #0a0a0a; }
    .negocio-box p a { color: #3d6b4a; text-decoration: underline; text-underline-offset: 3px; }
    .negocio-box p a:hover { color: #0a0a0a; }
    .negocio-btn {
      flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px;
      background: #4a7c59; color: #faf8f4; padding: 12px 18px; border-radius: 2px;
      font-size: 12px; font-weight: 600; letter-spacing: 1.2px; text-transform: uppercase;
    }
    .negocio-btn:hover { background: #3f6e4d; }
    .negocio-btn svg { width: 16px; height: 16px; fill: currentColor; }

    /* Más notas */
    .mas-notas { max-width: 1080px; margin: 0 auto; padding: 8px 48px 72px; }
    .mas-notas h2 {
      font-family: 'Libre Baskerville', Georgia, serif; font-weight: 400;
      font-size: clamp(22px, 2.6vw, 30px); color: #0a0a0a; margin-bottom: 28px;
    }
    .mas-notas-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
    .mas-card { display: block; }
    .mas-card img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: #e8e4dc; margin-bottom: 14px; }
    .mas-card span { display: block; font-size: 11px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: #3d6b4a; margin-bottom: 6px; }
    .mas-card h3 { font-family: 'Libre Baskerville', Georgia, serif; font-weight: 400; font-size: 18px; line-height: 1.4; color: #0a0a0a; }
    .mas-card:hover h3 { color: #4a7c59; }
    .mas-card:focus-visible { outline: 2px solid #4a7c59; outline-offset: 4px; }
    .mas-notas-all { margin-top: 32px; }
    @media (max-width: 768px) {
      .negocio-box { flex-direction: column; align-items: flex-start; margin: 0 24px 48px; padding: 24px; }
      .mas-notas { padding: 8px 24px 56px; }
      .mas-notas-grid { grid-template-columns: 1fr; gap: 32px; }
    }
    @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }

    @media (max-width: 768px) {
      .nav { padding: 0 24px; }
      .nav-logo-name { display: none; }
      .nav-right { gap: 16px; }
      .blog-hero-content { padding: 0 24px; }
      .article-body { padding: 48px 24px 72px; }
      .article-back { padding: 32px 24px 60px; }
      .footer-mini { padding: 24px; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
      .blog-title { font-size: 28px; }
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
      <a href="/blog" class="nav-back">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        Volver al blog
      </a>
    </div>
  </nav>

  <div class="blog-hero">
    <div class="blog-hero-content">
      ${formattedDate ? `<span class="blog-date">${formattedDate}</span>` : ''}
      <h1 class="blog-title">${title}</h1>
      ${excerpt ? `<p class="blog-excerpt-lead">${excerpt}</p>` : ''}
    </div>
  </div>

  <article class="article-body">
    ${htmlContent
      ? htmlContent
      : `<p class="article-empty">El contenido de este artículo está en preparación.</p>`
    }
  </article>

  <!-- Caja del negocio: va afuera del texto, así la nota sigue sin mencionar la marca -->
  <aside class="negocio-box" aria-label="Sobre Puesto de Palta">
    <p><strong>Este blog es de Puesto de Palta</strong>, una distribuidora que lleva paltas en su punto a <a href="/paltas-para-gastronomia">restaurantes, cafés</a> y casas de Buenos Aires.</p>
    <a href="${waLink(WA_MSG.blog)}" target="_blank" rel="noopener" class="negocio-btn">${WHATSAPP_ICON}Hacé tu pedido</a>
  </aside>

  ${related && related.length ? `<section class="mas-notas" aria-labelledby="mas-notas-titulo">
    <h2 id="mas-notas-titulo">Más notas del Blog Paltero</h2>
    <div class="mas-notas-grid">
      ${related.map(r => `<a class="mas-card" href="/blog/${encodeURIComponent(r.slug)}">
        ${r.thumbUrl ? `<img src="${esc(r.thumbUrl)}" alt="" loading="lazy" width="800" height="450">` : ''}
        ${r.fecha ? `<span>${formatDateAR(r.fecha)}</span>` : ''}
        <h3>${esc(r.title)}</h3>
      </a>`).join('')}
    </div>
    <p class="mas-notas-all"><a href="/blog" class="back-link">Ver todas las notas</a></p>
  </section>` : ''}

  <!-- Suscripción inline post-artículo -->
  <div class="inline-subs">
    <span class="subs-label">Newsletter</span>
    <h2>¿Te gustó la nota? <em>Quedá en el loop.</em></h2>
    <p class="subs-copy">Notas nuevas, curiosidades y detrás de escena. Sin spam. Sin ruido.</p>
    <div class="inline-subs-grid">
      <div class="inline-subs-option">
        <h3>✉️ &nbsp;Por email</h3>
        <p>Te mandamos cada nota nueva directo a tu bandeja.</p>
        <form class="inline-email-form" id="inline-email-form">
          <input type="email" class="inline-email-input" id="inline-email-input" placeholder="tu@email.com" autocomplete="email" aria-label="Tu email" required>
          <input type="text" id="inline-email-website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button type="submit" class="inline-email-btn" id="inline-email-btn">Suscribirme</button>
        </form>
        <p class="subs-msg" id="inline-subs-msg" role="status"></p>
        <p class="inline-subs-success" id="inline-subs-success">¡Listo! Te mandamos un mail de confirmación. Si cae en spam, marcalo como No es spam para que los próximos lleguen directo.</p>
      </div>
      <div class="inline-subs-option">
        <h3>🔔 &nbsp;Notificaciones push</h3>
        <p>Aviso instantáneo en el navegador cuando publicamos algo nuevo.</p>
        <button class="inline-push-btn" id="inline-push-btn" onclick="handleInlinePush()">Activar notificaciones</button>
        <p class="inline-subs-success" id="inline-push-success">¡Listo! Te avisamos cuando sube algo nuevo.</p>
      </div>
    </div>
    <div class="inline-social">
      <p>También estamos en Instagram y Facebook.</p>
      ${socialIcons()}
    </div>
  </div>

  <div class="article-back">
    <a href="/blog" class="back-link">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      Volver al blog
    </a>
  </div>

  <footer class="footer-mini">
    <a href="/" class="footer-mini-logo">
      <img src="${LOGO_URL}" alt="" width="36" height="36" loading="lazy">
      Puesto de <span>Palta</span>
    </a>
    <div class="footer-mini-social">
      <a href="/paltas-para-gastronomia" class="footer-mini-ig">Gastronomía</a>
      <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener" class="footer-mini-ig">
        ${INSTAGRAM_ICON}
        @puestodepalta
      </a>
      <a href="${FACEBOOK_URL}" target="_blank" rel="noopener" class="footer-mini-ig">
        ${FACEBOOK_ICON}
        Facebook
      </a>
    </div>
    <div class="footer-mini-copy">© ${yearSpan()} Puesto de Palta. Buenos Aires.</div>
  </footer>

  ${whatsappFloat(WA_MSG.blog)}

  <script>
    // Email suscripción inline
    var pageLoadedAt = Date.now();
    document.getElementById('inline-email-form').addEventListener('submit', async function(e) {
      e.preventDefault();
      const btn = document.getElementById('inline-email-btn');
      const success = document.getElementById('inline-subs-success');
      const emailVal = document.getElementById('inline-email-input').value;
      const msg = document.getElementById('inline-subs-msg');
      msg.textContent = '';
      btn.disabled = true;
      btn.textContent = 'Procesando…';
      try {
        const res = await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailVal, website: document.getElementById('inline-email-website').value, t: pageLoadedAt })
        });
        const data = await res.json();
        if (data.success) {
          this.style.display = 'none';
          success.classList.add('show');
        } else {
          btn.disabled = false;
          btn.textContent = 'Suscribirme';
          msg.textContent = data.error || 'Error al suscribirse. Intentá de nuevo.';
        }
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Suscribirme';
        msg.textContent = 'No hay conexión. Intentá de nuevo en un rato.';
      }
    });

    // Push suscripción inline
    async function handleInlinePush() {
      const btn = document.getElementById('inline-push-btn');
      const success = document.getElementById('inline-push-success');
      if (!btn) return;
      btn.disabled = true;
      btn.textContent = 'Activando…';
      try {
        await window.OneSignalDeferred?.push(async function(OneSignal) {
          await OneSignal.Slidedown.promptPush();
          const isSubscribed = await OneSignal.User.PushSubscription.optedIn;
          if (isSubscribed) {
            btn.style.display = 'none';
            success.classList.add('show');
          } else {
            btn.disabled = false;
            btn.textContent = 'Activar notificaciones';
          }
        });
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Activar notificaciones';
      }
    }
  </script>

</body>
</html>`
}

export function blogNotFoundHTML(temporary = false): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Artículo no encontrado — Puesto de Palta</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Open+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Open Sans', sans-serif; background: #faf8f4; color: #0a0a0a; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .wrap { text-align: center; padding: 48px 24px; }
    .icon { font-size: 64px; display: block; margin-bottom: 24px; }
    h1 { font-family: 'Libre Baskerville', serif; font-size: 28px; font-weight: 400; margin-bottom: 16px; color: #0a0a0a; }
    p { color: #666; font-size: 16px; margin-bottom: 32px; }
    a { display: inline-block; background: #0a0a0a; color: #faf8f4; padding: 14px 28px; font-size: 11px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; text-decoration: none; transition: background 0.2s; }
    a:hover { background: #4a7c59; }
  </style>
</head>
<body>
  <div class="wrap">
    <span class="icon">🥑</span>
    <h1>${temporary ? 'No pudimos cargar la nota.' : 'Artículo no encontrado.'}</h1>
    <p>${temporary ? 'Probá de nuevo en unos minutos.' : 'El artículo que buscás no existe o fue removido.'}</p>
    <a href="/blog">Volver al blog</a>
  </div>
</body>
</html>`
}
