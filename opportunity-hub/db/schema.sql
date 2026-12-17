-- ============================================================================
-- OpportunityHub — Complete PostgreSQL Schema, Auth Triggers, RLS & Storage
-- Run this once in Supabase Dashboard -> SQL Editor (Project: uwoysjmrxmkdninciraz)
-- ============================================================================

-- 1. Utility trigger function for updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. PROFILES TABLE (auto-populated when a user signs up in auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  full_name text NOT NULL DEFAULT '',
  headline text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  university text NOT NULL DEFAULT '',
  degree text NOT NULL DEFAULT '',
  graduation_year integer CHECK (graduation_year IS NULL OR (graduation_year >= 1990 AND graduation_year <= 2040)),
  location text NOT NULL DEFAULT '',
  skills text[] NOT NULL DEFAULT '{}',
  interests text[] NOT NULL DEFAULT '{}',
  portfolio_url text NOT NULL DEFAULT '',
  github_url text NOT NULL DEFAULT '',
  linkedin_url text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  resume_url text NOT NULL DEFAULT '',
  resume_filename text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'organizer', 'admin')),
  is_open_to_work boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_graduation_year ON public.profiles(graduation_year);
CREATE INDEX IF NOT EXISTS idx_profiles_skills ON public.profiles USING GIN(skills);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger function: creates a public.profiles row automatically on every signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  resolved_name text;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'student');
  IF requested_role NOT IN ('student', 'organizer') THEN
    requested_role := 'student';
  END IF;

  resolved_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'user_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'preferred_username'), ''),
    ''
  );

  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    resolved_name,
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', ''),
    requested_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(NULLIF(EXCLUDED.email, ''), public.profiles.email),
    full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
    avatar_url = COALESCE(NULLIF(public.profiles.avatar_url, ''), EXCLUDED.avatar_url);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 3. OPPORTUNITIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  posted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  organization text NOT NULL,
  organization_logo_url text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('internship', 'full_time', 'freelance', 'hackathon')),
  work_mode text NOT NULL DEFAULT 'remote' CHECK (work_mode IN ('remote', 'hybrid', 'onsite')),
  location text NOT NULL DEFAULT 'Remote',
  compensation_text text NOT NULL DEFAULT '',
  compensation_min integer,
  compensation_max integer,
  currency text NOT NULL DEFAULT 'USD',
  experience_level text NOT NULL DEFAULT 'entry' CHECK (experience_level IN ('beginner', 'entry', 'intermediate', 'all')),
  duration text NOT NULL DEFAULT '',
  summary text NOT NULL,
  description text NOT NULL,
  requirements text[] NOT NULL DEFAULT '{}',
  perks text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  apply_url text NOT NULL DEFAULT '',
  allow_native_apply boolean NOT NULL DEFAULT true,
  deadline timestamptz,
  starts_at timestamptz,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'draft')),
  applicants_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_opportunities_category_status
  ON public.opportunities(category, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_opportunities_work_mode
  ON public.opportunities(work_mode);
CREATE INDEX IF NOT EXISTS idx_opportunities_deadline
  ON public.opportunities(deadline);
CREATE INDEX IF NOT EXISTS idx_opportunities_posted_by
  ON public.opportunities(posted_by);
CREATE INDEX IF NOT EXISTS idx_opportunities_featured
  ON public.opportunities(is_featured, created_at DESC) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_opportunities_tags
  ON public.opportunities USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_opportunities_search
  ON public.opportunities USING GIN(
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(organization, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(description, ''))
  );

DROP TRIGGER IF EXISTS trg_opportunities_updated_at ON public.opportunities;
CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. SAVED OPPORTUNITIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, opportunity_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_opportunities_user_id
  ON public.saved_opportunities(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_opportunities_opp_id
  ON public.saved_opportunities(opportunity_id);

-- ============================================================================
-- 5. APPLICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cover_letter text NOT NULL DEFAULT '',
  resume_url text NOT NULL DEFAULT '',
  resume_filename text NOT NULL DEFAULT '',
  portfolio_url text NOT NULL DEFAULT '',
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'reviewing', 'shortlisted', 'interview', 'accepted', 'rejected', 'withdrawn')),
  reviewer_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, applicant_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_applicant
  ON public.applications(applicant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_opportunity
  ON public.applications(opportunity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_status
  ON public.applications(status);

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_opportunity_applicants_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_opp_id uuid;
BEGIN
  target_opp_id := COALESCE(NEW.opportunity_id, OLD.opportunity_id);
  UPDATE public.opportunities
  SET applicants_count = (
    SELECT COUNT(*)::integer
    FROM public.applications
    WHERE opportunity_id = target_opp_id
      AND status <> 'withdrawn'
  )
  WHERE id = target_opp_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_applications_count_sync ON public.applications;
CREATE TRIGGER trg_applications_count_sync
  AFTER INSERT OR UPDATE OF status OR DELETE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.sync_opportunity_applicants_count();

-- ============================================================================
-- 6. GRANTS & ROW LEVEL SECURITY (RLS)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.profiles, public.opportunities TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.opportunities, public.saved_opportunities, public.applications TO authenticated;
GRANT ALL ON public.profiles, public.opportunities, public.saved_opportunities, public.applications TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are publicly viewable" ON public.profiles;
CREATE POLICY "Profiles are publicly viewable"
  ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;
CREATE POLICY "Users can delete their own profile"
  ON public.profiles FOR DELETE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Open opportunities are viewable by everyone" ON public.opportunities;
CREATE POLICY "Open opportunities are viewable by everyone"
  ON public.opportunities FOR SELECT USING (status = 'open' OR posted_by = auth.uid());

DROP POLICY IF EXISTS "Authenticated users can post opportunities" ON public.opportunities;
CREATE POLICY "Authenticated users can post opportunities"
  ON public.opportunities FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND posted_by = auth.uid());

DROP POLICY IF EXISTS "Authors can update their own opportunities" ON public.opportunities;
CREATE POLICY "Authors can update their own opportunities"
  ON public.opportunities FOR UPDATE USING (posted_by = auth.uid()) WITH CHECK (posted_by = auth.uid());

DROP POLICY IF EXISTS "Authors can delete their own opportunities" ON public.opportunities;
CREATE POLICY "Authors can delete their own opportunities"
  ON public.opportunities FOR DELETE USING (posted_by = auth.uid());

DROP POLICY IF EXISTS "Users can view their own saved opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can view their own saved opportunities"
  ON public.saved_opportunities FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can bookmark opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can bookmark opportunities"
  ON public.saved_opportunities FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their saved opportunity notes" ON public.saved_opportunities;
CREATE POLICY "Users can update their saved opportunity notes"
  ON public.saved_opportunities FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove their own bookmarks" ON public.saved_opportunities;
CREATE POLICY "Users can remove their own bookmarks"
  ON public.saved_opportunities FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Applicants and opportunity posters can view applications" ON public.applications;
CREATE POLICY "Applicants and opportunity posters can view applications"
  ON public.applications FOR SELECT
  USING (
    auth.uid() = applicant_id
    OR EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.posted_by = auth.uid())
  );

