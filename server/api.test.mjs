import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApi } from "./api.mjs";
import { parseSource, evidencePool, initialPrivacy, cleanExcerpt } from "./data.mjs";
import { createGemini } from "./gemini.mjs";
const insight = (id, title = "A supported observation") => ({
  kind: "pattern",
  title,
  body: "An observation from this synthetic test record.",
  confidence: "thin",
  caveat: "Only one source is available.",
  ids: [id],
});
test("TXT, CSV with multiline quoting, ICS, JSON and private markers parse", () => {
  const txt = parseSource(
    "test-2026.md",
    "## 2026-03-04\nA note\n\n## 2026-04-06\nHidden [private]",
    2026,
  );
  assert.equal(txt.records.length, 2);
  assert.equal(txt.records[0].date, "2026-03-04");
  assert.equal(txt.records[1].private, true);
  const csv = parseSource(
    "test-2026.csv",
    'date,amount,note\n2026-01-05,42,"one\ntwo"\n2026-02-01,5,"done"',
    2026,
  );
  assert.equal(csv.itemCount, 2);
  assert.match(csv.records[0].text, /one\ntwo/);
  const ics = parseSource(
    "test-2026.ics",
    "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:one\r\nDTSTAMP:20260101T120000Z\r\nDTSTART:20260103T100000Z\r\nDTEND:20260103T110000Z\r\nSUMMARY:Sprint\r\nCLASS:PRIVATE\r\nEND:VEVENT\r\nEND:VCALENDAR",
    2026,
  );
  assert.equal(ics.records[0].date, "2026-01-03");
  assert.equal(ics.records[0].private, true);
  const json = parseSource(
    "test-2026.json",
    '[{"date":"2026-04-05","text":"secret","privacy":"private"}]',
    2026,
  );
  assert.equal(json.records[0].private, true);
  assert.throws(() => parseSource("danger.exe", "binary", 2026));
});
test("private and excluded entries never enter the prompt; story permissions enforced", () => {
  const source = parseSource(
    "test-2026.txt",
    "2026-03-04 Public\n2026-03-05 Hidden [private]\n2026-03-06 salary ₹1200\n2026-03-07 therapy",
    2026,
  );
  const s = {
    sources: [source],
    privacy: {
      ...initialPrivacy(),
      redactAmounts: true,
      privateKeywords: ["therapy"],
    },
    profile: { year: 2026 },
  };
  const pool = evidencePool(s);
  assert.equal(pool.length, 2);
  assert.ok(!JSON.stringify(pool).includes("1200"));
  assert.ok(!JSON.stringify(pool).includes("Hidden"));
  source.permissions.allowInStory = false;
  assert.equal(evidencePool(s, true).length, 0);
  source.permissions.allowQuotes = false;
  assert.equal(
    evidencePool(s)[0].excerpt,
    "[Excerpt hidden by source permission]",
  );
});
test("provider exposes sanitized status, never returns a canned response", async () => {
  const gemini = createGemini(
    { GEMINI_API_KEY: "fake-test-key", GEMINI_MODEL: "gemini-test" },
    async () => new Response("{}", { status: 404 }),
  );
  await assert.rejects(
    () => gemini.generate("ask", {}),
    (e) =>
      e.status === 502 &&
      e.message.includes("404") &&
      !e.message.includes("fake-test-key"),
  );
  assert.equal(gemini.health().ai, "unreachable");
});
async function harness(gemini, fn) {
  const server = createServer(createApi({}, gemini ? { gemini } : undefined));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  const make = async () => {
    const { session } = await fetch(base + "/session", { method: "POST" }).then(
      (r) => r.json(),
    );
    return async (path, method = "GET", body) => {
      const r = await fetch(base + path, {
        method,
        headers: {
          "content-type": "application/json",
          "x-footnotes-session": session,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: r.status,
        data:
          r.status === 204
            ? null
            : r.headers.get("content-type")?.includes("markdown")
              ? await r.text()
              : await r.json(),
      };
    };
  };
  try {
    await fn(make, base);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
}
test("unconfigured key: real uploads succeed, analysis is honest 503, sessions isolated and deletion works", async () =>
  harness(undefined, async (make, base) => {
    const a = await make(),
      b = await make();
    await a("/profile", "PUT", {
      name: "Test",
      mode: "individual",
      year: 2026,
    });
    assert.equal((await a("/health")).data.ai, "missing-key");
    assert.equal(
      (
        await a("/sources", "POST", {
          name: "test-2026.txt",
          content: "2026-01-05 Entry",
        })
      ).status,
      200,
    );
    assert.equal((await b("/sources")).data.length, 0);
    assert.equal((await a("/analyze", "POST")).status, 503);
    assert.equal((await a("/year")).data, null);
    assert.equal((await fetch(base + "/sources")).status, 401);
    assert.equal((await a("/data", "DELETE")).status, 204);
    assert.equal((await a("/sources")).data.length, 0);
  }));
test("test-only provider: full API journey and negative checks; no test provider ships to app runtime", async () => {
  let badCitation = false,
    seen = [];
  const provider = {
    health: () => ({ ai: "configured" }),
    async generate(task, p) {
      seen.push([task, p]);
      const a = p.records?.[0]?.id,
        b = p.records?.[1]?.id;
      const id = badCitation ? "fabricated-id" : a;
      if (task === "analysis")
        return {
          headline: "Test headline",
          footnote: "Test reflection",
          headlineIds: [id],
          insights: [insight(id)],
          monthly: [
            {
              month: 0,
              headline: "January",
              footnote: "A test note",
              ids: [id],
            },
          ],
          events: [],
          warning: "Limited synthetic test evidence",
        };
      if (task === "ask")
        return {
          content: "Test answer",
          confidence: "thin",
          caveat: "Limited",
          ids: [id],
        };
      if (task === "belief") return insight(id);
      if (task === "revision")
        return {
          insight: insight(id, "Revised title"),
          verdict: "revised",
          explanation: "Test revision",
        };
      if (task === "plan")
        return {
          intention: "Test plan",
          items: [
            {
              title: "Protect time",
              why: "Test action",
              insightId: p.insights[0].id,
              hoursPerWeek: 1,
              category: "protect",
              quarter: 1,
            },
          ],
        };
      if (task === "story")
        return {
          title: "Test title",
          dek: "Test subtitle",
          chapters: [
            {
              heading: "PUBLIC CHAPTER",
              body: "A public test sentence.",
              ids: [a],
            },
            {
              heading: "PRIVATE CHAPTER",
              body: "SECRET CHAPTER CONTENT",
              ids: [b],
            },
          ],
        };
      throw Error("Unexpected task");
    },
  };
  await harness(provider, async (make) => {
    const a = await make();
    await a("/profile", "PUT", { name: "Test", mode: "team", year: 2026 });
    const src = (
      await a("/sources", "POST", {
        name: "test-2026.txt",
        content:
          "2026-01-05 Public entry\n2026-02-01 Another entry\n2026-02-04 SECRET RAW [private]",
      })
    ).data;
    badCitation = true;
    assert.equal((await a("/analyze", "POST")).status, 502);
    assert.equal((await a("/year")).data, null);
    badCitation = false;
    assert.equal((await a("/analyze", "POST")).status, 200);
    const year = (await a("/year")).data;
    assert.equal(year.months.length, 12);
    assert.equal(year.months[0].recordCount, 1);
    assert.equal(year.stats[0].value, "2");
    assert.equal(
      (await a("/ask", "POST", { question: "What changed?", history: [] }))
        .status,
      200,
    );
    assert.equal(
      (await a("/gaps", "POST", { belief: "A test belief" })).status,
      200,
    );
    const insights = (await a("/insights")).data;
    assert.ok(
      insights.every((i) => i.evidence.every((e) => e.sourceId === src.id)),
    );
    assert.equal(
      (
        await a("/insights/" + insights[0].id + "/challenge", "POST", {
          argument: "More context",
        })
      ).data.verdict,
      "revised",
    );
    const plan = (
      await a("/plan/generate", "POST", { weeklyHoursAvailable: 3 })
    ).data;
    assert.equal(plan.items.length, 1);
    assert.equal(
      (
        await a("/plan", "PUT", {
          ...plan,
          weeklyHoursAvailable: 1,
          items: plan.items.map((i) => ({ ...i, hoursPerWeek: 5 })),
        })
      ).status,
      400,
    );
    const story = (await a("/story/generate", "POST", { tone: "warm" })).data;
    story.chapters[1].privacy = "private";
    assert.equal((await a("/story", "PUT", story)).status, 200);
    const out = await a("/story/export", "POST", {
      format: "markdown",
      includePrivate: false,
      chapterIds: story.chapters.map((c) => c.id),
    });
    assert.equal(out.status, 200);
    assert.match(out.data, /public test sentence/);
    assert.doesNotMatch(out.data, /SECRET|PRIVATE CHAPTER|Test subtitle/);
    assert.equal(
      (
        await a("/story/export", "POST", {
          format: "markdown",
          includePrivate: true,
          chapterIds: [],
        })
      ).status,
      400,
    );
    const backup = (await a("/backup")).data;
    assert.equal(backup.sources.length, 1);
    await a("/sources/" + src.id, "PATCH", {
      permissions: {
        useForInsights: false,
        allowInStory: false,
        allowQuotes: false,
      },
    });
    assert.equal((await a("/story")).data, null);
    assert.equal((await a("/analyze", "POST")).status, 400);
    assert.equal((await a("/backup", "PUT", backup)).status, 200);
    assert.ok(!JSON.stringify(seen).includes("SECRET RAW"));
  });
});

test("evidence excerpts drop markdown markers and the repeated date line", () => {
  assert.equal(
    cleanExcerpt("## 2026-07-01\nShipped the importer. **Finally.**", "2026-07-01"),
    "Shipped the importer. Finally.",
  );
  assert.equal(
    cleanExcerpt("## 2026-07-01 Launch day\n- slept 4h\n- demo went fine", "2026-07-01"),
    "Launch day slept 4h demo went fine",
  );
  assert.equal(cleanExcerpt("plain text row", undefined), "plain text row");
});

test("analysis runs at temperature 0 and prompts speak in the second person", async () => {
  let sent;
  const gemini = createGemini(
    { GEMINI_API_KEY: "fake-test-key", GEMINI_MODEL: "gemini-test" },
    async (_url, init) => {
      sent = JSON.parse(init.body);
      return new Response("{}", { status: 404 });
    },
  );
  await assert.rejects(() => gemini.generate("analysis", {}));
  assert.equal(sent.generationConfig.temperature, 0);
  const sys = sent.systemInstruction.parts[0].text;
  assert.match(sys, /second person/);
  assert.match(sys, /sentence-case/);
  assert.match(sys, /under 70 words/);
});

test("record IDs leaked into model prose are removed, ids fields kept", async () => {
  const { scrubIds } = await import("./gemini.mjs");
  const id = "c96446f6-2142-47c2-a5ca-a7028e0e7187";
  const out = scrubIds({ body: `March was heavy (${id}, ${id}). Then calm.`, ids: [id] });
  assert.equal(out.body, "March was heavy. Then calm.");
  assert.deepEqual(out.ids, [id]);
});
