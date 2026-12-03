const DEFAULTS = [
  { id: 1, name: "Instalación de Windows", price: 10000 },
  { id: 2, name: "Instalación de Office", price: 5000 },
  { id: 3, name: "Mantenimiento y limpieza de PC", price: 5000 },
  { id: 4, name: "Mantenimiento y limpieza de netbook", price: 5000 },
  { id: 5, name: "Reparación", price: 0 },
  { id: 6, name: "Diagnóstico", price: 0 },
  { id: 7, name: "Copia de archivos personales", price: 0 },
];

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

function toBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sign(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );
  return toBase64Url(signature);
}

function safeEqual(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));

  if (left.length !== right.length) return false;

  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function authorized(request, env) {
  if (!env.AUTH_SECRET) return false;

  const header = request.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "");
  const [expRaw, signature] = token.split(".");
  const exp = Number(expRaw);

  if (!exp || exp < Math.floor(Date.now() / 1000) || !signature) return false;

  const expected = await sign(env.AUTH_SECRET, String(exp));
  return safeEqual(signature, expected);
}

let schemaReady = false;

async function ensureSchema(env) {
  if (schemaReady) return;

  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL DEFAULT 0
    )`
  ).run();

  const row = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM services"
  ).first();

  if (!row || Number(row.total) === 0) {
    await env.DB.batch(
      DEFAULTS.map((item) =>
        env.DB.prepare(
          "INSERT OR IGNORE INTO services (id, name, price) VALUES (?, ?, ?)"
        ).bind(item.id, item.name, item.price)
      )
    );
  }

  schemaReady = true;
}

async function listServices(env) {
  await ensureSchema(env);
  const { results } = await env.DB.prepare(
    "SELECT id, name, price FROM services ORDER BY id"
  ).all();
  return results || [];
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const method = request.method;

  if (!env.DB) {
    return json({ error: "Falta configurar la base de datos (DB)." }, 500);
  }

  if (method === "GET") {
    try {
      return json(await listServices(env));
    } catch {
      return json(
        { error: "No se pudo leer la lista de precios." },
        500
      );
    }
  }

  if (!(await authorized(request, env))) {
    return json({ error: "Sesión vencida. Volvé a entrar." }, 401);
  }

  try {
    if (method === "POST") {
      const body = await request.json();
      const name = String(body?.name || "").trim().slice(0, 100);
      const price = Math.max(0, Math.floor(Number(body?.price) || 0));

      if (!name) {
        return json({ error: "Falta el nombre del servicio." }, 400);
      }

      await ensureSchema(env);

      let id = Date.now();

      for (let attempt = 0; attempt < 5; attempt++) {
        const result = await env.DB.prepare(
          "INSERT OR IGNORE INTO services (id, name, price) VALUES (?, ?, ?)"
        )
          .bind(id, name, price)
          .run();

        if (result.meta && Number(result.meta.changes) > 0) {
          return json({ id, name, price }, 201);
        }

        id += 1;
      }

      return json({ error: "No se pudo crear el servicio." }, 500);
    }

    if (method === "PATCH") {
      const body = await request.json();
      const id = body?.id;

      if (id === undefined || id === null) {
        return json({ error: "Falta el id del servicio." }, 400);
      }

      await ensureSchema(env);

      const current = await env.DB.prepare(
        "SELECT id, name, price FROM services WHERE id = ?"
      )
        .bind(id)
        .first();

      if (!current) {
        return json({ error: "Servicio no encontrado." }, 404);
      }

      const name =
        typeof body.name === "string"
          ? body.name.trim().slice(0, 100) || current.name
          : current.name;
      const price =
        body.price !== undefined
          ? Math.max(0, Math.floor(Number(body.price) || 0))
          : current.price;

      await env.DB.prepare(
        "UPDATE services SET name = ?, price = ? WHERE id = ?"
      )
        .bind(name, price, id)
        .run();

      return json({ id: current.id, name, price });
    }

    if (method === "DELETE") {
      const id = url.searchParams.get("id");

      if (id === null) {
        return json({ error: "Falta el id del servicio." }, 400);
      }

      await ensureSchema(env);

      const result = await env.DB.prepare(
        "DELETE FROM services WHERE id = ?"
      )
        .bind(id)
        .run();

      if (!result.meta || Number(result.meta.changes) === 0) {
        return json({ error: "Servicio no encontrado." }, 404);
      }

      return new Response(null, { status: 204 });
    }

    return json({ error: "Método no permitido." }, 405);
  } catch {
    return json({ error: "No se pudo guardar. Probá de nuevo." }, 500);
  }
}
