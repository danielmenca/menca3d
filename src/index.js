import { onRequest as login } from "../functions/api/login.js";
import { onRequest as services } from "../functions/api/services.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/api/login") {
      return login({ request, env, ctx, params: {} });
    }

    if (path === "/api/services") {
      return services({ request, env, ctx, params: {} });
    }

    if (path === "/api/health") {
      return json({
        keys: Object.keys(env).sort(),
        hasPassword: Boolean(env.ADMIN_PASSWORD),
        hasSecret: Boolean(env.AUTH_SECRET),
        hasDB: Boolean(env.DB),
        hasAssets: Boolean(env.ASSETS),
      });
    }

    if (path.startsWith("/api/")) {
      return json({ error: "No encontrado." }, 404);
    }

    if (!env.ASSETS) {
      return json({ error: "Falta configurar los archivos estáticos (ASSETS)." }, 500);
    }

    return env.ASSETS.fetch(request);
  },
};
