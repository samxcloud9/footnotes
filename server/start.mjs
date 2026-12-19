import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { createApi } from "./api.mjs";
const root = resolve("dist");
if (!existsSync(resolve(root, "index.html")))
  throw Error("Run npm run build first.");
const api = createApi();
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://ufegbkgkpwnryotvgmjs.supabase.co; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
  );
  api(req, res, () => {
    if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
    let p;
    try {
      p = resolve(
        root,
        "." + decodeURIComponent(new URL(req.url, "http://local").pathname),
      );
    } catch {
      return res.writeHead(400).end();
    }
    if (p !== root && !p.startsWith(root + sep))
      return res.writeHead(403).end();
    if (!existsSync(p) || !statSync(p).isFile()) {
      if (extname(p)) return res.writeHead(404).end();
      p = resolve(root, "index.html");
    }
    res.setHeader(
      "Content-Type",
      types[extname(p)] ?? "application/octet-stream",
    );
    res.setHeader(
      "Cache-Control",
      p.includes(sep + "assets" + sep) ? "public, max-age=3600" : "no-cache",
    );
    if (req.method === "HEAD") res.end();
    else createReadStream(p).pipe(res);
  });
});
server.requestTimeout = 70000;
server.headersTimeout = 10000;
server.listen(
  Number(process.env.PORT || 4173),
  process.env.HOST || "127.0.0.1",
  () =>
    console.log(
      "Footnotes server listening on port " + (process.env.PORT || 4173),
    ),
);
