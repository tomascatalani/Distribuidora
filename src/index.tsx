import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { homePage } from './routes/home'
import { blogPage } from './routes/blog'
import { apiBlog } from './routes/api-blog'
import { apiContact } from './routes/api-contact'
import { apiSubscribe } from './routes/api-subscribe'
import { apiNotify, sendNotifications, sendAlertEmail, DEFAULT_ALERT_EMAIL, SITE_URL } from './routes/api-notify'
import { listPublished, parseArticle, fetchBlocks, extractExcerpt, shortExcerpt } from './lib/notion'
import { cachedResponse } from './lib/edge'
import { notFoundHTML } from './templates/not-found'

// Variables de entorno (se cargan en Cloudflare Pages → Settings → Variables and Secrets).
// Ver docs/MIGRACION.md, sección 4.
type Bindings = {
  NOTION_TOKEN: string
  NOTION_DB_ID: string
  BREVO_API_KEY: string
  ONESIGNAL_APP_ID: string
  ONESIGNAL_API_KEY: string
  CRON_SECRET?: string        // clave que debe mandar cron-job.org (o quien llame a /api/notify)
  NOTIFY_ENABLED?: string     // "true" SOLO en producción. Si falta, el cron no manda nada (modo simulación).
  ALERT_EMAIL?: string        // a quién avisar si falla un envío (por defecto tomascatalani@gmail.com)
  NOTIFIED_ARTICLES: KVNamespace
}

const app = new Hono<{ Bindings: Bindings }>()

// El Worker solo atiende /api/*, el listado /blog, las notas /blog/:slug y el sitemap
// (ver dist/_routes.json en vite.config.ts). El inicio (/), la página 404 y los
// archivos estáticos los sirve Cloudflare Pages como archivos fijos, que no cuentan
// para el límite diario de pedidos del plan gratuito. Las rutas de páginas de acá abajo
// siguen existiendo: el build las usa para generar esos archivos, y sirven en `npm run dev`.
// Solo la lista de notas se puede leer desde otros sitios. Los formularios
// (/api/subscribe, /api/contact) aceptan envíos solo desde la propia web.
app.use('/api/blog', cors())
app.use('/api/blog/*', cors())

// Todo lo de /api/* son datos (JSON) o formularios, no páginas. Google lo puede leer
// (el inicio usa /api/blog para mostrar las notas), pero con este aviso no lo pone en
// los resultados ni lo lista en Search Console como "página sin indexar".
app.use('/api/*', async (c, next) => {
  await next()
  c.header('X-Robots-Tag', 'noindex')
})

// ── Protección con secreto para el cron y el envío manual ────────────────────

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

const requireSecret = async (c: any, next: () => Promise<void>) => {
  const expected = c.env.CRON_SECRET
  if (!expected) {
    return c.json({ error: 'CRON_SECRET no está configurado en Cloudflare.' }, 503)
  }
  const given = c.req.header('x-cron-secret') || c.req.query('secret') || ''
  if (!timingSafeEqual(given, expected)) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  await next()
}

app.use('/api/notify', requireSecret)
app.use('/api/notify/*', requireSecret)
app.use('/api/cron', requireSecret)

// Páginas
app.route('/', homePage)
app.route('/blog', blogPage)

// API
app.route('/api/blog', apiBlog)
app.route('/api/contact', apiContact)
app.route('/api/subscribe', apiSubscribe)
app.route('/api/notify', apiNotify)

// ── Cron: avisar a los suscriptores cuando hay una nota nueva ────────────────
// Lo llama cron-job.org cada 5 minutos: GET /api/cron?secret=CRON_SECRET
// Modo simulación: si NOTIFY_ENABLED no es "true", o se pasa ?dry=1, solo informa
// qué haría y no manda ni graba nada. Así el proyecto de prueba nunca spamea.

const MAX_ATTEMPTS = 3

type Pending = { attempts: number; campaignId?: number; lastError?: string; lastTry?: string; alerted?: boolean }

