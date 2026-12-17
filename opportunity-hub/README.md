# OpportunityHub

[![Live Website](https://img.shields.io/badge/Live_Website-GitHub_Pages-2ea44f?logo=githubpages&logoColor=white)](https://sonampandey111.github.io/smart-notes-ai/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%7C%20Auth%20%7C%20Storage-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)

---

### 🌐 Official Live Website Link
👉 **Live Application**: **[https://sonampandey111.github.io/smart-notes-ai/](https://sonampandey111.github.io/smart-notes-ai/)**  
*(Click to open OpportunityHub live in any mobile or desktop browser)*

---

A modern, minimal, responsive web application where students discover **Internships**, **Full-time Jobs**, **Freelance Opportunities**, and **Hackathons**, backed completely by **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security).

## Supabase Configuration

- **Dashboard Project:** `https://supabase.com/dashboard/project/uwoysjmrxmkdninciraz`
- **API URL (`VITE_SUPABASE_URL`):** `https://uwoysjmrxmkdninciraz.supabase.co`
- **Publishable Key (`VITE_SUPABASE_PUBLISHABLE_KEY`):** configured in `.env` and `.env.example`.

## Database & Storage Setup

Run [db/schema.sql](db/schema.sql) once in your Supabase SQL Editor (or run the numbered files in `supabase/migrations/` in order):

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
