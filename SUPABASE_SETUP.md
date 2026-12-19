# Footnotes cloud connection and live AI verification

Project Footnotes, Mumbai, in samxcloud9's Org. Project ID ufegbkgkpwnryotvgmjs.
Project URL and browser-safe publishable API key are set in .env.example.
No service-role key is needed. The SQL schema is already applied on this project.
The SQL and transactional regression fixture are in supabase/. The fixture rolls
back and creates no lasting test users or records.

## Windows CMD
Extract Footnotes_Connected.zip into a new directory. Open CMD there.
Run:

```bat
npm ci
copy .env.example .env.local
notepad .env.local
```

If .env.local already exists, open it directly or keep the existing Gemini key.
Paste your own key after GEMINI_API_KEY=, save and close Notepad. Leave the
VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY lines unchanged.
Do not share .env.local, put the key in a public VITE variable, or commit it.
Then run:

```bat
npm run test:gemini
npm run dev
```

The first command calls the real local AI endpoint with one synthetic record.
A PASS is the actual live Gemini response and a valid evidence reference.
If it fails, review your key, model, connectivity and quota. Run only one local
dev instance for the selected port.

## Cloud test path
Open Trust centre. Create an optional account and confirm your email if prompted,
or sign in with an existing account. Guest review requires no credentials.
Cloud backup saves just the selected year's eligible memories after explicit
confirmation. Private and shareable records may be included, local-only and
excluded records and restricted linked corrections are blocked. Data API RLS
restricts all four CRUD operations to the owner. No automatically saved goals,
AI responses or drafts. Restore merges with existing records, preferring local
IDs. Use Delete cloud backup before removing sensitive content from a saved copy
or replace it with the new allowed data. Local changes do not recall a past save.

The remote policy checks used temporary authenticated test identities entirely
within a rolled-back SQL transaction. Anonymous Data API request returned HTTP
401. Security advisor reported no findings. Full Supabase email verification,
sign-in and save/restore with real evaluator credentials are still pending.
No live Gemini call was made because the API key was blank.

Deployment is intentionally held until design integration.
