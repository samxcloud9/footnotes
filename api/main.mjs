import { createHash } from "node:crypto";
import { get, put } from "@vercel/blob";
import { createApi } from "../server/api.mjs";

// Sessions live in memory per instance; a private Vercel Blob copy lets any
// serverless instance pick up a session another instance created.
const sessions = new Map();
const api = createApi(process.env, { sessions });
const keyFor = (id) => "sessions/" + createHash("sha256").update(id).digest("hex") + ".json";

async function load(id) {
  try {
    const r = await get(keyFor(id), { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return;
    const text = await new Response(r.stream).text();
    const s = JSON.parse(text);
    s.busy = false;
    sessions.set(id, s);
  } catch (e) {
    console.error("session load failed", e?.message);
  }
}
async function save(id) {
  const s = sessions.get(id);
  if (!s) return;
  try {
    await put(keyFor(id), JSON.stringify({ ...s, busy: false }), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
  } catch (e) {
    console.error("session save failed", e?.message);
  }
}

export const config = { maxDuration: 60 };
export default async function handler(req, res) {
  // vercel.json rewrites /api/* here; restore the original path for the router.
  {
    const u = new URL(req.url || "/", "http://x");
    const p = u.searchParams.get("__p");
    if (p !== null) {
      u.searchParams.delete("__p");
      const q = u.searchParams.toString();
      req.url = "/api/" + p + (q ? "?" + q : "");
    }
  }
  const id = req.headers["x-footnotes-session"];
  const valid = typeof id === "string" && /^[a-f0-9]{64}$/.test(id);
  if (valid && !sessions.get(id)?.busy) await load(id);
  const before = new Set(sessions.keys());
  const end = res.end.bind(res);
  let ended = false;
  res.end = (...args) => {
    if (ended) return res;
    ended = true;
    const ids = [];
    if (valid && req.method !== "GET") ids.push(id);
    for (const k of sessions.keys()) if (!before.has(k)) ids.push(k);
    Promise.all(ids.map(save)).finally(() => end(...args));
    return res;
  };
  return api(req, res, () => {
    res.statusCode = 404;
    res.end(JSON.stringify("Not found"));
  });
}
