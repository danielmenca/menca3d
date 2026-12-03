# MENCA.3D

Sitio de MENCA.3D con facturas, precios compartidos y panel privado.

## Estructura

- `public/index.html`: el sitio completo (público + panel privado).
- `src/index.js`: Worker que atiende `/api/*` y sirve el sitio.
- `functions/api/login.js`: valida la clave del panel en el servidor.
- `functions/api/services.js`: lee y guarda los precios en Cloudflare D1.
- `wrangler.jsonc`: configuración del Worker, los archivos estáticos y la base D1.

## Publicar en Cloudflare Workers

1. La base **D1** `menca3d` ya está conectada en `wrangler.jsonc`.
2. Subir los cambios a GitHub. El proyecto de **Workers & Pages** conectado al repositorio los publica solo.
3. En el Worker → **Settings → Variables and Secrets**, agregar como **Secret**:
   - `ADMIN_PASSWORD`: la clave del panel.
   - `AUTH_SECRET`: una cadena larga y aleatoria.
4. En **Settings → Domains & Routes**, agregar el dominio `menca.online` y `www.menca.online`.

La base crea sola la tabla `services` la primera vez que se abre el sitio.

Las claves `ADMIN_PASSWORD` y `AUTH_SECRET` se guardan como **Secret** en Cloudflare, nunca en el repositorio.

## Uso

- Público: `https://menca.online/#precios`
- Panel: `https://menca.online/#facturas`
- Los cambios de precios se guardan en D1 y los ve todo el mundo.
- La sesión del panel dura 30 días o hasta tocar **Salir**.

## Importante

- No subir `ADMIN_PASSWORD` ni `AUTH_SECRET` al repositorio.
- La carpeta `netlify/` y `netlify.toml` son de la versión anterior; Cloudflare no las usa.
