# MENCA.3D

Sitio de MENCA.3D con facturas, precios compartidos y panel privado.

- `public/index.html`: el sitio completo.
- `netlify/functions/login.mjs`: valida la clave del panel.
- `netlify/functions/services.mjs`: lee y guarda los precios en Netlify Blobs.

## Publicar en Netlify

1. En Netlify, abrí el sitio `menca3d`.
2. Andá a **Site configuration → Build & deploy → Link repository**.
3. Elegí GitHub y el repositorio `danielmenca/menca3d`, rama `main`.
4. Build command: vacío.
5. Publish directory: `public`.
6. Functions directory: `netlify/functions` (ya está en `netlify.toml`).
7. En **Site configuration → Environment variables**, agregá:
   - `ADMIN_PASSWORD`: la clave para entrar al panel.
   - `AUTH_SECRET`: una cadena larga y aleatoria (no compartir).
8. Deploy.

## Uso

- Público: `https://menca.online/#precios`
- Panel: `https://menca.online/#facturas`
- Los cambios de precios se guardan en Netlify Blobs y los ve todo el mundo.
- La sesión del panel dura 30 días o hasta tocar **Salir**.

## Importante

- Las funciones de Netlify necesitan deploy desde Git. No funcionan con arrastrar y soltar.
- No pongas `ADMIN_PASSWORD` ni `AUTH_SECRET` en este repositorio.
- Si el repositorio es público, el código se puede ver, pero las claves quedan solo en Netlify.
