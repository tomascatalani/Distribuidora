import { Hono } from 'hono'
import { blogDetailHTML, blogNotFoundHTML } from '../templates/blog-detail'
import { blogListHTML } from '../templates/blog-list'
import { getArticlePage, getPublishedArticles, type NotionEnv } from '../lib/notion'
import { cachedResponse } from '../lib/edge'

export const blogPage = new Hono<{ Bindings: NotionEnv }>()

// Listado /blog, con las tarjetas de las notas escritas en el HTML (links que Google
// sigue sin correr JavaScript). Se guarda 5 minutos en Cloudflare, igual que /api/blog.
// - Al publicar (build, sin claves de Notion) sale la versión que arma la lista en el
//   navegador: es la copia fija blog.html. Cloudflare la sirve si el Worker no está
//   disponible (proyecto con "fail open"; ver vite.config.ts).
// - Si Notion falla, se manda esa misma versión y no se guarda copia.
blogPage.get('/', (c) => cachedResponse(c, async () => {
  if (!c.env?.NOTION_TOKEN) return c.html(blogListHTML(), 200, { 'Cache-Control': 'no-store' })
  try {
    return c.html(blogListHTML(await getPublishedArticles(c.env)))
  } catch (_) {
    return c.html(blogListHTML(), 200, { 'Cache-Control': 'no-store' })
  }
}))

// Nota individual /blog/:slug
// - Se guarda 5 minutos en Cloudflare (ver src/lib/edge.ts).
// - Las direcciones viejas (con tildes, o el ID de página de las notas sin Slug)
//   redirigen con 301 a la dirección limpia, para no perder links compartidos.
blogPage.get('/:slug', (c) => cachedResponse(c, async () => {
  const requested = c.req.param('slug')
  try {
    const article = await getArticlePage(c.env, requested)
    if (!article) return c.html(blogNotFoundHTML(), 404)
    let asked = requested
    try { if (asked.includes('%')) asked = decodeURIComponent(asked) } catch (_) {}
    if (asked !== article.slug) return c.redirect(`/blog/${article.slug}`, 301)
    return c.html(blogDetailHTML(article))
  } catch (_) {
    // Notion no respondió: 503 (y no 404) para que Google no dé la nota por borrada.
    return c.html(blogNotFoundHTML(true), 503, { 'Retry-After': '300' })
  }
}))
