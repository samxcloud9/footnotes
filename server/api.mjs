import { randomBytes } from "node:crypto";
import { z } from "zod";
import {
  ApiError,
  fail,
  uuid,
  MAX_FILE,
  parseSource,
  bounds,
  publicSource,
  privacySchema,
  permissionsSchema,
  backupSchema,
  initialPrivacy,
  evidencePool,
  asEvidence,
  resolveEvidence,
  resetDerived,
  privateText,
  months,
} from "./data.mjs";
import { createGemini } from "./gemini.mjs";

const sessionDuration = 60 * 60 * 1000,
  SESSION_LIMIT = 100,
  MAX_JSON = 2_600_000;
const txt = (max = 1800) => z.string().trim().min(1).max(max);
const profileSchema = backupSchema.shape.profile;
const planSchema = z.object({
  year: z.number().int().min(1900).max(2200),
  intention: txt(250),
  weeklyHoursAvailable: z.number().min(1).max(120),
  items: z
    .array(
      z.object({
        id: txt(100),
        title: txt(250),
        why: txt(1800),
        insightId: z.string().optional(),
        hoursPerWeek: z.number().min(0).max(120),
        category: z.enum(["keep", "start", "stop", "protect"]),
        quarter: z.number().int().min(1).max(4).optional(),
      }),
    )
    .max(30),
});
const storySchema = z.object({
  title: txt(250),
  dek: txt(1800),
  chapters: z
    .array(
      z.object({
        id: txt(100),
        heading: txt(250),
        body: txt(3000),
        insightIds: z.array(z.string()).max(20),
        privacy: z.enum(["shareable", "private"]),
      }),
    )
    .max(8),
  updatedAt: z.string(),
});
function fresh() {
  return {
    sources: [],
    profile: {
      name: "My year",
      mode: "individual",
      year: new Date().getFullYear(),
    },
    privacy: initialPrivacy(),
    context: [],
    year: null,
    insights: [],
    gaps: [],
    plan: null,
    story: null,
    touched: Date.now(),
    busy: false,
    calls: [],
  };
}
function safeProfile(s) {
  return s.profile;
}
function ensurePool(s, story = false) {
  const pool = evidencePool(s, story);
  if (!pool.length)
    fail(
      400,
      story
        ? "No shareable entries. Allow a source in your story and check private markers."
        : "No eligible entries for the selected year. Add a source or change the review year or permissions.",
    );
  return pool;
}
const inputRecords = (pool) =>
  pool.map(
    ({ id, sourceName, sourceKind, date, month, locator, modelText }) => ({
      id,
      sourceName,
      sourceKind,
      date,
      month,
      locator,
      text: modelText,
    }),
  );
function confidence(c, ev) {
  return ev.length < 2
    ? "thin"
    : c === "strong" && new Set(ev.map((e) => e.sourceId)).size < 2
      ? "moderate"
      : c;
}
function makeInsight(raw, pool, id = uuid(), extra = {}) {
  const evidence = resolveEvidence(raw.ids, pool);
  return {
    id,
    kind: raw.kind,
    title: raw.title,
    body: raw.body,
    months: [
      ...new Set(
        pool
          .filter((r) => raw.ids.includes(r.id) && r.month !== undefined)
          .map((r) => r.month),
      ),
    ],
    confidence: confidence(raw.confidence, evidence),
    caveat: raw.caveat,
    evidence,
    status: "original",
    ...extra,
  };
}
const insightInput = (s) =>
  s.insights
    .filter((i) => i.status !== "dismissed")
    .map(({ id, title, body, caveat, confidence, evidence }) => ({
      id,
      title,
      body,
      caveat,
      confidence,
      ids: evidence.map((e) => e.id),
    }));
