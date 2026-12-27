# Migración de puestodepalta.com fuera de Genspark

Documento de referencia. Contiene todo lo relevado en la sesión inicial: cómo está
armada la web, qué hacía Genspark, la configuración literal del workflow de contenido
y el plan de migración. **No contiene claves ni contraseñas.** Las claves se cargan
como variables de entorno en Cloudflare y en el entorno de Claude Code.

Relevamiento: 23 de septiembre de 2026. Última actualización: 22 de diciembre de 2026.

---

## 1. Cómo está armada la web hoy

- **Tecnología:** aplicación Hono (framework web liviano) en TypeScript, empaquetada
  con Vite, desplegada en **Cloudflare Pages** (proyecto `puesto-de-palta`).
- **Repo:** `tomascatalani/Distribuidora` en GitHub. Rama principal: `main`.
- **Hosting y dominio:** el sitio ya corre en Cloudflare Pages. El DNS de
  puestodepalta.com resuelve a Cloudflare. Genspark NO alojaba la web: solo editaba el
  código en su sandbox y lo desplegaba con `npm run deploy`. **No hace falta cambio de DNS.**
- **Sin base de datos propia.** Cada visita a `/blog` o a una nota consulta la API de
  Notion en tiempo real y arma el HTML.

### Estructura del código

| Ruta en el repo | Qué es |
|---|---|
| `src/index.tsx` | Entrada. Conecta rutas y contiene el endpoint `/api/cron`. |
| `src/routes/home.ts`, `blog.ts` | Páginas home, listado del blog y nota individual. |
| `src/routes/api-blog.ts` | Lee Notion y convierte bloques a HTML. |
| `src/routes/api-subscribe.ts` | Alta en Brevo lista 2 + mail de bienvenida. |
| `src/routes/api-contact.ts` | Formulario de contacto → mail a tomascatalani@gmail.com. |
| `src/routes/api-notify.ts` | Push OneSignal + campaña Brevo por nota nueva. |
| `src/templates/*.ts` | HTML completo de cada página, con CSS incluido. |
| `public/` | Favicons, worker de OneSignal, `_routes.json`. `style.css` está vacío. |
| `wrangler.jsonc` | Config de Cloudflare Pages y KV `NOTIFIED_ARTICLES`. |
| `ecosystem.config.cjs` | Resto del sandbox de Genspark (PM2). Se puede borrar. |

### Mapa de rutas

| Ruta | Método | Qué hace |
|---|---|---|
| `/` | GET | Home |
| `/blog` | GET | Listado de notas (consulta Notion) |
| `/blog/:slug` | GET | Nota individual (consulta Notion) |
| `/api/blog` | GET | JSON con notas publicadas |
| `/api/blog/:slug` | GET | JSON con una nota completa |
| `/api/subscribe` | POST | Alta en Brevo lista 2 + bienvenida |
| `/api/contact` | POST | Mail de contacto |
| `/api/notify` | POST | Campaña Brevo + push OneSignal para una nota |
| `/api/cron` | GET | Endpoint que llama cron-job.org (con secreto) |

### Servicios externos

| Servicio | Rol | Datos públicos |
|---|---|---|
| Notion | CMS del blog | Base de datos ID `3233fd35-c857-8076-8608-f97f0cbf9873`. Propiedades: Title (title), Slug (text), Fecha (date), Publicar (checkbox), Imagen (url), Excerpt (text, opcional). |
| Notion | Guía de voz y estilo | Página ID `3243fd35c857805ea524c1aedcc9f022`. |
| Brevo | Emails | Lista ID 2 "Your first list" (165 contactos al 20/10/2026). Remitente ID 2 "Blog Paltero" / "Puesto de Palta Blog", contacto@puestodepalta.com. Plan gratuito: 300 mails/día. |
| OneSignal | Push en navegador | App ID `f79c1b7e-b2fc-4f3f-a7eb-fb0ba3dec26e`. |
| Cloudflare KV | Memoria de notas ya notificadas | Namespace `c3392b7e9a07445eac9bb73d9ea24ac7`. Claves `notified:{pageId}`. 12 claves al 23/09/2026. |
| Cloudinary | Imágenes y videos | Cloud `dxlunrd1f`. Carpeta `puesto-de-palta` (logos, galeria, testimonios). Upload preset unsigned `blog-puesto-de-palta` para portadas del blog. |
| cron-job.org | Dispara `/api/cron` cada 5 minutos | URL con `?secret=` en la query. |

### Variables de entorno en Cloudflare Pages (solo nombres)

`NOTION_TOKEN`, `NOTION_DB_ID`, `BREVO_API_KEY`, `ONESIGNAL_APP_ID`,
`ONESIGNAL_API_KEY`, `CRON_SECRET`, `CF_API_TOKEN`, `CF_KV_NAMESPACE`.

### Formularios y captura

- 4 formularios de suscripción por email (hero, sección Suscripción, listado del blog,
  dentro de cada nota) → `/api/subscribe`.
- 1 formulario de contacto (nombre, email, teléfono, mensaje) → `/api/contact`.
- 1 botón de notificaciones push → OneSignal.

### Cómo se publica una nota

1. La nota existe en Notion con Slug, Fecha e Imagen cargados.
2. Se tilda **Publicar**. Aparece en la web en el próximo request.
3. cron-job.org llama a `/api/cron` cada 5 minutos. Por cada nota publicada que no
   esté en el KV: manda push por OneSignal, crea y envía campaña por Brevo a la lista 2,
   y graba `notified:{pageId}` en el KV.
4. Si se destilda Publicar, la nota desaparece. Si se vuelve a tildar, no se notifica
   otra vez (el KV ya la tiene).

### Problemas detectados en el código original (estado al 20/10/2026)

1. ~~Secreto del cron escrito en el código.~~ **Resuelto en la etapa 2:** se lee de
   `CRON_SECRET`. Si la variable falta, `/api/cron` responde 503.
2. ~~`/api/notify` sin protección.~~ **Resuelto:** exige el mismo secreto
   (header `x-cron-secret` o `?secret=`).
3. ~~KV se marca antes de confirmar el envío.~~ **Resuelto:** se marca solo si la
   campaña de Brevo salió. Si falla, reintenta en las corridas siguientes reusando la
   campaña ya creada, hasta 3 veces, y después manda un mail de alerta a
   `ALERT_EMAIL` (por defecto tomascatalani@gmail.com). Para destrabar a mano: borrar
   la clave `pending:<pageId>` del KV.
4. ~~ID de Notion duplicado.~~ **Resuelto:** toda la lógica de Notion está en
   `src/lib/notion.ts`.
5. ~~`og-image.jpg` no existe.~~ **Resuelto:** `src/lib/site.ts` apunta a la foto de
   Cloudinary elegida por Tomás, recortada a 1200x630.
6. ~~No hay publicación por fecha.~~ **Resuelto:** una nota se muestra cuando Publicar
   está tildado Y (no tiene Fecha, o la Fecha ya llegó). Las notas con fecha salen a
   las **9:00 de Argentina** de ese día (constante `PUBLISH_HOUR_ARG` en
   `src/lib/notion.ts`), y el aviso a suscriptores sale en los 5 minutos siguientes.
   Reglas: tilde sin fecha → al instante; tilde con fecha pasada o de hoy (después de
   las 9) → al instante; tilde con fecha futura → ese día a las 9; sin tilde → nunca.
7. Sin límite de intentos ni anti-spam en formularios. Pendiente, baja prioridad.

Además en la etapa 2: `NOTIFY_ENABLED` (si no es `"true"`, el cron solo simula y no
manda ni graba nada; así el proyecto de prueba nunca spamea), `?dry=1` para forzar
simulación, escape de HTML del contenido de Notion, proyecto de Pages renombrado a
`puesto-de-palta-web`, `ecosystem.config.cjs` eliminado, `npm run typecheck`.

---

## 2. Qué hacía Genspark

Genspark cumplía dos roles, ninguno de hosting:

1. **Sandbox de edición y despliegue del código** hacia Cloudflare Pages.
2. **Workflow semanal de generación de contenido**, que termina en un borrador en Notion
   y un mail de aviso. No publica, no manda newsletter, no difunde en redes.

Confirmado por Genspark: **no existe ningún paso de redes sociales.** Si se hace
difusión, es manual.

---

## 3. Configuración literal del workflow de contenido (exportada de Genspark)

### Paso 1. Disparador

- Tipo: semanal. Día: lunes. Hora: 09:00. Zona horaria: America/Buenos_Aires.

### Paso 2. Investigación

- Máximo **4 búsquedas web** por corrida.
- Antigüedad máxima de fuentes: **90 días**. Priorizar últimos 30 días; si no hay
  material original, ampliar a 31-90 días; nunca más de 90.