app.get('/api/cron', async (c) => {
  const env = c.env
  const dry = env.NOTIFY_ENABLED !== 'true' || c.req.query('dry') === '1'
  const KV = env.NOTIFIED_ARTICLES
  const report: any[] = [{ mode: dry ? 'simulacion (no envia nada)' : 'real', kvAvailable: !!KV }]

  try {
    const pages = await listPublished(env)
    report.push({ notasPublicadas: pages.length })

    for (const page of pages) {
      const article = parseArticle(page)
      const { id: pageId, title, slug } = article

      const alreadyNotified = KV ? await KV.get(`notified:${pageId}`) : null
      if (alreadyNotified) { report.push({ title, skipped: 'ya notificada' }); continue }

      const pending: Pending | null = KV ? await KV.get(`pending:${pageId}`, 'json') : null
      if (pending && pending.attempts >= MAX_ATTEMPTS) {
        report.push({ title, skipped: `fallo ${pending.attempts} veces, requiere revision manual`, lastError: pending.lastError })
        continue
      }

      if (dry) { report.push({ title, slug, wouldNotify: true, attemptsSoFar: pending?.attempts || 0 }); continue }

      // Excerpt: el manual de Notion, o el primer párrafo
      let excerpt = article.excerpt
      if (!excerpt) {
        try { excerpt = extractExcerpt(await fetchBlocks(env, pageId)) } catch (_) {}
      }
      excerpt = shortExcerpt(excerpt)

      const results = await sendNotifications({
        title, excerpt, slug,
        brevoKey: env.BREVO_API_KEY,
        osAppId:  env.ONESIGNAL_APP_ID,
        osApiKey: env.ONESIGNAL_API_KEY,
        campaignId: pending?.campaignId,
      })

      if (results.brevo.ok) {
        // Solo se marca como notificada cuando la campaña de Brevo salió de verdad.
        if (KV) {
          await KV.put(`notified:${pageId}`, JSON.stringify({
            title, slug, notifiedAt: new Date().toISOString(),
            campaignId: results.brevo.campaignId,
            onesignalOk: !!results.onesignal?.ok,
          }))
          await KV.delete(`pending:${pageId}`)
        }
        report.push({ title, slug, notified: true, results })
        continue
      }

      // Falló el mail: anotar el intento y reintentar en la próxima corrida.
      const next: Pending = {
        attempts: (pending?.attempts || 0) + 1,
        campaignId: results.brevo.campaignId ?? pending?.campaignId,
        lastError: results.brevo.error,
        lastTry: new Date().toISOString(),
        alerted: pending?.alerted || false,
      }
      if (next.attempts >= MAX_ATTEMPTS && !next.alerted) {
        next.alerted = await sendAlertEmail({
          apiKey: env.BREVO_API_KEY,
          to: env.ALERT_EMAIL || DEFAULT_ALERT_EMAIL,
          subject: `Fallo el aviso de la nota: ${title}`,
          text: `No se pudo mandar la campaña de Brevo para "${title}" (${SITE_URL}/blog/${slug}) después de ${next.attempts} intentos.\n\nUltimo error: ${results.brevo.error}\n\nQue hacer: revisar los créditos y la campaña en Brevo. Cuando esté resuelto, borrar la clave pending:${pageId} del KV NOTIFIED_ARTICLES en Cloudflare y el cron lo reintenta solo.`,
        })
      }
      if (KV) await KV.put(`pending:${pageId}`, JSON.stringify(next))
      report.push({ title, slug, notified: false, attempt: next.attempts, error: results.brevo.error })
    }

    return c.json({ ok: true, ran: new Date().toISOString(), report })
  } catch (e: any) {
    report.push({ error: e.message })
    return c.json({ ok: false, ran: new Date().toISOString(), report }, 500)
  }
})

// ── Mapa del sitio para Google ──────────────────────────────────────────────
// Lista el inicio, el blog y cada nota publicada con su dirección limpia.
// Está declarado en public/robots.txt. Se guarda 5 minutos en Cloudflare.

app.get('/sitemap.xml', (c) => cachedResponse(c, async () => {
  const urls: Array<{ loc: string; lastmod?: string }> = [
    { loc: `${SITE_URL}/` },
    { loc: `${SITE_URL}/blog` },
    { loc: `${SITE_URL}/paltas-para-gastronomia` },
  ]
  let complete = true
  try {
    const pages = await listPublished(c.env)
    for (const page of pages) {
      const a = parseArticle(page)
      urls.push({ loc: `${SITE_URL}/blog/${a.slug}`, lastmod: (a.lastEdited || a.fecha || '').slice(0, 10) || undefined })
    }
    if (urls.length > 3 && urls[3].lastmod) urls[1].lastmod = urls[3].lastmod
  } catch (_) {
    // Si Notion falla, el mapa sale igual con el inicio y el blog, pero no se guarda.
    complete = false
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`
  return c.body(body, 200, {
    'Content-Type': 'application/xml; charset=utf-8',
    ...(complete ? {} : { 'Cache-Control': 'no-store' }),
  })
}))

// Cualquier otra dirección: página 404 con el estilo del sitio.
app.notFound((c) => c.html(notFoundHTML(), 404))

export default app
