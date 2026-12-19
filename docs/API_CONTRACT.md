# Footnotes* — backend API contract

The frontend talks to the backend only through `src/services/httpAdapter.ts`.
Base URL: same-origin `/api`. POST /session first, then attach the returned 256-bit session token as X-Footnotes-Session. JSON in, JSON out. Types are in `src/types/domain.ts`.
The backend holds the model API key. Every insight, answer, plan, story and gap must come from a real model call.

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | /health | – | `{ ai: 'ready' \| 'configured' \| 'missing-key' \| 'unreachable', model?, message? }` |
| POST | /sources | JSON `{name, content}` | `Source` |
| GET | /sources | – | `Source[]` |
| PATCH | /sources/:id | `{ permissions }` | `Source` |
| DELETE | /sources/:id | – | 204 |
| POST | /analyze | – | `{ insights, months, warning? }` (runs the AI pipeline over allowed sources) |
| GET | /year | – | `YearOverview \| null` |
| GET | /insights | – | `Insight[]` (each with `evidence[]`; `caveat` required when `confidence = 'thin'`) |
| GET | /gaps | – | `PerceptionGap[]` |
| POST | /gaps | `{ belief }` | `PerceptionGap` (model tests the belief against evidence) |
| POST | /insights/:id/corrections | `CorrectionInput` | `Insight` |
| POST | /insights/:id/challenge | `{ argument }` | `ChallengeResult` |
| POST | /ask | `{ history, question }` | `ChatMessage`, or SSE lines `data: {"token":"…"}` then `data: {"message":ChatMessage}` |
| GET | /plan | – | `NextYearPlan \| null` |
| POST | /plan/generate | `{ weeklyHoursAvailable, intention? }` | `NextYearPlan` |
| PUT | /plan | `NextYearPlan` | `NextYearPlan` |
| GET | /story | – | `Story \| null` |
| POST | /story/generate | `{ tone }` | `Story` (uses only eligible raw source entries) |
| PUT | /story | `Story` | `Story` |
| POST | /story/export | `ExportOptions` | Markdown file download; server excludes private chapters and chapters with overlapping citations. |
| GET / PUT | /privacy | `PrivacySettings` | `PrivacySettings` |
| DELETE | /data | – | 204 |

Errors: `{ message, code? }` with HTTP status. 503 + `code: 'missing-key'` when no model key is configured; the UI shows an honest "engine not configured" state and never fake output.

## Additional endpoints

- GET /profile and PUT /profile: review name, year, individual/team.
- GET /backup and PUT /backup: current session source snapshot; restoring invalidates derived results. The signed-in browser uses Supabase Auth and owner-only RLS for explicit backup persistence.
- POST /session: start a guest session (no model call).

Records marked private or excluded are never provided to Gemini. Analysis is explicit after real upload. Story references are record IDs in the chapter insightIds field (historical name). Health configured is not live verified; ready requires a valid model response.