- **Áreas temáticas, en orden:**
  1. Crecimiento nacional (PRIORIDAD): expansión del cultivo de palta en Argentina,
     nuevas hectáreas, inversiones en aceite de palta y derivados a nivel país, marcas
     argentinas de aceite de palta, exportaciones nacionales, políticas agrícolas
     locales, emprendimientos argentinos con palta.
  2. Ciencia e innovación: bioplásticos del carozo, aceites, compuestos bioactivos,
     estudios clínicos.
  3. Ecología: cultivos que destruyen ecosistemas, metales pesados en Perú, uso del
     agua, monocultivos.
  4. Industria y economía: producción mundial, nuevos mercados, exportaciones, cambios
     en la cadena de valor.
  5. Derivados: productos derivados, beneficios, innovaciones, usos, cultura.
  6. Historia y cultura: palta en culturas precolombinas, nombres y significados,
     gastronomía histórica.
  7. Tendencias globales: consumo per cápita por país, platos nuevos, usos cosméticos,
     palta y mascotas.
  8. Investigación de frontera: nuevos usos industriales, veterinaria, polvo de palta,
     colorantes naturales.
- **Línea editorial pro-palta:** el fruto nunca queda mal parado. Temas crudos sobre la
  cadena, permitidos. Ángulos anti-fruto ("la palta no es sana"), prohibidos.
- **Lista negra de tópicos ya cubiertos** (prioridad absoluta, se descartan aunque haya
  fuentes nuevas):
  - Carozo/semilla de palta como colorante o tinte
  - Aguacates resistentes al frío en Florida / Universidad de Florida / José Chaparro
  - Conservación de palta en el mar / transporte marítimo prolongado
  - China como productor y no solo comprador de palta
  - Lo que la comunidad tira al agua puede salvar el agua
- **Anti-repetición contra Notion** (base `3233fd35-c857-8076-8608-f97f0cbf9873`):
  compara (a) títulos de todas las páginas, publicadas y borradores; (b) URLs de fuentes
  de los últimos 5 artículos; (c) tema central, semántico y no solo literal. Mismo
  tópico = descarte automático.
- **Plan B (solo si no hay nada fresco en 90 días):**
  1. Recetas extrañas con palta: atípicas o contraintuitivas con palta como ingrediente
     central. No guacamole ni tostadas. Postres, fermentados, bebidas, cocina molecular,
     platos de países lejanos. Contarla como historia: origen, quién la inventó, por qué
     funciona. Tono editorial, no recetario.
  2. Datos nutricionales con profundidad: no "la palta tiene vitamina E". Sí contexto
     científico real, comparaciones inesperadas, estudios específicos (composición
     lipídica, fitoesteroles, perfil por variedad Hass vs Fuerte vs Bacon). Citar papers
     con precisión.
- **Resultado:** tema seleccionado con justificación y lista de temas descartados con
  motivo. Estructura de referencia:

```json
{
  "titulo_fuente": "string",
  "url": "string",
  "fecha_publicacion": "YYYY-MM-DD",
  "resumen_hallazgo": "string",
  "tema_seleccionado": { "tema": "string", "justificacion": "string", "es_evergreen": false },
  "temas_descartados": [ { "tema": "string", "motivo": "string" } ]
}
```

### Paso 3. Redacción

- Idioma: español rioplatense.
- **Guía de voz:** se lee desde la página de Notion `3243fd35c857805ea524c1aedcc9f022`.
  Copia de referencia al final de este documento (Anexo A).
- **Estructura obligatoria:** título breve sin clickbait, sin exclamaciones, sin
  listas numeradas. Apertura con imagen concreta, dato extraño, anécdota o pregunta;
  nunca una definición ni "En este artículo vamos a ver". Desarrollo de lo particular a
  lo amplio (dato → contexto → implicancia). Cierre abierto.
- **Tono:** directo, curioso, sobrio. Sin emojis, exclamaciones ni hipérboles. No
  mencionar Puesto de Palta. Sin llamado a la acción ni lenguaje de marketing.
- **Extensión:** 400 a 700 palabras. Nunca más de 900. Alternar oraciones cortas
  (impacto) con largas (análisis).
- **Slug:** título en minúsculas, sin tildes, palabras separadas por guiones.
  Ejemplo: "El carozo que no es basura" → `el-carozo-que-no-es-basura`.
- **Resultado:** `titulo`, `slug`, `contenido_markdown`, `fuentes_usadas`
  (array de `{titulo, url, fecha}`).
- Modelo y parámetros: no especificados en Genspark.

### Paso 4. Imagen de portada y Cloudinary

- Generar con IA. Prompt **en inglés**, adaptado al tema del artículo. Formato
  horizontal 16:9, aproximadamente 1792x1024.
- **Paleta** (basada en el isologotipo): verde Puesto de Palta `#3D8B27` (principal),
  negro profundo `#0a0a0a`, blanco puro `#FFFFFF`, madera/roble `#8B6914`, crema
  `#faf8f4`.
- **Estilo:** editorial, artesanal, sobrio. Fotografía de producto o natural. Sin
  oversaturación. Composición limpia con espacio negativo. Que evoque el tema de forma
  visual, no literal. Sin texto superpuesto. Sin logos ni marcas.
- Prompts orientativos:
  - "Close-up of an avocado pit on dark wood, dramatic side lighting, editorial style, deep blacks and earthy greens"
  - "Avocado tree roots seen from below, looking upward, chiaroscuro, artisanal photography feel"
  - "Avocado cross-section macro shot on slate background, minimal composition, rich textures"
- **Subida a Cloudinary:** POST a `https://api.cloudinary.com/v1_1/dxlunrd1f/image/upload`
  con `file` (imagen), `upload_preset=blog-puesto-de-palta` (unsigned, sin clave) y
  `public_id=<slug>`. Carpeta: la que defina el preset. Sin transformaciones extra. Se
  guarda la `secure_url`.
- En Genspark la imagen la generaba su herramienta nativa. Fuera de Genspark hace falta
  un proveedor externo (ver sección 5).

### Paso 5. Borrador en Notion

- Base: `3233fd35-c857-8076-8608-f97f0cbf9873`.
- Propiedades: `Title` (title) = título; `Slug` (text) = slug; `Fecha` (date) = fecha
  de ejecución YYYY-MM-DD; `Publicar` (checkbox) = false; `Imagen` (url) = secure_url
  de Cloudinary.
- Cuerpo: cada párrafo como bloque `paragraph`. Fuentes al final, también como
  párrafos. Sin headings ni listas. Prohibido escribir en el cuerpo slug, fecha, URL
  de imagen o estado de publicación.

### Paso 6. Aviso por Brevo

- Endpoint transaccional `POST https://api.brevo.com/v3/smtp/email`.
- Remitente: "Puesto de Palta Blog" <contacto@puestodepalta.com>.
- Destinatario: tomascatalani@gmail.com.
- Asunto: `Nuevo borrador listo para revisar: [TÍTULO]`.
- Cuerpo:

```
Hay un nuevo borrador en Notion.

Título: [TÍTULO]
Slug: [SLUG]
Fecha: [FECHA]
Imagen: [URL CLOUDINARY]

Revisalo, editá si hace falta, y activá Publicar cuando estés listo.

Notión: https://www.notion.so
```

  Mejora prevista: el link apunta a la página exacta del borrador.

### Variables que usaba el workflow (solo nombres)

`var_brevo_api_key`, `var_cloudinary_cloud_name`, `var_cloudinary_upload_preset`,
`var_notion_blog_db_id`, `var_notion_style_guide_id`, token OAuth de Notion (nativo).

---

## 4. Arquitectura nueva

- **Web:** Cloudflare Pages, proyecto `puesto-de-palta-web`, conectado a GitHub.
  Cada push a `main` despliega el sitio real; cada push a otra rama genera una URL de
  vista previa `<rama>.puesto-de-palta-web.pages.dev`. (Hecho el 20/10/2026.)
- **Contenido:** un comando dentro del repo que Claude Code ejecuta y que reproduce los
  pasos 2 a 6. Se puede correr a mano ("generá la nota de la semana") o programado como
  Rutina de Claude Code en la web (lunes 9:00). Corre con la suscripción Max, sin API de
  Anthropic.
- **Imagen:** único paso que necesita proveedor externo. Recomendado: Google Gemini
  (modelo de imagen), con capa gratuita y ~USD 0,04 por imagen. Alternativas: Replicate
  (Flux) u OpenAI.
- **Avisos a suscriptores:** siguen igual (cron-job.org → `/api/cron`), con las
  correcciones de la sección 1. Opción futura: cron nativo de Cloudflare.
- **Difusión en redes:** no existía. Queda manual; Claude puede dejar el texto listo.

### Costos aproximados

| Servicio | Costo |
|---|---|
| Cloudflare Pages + KV | Gratis |
| GitHub | Gratis |
| Notion | Gratis |
| Cloudinary | Gratis (plan actual) |
| Brevo | Gratis hasta 300 mails/día (165 contactos hoy) |
| OneSignal | Gratis |
| cron-job.org | Gratis |
| Generación de imágenes | USD 0,5 a 3 por mes |
| Anthropic API | No se usa |

### Claves y dónde van

| Variable | Cloudflare Pages | Entorno Claude Code |
|---|---|---|
| `NOTION_TOKEN` | Sí | Sí |
| `NOTION_DB_ID` | Sí | Sí |
| `NOTION_STYLE_GUIDE_ID` | No | Sí |
| `BREVO_API_KEY` | Sí | Sí |
| `ONESIGNAL_APP_ID` | Sí | No |
| `ONESIGNAL_API_KEY` | Sí | No |
| `CRON_SECRET` | Sí | No |
| `NOTIFY_ENABLED` (`true` SOLO en producción) | Sí | No |
| `ALERT_EMAIL` (opcional) | Sí | No |
| `CLOUDINARY_CLOUD_NAME` | No | Sí |
| `CLOUDINARY_UPLOAD_PRESET` | No | Sí |
| `GEMINI_API_KEY` (opcional, requiere facturación) | No | Sí |
| `CF_AI_TOKEN` (token con plantilla Workers AI) | No | Sí |

