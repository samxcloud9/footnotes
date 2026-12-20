import { randomUUID } from "node:crypto";
import Papa from "papaparse";
import ICAL from "ical.js";
import { z } from "zod";

export const MAX_FILE = 1_000_000,
  MAX_RECORDS = 2000,
  MAX_TEXT = 180_000,
  MAX_SOURCES = 20;
export class ApiError extends Error {
  constructor(status, message, code = "invalid") {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const fail = (status, message, code) => {
  throw new ApiError(status, message, code);
};
export const uuid = () => randomUUID();
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export const permissionsSchema = z.object({
  useForInsights: z.boolean(),
  allowInStory: z.boolean(),
  allowQuotes: z.boolean(),
});
export const privacySchema = z.object({
  retainDays: z.literal(0),
  redactNames: z.literal(false),
  redactAmounts: z.boolean(),
  privateKeywords: z.array(z.string().trim().min(1).max(80)).max(30),
});
export const initialPrivacy = () => ({
  retainDays: 0,
  redactNames: false,
  redactAmounts: false,
  privateKeywords: [],
});
const kindSchema = z.enum([
  "journal",
  "calendar",
  "expenses",
  "activity",
  "project-log",
  "retro",
  "other",
]);
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = new Date(s + "T00:00:00Z");
    return !isNaN(+d) && d.toISOString().slice(0, 10) === s;
  });
const recSchema = z.object({
  id: z.uuid(),
  date: dateSchema.optional(),
  month: z.number().int().min(0).max(11).optional(),
  year: z.number().int().min(1900).max(2200).optional(),
  text: z.string().min(1).max(12000),
  locator: z.string().max(150),
  private: z.boolean(),
  excluded: z.boolean(),
});
export const sourceSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(180),
  kind: kindSchema,
  sizeBytes: z.number().int().min(1).max(MAX_FILE),
  addedAt: z.string(),
  status: z.literal("ready"),
  itemCount: z.number().int().nonnegative(),
  permissions: permissionsSchema,
  records: z.array(recSchema).max(MAX_RECORDS),
});
export const backupSchema = z.object({
  sources: z.array(sourceSchema).max(MAX_SOURCES),
  privacy: privacySchema,
  profile: z.object({
    name: z.string().max(100),
    mode: z.enum(["individual", "team"]),
    year: z.number().int().min(1900).max(2200),
  }),
});
export const publicSource = ({ records, ...s }) => s;

