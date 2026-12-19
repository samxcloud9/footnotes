# Footnotes integration and functional audit

Date: 19 December 2026 (IST).

## Observed results

- Existing user installation: npm ci, 206 packages, 0 vulnerabilities reported by npm.
- Final local TypeScript check and production build: passed.
- Automated API suite: five tests passed (parser formats, private/excluded filtering, provider error handling, no-key response and session isolation, complete API workflow using an explicitly test-only injected model).
- Browser smoke with real running production server and no Gemini key: passed on desktop/mobile (landing, upload, missing-key state, guest navigation, cloud controls, delete, no uncaught page errors).
- Supabase Footnotes project: ACTIVE_HEALTHY. New source backup table created with RLS and authenticated-only grants. Transactional SQL test passed owner CRUD, denied cross-owner CRUD and owner reassignment, and denied anon access; rolled back all test data. Supabase security advisors returned no findings.
- No actual Gemini key was available to the workspace. Live generated output and real Supabase browser-login/backup roundtrip remain unverified. User must run npm run test:gemini and test the optional cloud flow.
- No public deployment or Github push yet. The previous GitHub connection reported the wrong account and was disconnected at the user's request.

## Security and functional decisions

- No fixture-generated insights; production requests go to Gemini only. The supplied design-preview fixture code was removed completely. Test-only synthetic inputs/outputs are never used by production.
- Private entries and keyword matches excluded before all model calls; source-level story restrictions applied before new story generation. Exact evidence IDs validated on server; quotes come from record text, not model. Confidence lowered for sparse evidence, plain caveats displayed. Citation validation is not semantic fact verification.
- No unmeasured energy ratings. Chart uses relative record counts and coverage. Exact total counts calculated in code.
- All use of Gemini requires deliberate user action, with a pre-analysis upload review. Sample persona data labelled fictional.
- Source changes, privacy settings, and corrections invalidate stale derived artifacts. Mark-private/removal retracts affected conclusions; re-analysis is needed. User-provided correction context is treated as context, not a verified source.
- Private chapter export omits private and shared-citation chapters, hides title/subtitle when private chapters exist. User-authored text should still be checked before sharing; semantic redaction of unrelated paraphrases cannot be guaranteed.
- Model key server-only. Source limits, random 256-bit session capabilities, same-origin requests, global and per-session AI rate limits, no secrets or raw model errors logged.
- Guest data held in process memory; session expires after one hour inactivity, server restart clears it. No claim of automatic cloud expiry. Optional owner-only source backup stored until explicitly deleted; no generated results in backup. No automatic name redaction, only explicit keywords and limited recognised currency/amount-field masking.
- Clipboard/share links and PNG/PDF export are not advertised or implemented; functioning Markdown export is the only export path.
- No external testimonials or fake metrics.
- Claude's photographic design language preserved. WebGL scene replaced by a CSS crossfade using the handoff photos to avoid requiring its unavailable dependency; fonts fall back when Google Fonts cannot load. Responsive checks are functional smoke checks, not a full WCAG conformance audit.
- API guest sessions do not survive host restart and cannot be distributed across instances. Deployment should remain a single process with HTTPS. Rate limits are in-memory and not sufficient for high-volume public traffic; use host/API gateway limits for broader rollout.
- Dependency audit cached/offline in workspace; run a fresh online npm audit on the user's machine before submission.
