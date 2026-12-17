# OpportunityHub

A modern, minimal, responsive web application where students discover **Internships**, **Full-time Jobs**, **Freelance Opportunities**, and **Hackathons**, backed completely by **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security).

## Supabase Configuration

- **Dashboard Project:** `https://supabase.com/dashboard/project/uwoysjmrxmkdninciraz`
- **API URL (`VITE_SUPABASE_URL`):** `https://uwoysjmrxmkdninciraz.supabase.co`
- **Publishable Key (`VITE_SUPABASE_PUBLISHABLE_KEY`):** configured in `.env` and `.env.example`.

## Database & Storage Setup

Run the SQL migrations in your Supabase SQL Editor (in order from `supabase/migrations/`, or paste `supabase/schema.sql` all at once):

1. `supabase/migrations/001_initial_schema.sql` — Creates `profiles`, `opportunities`, `saved_opportunities`, and `applications` tables, foreign keys, GIN/B-tree indexes, `handle_new_user()` auth trigger, `sync_opportunity_applicants_count()` trigger, and strict RLS policies.
2. `supabase/migrations/002_storage_buckets.sql` — Creates `avatars` (public), `organization-logos` (public), and `resumes` (private, signed URL access for owner & opportunity poster) buckets with owner-scoped storage RLS policies.
3. `supabase/migrations/003_seed_opportunities.sql` — Seeds 16 curated opportunities across all 4 categories.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run lint
npm run build
```