DROP POLICY IF EXISTS "Authenticated students can submit applications" ON public.applications;
CREATE POLICY "Authenticated students can submit applications"
  ON public.applications FOR INSERT
  WITH CHECK (
    auth.uid() = applicant_id
    AND status = 'submitted'
    AND EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.status = 'open')
  );

DROP POLICY IF EXISTS "Applicants can update or withdraw their submitted application" ON public.applications;
CREATE POLICY "Applicants can update or withdraw their submitted application"
  ON public.applications FOR UPDATE
  USING (auth.uid() = applicant_id)
  WITH CHECK (auth.uid() = applicant_id AND status IN ('submitted', 'withdrawn'));

DROP POLICY IF EXISTS "Opportunity posters can review applicant statuses" ON public.applications;
CREATE POLICY "Opportunity posters can review applicant statuses"
  ON public.applications FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.posted_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.posted_by = auth.uid()));

DROP POLICY IF EXISTS "Applicants can delete their own applications" ON public.applications;
CREATE POLICY "Applicants can delete their own applications"
  ON public.applications FOR DELETE USING (auth.uid() = applicant_id);

-- ============================================================================
-- 7. STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('resumes', 'resumes', false, 10485760, ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('organization-logos', 'organization-logos', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Avatar images are publicly readable" ON storage.objects;
CREATE POLICY "Avatar images are publicly readable"
  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Organization logos are publicly readable" ON storage.objects;
CREATE POLICY "Organization logos are publicly readable"
  ON storage.objects FOR SELECT USING (bucket_id = 'organization-logos');

DROP POLICY IF EXISTS "Users can upload organization logos" ON storage.objects;
CREATE POLICY "Users can upload organization logos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'organization-logos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can update organization logos" ON storage.objects;
CREATE POLICY "Users can update organization logos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'organization-logos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can delete organization logos" ON storage.objects;
CREATE POLICY "Users can delete organization logos"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'organization-logos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users and reviewers can read resumes" ON storage.objects;
CREATE POLICY "Users and reviewers can read resumes"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1 FROM public.applications a
        JOIN public.opportunities o ON o.id = a.opportunity_id
        WHERE a.resume_url = name AND o.posted_by = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Users can upload their own resumes" ON storage.objects;
CREATE POLICY "Users can upload their own resumes"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can update their own resumes" ON storage.objects;
CREATE POLICY "Users can update their own resumes"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can delete their own resumes" ON storage.objects;
CREATE POLICY "Users can delete their own resumes"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- 8. SEED CURATED OPPORTUNITIES
-- ============================================================================
INSERT INTO public.opportunities (
  id, title, organization, category, work_mode, location,
  compensation_text, compensation_min, compensation_max, currency,
  experience_level, duration, summary, description,
  requirements, perks, tags, apply_url, allow_native_apply,
  deadline, starts_at, is_featured, status
) VALUES
(
  '10000000-0000-4000-8000-000000000001',
  'Software Engineering Intern (Core Infrastructure)',
  'Stripe',
  'internship', 'hybrid', 'San Francisco, CA',
  '$56/hr + Housing', 56, 60, 'USD', 'entry', '12 Weeks (Summer)',
  'Build high-throughput distributed payment APIs alongside Stripe core infrastructure mentors.',
  'Join Stripe''s Core Infrastructure group for a 12-week summer internship. You will own a scoped production project spanning API reliability, observability, and low-latency data pipelines, shipping real code to millions of businesses worldwide.',
  ARRAY['Currently pursuing BS/MS in CS or related field', 'Strong fluency in TypeScript, Go, Ruby, or Java', 'Foundational understanding of databases and REST APIs'],
  ARRAY['Corporate housing stipend', '1:1 staff engineer mentorship', 'Return offer eligibility'],
  ARRAY['TypeScript', 'Go', 'Distributed Systems', 'PostgreSQL'],
  'https://stripe.com/jobs/university', true, now() + interval '24 days', now() + interval '95 days', true, 'open'
),
(
  '10000000-0000-4000-8000-000000000002',
  'Product Design Intern',
  'Figma',
  'internship', 'hybrid', 'New York, NY',
  '$50/hr + Relocation', 50, 54, 'USD', 'entry', '12 Weeks',
  'Shape collaborative design workflows, design systems, and multiplayer canvas interactions.',
  'Work directly with Figma''s product designers, researchers, and prototypers to explore new creative tools for the next generation of builders. You will run user interviews, craft high-fidelity prototypes, and ship UI improvements.',
  ARRAY['Portfolio demonstrating product thinking and interaction craft', 'Comfort with Figma prototyping and design tokens', 'Graduating between Dec 2026 and June 2028'],
  ARRAY['Relocation & transit support', 'Design critiques with leadership', 'Equipment stipends'],
  ARRAY['Product Design', 'Figma', 'Prototyping', 'Design Systems'],
  'https://figma.com/careers', true, now() + interval '18 days', now() + interval '90 days', true, 'open'
),
(
  '10000000-0000-4000-8000-000000000003',
  'DX Engineering Intern',
  'Vercel',
  'internship', 'remote', 'Remote (Global)',
  '$48/hr', 48, 52, 'USD', 'entry', '10–12 Weeks',
  'Improve Next.js templates, edge runtime tooling, and developer documentation.',
  'Help make frontend and full-stack deployment effortless. As a DX Engineering Intern, you will build open-source starter kits, benchmark build speeds, and collaborate with developer advocates to resolve real community friction.',
  ARRAY['Experience with React, Next.js, and modern TypeScript', 'Track record of open-source contributions or side projects', 'Clear written communication'],
  ARRAY['100% remote flexibility', 'MacBook Pro loaner', 'Open-source sponsorship'],
  ARRAY['Next.js', 'React', 'TypeScript', 'Edge'],
  'https://vercel.com/careers', true, now() + interval '14 days', now() + interval '60 days', false, 'open'
),
(
  '10000000-0000-4000-8000-000000000004',
  'Machine Learning Research Intern',
  'Hugging Face',
  'internship', 'remote', 'Remote (EU / US)',
  '$45/hr', 45, 50, 'USD', 'intermediate', '16 Weeks',
  'Contribute to open-weight multimodal evaluation benchmarks and efficient fine-tuning recipes.',
  'Collaborate with open-source ML researchers on dataset curation, quantization techniques, and open evaluation harnesses published directly to the Hub.',
  ARRAY['Hands-on PyTorch and Transformers experience', 'Familiarity with LoRA, quantization, or eval harnesses', 'Enrolled in BS/MS/PhD program'],
  ARRAY['Dedicated A100/H100 compute budget', 'Co-authorship opportunities', 'Flexible hours'],
  ARRAY['PyTorch', 'Transformers', 'LLMs', 'Python'],
  'https://huggingface.co/jobs', true, now() + interval '30 days', now() + interval '75 days', false, 'open'
),
(
  '20000000-0000-4000-8000-000000000001',
  'Junior Product Engineer',
  'Linear',
  'full_time', 'remote', 'Remote (US / Europe)',
  '$130k – $165k + Equity', 130000, 165000, 'USD', 'entry', 'Full-Time',
  'Craft ultra-fast, keyboard-first web interfaces and sync engines for modern software teams.',
  'Linear is hiring early-career engineers with obsessive attention to craft, animation timing, and local-first state sync. You will own full features from database schema to sub-frame UI polish.',
  ARRAY['Strong command of TypeScript, React, and CSS architecture', 'Shipped polished web products or tools independently', 'High product taste and ownership'],
  ARRAY['Meaningful equity package', 'Annual team offsites', 'Home office budget'],
  ARRAY['TypeScript', 'React', 'Local-First', 'UI Craft'],
  'https://linear.app/careers', true, now() + interval '40 days', null, true, 'open'
),
(
  '20000000-0000-4000-8000-000000000002',
  'New Grad Solutions Engineer',
  'Supabase',
  'full_time', 'remote', 'Remote (Worldwide)',
  '$110k – $135k + Equity', 110000, 135000, 'USD', 'entry', 'Full-Time',
  'Help startups architect scalable Postgres, Auth, RLS, and Edge Function stacks.',
  'Bridge engineering and customer success by building reference architectures, debugging complex SQL/RLS policies, and guiding technical founders from prototype to production.',
  ARRAY['Solid PostgreSQL, SQL, and Row Level Security fundamentals', 'Experience building full-stack apps with React or Next.js', 'Empathetic technical communicator'],
  ARRAY['Async-first remote culture', 'Health & wellness stipend', 'Open-source community impact'],
  ARRAY['PostgreSQL', 'Supabase', 'RLS', 'TypeScript'],
  'https://supabase.com/careers', true, now() + interval '35 days', null, true, 'open'
),
(
  '20000000-0000-4000-8000-000000000003',
  'Associate Full-Stack Engineer (New Grad)',
  'Notion',
  'full_time', 'hybrid', 'San Francisco, CA',
  '$140k – $165k + Equity', 140000, 165000, 'USD', 'entry', 'Full-Time',
  'Build collaborative blocks, AI workflows, and real-time document infrastructure.',
  'Join Notion''s New Grad engineering cohort. Rotate across product surfaces including Notion AI, collaborative editing, and high-scale backend services.',
  ARRAY['BS/MS graduate (2025–2027)', 'Proficiency in TypeScript, React, Node.js, or SQL', 'Strong CS fundamentals and collaborative mindset'],
  ARRAY['Comprehensive health coverage', 'Daily catered meals', 'Learning & book budget'],
  ARRAY['TypeScript', 'React', 'Node.js', 'AI'],
  'https://notion.so/careers', true, now() + interval '28 days', null, false, 'open'
),
(
  '20000000-0000-4000-8000-000000000004',
  'Junior Data & Analytics Engineer',
  'PostHog',
  'full_time', 'remote', 'Remote (GMT-5 to GMT+3)',
  '$105k – $130k', 105000, 130000, 'USD', 'entry', 'Full-Time',
  'Design ClickHouse pipelines, product analytics queries, and self-serve experimentation tools.',
  'Work inside a transparent, engineer-led startup building the all-in-one open-source product OS. Ship SQL query builders, session replay optimizations, and data connectors.',
  ARRAY['Strong SQL and Python data modeling skills', 'Interest in product analytics and event pipelines', 'Comfortable working autonomously in public'],
  ARRAY['Transparent compensation', 'Unlimited PTO with minimum', 'Annual company retreat'],
  ARRAY['SQL', 'Python', 'ClickHouse', 'Analytics'],
  'https://posthog.com/careers', true, now() + interval '45 days', null, false, 'open'
),
(
  '30000000-0000-4000-8000-000000000001',
  'SaaS Marketing Website & Interactive Demo',
  'Chronicle Labs',
  'freelance', 'remote', 'Remote',
  '$3,200 Fixed', 3200, 3200, 'USD', 'intermediate', '3 Weeks',
  'Build a responsive, minimal landing experience with interactive product previews in React + Tailwind.',
  'We are launching our seed-stage developer analytics tool and need a sharp student/freelance engineer-designer to convert our Figma wireframes into a fast, accessible marketing site with interactive micro-demos.',
  ARRAY['2+ shipped Tailwind / React / Framer Motion sites', 'Sharp eye for typography and responsive spacing', 'Available for async check-ins twice weekly'],
  ARRAY['50% upfront milestone', 'Featured credit & case study', 'Potential retainer'],
  ARRAY['React', 'Tailwind CSS', 'Motion', 'Frontend'],
  '', true, now() + interval '10 days', now() + interval '14 days', true, 'open'
),
(
  '30000000-0000-4000-8000-000000000002',
  'AI Study Flashcard Chrome Extension MVP',
  'ScholarFlow',
  'freelance', 'remote', 'Remote',
  '$2,400 Fixed', 2400, 2400, 'USD', 'entry', '4 Weeks',
  'Develop a Manifest V3 browser extension that turns highlighted web articles into spaced-repetition cards.',
  'Looking for a student builder to architect a clean Manifest V3 Chrome extension using TypeScript, Vite, and Supabase Auth + sync. Designs and API specs are ready.',
  ARRAY['Experience with Chrome Extension Manifest V3 APIs', 'TypeScript + React popup/sidepanel experience', 'Clean modular code with basic tests'],
  ARRAY['Flexible student schedule', 'Milestone-based payouts', 'Letter of recommendation available'],
  ARRAY['Chrome Extension', 'TypeScript', 'Supabase', 'React'],
  '', true, now() + interval '12 days', now() + interval '20 days', false, 'open'
),
(
  '30000000-0000-4000-8000-000000000003',
  'Mobile FinTech Expense Tracker UI Prototype',
  'Kora Pay Studio',
  'freelance', 'remote', 'Remote',
  '$40/hr (~60 hrs)', 2400, 2400, 'USD', 'entry', '1 Month',
  'Implement a sleek student budgeting & split-expense mobile prototype in React Native / Expo.',
  'Build 8 core screens with smooth gestures, dark/light theme support, and Supabase Realtime group expense syncing for an upcoming user-testing sprint.',
  ARRAY['React Native (Expo) + TypeScript portfolio sample', 'Understanding of mobile navigation and charts', 'Reliable weekly delivery'],
  ARRAY['Paid weekly via invoice', 'Portfolio usage rights', 'Fast feedback loop'],
  ARRAY['React Native', 'Expo', 'TypeScript', 'UI/UX'],
  '', true, now() + interval '16 days', now() + interval '22 days', false, 'open'
),
(
  '30000000-0000-4000-8000-000000000004',
  'Python Data Scraper & Automated Notion Digest',
  'Atlas Ventures',
  'freelance', 'remote', 'Remote',
  '$1,500 Fixed', 1500, 1500, 'USD', 'beginner', '2 Weeks',
  'Write a clean Python pipeline aggregating university research grants and syncing weekly to Notion.',
  'Small, well-defined freelance contract ideal for a student strong in Python, Playwright/httpx, and REST webhooks. Includes clear acceptance tests.',
  ARRAY['Proficiency in Python 3.11+ and HTTP APIs', 'Clean error handling and scheduling via GitHub Actions', 'Clear documentation'],
  ARRAY['Great first paid contract', 'Direct founder feedback', 'Clear spec'],
  ARRAY['Python', 'APIs', 'Automation', 'GitHub Actions'],
  '', true, now() + interval '9 days', now() + interval '12 days', false, 'open'
),
(
  '40000000-0000-4000-8000-000000000001',
  'Global AI Builders Weekend',
  'Supabase × YC Alumni',
  'hackathon', 'hybrid', 'San Francisco & Online',
  '$50,000 Prize Pool', 50000, 50000, 'USD', 'all', '48 Hours',
  'Build and launch an AI-native web app using Postgres, pgvector, and Realtime in 48 hours.',
  'Compete solo or in teams of up to 4 students. Mentors from top AI startups will host office hours all weekend. Winners receive cash prizes, cloud credits, and fast-track founder interviews.',
  ARRAY['Open to all university students and recent grads', 'Teams of 1–4 builders', 'Ship a live deployed URL + 3-minute demo video'],
  ARRAY['$50k cash & compute prizes', 'Free API credits for all participants', 'Direct recruiter & VC showcase'],
  ARRAY['AI', 'PostgreSQL', 'Full-Stack', '48h Sprint'],
  'https://supabase.com/events', true, now() + interval '15 days', now() + interval '20 days', true, 'open'
),
(
  '40000000-0000-4000-8000-000000000002',
  'TreeHacks University Innovation Hack',
  'Stanford ACM & Partners',
  'hackathon', 'onsite', 'Palo Alto, CA',
  '$35,000 in Prizes + Travel', 35000, 35000, 'USD', 'all', '36 Hours',
  'Flagship student hackathon focused on HealthTech, Climate, Education, and Developer Tools.',
  'Join 1,000+ student engineers, designers, and hardware hackers for 36 hours of building, workshops, and live judging. Travel reimbursements available for accepted applicants.',
  ARRAY['Valid university student ID (undergrad or grad)', 'Beginner-friendly tracks available', 'Code must be written during the event'],
  ARRAY['Travel grants up to $400', 'Hardware lab access', 'Meals & swag included'],
  ARRAY['HealthTech', 'ClimateTech', 'DevTools', 'In-Person'],
  'https://treehacks.com', true, now() + interval '21 days', now() + interval '45 days', true, 'open'
),
(
  '40000000-0000-4000-8000-000000000003',
  'Climate & Sustainability Data Challenge',
  'TerraLab Foundation',
  'hackathon', 'remote', 'Remote (Global)',
  '$18,000 Grants + Mentorship', 18000, 18000, 'USD', 'beginner', '7 Days',
  'Use open satellite and grid datasets to prototype actionable local climate resilience tools.',
  'A week-long async global hackathon welcoming data scientists, GIS enthusiasts, and frontend storytellers. Submit interactive dashboards, ML forecasts, or community alert apps.',
  ARRAY['Open globally to students aged 16+', 'Use provided open climate datasets or public APIs', 'Submit open-source GitHub repo'],
  ARRAY['Seed grants for top 5 teams', '12-week climate incubator mentorship', 'Verified certificates'],
  ARRAY['Data Science', 'Python', 'Climate', 'Visualization'],
  '', true, now() + interval '19 days', now() + interval '25 days', false, 'open'
),
(
  '40000000-0000-4000-8000-000000000004',
  'Design & Micro-Interaction Jam',
  'Read.cv & Friends',
  'hackathon', 'remote', 'Remote (Global)',
  '$10,000 + Pro Subscriptions', 10000, 10000, 'USD', 'all', '72 Hours',
  'A weekend design-engineering jam celebrating typography, accessibility, and tactile web craft.',
  'Pair a designer with a frontend developer (or go solo!) to craft a delightful single-purpose web utility over one weekend. Judged on usability, craft, and keyboard accessibility.',
  ARRAY['Any student designer or frontend developer', 'Must run smoothly in modern browsers with zero login wall', 'Accessible & responsive'],
  ARRAY['Cash awards across 4 categories', 'Portfolio spotlight', 'Design mentor feedback'],
  ARRAY['Design', 'CSS', 'Accessibility', 'React'],
  '', true, now() + interval '11 days', now() + interval '17 days', false, 'open'
)
ON CONFLICT (id) DO NOTHING;
