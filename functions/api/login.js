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

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return json({ error: "Método no permitido." }, 405);
  }

  if (!env.ADMIN_PASSWORD || !env.AUTH_SECRET) {
    return json(
      { error: "Falta configurar ADMIN_PASSWORD y AUTH_SECRET." },
      500
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }

  const password = String(body?.password || "");

  if (!safeEqual(password, env.ADMIN_PASSWORD)) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return json({ error: "Código incorrecto." }, 401);
  }

  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const token = `${exp}.${await sign(env.AUTH_SECRET, String(exp))}`;

  return json({ token, exp });
}