Dominios que el entorno de Claude Code debe poder alcanzar para correr el comando de
contenido: `api.notion.com`, `api.cloudinary.com`, `res.cloudinary.com`,
`api.brevo.com`, `generativelanguage.googleapis.com` (o el proveedor elegido) y la
búsqueda web.

---

## 5. Plan de migración por etapas

1. **Inventario y accesos.** Confirmar propiedad de Cloudflare, cron-job.org,
   Cloudinary, Brevo, OneSignal y DNS. Rotar claves. Compartir la integración de Notion
   con la base del blog y con la página de la guía de voz.
2. **Repo como fuente de verdad.** Documentación en el repo. Corregir: secreto del cron
   desde variable, proteger `/api/notify`, KV solo tras envío exitoso, publicación por
   fecha, borrar restos de Genspark, agregar `og-image.jpg`. Crear proyecto Pages de
   prueba conectado a GitHub, con URL `*.pages.dev`, mismas variables y KV separado.
   Cron apagado en el proyecto de prueba.
3. **Pruebas en la URL de prueba.** Blog, formularios, suscripción, contacto, push.
4. **Comando de contenido.** Reproducir pasos 2 a 6. Primera corrida a mano con un
   borrador de prueba (Publicar en falso).
5. **Automatizar.** Rutina semanal. Actualizar cron-job.org con el secreto nuevo.
6. **Cambio final.** Conectar el proyecto Pages de producción a GitHub (o mover el
   dominio personalizado al proyecto nuevo desde el panel). Sin DNS. Cancelar Genspark.

---

## 8. Guía: crear el proyecto de Cloudflare Pages conectado a GitHub

Se hace una sola vez, después de que el PR esté mergeado en `main`. El sitio actual
(proyecto `puesto-de-palta`) no se toca hasta la etapa final.

1. Entrá a https://dash.cloudflare.com → menú izquierdo **Workers & Pages** →
   botón **Create** → pestaña **Pages** → **Import an existing Git repository**
   (o "Connect to Git").
2. Elegí **GitHub**. Si te pide autorizar, aceptá e instalá la app de Cloudflare
   Pages dándole acceso al repo **tomascatalani/Distribuidora** (puede ser solo a ese
   repo). Volvés a Cloudflare y seleccionás el repo → **Begin setup**.
3. Completá:
   - **Project name:** `puesto-de-palta-web` (exactamente así; tiene que coincidir
     con `wrangler.jsonc`).
   - **Production branch:** `main`.
   - **Framework preset:** None.
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Abrí **Environment variables (advanced)** y agregá, para **Production** y también
   para **Preview** (hay un selector), estas seis como tipo Secret / encrypted:
   `NOTION_TOKEN`, `NOTION_DB_ID`, `BREVO_API_KEY`, `ONESIGNAL_APP_ID`,
   `ONESIGNAL_API_KEY`, `CRON_SECRET` (el que empieza con `4K0_`).
   **NO agregar `NOTIFY_ENABLED`** todavía: así el proyecto nuevo nunca manda avisos
   reales. Se agrega recién en la etapa final.
   Si el asistente no deja cargar variables antes del primer deploy, no importa: se
   cargan después en Settings → Variables and secrets y se vuelve a desplegar con
   **Retry deployment**.
5. **Save and Deploy.** Esperá 1 o 2 minutos. Tiene que terminar en verde y mostrar la
   URL `https://puesto-de-palta-web.pages.dev`.
6. El binding del KV `NOTIFIED_ARTICLES` lo toma solo de `wrangler.jsonc`. Verificá en
   Settings → Bindings que aparezca. Si no, agregalo a mano: KV namespace, nombre
   `NOTIFIED_ARTICLES`, namespace `NOTIFIED_ARTICLES` (el existente).
7. Avisale a Claude la URL. Claude corre las pruebas de la etapa 3 contra esa URL.

A partir de ahí, cada push a `main` despliega solo. Cada push a otra rama genera una
URL de vista previa (`<rama>.puesto-de-palta-web.pages.dev`) con las variables de
Preview.

### Etapa final (cuando la etapa 3 esté verde)

1. En el proyecto nuevo: Settings → Variables and secrets → agregar
   `NOTIFY_ENABLED` = `true` en **Production** → Retry deployment.
2. En el proyecto nuevo: **Custom domains** → **Set up a custom domain** →
   `puestodepalta.com`. Cloudflare avisa que el dominio está en otro proyecto; hay que
   sacarlo primero: proyecto viejo `puesto-de-palta` → Custom domains → `...` →
   Remove. Después agregarlo en el nuevo. Repetir con `www.puestodepalta.com` si
   Cloudflare no lo agrega solo. El corte dura segundos.
3. En cron-job.org: editar el job y cambiar la URL a
   `https://puestodepalta.com/api/cron?secret=<CRON_SECRET nuevo>`. Guardar. Ver en
   el historial que la siguiente corrida responda 200 con `"mode":"real"`.
4. Probar: `https://puestodepalta.com/api/cron?secret=<CRON_SECRET>&dry=1` tiene que
   listar las 15 notas como "ya notificada".
5. Cancelar Genspark. Desconectar la conexión "Genspark" de Notion. Opcional: borrar
   el proyecto viejo `puesto-de-palta` después de unos días.

---

## 9. Etapa 4: el comando de contenido (`/nota-semanal`)

Reemplaza el workflow de Genspark (sección 3). Vive en el repo:

| Archivo | Qué hace |
|---|---|
| `.claude/skills/nota-semanal/SKILL.md` | El comando. Claude lo sigue paso a paso: contexto → investigación (hasta 4 búsquedas web) → redacción → portada → borrador en Notion → mail → informe. Tiene la configuración editorial literal (áreas, lista negra, plan B, reglas de voz). |
| `scripts/contenido/lib.mjs` | Utilidades: variables de entorno (o `.dev.vars`), cliente de Notion, slug, fecha argentina. |
| `scripts/contenido/1-contexto.mjs` | Lee de Notion la guía de voz, todos los títulos y las URLs de fuentes de los últimos 5 artículos → `.contenido/contexto.json`. |
| `scripts/contenido/3-imagen.mjs` | Genera la portada con Cloudflare Workers AI (`@cf/leonardo/phoenix-1.0`, 1792x1024, prompt fotográfico + negative prompt) y la sube a Cloudinary con el preset unsigned, `public_id` = slug. Imprime la URL. |
| `scripts/contenido/4-notion-borrador.mjs` | Crea la página en Notion: Title, Slug, Fecha, Publicar en falso, Imagen; cuerpo en párrafos (negrita y cursiva soportadas) y fuentes al final. Avisa si el largo sale de 400-700. |
| `scripts/contenido/5-avisar.mjs` | Mail transaccional por Brevo a `ALERT_EMAIL` (tomascatalani@gmail.com) con título, slug, fecha, imagen y link directo a la página de Notion. |

La investigación (búsqueda web) y la redacción las hace Claude en la sesión, no un
script: así no hace falta API de Anthropic.

**Cómo se usa.** En una sesión de Claude Code sobre este repo: `/nota-semanal`, o
"generá la nota de la semana", o "escribí una nota sobre X" (modo manual). Los
scripts se corren desde la raíz con `NODE_USE_ENV_PROXY=1` (necesario en el entorno
web de Claude Code). Archivos intermedios en `.contenido/` (ignorado por git).

**Variables que necesita** (entorno de Claude Code): `NOTION_TOKEN`, `NOTION_DB_ID`,
`NOTION_STYLE_GUIDE_ID`, `BREVO_API_KEY`, `CF_AI_TOKEN`, `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_UPLOAD_PRESET`, opcional `ALERT_EMAIL` e `IMAGE_MODEL`.

**Límites conocidos.** Workers AI gratis: 10.000 neuronas/día ≈ 4 portadas. Brevo:
300 mails/día. Notion: 100 bloques por llamada (el script pagina).

---

## Anexo A. Guía de voz y estilo (copia de referencia; la fuente es la página de Notion)

### Identidad de la voz

El autor es Tomás Catalani Massouh. Argentino, rioplatense, 28 años. Su escritura es
cruda, honesta y profunda. No teme a la oscuridad ni a la contradicción. No busca
gustar. Busca resonar. La voz no es neutral. Tiene temperatura, tiene peso, tiene
historia detrás. Nunca suena a marketing. Nunca suena a nota de prensa. Nunca suena a
Wikipedia.

### Tono y postura

- Directo y sin adornos innecesarios.
- Curioso, no experto omnisciente. Investiga y comparte lo que le asombra.
- Sobrio. No exclama. No usa emojis en el cuerpo del texto.
- Nunca condescendiente. Habla de igual a igual.
- Deja espacio para que el lector piense. No cierra todo.
- No tiene llamados a la acción. No vende. Informa y provoca pensamiento.
- Cuando algo es raro, interesante o paradójico, lo dice así: "Esto es raro." "Acá hay algo."

