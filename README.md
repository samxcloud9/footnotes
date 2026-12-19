# Footnotes*

**Your life is more than its headlines.** An evidence-grounded Year-in-Review Analyst for people and teams. Built for PromptWars, Google for Developers × Build with AI.

## Run in 4 steps (Windows Command Prompt)

1. Extract the ZIP into a **new** folder. Do not overwrite the previous version until you have copied your Gemini configuration securely.
2. Open Command Prompt in the extracted `Footnotes_Final` folder:

   ```cmd
   copy .env.example .env.local
   notepad .env.local
   ```

   Paste your Google AI Studio API key after `GEMINI_API_KEY=`. The configured model is `gemini-3.5-flash-lite`; change it if your Google AI Studio project requires another supported model. Do not prefix the key with VITE_. Do not share the file. Supabase project URL and publishable key are already provided.
3. Install and verify:

   ```cmd
   npm ci
   npm test
   npm run test:gemini
   ```

   The Gemini test performs **two live calls** from your machine. It fails with a safe error if the key, model, quota, network or structured response is not working. There is no canned success.
4. Run:

   ```cmd
   npm run dev
   ```

   Open the Vite local URL. For production-like testing instead:

   ```cmd
   npm run build
   npm start
   ```

   Open http://127.0.0.1:4173. Use Node.js 22.12+ (Node 24 recommended).

## Evaluator workflow

1. Open **Guide → Analyse this input** for a clearly labelled fictional set of raw files, or upload your own sources.
2. Set the person/team and review year in **Sources**. Real uploads are parsed first; review file permissions and then choose **Analyse sources**. Supported: UTF-8 MD, TXT, CSV, ICS, JSON. Limits: 1 MB/file, 20 sources, 2,000 entries and 180,000 text characters/review.
3. **My Year** shows evidence-linked narrative and verified counts, with relative dated-entry coverage rather than a made-up energy score.
4. **Discover** unfolds the exact source locations and excerpts, labels confidence and limitations, and tests a user-stated belief. Correct a fact, challenge a claim, remove or mark a source entry private. Re-run analysis after privacy changes or a revised conclusion to refresh the overview. Stale plans/story drafts are cleared.
5. **Ask** uses Gemini and source IDs for follow-up answers. Assistant messages stay in the current UI and clear when data changes.
6. **Next Year** drafts a cited plan based on the findings. Edit and save within the weekly time budget.
7. **My Story** makes independent live AI calls using only story-eligible evidence. Edit, mark chapters private, preview, save and export Markdown. Private chapters and chapters with overlapping citations are omitted; title/subtitle are replaced when any chapter is private.
8. **Trust Centre**: preview privacy limitations, manage private keywords and recognised money-amount masking, clear data, or optionally sign in and save/restore parsed sources to Supabase. Backups are explicit and retained until deleted. Analysis is re-generated after restoring.

Guest mode does not require login. To test optional cloud backups, supply evaluators a dedicated **test account** (create it in Supabase Auth) through the competition submission form, not in the public repository.

## Architecture

- Original Claude handoff UI, with React/TypeScript, Tailwind and original supplied photographs. No design fixtures in the runtime. The journal motion uses supplied still images rather than the handoff's WebGL scene.
- Node HTTP API (Vite middleware for development, a standalone production server).
- Gemini generateContent, model-configurable, JSON schema outputs checked by Zod. Model-generated citation IDs must match records supplied in that request; displayed excerpts are assembled from parsed records by code. A valid reference does not prove the AI interpreted the evidence correctly.
- Guest data is held in per-tab capability sessions on a single Node process, expires after one hour idle, and is lost on restart. Do not use serverless/multiple replicas without replacing session storage.
- Supabase optional source backup with separate RLS-protected owner table. No service-role key. Raw private entries are excluded from Gemini; explicit backups may contain them.
- Server-side request size limits, session separation, origin checks, bounded Gemini calls, safe error messages and source invalidation. No automated model fallback; failures are surfaced.

## Deployment (not yet published)

Use a single persistent Node service (e.g. a container-based host). Build command `npm ci && npm run build`, start `npm start`. Set runtime `HOST=0.0.0.0`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and host-provided `PORT`; expose `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time. The Dockerfile is provided. Use HTTPS; the default CSP allows the configured Footnotes Supabase host. Update it if changing Supabase project. Do not upload any .env.local file to GitHub.

The live project table `public.footnotes_source_backups` was provisioned and tested in the Footnotes project. For a new Supabase project apply `supabase/source-backups.sql` once; do not reapply it to the existing project. The old `footnotes_backups` table is retained untouched.

## Verification

```cmd
npm run typecheck
npm run build
npm test
npm run test:gemini
```

API tests use a test-only injection to check validation and control flow without paying for API calls. This is not used or imported by production. Local browser smoke: start production server with a blank Gemini key before running `node server/browser-smoke.mjs` (uses Chromium provided by the dev dependency; tested on Linux). The live Gemini smoke test requires your own key.

See AUDIT.md for actual results and known limitations. No claim of flawless production operation until the live model, test login, and deployed URL are verified.
