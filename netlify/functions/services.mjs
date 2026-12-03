import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

const DEFAULTS = [
  { id: 1, name: "Instalación de Windows", price: 10000 },
  { id: 2, name: "Instalación de Office", price: 5000 },
  { id: 3, name: "Mantenimiento y limpieza de PC", price: 5000 },
  { id: 4, name: "Mantenimiento y limpieza de netbook", price: 5000 },
  { id: 5, name: "Reparación", price: 0 },
  { id: 6, name: "Diagnóstico", price: 0 },
];

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

const store = () =>
  getStore({ name: "menca3d", consistency: "strong" });

function sign(exp) {
  return crypto
    .createHmac("sha256", process.env.AUTH_SECRET || "")
    .update(String(exp))
    .digest("base64url");
}

function authorized(req) {
  if (!process.env.AUTH_SECRET) return false;

  const header = req.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "");
  const [expRaw, sig] = token.split(".");
  const exp = Number(expRaw);

  if (!exp || exp < Math.floor(Date.now() / 1000) || !sig) return false;

  const expected = sign(exp);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);

  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function readServices() {
  const current = await store().get("services", { type: "json" });

  if (Array.isArray(current)) return current;

  const seeded = DEFAULTS.map((item) => ({ ...item }));
  await store().setJSON("services", seeded);
  return seeded;
}

export default async (req) => {
  const url = new URL(req.url);
  const method = req.method;

  if (method === "GET") {
    try {
      return json(await readServices());
    } catch {
      return json({ error: "No se pudo leer la lista de precios." }, 500);
    }
  }

  if (!authorized(req)) {
    return json({ error: "Sesión vencida. Volvé a entrar." }, 401);
  }

  try {
    if (method === "POST") {
      const body = await req.json();
      const name = String(body?.name || "").trim().slice(0, 100);
      const price = Math.max(0, Math.floor(Number(body?.price) || 0));

      if (!name) return json({ error: "Falta el nombre del servicio." }, 400);

      const list = await readServices();
      let id = Date.now();
      while (list.some((item) => String(item.id) === String(id))) id += 1;

      const item = { id, name, price };
      list.push(item);
      await store().setJSON("services", list);

      return json(item, 201);
    }

    if (method === "PATCH") {
      const body = await req.json();
      const id = body?.id;

      if (id === undefined || id === null) {
        return json({ error: "Falta el id del servicio." }, 400);
      }

      const list = await readServices();
      const item = list.find((x) => String(x.id) === String(id));

      if (!item) return json({ error: "Servicio no encontrado." }, 404);

      if (typeof body.name === "string") {
        const name = body.name.trim().slice(0, 100);
        if (name) item.name = name;
      }

      if (body.price !== undefined) {
        item.price = Math.max(0, Math.floor(Number(body.price) || 0));
      }

      await store().setJSON("services", list);
      return json(item);
    }

    if (method === "DELETE") {
      const id = url.searchParams.get("id");

      if (id === null) return json({ error: "Falta el id del servicio." }, 400);

      const list = await readServices();
      const next = list.filter((x) => String(x.id) !== String(id));

      if (next.length === list.length) {
        return json({ error: "Servicio no encontrado." }, 404);
      }

      await store().setJSON("services", next);
      return new Response(null, { status: 204 });
    }

    return json({ error: "Método no permitido." }, 405);
  } catch {
    return json({ error: "No se pudo guardar. Probá de nuevo." }, 500);
  }
};

export const config = { path: "/api/services" };