### Estructura de cada artículo

1. Apertura concreta: una imagen, una anécdota pequeña, un dato extraño, una pregunta
   sin respuesta fácil. Nunca una definición. Nunca "En este artículo vamos a ver...".
2. Desarrollo que escala: de lo concreto hacia lo más amplio. Un hallazgo → su contexto
   histórico → su implicancia actual → lo que dice de nosotros.
3. Cierre abierto: no resuelve todo. Deja una idea flotando. A veces una pregunta
   retórica. A veces una imagen final que sintetiza sin explicar.
4. Sin subtítulos rígidos cuando el texto fluye. Puede usarlos si el artículo es más
   técnico o largo.
5. Extensión: entre 400 y 700 palabras. Nunca más de 900. Sensación de "2 carillas".

### Vocabulario y léxico

Usar naturalmente: palabras simples y directas; términos técnicos solo cuando agregan
exactitud real; argot rioplatense cuando surge solo, no forzado ("laburo", "piba",
"quilombo", "de yapa"); palabras con densidad simbólica cuando el tema lo pide
("ritual", "umbral", "presencia", "tiempo", "cuidado"). Evitar lenguaje neutro que no
dice nada.

### Ritmo de las oraciones

Alternar frases cortas que golpean con oraciones largas que se despliegan. Ejemplo:
"El carozo de palta pesa nada. Pero dentro hay un polímero que puede reemplazar al
plástico de petróleo. Lo estamos tirando a la basura desde hace décadas." Usar puntos
seguidos como herramienta rítmica. Las oraciones largas cargan el análisis. Las cortas
cargan la emoción o el impacto.

### Estructura narrativa (movimiento central)

Lo pequeño y concreto primero (un carozo, una planta, un número, un año) → lo más
amplio después (la cultura, la industria, el planeta, la historia) → lo que eso dice
sobre nosotros al final (implícito, nunca sermoneado).

### Lo que este blog no es

No es recetario. No es nota de prensa de empresa. No es artículo de salud genérico. No
es campaña de marketing de Puesto de Palta. No menciona a Puesto de Palta dentro del
artículo.

### Temática

Ciencia, industria, cultura, ecología, innovación, sociedad, siempre dentro del
universo de la palta. El artículo ideal toma UN ángulo específico y lo profundiza.

### Ejemplos de título

Bien: "El carozo que no es basura", "Por qué Perú tiene un problema con sus paltas",
"Antes de que la llamen superfood, ya era sagrada", "Lo que le pasa a un aguacate
cuando lo toca una mano que sabe", "El aceite que no te contaron".

Mal: "5 beneficios increíbles de la palta para tu salud", "Todo lo que necesitás saber
sobre el aguacate", "¡La palta es tendencia mundial!".

### Frases representativas del tono

- "Este espacio nace de una búsqueda que no es liviana ni decorativa."
- "No como consigna superficial, sino como acto radical."
- "De ese barro sale la luz que perdura, no luz de ilusión barata."
- "La palabra solo como letra muerta, cerrada y literal. El poder está en abrirla."
- "No era deseo cualquiera. Era deseo de límite. De tocar el borde."
- "Todo se entrelazaba en un alma que crecía al borde del desborde."

### Instrucción final

Antes de escribir, releer esta guía completa. El artículo debe poder confundirse con
algo que Tomás escribió un martes a las 11 de la noche, con mate, después de leer algo
que le voló la cabeza. No debe sonar a IA, ni a resumen, ni a nota escolar. Debe sonar
a una persona que encontró algo interesante y lo quiere compartir sin venderle nada a
nadie.

---

## 6. Estado actual y próximos pasos (actualizar en cada sesión)

### Hecho

- [x] Relevamiento completo del repo y del workflow de Genspark (sesión del 23/09/2026).
- [x] Este documento guardado en el repo (20/10/2026).
- [x] `CLAUDE.md` en la raíz para que toda sesión nueva lea este documento primero.
- [x] Red del entorno de Claude Code en **Full** (20/10/2026).
- [x] Claves verificadas en vivo el 20/10/2026: Notion, OneSignal y Cloudflare responden
  bien. Brevo responde pero bloquea por IP (ver checklist, punto F).
- [x] La integración "Puesto de Palta BLOG" ya tiene acceso a la guía de voz (verificado).
- [x] Brevo: rango de IP autorizado, 12/12 llamadas OK (20/10/2026).
- [x] Confirmaciones de DNS, custom domain, variables de Pages y cron-job.org (20/10/2026).
- [x] Imágenes: Cloudflare Workers AI con Phoenix 1.0, probado y subido a Cloudinary (20/10/2026).

### Datos verificados en vivo (20/10/2026)

- Base del blog en Notion: **26 páginas, 15 publicadas, 11 borradores**. La web muestra
  las mismas 15. Todas las portadas están en Cloudinary.
- Propiedades reales de la base: `Title` (title), `Slug` (rich_text), `Fecha` (date),
  `Publicar` (checkbox), `Imagen` (url), `Excerpt` (rich_text), y además
  **`Publicar PERSEA`** (checkbox) y **`Notificado PERSEA`** (checkbox). Estas dos
  últimas no las usa el código del sitio. Tomás pidió ignorarlas (ver punto G).
- Hay 6 borradores con `Fecha` futura (noviembre y diciembre de 2026) y 4 sin fecha.
  Parece que Tomás deja notas listas y las publica a mano cuando llega la fecha. Esto
  confirma el valor de la publicación automática por fecha (etapa 2).
