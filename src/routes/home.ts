import { Hono } from 'hono'
import { homeHTML } from '../templates/home'
import { gastronomiaHTML } from '../templates/gastronomia'

export const homePage = new Hono()

homePage.get('/', (c) => {
  return c.html(homeHTML())
})

// Página para restaurantes y cafés. Como el inicio, se genera como archivo fijo al
// publicar (vite.config.ts) y la sirve Cloudflare sin pasar por el Worker.
homePage.get('/paltas-para-gastronomia', (c) => c.html(gastronomiaHTML()))
