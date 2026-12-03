import crypto from "node:crypto";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

function sign(exp) {
  return crypto
    .createHmac("sha256", process.env.AUTH_SECRET || "")
    .update(String(exp))
    .digest("base64url");
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export default async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Método no permitido." }, 405);
  }

  if (!process.env.ADMIN_PASSWORD || !process.env.AUTH_SECRET) {
    return json(
      { error: "Falta configurar ADMIN_PASSWORD y AUTH_SECRET en Netlify." },
      500
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }

  const password = String(body?.password || "");

  if (!safeEqual(password, process.env.ADMIN_PASSWORD)) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return json({ error: "Código incorrecto." }, 401);
  }

  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  return json({ token: `${exp}.${sign(exp)}`, exp });
};

export const config = { path: "/api/login" };
