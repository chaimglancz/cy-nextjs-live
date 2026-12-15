// Raffle number API.
// GET  /api/raffle            -> { amount: 1234345.56 }
// POST /api/raffle {amount}   -> saves the number
// The number lives in the Upstash Redis store, in the box named "raffle:amount".

const BASE = process.env.KV_REST_API_URL;
const TOKEN = process.env.KV_REST_API_TOKEN;
const KEY = "raffle:amount";

// Send one Redis command to Upstash
async function redis(args) {
  if (!BASE || !TOKEN) throw new Error("Store not connected (missing KV_REST_API_URL or KV_REST_API_TOKEN)");
  const r = await fetch(BASE, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(`Store error: ${data.error || r.status}`);
  return data.result;
}

export default async function handler(req, res) {
  // Never let a browser or the screen keep an old number
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const v = await redis(["GET", KEY]);
      return res.status(200).json({ amount: v === null ? 0 : Number(v) });
    }
    if (req.method === "POST") {
      // Accept "1,234,345.56" or "$1234345.56"
      const clean = String(req.body?.amount ?? "").replace(/[^0-9.]/g, "");
      const n = Number(clean);
      if (!clean || !isFinite(n)) return res.status(400).json({ error: "Not a number" });
      await redis(["SET", KEY, String(n)]);
      return res.status(200).json({ amount: n });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Use GET or POST" });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
