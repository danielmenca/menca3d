# MENCA.3D

Sitio de MENCA.3D con facturas, precios compartidos y panel privado.

## Estructura

- `public/index.html`: el sitio completo (público + panel privado).
- `functions/api/login.js`: valida la clave del panel en el servidor.
- `functions/api/services.js`: lee y guarda los precios en Cloudflare D1.

## Publicar en Cloudflare Pages

1. Crear cuenta en [Cloudflare](https://dash.cloudflare.com/sign-up).
2. **Add a site** → `menca.online` → plan **Free**.
3. Cloudflare muestra dos nombres de servidor (nameservers). Cambiarlos en Hostinger, en la sección de DNS del dominio.
4. En **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
5. Elegir el repositorio `danielmenca/menca3d`, rama `main`.
6. Build command: vacío. Build output directory: `public`.
7. Crear una base **D1** llamada `menca3d`.
8. En el proyecto de Pages → **Settings** → **Functions** → **D1 database bindings**:
   - Variable name: `DB`
   - Database: `menca3d`
9. En **Settings** → **Environment variables**, agregar:
   - `ADMIN_PASSWORD`: la clave del panel.
   - `AUTH_SECRET`: una cadena larga y aleatoria.
10. Redeploy.
11. En **Custom domains**, agregar `menca.online` y `www.menca.online`.

## Uso

- Público: `https://menca.online/#precios`
- Panel: `https://menca.online/#facturas`
- Los cambios de precios se guardan en D1 y los ve todo el mundo.
- La sesión del panel dura 30 días o hasta tocar **Salir**.

## Importante

- No subir `ADMIN_PASSWORD` ni `AUTH_SECRET` al repositorio.
- La carpeta `netlify/` y `netlify.toml` son de la versión anterior; Cloudflare no las usa.
