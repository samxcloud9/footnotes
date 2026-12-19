# Footnotes · handoff to Claude

Use the working React app as the design source. Run npm ci and npm run dev on Node 24. Open the URL printed by Vite. Edit src/style.css and src/guide.css first. Preserve accessible names and state transitions when changing markup. The offline file is generated. Rebuild after changes with npm run build and node offline.mjs.

## Components and responsibilities

- src/main.tsx owns session data, year, context, dialog, permissions, corrections and drafts. My year is the first screen. Keep Explore insights, Add memories, Quick tour and example selection reachable immediately.
- src/Guide.tsx supplies Examples, Tour, Progress, Guide and Trust. Keep the callbacks to real screens. Progress describes completed interactions only. Do not turn it into a personal score.
- src/cases.ts supplies three fictional record sets and evidence-linked questions. Avoid using the sample descriptions as real endorsements.
- src/engine.ts calculates keyword counts and resolves correction privacy. src/ask.ts builds a user-reviewable request. guard.ts and vite.config.ts handle server validation. Preserve those boundaries.
- The leafy-green workspace and illustrated sunrise are provisional. Retain the original SVG or replace it with a local licensed asset. Preserve contrast, subdued motion and compact mobile navigation. The chart needs an accessible button per month.

## Regression path

Try all examples. Check that switching requires confirmation. In the studio case inspect July, add a correction, create a goal and choose a story memory. In Trust centre switch the year to local only. Verify the old story is gone and no AI packet is available. Test FAQ search for privacy and open its shortcut. Keep all interactions keyboard accessible.

Run npm run lint, npm test and npm run build. Then node offline.mjs. In Linux run node smoke.mjs without a live key. Check 390, 768, 1280 and 1600 px. Keep the demo local.

## Brand direction

Use Footnotes* with the eight-spoke mark in src/brand.tsx and the layout in src/brand.css. The star at the end of a finding is a real button. Keep the accessible name, focus ring and numbered evidence panel. Never attach a citation mark to an unsupported claim. The wordmark and favicon are decorative.

- Personal opening — Your life is more than its headlines.
- Team opening — Your team’s year goes beyond the milestones.
- Privacy — Some moments are yours alone.
- Planning — What deserves a place in next year’s story?
- Pitch close — We built Footnotes because the things that shape our lives rarely make the headlines.

Use a warm editorial voice. Keep the short path to real records. No real-world testimonials or trademark clearance are implied. Test before presenting with a new data source.

## Supabase connection
Keep the Trust centre's CloudPanel (src/CloudPanel.tsx) and its real callbacks.
The provider and validation modules are src/cloud-client.ts and
src/cloud-data.ts. Preserve user consent, session-only sign-in, source privacy
filtering, backup deletion, and optional guest access. See SUPABASE_SETUP.md.
Do not change the database or deploy while the design is pending.