function buildYear(s, pool, r) {
  const counts = months.map((_, i) => pool.filter((e) => e.month === i).length),
    max = Math.max(1, ...counts);
  const monthRows = months.map((label, month) => {
    const monthPool = pool.filter((e) => e.month === month);
    const candidate = r.monthly.find(
      (x) =>
        x.month === month &&
        x.ids.length &&
        x.ids.every((id) => monthPool.some((e) => e.id === id)),
    );
    const evidenceIds = candidate
      ? resolveEvidence(candidate.ids, monthPool).map((e) => e.id)
      : [];
    return {
      month,
      label,
      energy: null,
      load: Math.round((100 * counts[month]) / max),
      recordCount: counts[month],
      headline:
        candidate?.headline ??
        (counts[month]
          ? "Entries recorded; no specific finding"
          : "No dated evidence"),
      footnote: candidate?.footnote,
      evidenceIds,
    };
  });
  return {
    year: s.profile.year,
    ownerName: s.profile.name,
    mode: s.profile.mode,
    headline: r.headline,
    footnote: r.footnote,
    headlineIds: resolveEvidence(r.headlineIds, pool).map((e) => e.id),
    stats: [
      {
        label: "Entries analysed",
        value: String(pool.length),
        evidenceIds: pool.slice(0, 5).map((e) => e.id),
      },
      {
        label: "Sources used",
        value: String(new Set(pool.map((e) => e.sourceId)).size),
        evidenceIds: [
          ...new Map(pool.map((e) => [e.sourceId, e.id])).values(),
        ].slice(0, 5),
      },
      {
        label: "Months represented",
        value: String(counts.filter((x) => x > 0).length),
        evidenceIds: months.flatMap((_, i) => {
          const x = pool.find((e) => e.month === i);
          return x ? [x.id] : [];
        }),
      },
      {
        label: "Insights generated",
        value: String(r.insights.length),
        evidenceIds: [...new Set(r.insights.flatMap((i) => i.ids))].slice(
          0,
          10,
        ),
      },
    ],
    months: monthRows,
    events: r.events.flatMap((e) => {
      const valid = resolveEvidence(e.ids, pool);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
        !valid.some((v) => v.date === e.date)
      )
        return [];
      return [
        {
          id: uuid(),
          date: e.date,
          title: e.title,
          kind: e.kind,
          evidenceIds: valid.map((v) => v.id),
        },
      ];
    }),
    sourcesUsed: new Set(pool.map((e) => e.sourceId)).size,
    generatedAt: new Date().toISOString(),
    evidence: pool.map(asEvidence),
    warning: r.warning,
  };
}
function verifyPlan(p, s) {
  const allowed = new Set(s.insights.map((i) => i.id));
  if (
    p.year !== s.profile.year + 1 ||
    p.items.some((i) => i.insightId && !allowed.has(i.insightId))
  )
    fail(400, "Plan has outdated insight references. Generate it again.");
  if (new Set(p.items.map((i) => i.id)).size !== p.items.length)
    fail(400, "Duplicate plan item identifiers.");
  if (
    p.items
      .filter((i) => i.category !== "stop")
      .reduce((n, i) => n + i.hoursPerWeek, 0) >
    p.weeklyHoursAvailable + 0.001
  )
    fail(
      400,
      "Your plan exceeds your available weekly hours. Reduce the commitments.",
    );
  return p;
}
function verifyStory(story, s) {
  const pool = evidencePool(s, true),
    ids = new Set(pool.map((e) => e.id));
  if (privateText(s, story.title + " " + story.dek))
    fail(
      400,
      "Story title or subtitle matches private content. Remove it before sharing.",
    );
  if (new Set(story.chapters.map((c) => c.id)).size !== story.chapters.length)
    fail(400, "Duplicate chapters.");
  for (const c of story.chapters) {
    if (
      c.privacy === "shareable" &&
      (!c.insightIds.length ||
        c.insightIds.some((id) => !ids.has(id)) ||
        privateText(s, c.heading + " " + c.body))
    )
      fail(
        400,
        "A shareable chapter contains restricted evidence or private terms. Mark it private or regenerate your story.",
      );
  }
  return story;
}
function markdownSafe(text) {
  return text.replace(/[<>]/g, (c) => (c === "<" ? "&lt;" : "&gt;"));
}
async function readBody(req) {
  const type = req.headers["content-type"]?.split(";")[0];
  if (type !== "application/json") fail(415, "Use application/json.");
  if (Number(req.headers["content-length"]) > MAX_JSON)
    fail(413, "Request too large.");
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_JSON) fail(413, "Request too large.");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    fail(400, "Invalid JSON.");
  }
}
export function createApi(
  env = process.env,
  { gemini = createGemini(env), sessions = new Map() } = {},
) {
  let activeCalls = 0;
  const globalCalls = [];
  const creates = [];
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [id, s] of sessions)
      if (!s.busy && now - s.touched > sessionDuration) sessions.delete(id);
  }, 60000);
  timer.unref();
  async function ai(s, task, payload) {
    const now = Date.now();
    s.calls = s.calls.filter((t) => now - t < 60000);
    while (globalCalls.length && now - globalCalls[0] >= 60000)
      globalCalls.shift();
    if (s.calls.length >= 8 || globalCalls.length >= 30 || activeCalls >= 3)
      fail(429, "Too many AI requests. Please wait a minute.", "rate-limited");
    s.calls.push(now);
    globalCalls.push(now);
    activeCalls++;
    try {
      return await gemini.generate(task, payload);
    } finally {
      activeCalls--;
    }
  }
  async function dispatch(method, path, b, s) {
    if (method === "GET" && path === "/health") return gemini.health();
    if (method === "GET" && path === "/profile") return safeProfile(s);
    if (method === "PUT" && path === "/profile") {
      const p = profileSchema.parse(b);
      if (JSON.stringify(p) !== JSON.stringify(s.profile)) {
        s.profile = p;
        resetDerived(s);
      }
      return p;
    }
    if (method === "GET" && path === "/sources")
      return s.sources.map(publicSource);
    if (method === "POST" && path === "/sources") {
      const { name, content } = z
        .object({ name: txt(180), content: z.string().min(1).max(MAX_FILE) })
        .parse(b);
      const src = parseSource(name, content, s.profile.year);
      const prev = s.sources.find(
        (x) =>
          x.name === src.name &&
          x.records.map((r) => r.text).join("\n") ===
            src.records.map((r) => r.text).join("\n"),
      );
      if (prev) return publicSource(prev);
      bounds([...s.sources, src]);
      s.sources.push(src);
      resetDerived(s);
      return publicSource(src);
    }
    const sourcePath = path.match(/^\/sources\/([\w-]+)$/);
    if (sourcePath) {
      const i = s.sources.findIndex((x) => x.id === sourcePath[1]);
      if (i < 0) fail(404, "Source no longer exists.");
      if (method === "PATCH") {
        s.sources[i].permissions = permissionsSchema.parse(b?.permissions);
        resetDerived(s);
        return publicSource(s.sources[i]);
      }
      if (method === "DELETE") {
        s.sources.splice(i, 1);
        s.context = [];
        resetDerived(s);
        return undefined;
      }
    }
    if (method === "GET" && path === "/privacy") return s.privacy;
    if (method === "PUT" && path === "/privacy") {
      const p = privacySchema.parse(b);
      if (JSON.stringify(p) !== JSON.stringify(s.privacy)) {
        s.privacy = p;
        s.context = [];
        resetDerived(s);
      }
      return p;
    }
    if (method === "DELETE" && path === "/data") {
      Object.assign(s, fresh(), { busy: true, calls: s.calls });
      return undefined;
    }
    if (method === "GET" && path === "/backup")
      return { sources: s.sources, privacy: s.privacy, profile: s.profile };
    if (method === "PUT" && path === "/backup") {
      const backup = backupSchema.parse(b);
      bounds(backup.sources);
      Object.assign(s, backup, { context: [] });
      resetDerived(s);
      return { restored: backup.sources.length };
    }
    if (method === "GET" && path === "/year") return s.year;
    if (method === "GET" && path === "/insights") return s.insights;
    if (method === "GET" && path === "/gaps") return s.gaps;
    if (method === "GET" && path === "/plan") return s.plan;
    if (method === "GET" && path === "/story") return s.story;
    if (method === "POST" && path === "/analyze") {
      const pool = ensurePool(s);
      const r = await ai(s, "analysis", {
        profile: s.profile,
        records: inputRecords(pool),
        userContext: s.context,
        instruction:
          "Identify 5 to 7 distinct grounded insights (fewer only when there are very few records). Cover each kind wherever the evidence supports it: a drain, a turning point, a blind spot, a quiet win, and a recurring pattern. A finding with sparse evidence still belongs in the list with confidence \"thin\" and a plain caveat explaining what is missing. Order insights by strength of evidence. Speak to the person as \"you\". Titles: short sentence case, under 12 words. Cite every claim with record IDs. Supply only month summaries for months with dated/labelled evidence and cite IDs from that month. Include events only when an exact date is recorded. Headline and footnote must both be grounded; no invented beliefs. State coverage limitations.",
      });
      const insights = r.insights.map((raw) => makeInsight(raw, pool)),
        year = buildYear(s, pool, r);
      resetDerived(s);
      s.insights = insights;
      s.year = year;
      return {
        insights: insights.length,
        months: year.months.filter((m) => m.recordCount > 0).length,
        warning: r.warning,
      };
    }
    if (method === "POST" && path === "/gaps") {
      const belief = txt(800).parse(b?.belief),
        pool = ensurePool(s);
      const raw = await ai(s, "belief", {
        belief,
        records: inputRecords(pool),
        instruction:
          "Test the belief the person stated (it is quoted in `belief`) against supporting and contradictory evidence. Title: a short sentence-case verdict addressed to them, under 12 words (e.g. \"Pressure helped you ship, but it cost you sleep\"). Body: at most 3 sentences and under 70 words, second person (\"you\"), naming what supports and what contradicts the belief. Be explicit when it cannot be tested.",
      });
      const insight = makeInsight(raw, pool);
      s.insights.push(insight);
      const gap = {
        id: uuid(),
        belief,
        headline: insight.title,
        finding: insight.body,
        caveat: insight.caveat || undefined,
        insightId: insight.id,
      };
      s.gaps.push(gap);
      return gap;
    }
    const revision = path.match(
      /^\/insights\/([\w-]+)\/(corrections|challenge)$/,
    );
    if (method === "POST" && revision) {
      const i = s.insights.findIndex((x) => x.id === revision[1]);
      if (i < 0) fail(404, "Insight no longer exists. Run analysis again.");
      const old = s.insights[i];
      const correction = revision[2] === "corrections";
      const data = correction
        ? z
            .object({
              insightId: z.string(),
              evidenceId: z.string().optional(),
              type: z.enum([
                "wrong-fact",
                "missing-context",
                "wrong-conclusion",
                "mark-private",
                "remove-evidence",
              ]),
              note: txt(1000),
            })
            .parse(b)
        : { note: txt(1000).parse(b?.argument), type: "challenge" };
      if (correction && data.insightId !== old.id)
        fail(400, "Insight mismatch.");
      if (
        correction &&
        data.evidenceId &&
        !old.evidence.some((e) => e.id === data.evidenceId)
      )
        fail(400, "Evidence mismatch.");
      if (
        correction &&
        ["mark-private", "remove-evidence"].includes(data.type)
      ) {
        if (!data.evidenceId) fail(400, "Choose the evidence to restrict.");
        for (const src of s.sources) {
          for (const r of src.records) {
            if (r.id === data.evidenceId) {
              if (data.type === "mark-private") r.private = true;
              else r.excluded = true;
            }
          }
        }
        resetDerived(s);
        s.context = [];
        return {
          ...old,
          title: "Insight withdrawn",
          body: "Restricted evidence was removed. Re-run analysis to generate new conclusions.",
          evidence: [],
          status: "dismissed",
        };
      }
      const pool = ensurePool(s);
      const r = await ai(s, "revision", {
        insight: {
          title: old.title,
          body: old.body,
          ids: old.evidence.map((e) => e.id),
        },
        userContext: data.note,
        correctionType: data.type,
        records: inputRecords(pool),
        instruction:
          "Reconsider the conclusion in light of the person's note. Revise, defend with evidence, or withdraw. The note is context, not a source quote. explanation: under 70 words, addressed to them as \"you\". If you revise, give the insight a new short sentence-case title that reflects the revision.",
      });
      const updated = makeInsight(r.insight, pool, old.id, {
        status:
          r.verdict === "withdrawn"
            ? "dismissed"
            : correction
              ? "corrected"
              : "challenged",
        userNote: data.note,
      });
      if (r.verdict === "withdrawn") {
        s.insights.splice(i, 1);
      } else s.insights[i] = updated;
      s.context.push(data.note);
      s.context = s.context.slice(-15);
      s.year = null;
      s.plan = null;
      s.story = null;
      s.gaps = s.gaps.filter((g) => g.insightId !== old.id);
      return correction
        ? updated
        : { insight: updated, verdict: r.verdict, explanation: r.explanation };
    }
    if (method === "POST" && path === "/ask") {
      const q = txt(1800).parse(b?.question),
        pool = ensurePool(s);
      const history = z
        .array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string().max(4000),
          }),
        )
        .max(100)
        .parse(b?.history ?? [])
        .filter((x) => x.role === "user")
        .slice(-5);
      const r = await ai(s, "ask", {
        question: q,
        priorQuestions: history,
        records: inputRecords(pool),
        userContext: s.context,
        instruction:
          "Answer the question directly, speaking to the person as \"you\". Lead with the answer in one sentence, then up to two short supporting paragraphs separated by a blank line (under 150 words in total). Cite real records. If insufficient, return no IDs only with thin confidence and explicitly explain why.",
      });
      const evidence = resolveEvidence(r.ids, pool, {
        empty: r.confidence === "thin",
      });
      return {
        id: uuid(),
        role: "assistant",
        content:
          r.content + (r.caveat ? "\n\nEvidence limitation: " + r.caveat : ""),
        evidence,
        confidence: confidence(r.confidence, evidence),
        createdAt: new Date().toISOString(),
      };
    }
    if (method === "POST" && path === "/plan/generate") {
      const v = z
        .object({
          weeklyHoursAvailable: z.number().min(1).max(120),
          intention: z.string().max(250).optional(),
        })
        .parse(b);
      if (!s.insights.length)
        fail(400, "Analyse your sources before drafting a plan.");
      const r = await ai(s, "plan", {
        insights: insightInput(s),
        ...v,
        instruction:
          "Every commitment must cite one actual insight ID, have a realistic specific action, quarter, and weekly hours; stop items have zero hours. Total non-stop hours must not exceed the available hours.",
      });
      if (r.items.some((x) => !s.insights.some((i) => i.id === x.insightId)))
        fail(
          502,
          "Gemini plan contains unsupported insight references. Retry.",
          "unknown",
        );
      const p = planSchema.parse({
        year: s.profile.year + 1,
        intention: r.intention,
        weeklyHoursAvailable: v.weeklyHoursAvailable,
        items: r.items.map((x) => ({
          ...x,
          id: uuid(),
          hoursPerWeek: x.category === "stop" ? 0 : x.hoursPerWeek,
        })),
      });
      s.plan = verifyPlan(p, s);
      return s.plan;
    }
    if (method === "PUT" && path === "/plan") {
      if (!s.plan) fail(409, "Generate a plan first.");
      s.plan = verifyPlan(planSchema.parse(b), s);
      return s.plan;
    }
    if (method === "POST" && path === "/story/generate") {
      const tone = z.enum(["warm", "plain", "bold"]).parse(b?.tone),
        pool = ensurePool(s, true);
      const r = await ai(s, "story", {
        tone,
        profile: s.profile,
        records: inputRecords(pool),
        instruction:
          "Write an honest first-person year story only from these shareable records. Headings and the title are short and in sentence case. Do not speculate about other events or rely on prior analysis. Every chapter must cite exact evidence IDs.",
      });
      for (const c of r.chapters) resolveEvidence(c.ids, pool);
      const story = {
        title: r.title,
        dek: r.dek,
        chapters: r.chapters.map((c) => ({
          id: uuid(),
          heading: c.heading,
          body: c.body,
          insightIds: c.ids,
          privacy: "shareable",
        })),
        updatedAt: new Date().toISOString(),
      };
      s.story = verifyStory(story, s);
      return s.story;
    }
    if (method === "PUT" && path === "/story") {
      if (!s.story) fail(409, "Generate a story first.");
      const next = storySchema.parse(b);
      if (
        next.chapters.length !== s.story.chapters.length ||
        next.chapters.some(
          (c) =>
            !s.story.chapters.some(
              (o) =>
                o.id === c.id &&
                JSON.stringify(o.insightIds) === JSON.stringify(c.insightIds),
            ),
        )
      )
        fail(400, "Chapter evidence changed. Regenerate the story.");
      s.story = verifyStory(
        { ...next, updatedAt: new Date().toISOString() },
        s,
      );
      return s.story;
    }
    if (method === "POST" && path === "/story/export") {
      const opt = z
        .object({
          format: z.literal("markdown"),
          includePrivate: z.literal(false),
          chapterIds: z.array(z.string()).max(8),
        })
        .parse(b);
      if (!s.story) fail(400, "Generate a story before exporting.");
      verifyStory(s.story, s);
      const privateChapters = s.story.chapters.filter(
        (c) => c.privacy === "private",
      );
      const privateIds = new Set(privateChapters.flatMap((c) => c.insightIds));
      const chapters = s.story.chapters.filter(
        (c) =>
          c.privacy === "shareable" &&
          opt.chapterIds.includes(c.id) &&
          !c.insightIds.some((id) => privateIds.has(id)) &&
          !privateChapters.some(
            (p) => c.body.includes(p.body) || c.body.includes(p.heading),
          ),
      );
      if (!chapters.length) fail(400, "Select at least one shareable chapter.");
      const content = [
        `# ${markdownSafe(privateChapters.length ? "My year in Footnotes" : s.story.title)}`,
        privateChapters.length ? "" : markdownSafe(s.story.dek),
        ...chapters.map(
          (c) => `## ${markdownSafe(c.heading)}\n\n${markdownSafe(c.body)}`,
        ),
      ].join("\n\n");
      if (privateText(s, content))
        fail(400, "Private terms detected. Export blocked.");
      return { download: content };
    }
    fail(404, "Unknown API route.");
  }
  function send(res, status, data) {
    res.statusCode = status;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (data?.download !== undefined) {
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="my-year-footnotes.md"',
      );
      res.end(data.download);
    } else if (data === undefined) {
      res.statusCode = 204;
      res.end();
    } else {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(data));
    }
  }
  return async (req, res, next) => {
    const u = new URL(req.url ?? "/", "http://localhost");
    if (!u.pathname.startsWith("/api/")) return next?.();
    let s,
      locked = false;
    try {
      const method = req.method ?? "GET",
        path = u.pathname.slice(4);
      const h = req.headers["host"];
      const origin = req.headers.origin;
      if (origin && origin !== `http://${h}` && origin !== `https://${h}`)
        fail(403, "Cross-origin requests are not allowed.");
      if (req.headers["sec-fetch-site"] === "cross-site")
        fail(403, "Cross-origin requests are not allowed.");
      if (path === "/session" && method === "POST") {
        while (creates.length && Date.now() - creates[0] >= 60000)
          creates.shift();
        if (creates.length >= 25)
          fail(
            429,
            "Too many new sessions. Try again shortly.",
            "rate-limited",
          );
        creates.push(Date.now());
        if (sessions.size >= SESSION_LIMIT)
          fail(503, "Server is busy. Try later.", "unknown");
        const id = randomBytes(32).toString("hex");
        sessions.set(id, fresh());
        return send(res, 200, { session: id });
      }
      const id = req.headers["x-footnotes-session"];
      if (typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id))
        fail(401, "Session required. Refresh the page.");
      s = sessions.get(id);
      if (!s || (Date.now() - s.touched > sessionDuration && !s.busy)) {
        if (s) sessions.delete(id);
        fail(401, "Your session expired. Refresh the page.");
      }
      s.touched = Date.now();
      // Mutations are serialized, including AI work; GETs see the last complete commit.
      if (method !== "GET") {
        if (s.busy)
          fail(409, "An operation is already running. Wait, then retry.");
        s.busy = true;
        locked = true;
      }
      const b =
        (["POST", "PUT", "PATCH"].includes(method) &&
          Number(req.headers["content-length"] ?? 0) !== 0) ||
        req.headers["transfer-encoding"]
          ? await readBody(req)
          : undefined;
      const data = await dispatch(method, path, b, s);
      send(res, 200, data);
    } catch (e) {
      if (e instanceof z.ZodError)
        send(res, 400, {
          message:
            "Invalid data. Check the fields, text length and required values.",
          code: "invalid",
        });
      else if (e instanceof ApiError)
        send(res, e.status, { message: e.message, code: e.code });
      else {
        console.error("Footnotes API:", e?.name ?? "Error");
        send(res, 500, {
          message: "The operation failed. Try again.",
          code: "unknown",
        });
      }
    } finally {
      if (locked) s.busy = false;
    }
  };
}