- Varios slugs tienen tildes (`el-árbol-...`, `la-hipocresía-...`, `el-número-...`).
  Funcionan, pero la regla dice sin tildes. Una nota publicada ("Cuando hay demasiada
  palta") no tiene slug y usa el ID de página como URL. Corregir en Notion cuando se pueda.
- OneSignal: app "Puesto de Palta", **1 solo suscriptor push**. El canal que importa es
  el email.
- Cloudflare: cuenta `69cab80f6399b619326813da2ca872ef` ("Tomascatalani@gmail.com's
  Account"). El sitio responde con `server: cloudflare`.
- Brevo (verificado 20/10/2026 tras autorizar el rango `160.79.106.0/24`): plan
  **gratuito, 300 mails/día**. Lista 2 se llama "Your first list" y tiene **165
  contactos**. Remitentes activos: ID 1 "Puesto de Palta" e ID 2 "Puesto de Palta -
  Blog Paltero", ambos contacto@puestodepalta.com.

- [x] **Etapa 2 (código) hecha el 20/10/2026** en la rama
  `claude/intelligent-maxwell-99xw57`, commit `94a4d0d`. Probada en Node contra el
  Notion real: 15 notas visibles, slugs con tilde y nota sin slug OK, 404 OK, cron
  401/503/simulación OK, notify protegido. Nota: `wrangler pages dev` no funciona
  dentro del entorno de Claude Code (workerd no usa el proxy de red); probar con
  `node` importando `dist/_worker.js` (ver scratchpad de la sesión) o en Cloudflare.

- [x] PR #1 mergeado en `main` (20/10/2026, lo mergeó Claude con permiso de Tomás).
- [x] Proyecto **`puesto-de-palta-web`** creado en Cloudflare Pages conectado a GitHub
  (rama `main`, build `npm run build`, salida `dist`). URL:
  https://puesto-de-palta-web.pages.dev. Las variables habían quedado solo en
  Preview; Claude las cargó en Production por API con `CF_API_TOKEN` (que sí tiene
  permiso de Pages) y disparó un redeploy. KV `NOTIFIED_ARTICLES` vinculado en
  Production desde `wrangler.jsonc`.
- [x] **Etapa 3 (pruebas en la URL nueva) verde el 20/10/2026:** home, blog, favicons
  y worker de OneSignal 200; `/api/blog` devuelve las mismas 15 notas que el sitio
  actual; notas con tilde, nota sin slug y 404 OK; cron 401 sin secreto y con el
  secreto viejo; cron en simulación ve las 15 notas como "ya notificadas" (el KV es
  compartido, así que el corte no reenvía nada); `/api/notify` 401; formularios
  validan (400) sin enviar.
- Decisión de hora: **9:00 ahora; en diciembre de 2026 pasar a 19:00** (cambiar
  `PUBLISH_HOUR_ARG` en `src/lib/notion.ts`).

- [x] Tomás probó en la URL de prueba: bienvenida de Brevo y mail de contacto llegaron.
  El botón de push quedó en "Activando" en pages.dev, esperable: OneSignal solo acepta
  el dominio registrado (puestodepalta.com).
- [x] **ETAPA FINAL HECHA el 20/10/2026. puestodepalta.com ya corre en el proyecto
  nuevo `puesto-de-palta-web`, desplegado desde GitHub.**
  - `NOTIFY_ENABLED=true` cargado en Production **como Secret** (importante: las
    variables de texto plano del panel se borran en cada deploy porque
    `wrangler.jsonc` manda; las Secret se conservan).
  - Dominios `puestodepalta.com` y `www` movidos al proyecto nuevo (Active). Cloudflare
    actualizó solo los CNAME a `puesto-de-palta-web.pages.dev`. El proyecto viejo
    `puesto-de-palta` quedó sin dominios; se puede borrar después de unos días.
  - Cron en el dominio real: secreto viejo → 401; secreto nuevo → modo real, 15 notas
    ya notificadas, 0 enviadas, 0 fallidas.
  - Tomás cambió la URL del job en cron-job.org al secreto nuevo.
- Permiso de Tomás (20/10/2026): Claude puede subir cambios directo a `main`. Los
  cambios grandes se consultan antes. Cada push a `main` despliega el sitio real.

- [x] Push probado por Tomás en puestodepalta.com: funciona. cron-job.org con la URL
  nueva: 200 OK cada 5 minutos, `"mode":"real"`, todas "ya notificada".
- [x] **Etapa 4 preparada (20/10/2026):** scripts en `scripts/contenido/` y comando
  `/nota-semanal` en `.claude/skills/nota-semanal/SKILL.md` (ver sección 9). Probados
  contra cuentas reales: contexto de Notion (guía de voz + 26 títulos + fuentes),
  creación de borrador en Notion (archivado después), mail de aviso. La imagen se
  prueba cuando se libera la cuota diaria de Workers AI.

- [x] **Genspark cancelado el 20/10/2026** (la suscripción vence el 22/10/2026) y la
  conexión "Genspark" desconectada de Notion. Desde ese día no queda nada en Genspark.
- [x] Prueba de edición por chat (20/10/2026): rama `prueba-edicion` → vista previa
  `prueba-edicion.puesto-de-palta-web.pages.dev` → `main` → puestodepalta.com →
  revert. Un minuto por paso. (La rama remota no se pudo borrar desde la sesión: el
  acceso de Claude no permite borrar ramas; se borra a mano en GitHub si molesta.)
- [x] Primera corrida real de `/nota-semanal` (20/10/2026, en la misma sesión):
  investigación (4 búsquedas) y redacción OK. Nota "Trece pesos y un certificado"
  (619 palabras, con Excerpt). Portada pendiente por cuota de Workers AI; Tomás
  aprobó el texto.
- **Cuota de Workers AI, confirmado el 21/10/2026:** el bloqueo NO se levanta a las
  00:00 UTC aunque la documentación lo diga. Se agotó el 20/10 a las ~22:40 UTC
  (11.344 neuronas: Phoenix ≈ 2.700 por imagen, Lucid Origin ≈ 2.850, SDXL y Flux
  casi nada) y seguía bloqueado a las 00:01, 02:00 y 17:24 UTC del 21/10, incluso
  para modelos de texto. Volvió a funcionar a las 22:51 UTC del 21/10: **es una
  ventana móvil de 24 horas desde que se agota**, y mientras dura bloquea TODA la IA
  de la cuenta. Regla práctica: una portada por corrida, nunca más de 3 imágenes
  grandes en 24 h, y cero pruebas el día de la rutina. Si hace falta más margen,
  Workers Paid (USD 5/mes, USD 0,011 por 1.000 neuronas extra) saca el límite. Las
  estadísticas se consultan con GraphQL `aiInferenceAdaptiveGroups` usando
  `CF_API_TOKEN` (el de Workers AI no tiene permiso de analytics).

- [x] Logo e Instagram (26/10/2026): el inicio ya tenía el isologotipo (menú y pie) y
  links a instagram.com/puestodepalta (Contacto y pie). Las páginas del blog solo
  tenían el nombre en texto; se agregó el isologotipo al menú y al pie, y el link a
  @puestodepalta en el pie (rama `claude/project-thread-vq0bxi`). En el celular el
  menú del blog muestra solo el logo para que no se amontone. De paso se corrigió
  que los links largos de las fuentes desbordaban la nota en el celular.
- Ojo (26/10/2026): el entorno **Preview** de `puesto-de-palta-web` no tiene ninguna
  variable cargada, así que en las vistas previas de ramas el blog no trae notas
  (`/api/blog` da "Notion DB error: 401" y cada nota da 404). Para arreglarlo, cargar
  en Settings → Variables and secrets → Preview solo `NOTION_TOKEN` y `NOTION_DB_ID`
  (nunca `NOTIFY_ENABLED`, Brevo ni OneSignal) y volver a desplegar la rama.

- [x] Logo e Instagram en el blog publicados el 29/10/2026 (PR #2, OK de Tomás).
- [x] Instagram y Facebook en más lugares (publicado el 29/10/2026, PR #3, OK de Tomás).
  Facebook: https://www.facebook.com/profile.php?id=61590740365285 (página "Puesto de
  Palta"). Los links viven en `src/lib/site.ts` (`INSTAGRAM_URL`, `FACEBOOK_URL`,
  `socialIcons()`). Dónde aparecen: inicio → menú (solo en pantallas de 1440 px o más
  y en el menú del celular), hero ("Seguinos"), botones al final de la Galería,
  Contacto y pie; blog → menú, pie, y al final de cada nota debajo del newsletter. El
  botón "Ver más en Instagram" de Testimonios sigue apuntando a la historia destacada.
  También se agregaron datos estructurados (`Organization` con `sameAs`) para que
  Google asocie el sitio con las dos redes, y en el celular el hero crece en vez de
  esconder el texto de arriba debajo del menú.
- Observación (29/10/2026): el menú del inicio queda apretado entre 769 y ~1320 px de
  ancho (pasaba antes de estos cambios): "Puesto de Palta" y "Quiénes somos" se
  parten en dos líneas. Arreglo posible: usar la hamburguesa hasta ~1280 px o achicar
  espacios.

- [x] **Ciclo completo verificado (1/11/2026):** Tomás publicó "Supply sin fin"
  (la nota "Cincuenta y dos semanas" renombrada). Apareció en la web y la campaña de
  Brevo salió a las 18:10 ART (KV: `notifiedAt` 21:10 UTC, campaña 11, push OK).
  Primera publicación 100% fuera de Genspark.
- **INCIDENTE 2/11/2026: sitio en 404.** Entre las 02:00 y las 12:00 UTC un bot hizo
  ~120.000 pedidos (normal: ~1.500/día; casi sin subpedidos a Notion, o sea rutas
  inexistentes o la home). Se superó el límite gratuito de **100.000 pedidos/día de
  Workers** y Cloudflare dejó de ejecutar el código: todo lo dinámico devuelve 404
  vacío y solo se sirven los archivos estáticos (favicon, OneSignalSDKWorker.js). Le
  pasa a los dos proyectos Pages de la cuenta porque el límite es por cuenta. Se
  reinicia a las 00:00 UTC. Diagnóstico: GraphQL `pagesFunctionsInvocationsAdaptiveGroups`
  por `datetimeHour`. El token `CF_API_TOKEN` no tiene analytics de zona, así que no se
  pudo ver IP ni rutas del bot. Prevención propuesta: Bot Fight Mode + regla de rate
  limiting en la zona (gratis) y/o Workers Paid (USD 5/mes, 10 millones de pedidos,
  también saca el límite de Workers AI).
  Por qué quedó en blanco y no solo "sin notas": el proyecto tiene `fail_open: true`
  y no había ningún `index.html`, así que al cortarse el Worker no había nada para `/`.
  **Arreglo en el código** (rama `claude/project-thread-wxu1he`): el build genera
  `index.html`, `blog.html` y `404.html` como archivos fijos (ver `vite.config.ts`) y
  `_routes.json` manda al Worker solo `/api/*` y `/blog/:slug`. Lo que prueba un bot
  (direcciones inventadas) cae en `404.html` sin gastar pedidos, y si igual se agota
  el límite, el inicio y el listado se siguen viendo; lo único que espera al reinicio
  es el contenido de las notas, la lista de notas y los formularios.

- 3/11/2026 00:07 UTC: el sitio volvió solo al reiniciarse el contador (home, blog y
  API en 200). cron-job.org había desactivado el job por 26 fallos seguidos (404):
  hay que reactivarlo a mano. En los primeros minutos del nuevo día ya entraron ~100
  pedidos en 7 minutos (normal: ~15 por hora), señal de que el bot sigue. Protección de
  zona y/o Workers Paid siguen pendientes de decisión de Tomás.
  Verificado 00:12 UTC por minuto: esos ~100 fueron un solo pico (80 pedidos en el
  minuto 00:02, probablemente lo acumulado mientras el Worker estuvo apagado) y después
  1 a 3 pedidos cada varios minutos. Las 16 notas, `/blog/cincuenta-y-dos-semanas` y la
  404 andan. No hubo llamadas del cron a las 00:05 ni 00:10, lo que confirma que el job
  de cron-job.org está desactivado. Con el arreglo del PR #4, lo que el bot pide a
  direcciones inventadas ya no pasa por el Worker, así que no se ve en estas métricas.

- 5/11/2026: se abrió el trabajo de **redes sociales** (Instagram, Facebook, WhatsApp).
  Todo lo de redes vive en `docs/REDES.md`, no en este documento. El 7/11 se sumó un
  script de Apps Script para la planilla del calendario (`scripts/redes/apps-script/`):
  no toca la web.

- **10/11/2026: nota publicada sin aviso.** Tomás tildó Publicar en "La fruta que
  también clasificó al mundial" (Fecha 9/11) el 9/11 a las 18:35 ART. La nota
  apareció en la web, pero no salió ni la campaña de Brevo ni el push, y no está en el
  KV. Causa: **el job de cron-job.org sigue desactivado desde el 3/11** (se apagó solo
  por los 26 fallos del incidente del 2/11 y nadie lo volvió a prender). Confirmado con
  GraphQL: hay horas con 1 o 2 pedidos al Worker en total, imposible si el cron llamara
  cada 5 minutos. Es la única nota publicada sin aviso, así que al prender el job sale
  solo esa. El slug tenía tildes y decía "calificó"; a pedido de Tomás Claude lo
  cambió en Notion a `la-fruta-que-tambien-clasifico-al-mundial` antes del aviso (el
  link viejo ahora da 404). **Resuelto el 10/11/2026:** Tomás prendió el job y en la
  corrida de las 01:40 UTC (22:40 ART del 9/11) salió la campaña 12 de Brevo, push OK
  y KV `notified` con el slug nuevo. Sugerido: activar en cron-job.org el aviso por mail cuando un job se
  desactiva por fallos.

- **21/11/2026: auditoría completa de la web** (UX, celular, velocidad, SEO, blog,
  conversión). Informe para Tomás en Claude Docs: https://claude.ai/artifact/HZmjMEa16L19wQQVEHmHMi.
  No se cambió nada. Hallazgos principales, para quien los arregle:
  - Conversión: el botón principal del hero es "Leer el blog" y el del menú "Suscribite";
    no hay CTA de pedido. WhatsApp solo en botón flotante (solo en el inicio, no en el
    blog ni en las notas), cuarto link de Contacto y pie. `wa.me` sin mensaje armado.
  - Peso: las portadas del blog se usan sin transformación de Cloudinary (PNG de
    1792x1024, 1,2 a 2,5 MB cada una, 27 MB las 18). El inicio muestra las 18 notas
    (9.600 px de 18.300 en el celular). Video del hero: vertical 1072x1920, 14 s, con
    audio, 5,7 MB. Logo del inicio sin transformación (213 KB; `LOGO_URL` pesa 3 KB).
  - Errores visibles: en `home.ts` el bloque `@media (max-width: 768px) { .hero {...} }`
    está antes de la regla base `.hero { height: 100vh }` y queda pisado (el arreglo del
    29/10 nunca aplicó: el eyebrow queda debajo del menú). Menú roto entre 769 y ~1.320 px.
    `formatDate` del inicio usa `new Date(dateStr)` sin `T12:00:00` y muestra un día antes.
    "Volver al blog" de las notas apunta a `/#blog`.
  - SEO: sin sitemap.xml ni canonical; la lista de notas se arma solo con JavaScript;
    título y H1 del inicio sin "paltas"/"Buenos Aires"; sin datos estructurados de
    artículo, negocio local ni FAQ; excerpts de 47 a 73 caracteres; `og:image` de las
    notas es el PNG original (WhatsApp puede no mostrarlo); fuentes como texto sin link.
  - Formularios sin anti-bots (Turnstile); el alta manda bienvenida por Brevo y comparte
    los 300 mails/día con las campañas. El mail de contacto no escapa el HTML.
  - Notion: la nota del 19/11 quedó en borrador sin slug; las del 29/11 y 27/12 tienen
    tildes en el slug. (Más tarde ese día Tomás la publicó; sigue sin slug.)

- **21/11/2026: arreglos de la auditoría** en la rama `claude/project-thread-03p1qu`
  (vista previa: https://claude-project-thread-03p1qu.puesto-de-palta-web.pages.dev).
  **Publicado el 21/11/2026** con OK de Tomás (PR #5, merge `78b2a2e`); verificado en
  puestodepalta.com: páginas, 19 notas, redirecciones 301, sitemap, caché y anti-bots. Qué cambia:
  - Pedidos: "Pedí por WhatsApp" es el botón principal del hero y del menú. Sección
    nueva `#como-trabajamos` (3 pasos, datos, 2 botones negocio/casa) con preguntas
    frecuentes `#preguntas` (respuestas armadas solo con datos de la web y de
    `docs/REDES.md`; Tomás puede corregirlas en la constante `FAQ` de `home.ts`).
    WhatsApp primero en Contacto, formulario con campo Negocio. Botón flotante de
    WhatsApp también en el blog y en las notas, y recuadro "Hacé tu pedido" al final de
    cada nota. Todos los links abren WhatsApp con un mensaje que dice "Vengo de la web"
    (así Tomás sabe de dónde viene cada pedido). Todo en `src/lib/site.ts`
    (`WHATSAPP_NUMBER`, `WA_MSG`, `waLink`, `whatsappFloat`).
  - Velocidad: portadas por Cloudinary con `cld()` (`IMG_CARD`, `IMG_HERO`,
    `IMG_SHARE`); el inicio muestra 3 notas; video del hero en dos versiones livianas
    (`HERO_VIDEO_DESKTOP` recorte horizontal, `HERO_VIDEO_MOBILE`) sin audio; fuentes
    sin bloquear (`FONTS_HEAD`). Lighthouse celular, antes → vista previa: inicio
    87 → 100 (8 MB → 3,6 MB), blog 70 → 87 (12 MB → 0,5 MB), nota 69 → 85 (1,5 MB →
    0,3 MB). El SEO da 69 en la vista previa solo porque pages.dev agrega `noindex`.
  - SEO: `/sitemap.xml` (lo arma el Worker con las notas publicadas), `public/robots.txt`,
    canonical, títulos y descripciones nuevos, JSON-LD (Organization con teléfono y
    contactPoint, FAQPage, BlogPosting), `og:image` 1200x630 en JPG, links de fuentes
    clicables (`linkify` en `notion.ts`), bloque "Más notas" al final de cada nota.
  - **Direcciones de notas limpias:** `slugify()` quita tildes y mayúsculas al slug de
    Notion (o al título si no tiene). La dirección vieja (con tildes, o el ID de página)
    redirige con 301 a la limpia. Ya no hace falta cuidar las tildes en Notion. El KV de
    avisos usa el ID de página, así que esto no repite avisos. Los mails nuevos usan la
    dirección limpia.
  - **Caché:** cada nota, `/api/blog` y el sitemap se guardan 5 minutos en Cloudflare
    (`src/lib/edge.ts`). Una nota recién publicada o editada puede tardar hasta 5 minutos
    en verse. Si Notion falla no se guarda nada y la nota responde 503 (no 404).
  - Formularios: campo trampa `website`, tiempo mínimo de 2,5 s (campo `t`), origen
    permitido y máximo 5 envíos por IP cada 10 minutos (`formGuard`). A los bots se les
    responde "ok" sin hacer nada. El mail de contacto escapa lo que escribe la gente.
  - Arreglos: hero del celular (el texto ya no queda debajo del menú), menú hamburguesa
    hasta 1.280 px, fechas de las tarjetas, "Volver al blog" a `/blog`, contrastes,
    textos alternativos, títulos en orden, sin `alert()`.
  - Vista previa: se cargaron en Cloudflare Pages → Preview solo `NOTION_TOKEN` y
    `NOTION_DB_ID` (por API, como `secret_text`: con `plain_text` la API respondió OK
    pero no lo guardó). Preview usa el mismo KV que producción, pero sin
    `NOTIFY_ENABLED` ni claves de Brevo/OneSignal, así que no manda avisos.
  - Ubicación (decisión de Tomás, 21/11): la web muestra **solo el barrio**, "Acassuso,
    zona norte", en Contacto, la FAQ, "Cómo trabajamos", el pie y el JSON-LD (sin calle).
    Sin mapa. La dirección exacta no va en la web: Tomás la pasa por WhatsApp.
  - Google Search Console (22/11/2026): Tomás creó la propiedad tipo **Dominio**
    `puestodepalta.com`, envió el sitemap y pidió indexar el inicio. En una propiedad de
    Dominio el sitemap va con la dirección completa: `https://puestodepalta.com/sitemap.xml`
    (con solo `sitemap.xml` da "Dirección de sitemap no válida"). `CF_API_TOKEN` no tiene
    permiso de DNS: los registros TXT los tiene que cargar Tomás.
  - 23/11/2026: zonas de entrega confirmadas por Tomás (zona norte, Capital, zona sur y
    parte de zona oeste) cargadas en la FAQ, "Cómo trabajamos" y el JSON-LD. Portada de
    "La hipocresía no es necesariamente intencional" cambiada a pedido de Tomás por una
    del embalse con poca agua (`la-hipocresia-embalse.jpg`); la anterior era
    `v1784768888/el-agua-que-no-les-alcanza.png`, por si hay que volver.
  - 29/11/2026: Search Console marcó páginas sin indexar. Revisado con Tomás: los 404
    eran `/blog/${a.slug}` (lo sacó Google del JavaScript viejo, ya no existe),
    `/cdn-cgi/l/email-protection` (Cloudflare esconde el mail), `/api/contact` y
    `/api/subscribe` (solo POST); se agregaron `Disallow` en `public/robots.txt`. La
    "redirección" es `http://` → `https://` (normal). Las notas con dirección limpia
    aparecían rastreadas el 24/11 pero todavía sin indexar: normal tras el cambio de
    direcciones del 21/11; se verificó que dan 200, canonical propio y sin `noindex`.
  - 19/12/2026: Search Console, segundo reporte de páginas sin indexar (12). Revisado:
    las 5 "con redirección" son las direcciones viejas con tildes, la del ID de página
    y `http://` (todas 301 a la dirección limpia: correcto, no se tocan). Los 4 "404"
    son los mismos del 29/11, rastreados antes del `robots.txt` nuevo: se caen solos.
    `/api/blog?t=` (del JavaScript viejo) figuraba como "rastreada sin indexar".
    Cambios: **todo `/api/*` responde con `X-Robots-Tag: noindex`** (Google lo puede
    leer pero no lo muestra), y **`/blog` lo atiende el Worker** con las tarjetas de las
    notas escritas en el HTML (links que Google sigue sin JavaScript; antes la lista se
    armaba solo en el navegador). Mismo gasto de pedidos que antes (reemplaza al pedido
    a `/api/blog`), copia de 5 minutos en caché, y si el Worker no está disponible
    Cloudflare sirve `blog.html` (fail open), que arma la lista en el navegador como
    antes. Notas por las que pedir indexación a mano: `la-palta-que-nadie-cultivo-a-proposito`
    (descubierta, nunca rastreada) y `lo-que-la-comunidad-tira-al-agua-puede-salvar-el-agua`
    (rastreada el 13/11, antes de los arreglos del 21/11). **Publicado el 19/12/2026** con
    OK de Tomás (PR #6) y verificado en puestodepalta.com: `/blog` con las 21 tarjetas
    en el HTML, `/api/*` con `noindex`, notas y redirecciones iguales. Ese día también se
    corrigió en Notion, con OK de Tomás, el Excerpt de "La palta que nadie cultivó a
    propósito", que empezaba a mitad de frase ("produjeron algo que…").
  - 22/12/2026: Search Console avisó que falló la validación de "Rastreada: actualmente
    sin indexar": Google leyó las 2 notas el 19/12 y decidió no indexarlas todavía
    (decisión de Google, no error del sitio; no volver a validar ni a pedirlas). Plan para
    Tomás en Claude Docs: https://claude.ai/artifact/XLCU1CtfZFbYPPnxxcUDUS. Publicado
    con su OK (PR #8): "Más notas" muestra las 3 vecinas por fecha (`nearbyArticles` en
    `src/lib/notion.ts`; antes las 3 más nuevas recibían 21 links internos y el resto
    uno solo, ahora casi todas 4) y el título de cada nota termina en " | Puesto de
    Palta". Revisiones del plan: 5/1 y 19/1/2027.
  - 22/12/2026 (tarde): **página nueva `/paltas-para-gastronomia`** publicada con OK de
    Tomás (PR #10), para búsquedas tipo "proveedor de paltas para restaurantes". Datos
    que dio Tomás: pedido mínimo de 5 kilos; siempre hay palta Hass, y si aparece otra
    variedad se ofrece aparte como oferta y se aclara en el momento. Archivo fijo al
    publicar (PRERENDER en `vite.config.ts`), en el sitemap, con datos estructurados
    `Service` y `FAQPage`. Los logos de clientes ahora salen de `CLIENT_LOGOS` en
    `src/lib/site.ts` (inicio y gastronomía usan la misma lista: un logo nuevo se agrega
    ahí una sola vez). Link desde "Cómo trabajamos" y el pie del inicio. Ese día también
    se conectó el Perfil de Empresa de Google a Metricool: cada nota nueva del blog sale
    como novedad en el perfil (tarea diaria "Perfil de Google: nota nueva", 10:31; lista
    de notas ya avisadas en los archivos del proyecto, `web/perfil-google-novedades.txt`).
  - 22/12/2026: preguntas frecuentes del inicio y de gastronomía: entregas todos los días
    menos domingo, sin "te confirmamos el día" ni el 25/12 y el 1/1 (pedidos de Tomás, PR #12
    y #13).
  - 27/12/2026: Search Console marcó `/paltas-para-gastronomia` como "Rastreada:
    actualmente sin indexar" (leída el 26/12, cuatro días después de publicarla). Revisada:
    sin errores; es normal en una página nueva. Con OK de Tomás (PR #14), cada nota la
    enlaza desde la caja "Este blog es de Puesto de Palta" y el pie del blog suma
    "Gastronomía": pasó de 2 a 23 páginas que la enlazan. No volver a validar.
  - Estado al 23/11/2026: hechos los 12 arreglos de Prioridad 1 y casi toda la
    Prioridad 2. Quedan (dependen de Tomás): testimonios en texto, pedido mínimo,
    reemplazar la FAQ por las 15 del Gran Manual Interno si quiere, video horizontal,
    página para gastronomía (hecha el 22/12), borrar el
    proyecto viejo `puesto-de-palta` (con OK de Tomás). **No activar Bot Fight Mode**:
    en el plan gratis no se puede exceptuar `/api/cron` y podría bloquear a cron-job.org
    (los avisos de notas nuevas).
  - Pendiente de Tomás: zonas de entrega (para la FAQ; pedido mínimo para gastronomía:
    5 kilos, dato del 22/12), qué frases de
    clientes usar como testimonios en texto, un video horizontal para la compu, Perfil de
    Empresa de Google (zona de servicio, sin dirección).
- **24/12/2026: nota nueva con `/nota-semanal`**, pedida por Tomás sin tema ni fecha
  (no quiere que se le propongan temas: se corre el flujo entero y se le cuenta al
  final). "Dos mil plantines en tierra de naranjas", sobre el Plan Palta de Corrientes
  (fuente: El Litoral, 27/10/2026), 488 palabras, portada al primer intento. Borrador en
  Notion con Publicar destildado y Fecha 7/2/2027, el próximo domingo sin nota en el
  calendario de redes (el campo `fecha` de `articulo.json` la fija; sin él, el script
  pone la fecha del día). Mail de aviso enviado. Descartados: la palta de Pataz en Perú
  (las dos notas que lo cuentan no se pudieron abrir) y Misiones (nota de julio, más de
  90 días). La tarea programada del 19/1 quedó en armar solo sus piezas (historia,
  guion del 8/2 y carrusel del 9/2); si ese día la nota ya no tiene Fecha 7/2, escribe
  otra para el 7/2.
- **24/12/2026: medición de visitas.** Cloudflare Web Analytics está activo desde el
  15/3/2026 en la zona `puestodepalta.com`, con instalación automática (Cloudflare agrega
  el script en el borde, no está en el código) y sin contar visitantes de la Unión
  Europea. No hubo que cambiar nada. Se consulta con GraphQL
  `rumPageloadEventsAdaptiveGroups` usando `CF_API_TOKEN` (el `siteTag` sale de
  `GET /accounts/<cuenta>/rum/site_info/list`). Los números vienen muestreados (de a 10)
  y hay 26 semanas de historia. Desde el contenedor el script no aparece en el HTML,
  pero los datos llegan.

### Pendiente, en orden

1. **Cerrar la primera corrida:** el borrador "Trece pesos y un certificado" está en
   Notion completo (portada generada el 21/10 a las 19:51 ART, reemplazada por
   script). Desde el 7/11/2026 tiene fecha: 24/1/2027 (la eligió Tomás para el
   calendario de redes). Falta que Tomás tilde Publicar, y verificar el ciclo ese día:
   nota en la web, campaña en Brevo, push, KV.
2. **Etapa 5:** rutina programada (lunes 9:00 Argentina) en claude.ai/code → Routines,
   que corra `/nota-semanal` en este repo. Recién después de 2 o 3 corridas manuales OK.
3. Borrar el proyecto viejo `puesto-de-palta` en Cloudflare (opcional, después de unos días).
4. En diciembre de 2026: cambiar `PUBLISH_HOUR_ARG` a 19 en `src/lib/notion.ts`.
4. **Claude, etapa 4 (contenido):** comando de generación de notas que reproduce los
   pasos 2 a 6 de la sección 3. Primera corrida a mano con Publicar en falso.
5. **Claude, etapa 5:** Rutina semanal (lunes 9:00 Argentina) y actualización de
   cron-job.org con el secreto nuevo.
6. **Tomás:** conectar el proyecto Pages de producción a GitHub y cancelar Genspark.

### Decisiones tomadas

- La web se queda en Cloudflare Pages. No hay cambio de DNS.
- Primero se asegura la web (etapas 2 y 3, cortas y sin riesgo), después el
  contenido (etapa 4, la parte grande y la que realmente depende de Genspark).
- El contenido lo genera Claude Code con la suscripción Max. No se usa API de Anthropic.
- Las claves se usan solo desde variables de entorno. Nunca en el repo ni en este documento.
- Primera versión del comando de contenido: a mano. Programada recién después de
  revisar dos o tres borradores.

- **Proveedor de imágenes: Cloudflare Workers AI** (gratis), con Gemini como opción
  si Tomás activa facturación. Genspark usaba su herramienta nativa sin modelo fijo, así
  que no hay nada que replicar. El prompt se genera en cada corrida según el tema.
- **Integración de Notion:** la interna se llama **"Puesto de Palta BLOG"** y es la
  que usa la web (token `NOTION_TOKEN`). La conexión "Genspark" era la del workflow
  viejo y se puede desconectar cuando se cancele Genspark. La página de la guía de voz
  se llama **"ESTILO Y VOZ — TOMI"**. La base del blog se llama
  **"BLOG PUESTO DE PALTA / PERSEA"**.

### Decisiones abiertas

- Ninguna por ahora.

---

## 7. Checklist para Tomás antes de la próxima sesión

Todo esto se hace una sola vez. Los valores de las claves ya existen en las cuentas
(Notion, Brevo, OneSignal, Cloudflare) y en el panel de Cloudflare Pages.

### A. Variables en el entorno de Claude Code (obligatorio)

1. En claude.ai/code, con esta sesión abierta, hacé click en el nombre del entorno en
   la barra de título (arriba), y elegí **Edit**.
2. Buscá la sección **Environment variables**.
3. Agregá una por una, con estos nombres exactos y los valores que ya tenés:

   | Nombre | Valor |
   |---|---|
   | `NOTION_TOKEN` | el token de la integración de Notion (empieza con `ntn_`) |
   | `NOTION_DB_ID` | `3233fd35-c857-8076-8608-f97f0cbf9873` |
   | `NOTION_STYLE_GUIDE_ID` | `3243fd35c857805ea524c1aedcc9f022` |
   | `BREVO_API_KEY` | la API key de Brevo (empieza con `xkeysib-`) |
   | `ONESIGNAL_APP_ID` | `f79c1b7e-b2fc-4f3f-a7eb-fb0ba3dec26e` |
   | `ONESIGNAL_API_KEY` | la REST API key de OneSignal (empieza con `os_v2_`) |
   | `CF_API_TOKEN` | el token de API de Cloudflare (empieza con `cfut_`) |
   | `CLOUDINARY_CLOUD_NAME` | `dxlunrd1f` |
   | `CLOUDINARY_UPLOAD_PRESET` | `blog-puesto-de-palta` |
   | `CF_KV_NAMESPACE` | `c3392b7e9a07445eac9bb73d9ea24ac7` |
   | `GEMINI_API_KEY` | la clave creada en el paso D |

4. Guardá. Las sesiones nuevas las levantan solas; esta sesión no.

### B. Red del entorno (obligatorio)

1. En la misma pantalla de **Edit** del entorno, buscá **Network access**.
2. Elegí **Full**. (Hecho el 20/10/2026.)
3. Guardá.

### C. Compartir la guía de voz con la integración de Notion (obligatorio)

1. En Notion: Settings → **Connections** → pestaña **Connected** → al lado de
   **Puesto de Palta BLOG** apretá **Manage** → **Access** → agregá la página
   **ESTILO Y VOZ — TOMI** (la base "BLOG PUESTO DE PALTA / PERSEA" ya debería estar).
2. Camino alternativo: abrí la página "ESTILO Y VOZ — TOMI" → tres puntos arriba a la
   derecha → **Connections** → elegí **Puesto de Palta BLOG**.

### D. Proveedor de imágenes (resuelto el 20/10/2026)

**Decisión: Cloudflare Workers AI, modelo `@cf/leonardo/phoenix-1.0`**, 1792x1024
(16:9 nativo), gratis dentro de la cuenta. Probado con el token `CF_AI_TOKEN`
(plantilla "Workers AI"): los cuatro modelos funcionan; Phoenix dio la mejor calidad,
Lucid Origin es la segunda opción (más oscuro), Flux Schnell solo genera cuadrado,
SDXL es más flojo. Subida a Cloudinary con el preset unsigned verificada: quedó
`prueba-claude-borrar.jpg` en la raíz del cloud (borrarla a mano cuando se quiera).
Importante: el preset NO pone carpeta; las portadas caen en la raíz con el slug como
nombre, igual que hacía Genspark.

**Límite diario a tener en cuenta:** la capa gratuita de Workers AI son 10.000
neuronas por día (se reinicia a las 00:00 UTC). Cuatro imágenes de prueba a 1792x1024
la agotaron. Alcanza de sobra para una portada semanal, pero **no para probar muchas
variantes el mismo día**: en el comando de contenido, generar una sola imagen por
corrida y, si hay que regenerar, hacerlo al día siguiente o bajar a 1344x768.

**Feedback de Tomás (20/10/2026):** la primera prueba (palta abierta) le pareció
"de plástico o impresión 3D". Para la etapa 4 el prompt debe pedir foto documental,
luz natural de ventana, piel mate con imperfecciones, grano de película, lente 50mm
f2.8, y usar `negative_prompt` con "plastic, 3d render, cgi, glossy, oversaturated,
smooth, artificial". Preferir frutas enteras o escenas (tierra, madera, manos
trabajando) antes que cortes perfectos. Pendiente de probar cuando se reinicie la
cuota.

Historial de la decisión:

- Clave de Gemini creada y cargada como `GEMINI_API_KEY` (formato nuevo, empieza con
  `AQ.`). Es válida, pero **la cuota gratuita de la API para imágenes es cero**: todos
  los modelos de imagen devuelven `RESOURCE_EXHAUSTED` en la primera llamada. Para usarla
  hay que activar facturación en Google Cloud (tarjeta), ~USD 0,04 por imagen. La
  suscripción Google AI Pro de la app de Gemini (USD 20/mes) **no** aplica a la API.
- Cloudflare Workers AI (incluido en la cuenta, 10.000 neuronas/día). El token
  `CF_API_TOKEN` original no tiene permiso de Workers AI; se creó un segundo token con
  la plantilla **Workers AI**, cargado como `CF_AI_TOKEN`.

### E. Confirmaciones (hecho el 20/10/2026, con capturas)

1. **DNS en Cloudflare: sí.** 14 registros. `puestodepalta.com` y `www` son CNAME a
   `puesto-de-palta.pages.dev` (proxied). `www` redirige con 301 al dominio raíz. El
   mail del dominio está en Hostmar (registros `mail`, `mx1`, MX, SPF `spf.hostmar.com`)
   y Brevo tiene DKIM (`brevo1._domainkey`, `brevo2._domainkey`), DMARC y el TXT de
   verificación. **No tocar ninguno de esos registros.**
2. **Custom domain en Pages: sí.** `puestodepalta.com` Active con SSL. El proyecto
   **no está conectado a Git** (Build → Git repository → "Connect"): Genspark subía con
   `wrangler pages deploy` (direct upload). Variables cargadas en Pages: solo **5**:
   `BREVO_API_KEY`, `NOTION_DB_ID`, `NOTION_TOKEN`, `ONESIGNAL_API_KEY`,
   `ONESIGNAL_APP_ID` (todas como Secret). `CRON_SECRET`, `CF_API_TOKEN` y
   `CF_KV_NAMESPACE` NO existen en Pages, y el código tampoco las usa; Genspark las
   listó de más. `CRON_SECRET` se agrega en la etapa 2. Binding KV `NOTIFIED_ARTICLES`
   presente.
3. **cron-job.org: sí.** Job "Puesto de Palta — Notify notas", cada 5 minutos
   (`*/5 * * * *`, zona UTC), URL `https://puestodepalta.com/api/cron?secret=...`,
   habilitado, guarda respuestas en el historial.
4. `og-image.jpg` (la foto que muestran WhatsApp, Instagram o Google cuando alguien
   comparte el link del sitio): **resuelto.** Tomás eligió la imagen de Cloudinary
   `PALTA_PERU_METALES_PESADOS_ARTÍCULO_1_eeasg2` (JPEG 1376x768, palta abierta sobre
   tierra agrietada). En la etapa 2 la meta `og:image` de las tres plantillas pasa a:
   `https://res.cloudinary.com/dxlunrd1f/image/upload/c_fill,w_1200,h_630,q_auto,f_jpg/PALTA_PERU_METALES_PESADOS_ART%C3%8DCULO_1_eeasg2.jpg`
   (la tilde de ARTÍCULO va codificada como `%C3%8D`).

### F. Brevo: restricción por IP (hecho el 20/10/2026)

Se autorizó el rango `160.79.106.0/24` en https://app.brevo.com/security/authorised_ips
(las sesiones de Claude Code salen de IPs variables dentro de ese rango). Verificado:
12 de 12 llamadas aceptadas. Si en el futuro Brevo vuelve a rechazar por IP, revisar
que el rango siga cargado ahí.

### H. `CF_AI_TOKEN` en el entorno de Claude Code (hecho el 20/10/2026 según Tomás)

Se confirma en la próxima sesión nueva, igual que el resto de las variables.

### I. `CRON_SECRET` en Cloudflare Pages (hecho el 20/10/2026)

Cargado como Secret en el proyecto `puesto-de-palta`. Valor: el generado por Claude el
20/10/2026 (empieza con `4K0_`, está en el chat de esa fecha). **La URL de cron-job.org
NO se cambió todavía**: el código actual ignora la variable. Cambiarla recién cuando la
etapa 2 esté en producción, a
`https://puestodepalta.com/api/cron?secret=<CRON_SECRET>`.

### G. PERSEA (resuelto)

Tomás indicó el 20/10/2026 que PERSEA no se usa por ahora y no interesa para la
migración. Ignorar las columnas `Publicar PERSEA` y `Notificado PERSEA`: no leerlas,
no escribirlas, no borrarlas.
