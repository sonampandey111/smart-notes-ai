-- ============================================================================
-- OpportunityHub — Migration 001: Core Schema, Indexes, Triggers & RLS
-- ============================================================================

-- 1. Utility trigger function for updated_at timestamps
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
-- 2. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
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

-- Automatically create a profile row whenever a new user signs up via Supabase Auth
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
-- 4. SAVED OPPORTUNITIES TABLE (BOOKMARKS)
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

-- Keep opportunities.applicants_count accurate (excluding withdrawn applications)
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

-- Profiles RLS
DROP POLICY IF EXISTS "Profiles are publicly viewable" ON public.profiles;
CREATE POLICY "Profiles are publicly viewable"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;
CREATE POLICY "Users can delete their own profile"
  ON public.profiles FOR DELETE
  USING (auth.uid() = id);

-- Opportunities RLS
DROP POLICY IF EXISTS "Open opportunities are viewable by everyone" ON public.opportunities;
CREATE POLICY "Open opportunities are viewable by everyone"
  ON public.opportunities FOR SELECT
  USING (status = 'open' OR posted_by = auth.uid());

DROP POLICY IF EXISTS "Authenticated users can post opportunities" ON public.opportunities;
CREATE POLICY "Authenticated users can post opportunities"
  ON public.opportunities FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND posted_by = auth.uid());

DROP POLICY IF EXISTS "Authors can update their own opportunities" ON public.opportunities;
CREATE POLICY "Authors can update their own opportunities"
  ON public.opportunities FOR UPDATE
  USING (posted_by = auth.uid())
  WITH CHECK (posted_by = auth.uid());

DROP POLICY IF EXISTS "Authors can delete their own opportunities" ON public.opportunities;
CREATE POLICY "Authors can delete their own opportunities"
  ON public.opportunities FOR DELETE
  USING (posted_by = auth.uid());

-- Saved Opportunities RLS
DROP POLICY IF EXISTS "Users can view their own saved opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can view their own saved opportunities"
  ON public.saved_opportunities FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can bookmark opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can bookmark opportunities"
  ON public.saved_opportunities FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their saved opportunity notes" ON public.saved_opportunities;
CREATE POLICY "Users can update their saved opportunity notes"
  ON public.saved_opportunities FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove their own bookmarks" ON public.saved_opportunities;
CREATE POLICY "Users can remove their own bookmarks"
  ON public.saved_opportunities FOR DELETE
  USING (auth.uid() = user_id);

-- Applications RLS
DROP POLICY IF EXISTS "Applicants and opportunity posters can view applications" ON public.applications;
CREATE POLICY "Applicants and opportunity posters can view applications"
  ON public.applications FOR SELECT
  USING (
    auth.uid() = applicant_id
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id AND o.posted_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated students can submit applications" ON public.applications;
CREATE POLICY "Authenticated students can submit applications"
  ON public.applications FOR INSERT
  WITH CHECK (
    auth.uid() = applicant_id
    AND status = 'submitted'
    AND EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id AND o.status = 'open'
    )
  );

DROP POLICY IF EXISTS "Applicants can update or withdraw their submitted application" ON public.applications;
CREATE POLICY "Applicants can update or withdraw their submitted application"
  ON public.applications FOR UPDATE
  USING (auth.uid() = applicant_id)
  WITH CHECK (
    auth.uid() = applicant_id
    AND status IN ('submitted', 'withdrawn')
  );

DROP POLICY IF EXISTS "Opportunity posters can review applicant statuses" ON public.applications;
CREATE POLICY "Opportunity posters can review applicant statuses"
  ON public.applications FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id AND o.posted_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id AND o.posted_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Applicants can delete their own applications" ON public.applications;
CREATE POLICY "Applicants can delete their own applications"
  ON public.applications FOR DELETE
  USING (auth.uid() = applicant_id);
