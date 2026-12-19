# Footnotes • local challenge build

Use Node 24 and npm. In the extracted folder run npm ci. For live reflection create .env.local beside package.json with GEMINI_API_KEY=your_key_here and optionally GEMINI_MODEL=your_available_model. Never commit that file. Run npm run dev and open the local URL. Restart after changing the key. npm run preview supports the API after npm run build. Keep this server on localhost. A static hosting service alone cannot serve its API.

Footnotes.html is a separate offline preview. Open in a modern browser. No Gemini calls are made there. Refresh clears all session data. Download the story before leaving.

## Demo

1. Explore insights. Compare meeting and completion mentions. Open the original records.
2. Add a correction. In Discover choose Analyse with Gemini, inspect the exact request and confirm. Ask a follow-up. The last two exchanges supply context. Without a key use local observations.
3. Choose Plan this. Reduce the time budget to see a conflict and edit the action.
4. In My story check just the records you want included. Inspect and edit the preview, then download. Uncheck a memory to reset the draft.
5. Start my own year to replace the sample. Try notes, CSV with headers, ICS events, JSON arrays and plain text. Use ISO dates. Undated items belong to the year selected at import. Review them in Sources. No recurrence expansion. Duplicates use normalized text plus date. First 100 search matches shown. Up to 10 files and 5 MB per import, 2 MB each. Local limit 10,000 records and 8 million imported text characters. Gemini accepts 400 short records per request. Exclude records or use Local only for smaller payloads.

## Limits and verification

Analysis requests include private records after confirmation. Local only and excluded entries are omitted. Manually entered questions and priorities also go to Gemini. Shareable entries are used separately for story generation. Review prose for sensitive context. AI citation IDs are checked for existence, meaning and numeric claims need human review. Local observations use keyword counts. Corrections add context and reset generated results. Rerun analysis and update goals manually. Goals are session drafts. No accounts or hosted storage.

Run npm test, npm run lint and npm run build. On Linux after npm run build and node offline.mjs run node smoke.mjs without a Gemini key to test the offline error path. node offline.mjs after build packages the static preview. Claude design handoff uses src/style.css and src/main.tsx. Preserve src/engine.ts, src/ask.ts and the server adapter in vite.config.ts.

## Guided edition

Start on My year. Quick tour has five steps. Explore sample years opens the founder, student and studio team examples. These are fictional datasets. Changing examples clears your session after confirmation. Guide & FAQ searches questions, answers and actions. Trust centre counts current-year permissions and can make all active records local only. Keep this year local resets AI outputs and story edits. Download a reviewed copy first if needed. Clear all years resets the session.

The progress strip tracks actions taken during this review. It does not certify the accuracy of an interpretation. Search results now support Show more records after every 100 matches. See DESIGN_HANDOFF.md for integration.

## Connected edition
The Supabase integration instructions, privacy limits and live Gemini test are
in SUPABASE_SETUP.md. The new cloud controls live in Trust centre. Use the
supplied .env.example to configure the source app. No account is required for
the local review. Cloud sign-in and backups require internet access.