function kindOf(name) {
  const n = name.toLowerCase();
  return /\.ics$|calendar|timetable/.test(n)
    ? "calendar"
    : /expense|spend|receipt|payment|transaction/.test(n)
      ? "expenses"
      : /retro/.test(n)
        ? "retro"
        : /ticket|project|commit|timesheet/.test(n)
          ? "project-log"
          : /activity|habit|workout/.test(n)
            ? "activity"
            : /\.md$|\.txt$|journal|note/.test(n)
              ? "journal"
              : "other";
}
const validDate = (v) => (dateSchema.safeParse(v).success ? v : undefined);
function dateParts(text, year) {
  const iso =
    text.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1] ??
    text
      .match(/\b(\d{4})(\d{2})(\d{2})T/)
      ?.slice(1, 4)
      .join("-");
  const date = validDate(iso);
  if (date)
    return {
      date,
      month: Number(date.slice(5, 7)) - 1,
      year: Number(date.slice(0, 4)),
    };
  const m = text.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b(?:\s+(\d{1,2}))?/i,
  );
  if (m) {
    const month = monthNames.findIndex(
      (x) => x.toLowerCase() === m[1].slice(0, 3).toLowerCase(),
    );
    return {
      month,
      year,
      ...(m[2] && year
        ? {
            date: validDate(
              `${year}-${String(month + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`,
            ),
          }
        : {}),
    };
  }
  return { year };
}
export function parseSource(name, content, profileYear) {
  if (
    typeof name !== "string" ||
    !/^.{1,180}\.(md|txt|csv|ics|json)$/i.test(name) ||
    /[\x00-\x1f/\\]/.test(name)
  )
    fail(400, "Choose a TXT, MD, CSV, ICS or JSON file.");
  if (
    typeof content !== "string" ||
    !content.trim() ||
    content.includes("\0") ||
    Buffer.byteLength(content) > MAX_FILE
  )
    fail(400, "File is empty, binary, or larger than 1 MB.");
  const year =
    Number(name.match(/\b(19\d\d|20\d\d|21\d\d)\b/)?.[1]) || profileYear;
  const records = [];
  const add = (text, locator, parts) => {
    if (!text.trim()) return;
    if (text.length > 12000)
      fail(
        413,
        "An entry exceeds 12,000 characters. Split it into smaller entries.",
      );
    if (records.length >= MAX_RECORDS)
      fail(413, "Too many entries. Split the file by date.");
    records.push({
      id: uuid(),
      ...parts,
      text: text.trim(),
      locator,
      private:
        /\[private\]|\bprivacy["\s]*[:=]["\s]*private\b|\bprivate["\s]*[:=]\s*true\b/i.test(
          text,
        ),
      excluded: false,
    });
  };
  if (/\.csv$/i.test(name)) {
    const parsed = Papa.parse(content, {
      header: true,
      skipEmptyLines: "greedy",
    });
    if (parsed.errors.length || !parsed.meta.fields?.length)
      fail(
        400,
        "CSV could not be read. Check column headers and quoted cells.",
      );
    parsed.data.forEach((row, i) => {
      const d = Object.entries(row).find(([k]) =>
        /^(date|start|timestamp|day|month|event_date)$/i.test(k),
      )?.[1];
      const text = Object.entries(row)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ");
      add(text, `CSV data row ${i + 1}`, dateParts(String(d ?? ""), year));
    });
  } else if (/\.ics$/i.test(name)) {
    try {
      const root = new ICAL.Component(ICAL.parse(content));
      for (const [i, e] of root.getAllSubcomponents("vevent").entries()) {
        const event = new ICAL.Event(e);
        const date = event.startDate?.toString().slice(0, 10);
        add(
          [
            event.summary,
            event.description,
            event.location,
            String(e.getFirstPropertyValue("class") ?? "").toUpperCase() ===
            "PRIVATE"
              ? "[private]"
              : "",
          ]
            .filter(Boolean)
            .join(" | "),
          `Calendar event ${i + 1}`,
          dateParts(date ?? "", year),
        );
      }
    } catch (e) {
      if (e instanceof ApiError) throw e;
      fail(400, "Invalid iCalendar file. Export it again as .ics.");
    }
  } else if (/\.json$/i.test(name)) {
    let doc;
    try {
      doc = JSON.parse(content);
    } catch {
      fail(400, "Invalid JSON file.");
    }
    const list = Array.isArray(doc)
      ? doc
      : Array.isArray(doc?.entries)
        ? doc.entries
        : [doc];
    list.forEach((item, i) => {
      const text = typeof item === "string" ? item : JSON.stringify(item);
      add(
        text,
        `JSON item ${i + 1}`,
        dateParts(String(item?.date ?? item?.month ?? text), year),
      );
    });
  } else {
    let section = { year };
    let start = 0;
    let block = [];
    const flush = () => {
      if (block.length)
        add(
          block.join("\n"),
          `Lines ${start + 1}–${start + block.length}`,
          section,
        );
      block = [];
    };
    const lines = content.replace(/\r\n/g, "\n").split("\n");
    lines.forEach((line, i) => {
      const p = dateParts(line, year);
      const dated =
        /^\s*(?:#{1,6}\s*)?(?:\d{4}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2})\b/i.test(
          line,
        );
      if (dated) {
        flush();
        section = p;
        start = i;
        block = [line];
      } else if (!line.trim()) {
        flush();
      } else {
        if (!block.length) start = i;
        block.push(line);
      }
    });
    flush();
  }
  if (!records.length) fail(400, "No readable entries were found.");
  return {
    id: uuid(),
    name,
    kind: kindOf(name),
    sizeBytes: Buffer.byteLength(content),
    addedAt: new Date().toISOString(),
    status: "ready",
    itemCount: records.length,
    permissions: {
      useForInsights: true,
      allowInStory: true,
      allowQuotes: true,
    },
    records,
  };
}
export function bounds(sources) {
  if (
    sources.length > MAX_SOURCES ||
    sources.reduce((n, s) => n + s.records.length, 0) > MAX_RECORDS ||
    sources.reduce(
      (n, s) => n + s.records.reduce((x, r) => x + r.text.length, 0),
      0,
    ) > MAX_TEXT
  )
    fail(
      413,
      "Review is too large. Use at most 20 files, 2,000 entries and 180,000 text characters. Split by year or date range.",
    );
  const ids = sources.flatMap((s) => [s.id, ...s.records.map((r) => r.id)]);
  if (new Set(ids).size !== ids.length)
    fail(400, "Duplicate record identifiers.");
}
export function isPrivate(r, p) {
  return (
    r.private ||
    p.privateKeywords.some((k) =>
      r.text.toLowerCase().includes(k.toLowerCase()),
    )
  );
}
export function redact(text, p) {
  return !p.redactAmounts
    ? text
    : text
        .replace(
          /(?:₹|\$|€|£|\b(?:INR|USD|EUR|GBP|Rs\.?)[ ]?)\s*[-+]?\d[\d,.]*/gi,
          "[amount redacted]",
        )
        .replace(
          /([\w-]*(?:amount|spend|revenue|cost|price|salary|fee|balance|inr|usd|eur|gbp)[\w-]*\s*[:=][" ]*)[-+]?\d[\d,.]*/gi,
          "$1[amount redacted]",
        );
}
/**
 * Display excerpt: drop markdown heading markers, list bullets, quote and emphasis markers, and a
 * leading line that only repeats the entry's date (the date is shown beside the excerpt already).
 * The model still receives the raw text.
 */
export function cleanExcerpt(text, date) {
  const lines = String(text)
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/^\s{0,3}#{1,6}\s+/, "")
        .replace(/^\s*>\s?/, "")
        .replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, "")
        .replace(/(\*\*|__)(.+?)\1/g, "$2")
        .trim(),
    )
    .filter(Boolean);
  if (lines.length && date && lines[0].startsWith(date)) {
    const rest = lines[0].slice(date.length).replace(/^[\s·:–—-]+/, "").trim();
    if (rest) lines[0] = rest;
    else lines.shift();
  }
  if (lines.length > 1 && /^\d{4}-\d{2}-\d{2}\s*$/.test(lines[0])) lines.shift();
  return lines.join(" ").replace(/\s{2,}/g, " ").trim();
}
export function evidencePool(s, story = false) {
  const result = [];
  for (const src of s.sources) {
    if (
      !src.permissions.useForInsights ||
      (story && !src.permissions.allowInStory)
    )
      continue;
    for (const r of src.records) {
      if (
        r.excluded ||
        isPrivate(r, s.privacy) ||
        (r.year && r.year !== s.profile.year)
      )
        continue;
      const text = redact(r.text, s.privacy);
      result.push({
        id: r.id,
        sourceId: src.id,
        sourceName: src.name,
        sourceKind: src.kind,
        date: r.date,
        month: r.month,
        locator: r.locator,
        excerpt: src.permissions.allowQuotes
          ? cleanExcerpt(text, r.date) || text
          : "[Excerpt hidden by source permission]",
        private: false,
        modelText: text,
      });
    }
  }
  return result;
}
export const asEvidence = ({ modelText, month, ...e }) => e;
export function resolveEvidence(ids, pool, { empty = false } = {}) {
  const index = new Map(pool.map((r) => [r.id, r]));
  const unique = [...new Set(ids)];
  if ((!empty && !unique.length) || unique.some((id) => !index.has(id)))
    fail(
      502,
      "Gemini returned an unsupported citation. Please retry.",
      "unknown",
    );
  return unique.map((id) => asEvidence(index.get(id)));
}
export function resetDerived(s) {
  s.year = null;
  s.insights = [];
  s.gaps = [];
  s.plan = null;
  s.story = null;
}
export function privateText(s, text) {
  const lower = text.toLowerCase();
  return (
    s.privacy.privateKeywords.some((k) => lower.includes(k.toLowerCase())) ||
    s.sources.some((src) =>
      src.records.some(
        (r) =>
          (r.private ||
            r.excluded ||
            !src.permissions.allowInStory ||
            !src.permissions.useForInsights) &&
          r.text.length >= 6 &&
          lower.includes(r.text.toLowerCase()),
      ),
    )
  );
}
export const months = monthNames;
