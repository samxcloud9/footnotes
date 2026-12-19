import { createServer } from "node:http";
import assert from "node:assert/strict";
import { createApi } from "./api.mjs";
if (!process.env.GEMINI_API_KEY?.trim()) {
  console.error("Set GEMINI_API_KEY in .env.local first. Keep it secret.");
  process.exit(1);
}
const server = createServer(createApi());
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port + "/api";
try {
  const session = await fetch(base + "/session", { method: "POST" }).then((r) =>
    r.json(),
  );
  const headers = {
    "content-type": "application/json",
    "x-footnotes-session": session.session,
  };
  async function call(path, method = "GET", body) {
    const r = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) throw Error(`HTTP ${r.status}: ${j.message}`);
    return j;
  }
  await call("/profile", "PUT", {
    name: "Synthetic test",
    mode: "individual",
    year: 2026,
  });
  const source = await call("/sources", "POST", {
    name: "test-2026.md",
    content:
      "## 2026-03-04\nFictional test: completed a writing project after protecting a quiet morning.\n\n## 2026-03-10\nFictional test: evening meetings were tiring.",
  });
  const result = await call("/analyze", "POST");
  assert(result.insights > 0);
  const insights = await call("/insights");
  assert(
    insights.every(
      (i) =>
        i.evidence.length > 0 &&
        i.evidence.every((e) => e.sourceId === source.id),
    ),
  );
  const answer = await call("/ask", "POST", {
    history: [],
    question: "What did the writing-project entry say?",
  });
  assert(answer.evidence.some((e) => e.sourceId === source.id));
  console.log(
    "PASS: a live Gemini analysis and answer cited the supplied synthetic records.",
  );
} catch (e) {
  console.error("FAIL:", e.message);
  process.exitCode = 1;
} finally {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
