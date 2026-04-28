# rosomia

Next.js + TypeScript MVP for comparing Korean rotation dating events.

## Environment

Create `.env` from `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ADMIN_PASSWORD=...
ADMIN_SESSION_SECRET=...
```

Generate admin secrets with:

```bash
openssl rand -base64 32
```

Use a memorable owner-only value for `ADMIN_PASSWORD`, and use the generated random value for `ADMIN_SESSION_SECRET`.

## Supabase setup

The app expects the Supabase schema in:

```text
supabase/migrations/001_initial_schema.sql
```

If the browser/dev console shows a warning like:

```text
PGRST205: Could not find the table 'public.events' in the schema cache
```

then the Supabase project is connected, but the migration has not been applied yet.

Apply the migration either by:

1. Opening the Supabase project SQL editor.
2. Pasting and running `supabase/migrations/001_initial_schema.sql`.
3. Optionally running `supabase/seed.sql` for sample records.

Or by using the Supabase CLI if your project is linked locally.

## Event parsing pipeline

The current app intentionally does **not** try to parse Instagram/blog/event pages with brittle hard-coded logic.
Those channels are usually promotional, unstructured, and inconsistent, so deterministic parsing should be used only
for stable sources with predictable markup.

Use `docs/event-import-json-format.md` as the canonical copy/paste format for admin JSON imports.

Recommended MVP pipeline:

1. Admin reviews/approves a monitoring channel in `/admin`.
2. Admin copies the source content or exported text/images into an LLM workflow.
3. LLM extracts event data into this structured JSON shape:

```json
{
  "events": [
    {
      "title": "강남 직장인 로테이션",
      "date": "2026-05-20",
      "region": "서울 강남",
      "applicationUrl": "https://example.com/apply",
      "sourceUrl": "https://example.com/source",
      "priceMan": 55000,
      "priceWoman": 35000,
      "ageManMin": 28,
      "ageManMax": 34,
      "ageWomanMin": 26,
      "ageWomanMax": 32,
      "capacity": 16,
      "concept": "직장인 와인바",
      "genderPriceNotes": "성별 가격 상이"
    }
  ]
}
```

4. Admin opens `/admin` directly, selects the approved source channel, then uploads or pastes the JSON.
5. The server validates required fields and inserts events.
6. Events missing required fields are stored as `incomplete` and excluded from the public listing until fixed.

This keeps LLM extraction outside the trusted write path: the LLM produces a reviewable JSON artifact, and the admin
page validates/imports it under the approved-channel governance model.

## Development

```bash
npm install
npm run dev
```

Verification:

```bash
npm test
npm run lint
npm run build
npm audit --audit-level=moderate
npx tsc --noEmit --project tsconfig.json
```
