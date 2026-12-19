# Footnotes security review • 19 December 2026

Scope covers the local Vite app, preview server, browser-only build, dependencies and export flow. This is a defensive code review and regression run. Use fictional records for demos. No external AI call was made.

| Priority | Original behavior | Change |
|---|---|---|
| High | A correction of local-only material could be eligible for Gemini. | Corrections track their evidence, inherit restrictions and become excluded if a linked source disappears. |
| High | Undated records and corrections were included in every selected year. | Bind each to the import year. Clear contextual inputs when switching years. |
| Medium | An empty story edit restored the source text. | Separate an empty edit from the initial draft. Disable download when blank. |
| Medium | Server compared the supplied origin and host without an explicit local allowlist. | Loopback binding, exact local host and port matching, JSON-only requests and browser framing restrictions. |
| Medium | Concurrent requests were limited but repeated calls and input sizes needed tighter bounds. | Ten attempts per rolling minute per server process, 12-second body deadline, byte limit, strict field validation, import limits and cancellation of stale imports. |
| Low | A dismissed correction could reappear in another editor. | Discard temporary note and date on dialog close. |

## Recheck

Run npm ci, npm audit, npm run lint, npm test, npm run build, node offline.mjs and node smoke.mjs in sequence. Browser test targets Linux without a Gemini key. The npm audit result is a snapshot of registry advisories, not a guarantee against unknown issues.

## Remaining limitations

- Keep the server on localhost. Local processes are trusted. No identity checks or per-user separation. Do not expose Vite to the internet.
- Private is eligible for external analysis with confirmation. Local only blocks that record from the automatic payload. Free-text questions, priorities, edited stories and copied text can independently disclose sensitive information. Review the outgoing preview and downloaded story.
- A privacy change cannot retract a previously sent request or exported file. Previously created personal goals can retain old text. Clear the session before handing the device to someone else.
- Uploaded text can influence model output despite instructions. Citation checks validate membership, not whether the claim follows from the source. No live Gemini verification or adversarial model evaluation was performed.
- Import parsing runs in the browser. Large or complex files can still slow the UI. The source browser loads 100 more matches on request. Use small curated datasets.

## Verified in this build

npm audit reported 0 known advisories across 239 dependencies in the lockfile report. ESLint and TypeScript production build passed. Vitest passed 13 of 13 tests. Chromium smoke tests passed across 390, 1280 and 1600 pixel widths, including evidence, correction, goal creation, CSV import, private exclusion from the story request, clearing a draft, missing-key handling, download and offline startup.

## Guided edition regression

The earlier dependency snapshot remains historical. No dependencies were added for this edition. The expanded test suite passed 17/17 tests, lint and the production build. Browser checks passed at four widths including 768 px, plus tour navigation, sample switching, privacy search, local-only selection, draft clearing, download and offline startup. No live Gemini test.
The Footnotes edition also passed keyboard activation of numbered evidence on 390px and 1280px screens and the renamed download check.

## Connected edition (19 December 2026)
Created public.footnotes_backups in the new Footnotes project only. Four owner
RLS policies verified in rolled-back transactions. Anonymous Data API request
returned HTTP 401. Security advisor reported zero findings. 21 unit tests passed;
lint and production build passed. Authenticated browser backup/restore with
real credentials and live Gemini were not yet verified. No paid hosting or
public deployment performed.
