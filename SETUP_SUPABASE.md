# STEM Scout Supabase Setup

## 1. Create Supabase project

Create a project at https://supabase.com and copy:

- Project URL
- anon public key

## 2. Configure local env

```bash
cp .env.example .env.local
```

Fill:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## 3. Create tables

Open Supabase SQL Editor and run:

```sql
-- paste supabase/schema.sql
```

## 4. Import opportunity data

Use Supabase Table Editor → `opportunities` → Import data from CSV.

Import:

```text
exports/opportunities.csv
```

A JSON export is also available at:

```text
exports/opportunities.json
```

## 5. Run locally

```bash
npm install
npm run dev
```

## Admin/import helper

For now, adding/editing opportunities can be done in Supabase Table Editor:

- Add row manually in `opportunities`
- Edit row fields directly
- Bulk import CSV into `opportunities`
- Export current table from Supabase when needed

Recommended next production upgrade: build a protected `/admin` page with Supabase Auth and role-based write policies.

## Safe fallback behavior

If `.env.local` is missing Supabase credentials, STEM Scout does not crash. It uses the local fallback sample dataset and shows a setup message in the hero.

## Security note

The included RLS policies are demo-friendly and allow public demo writes for saved/applied/alerts. Before production, add Supabase Auth and restrict rows by `auth.uid()`.
