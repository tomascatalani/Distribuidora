import build from '@hono/vite-build/cloudflare-pages'
import devServer from '@hono/vite-dev-server'
import adapter from '@hono/vite-dev-server/cloudflare'
import { defineConfig } from 'vite'
import { writeFileSync, copyFileSync, existsSync } from 'fs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'

// Qué atiende el Worker y qué sirve Cloudflare Pages como archivo fijo.
//
// El plan gratuito de Workers permite 100.000 pedidos por día a la parte dinámica.
// Si se pasan (por ejemplo, un bot que prueba miles de direcciones), Cloudflare deja
// de correr el Worker hasta las 00:00 UTC y solo sirve archivos fijos. Por eso:
//   - El Worker atiende solo lo que necesita Notion o las claves: /api/*, /blog,
//     /blog/:slug y /sitemap.xml.
//   - El inicio, el listado del blog y la página 404 se generan acá como archivos
//     fijos (index.html, blog.html, 404.html). El inicio y la 404 no gastan pedidos.
//   - /blog lo atiende el Worker para escribir los links a las notas en el HTML
//     (así Google los ve sin JavaScript). Cuesta lo mismo que antes: ese pedido
//     reemplaza al de /api/blog que hacía la página. Si el Worker no está disponible,
//     el proyecto tiene "fail open" y Cloudflare sirve blog.html, que arma la lista
//     en el navegador.
//   - Cualquier dirección inventada cae en 404.html, también sin gastar pedidos.
// Ver docs/MIGRACION.md, sección 6 (incidente del 02/11/2026 y cambio del 19/12/2026).
const WORKER_ROUTES = {
  version: 1,
  include: ['/api/*', '/blog', '/blog/*', '/sitemap.xml'],
  exclude: [] as string[]
}

// Páginas que se generan como archivos fijos: [dirección, archivo, código esperado]
const PRERENDER: Array<[string, string, number]> = [
  ['/', 'index.html', 200],
  ['/blog', 'blog.html', 200],
  ['/paltas-para-gastronomia', 'paltas-para-gastronomia.html', 200],
  ['/__pagina-que-no-existe__', '404.html', 404]
]

async function prerenderPages() {
  const workerPath = resolve(__dirname, 'dist/_worker.js')
  const { default: app } = await import(pathToFileURL(workerPath).href + '?t=' + Date.now())
  const ctx = { waitUntil() {}, passThroughOnException() {} }
  for (const [path, file, expected] of PRERENDER) {
    const res = await app.fetch(new Request('https://puestodepalta.com' + path), {}, ctx)
    const html = await res.text()
    if (res.status !== expected || !html.startsWith('<!DOCTYPE html>')) {
      throw new Error(`No se pudo generar ${file} desde ${path} (código ${res.status})`)
    }
    writeFileSync(resolve(__dirname, 'dist', file), html)
    console.log(`✓ ${file} generado desde ${path}`)
  }
}

// Plugin to inject static files and fix _routes.json after build
function staticFilesPlugin() {
  return {
    name: 'static-files-and-routes',
    async closeBundle() {
      const routesPath = resolve(__dirname, 'dist/_routes.json')
      writeFileSync(routesPath, JSON.stringify(WORKER_ROUTES))
      console.log('✓ _routes.json: el Worker atiende solo /api/*, /blog, /blog/:slug y /sitemap.xml')

      await prerenderPages()

      // Copy OneSignalSDKWorker.js to dist root
      const workerSrc = resolve(__dirname, 'public/OneSignalSDKWorker.js')
      const workerDst = resolve(__dirname, 'dist/OneSignalSDKWorker.js')
      if (existsSync(workerSrc)) {
        copyFileSync(workerSrc, workerDst)
        console.log('✓ OneSignalSDKWorker.js copied to dist/')
      }

      // Copy favicon.svg to dist root
      const faviconSrc = resolve(__dirname, 'public/favicon.svg')
      const faviconDst = resolve(__dirname, 'dist/favicon.svg')
      if (existsSync(faviconSrc)) {
        copyFileSync(faviconSrc, faviconDst)
        console.log('✓ favicon.svg copied to dist/')
      }

      // Copy favicon.ico to dist root
      const faviconIcoSrc = resolve(__dirname, 'public/favicon.ico')
      const faviconIcoDst = resolve(__dirname, 'dist/favicon.ico')
      if (existsSync(faviconIcoSrc)) {
        copyFileSync(faviconIcoSrc, faviconIcoDst)
        console.log('✓ favicon.ico copied to dist/')
      }

      // Copy favicon-512.png to dist root
      const favicon512Src = resolve(__dirname, 'public/favicon-512.png')
      const favicon512Dst = resolve(__dirname, 'dist/favicon-512.png')
      if (existsSync(favicon512Src)) {
        copyFileSync(favicon512Src, favicon512Dst)
        console.log('✓ favicon-512.png copied to dist/')
      }
    }
  }
}

export default defineConfig({
  plugins: [
    build({
      entry: 'src/index.tsx',
    }),
    devServer({
      adapter,
      entry: 'src/index.tsx'
    }),
    staticFilesPlugin()
  ],
  build: {
    outDir: 'dist'
  }
})
