import { isSchemaMissingError, supabase } from './supabase';
import type {
  Application,
  ApplicationStatus,
  ExperienceLevel,
  Opportunity,
  OpportunityCategory,
  OpportunityStatus,
  SavedOpportunity,
  WorkMode,
} from '../types/database';

export interface OpportunityFilters {
  category?: OpportunityCategory | 'all';
  workMode?: WorkMode | 'all';
  experienceLevel?: ExperienceLevel | 'all';
  search?: string;
  tag?: string;
  sort?: 'featured' | 'newest' | 'deadline';
}

export async function fetchOpportunities(
  filters: OpportunityFilters = {}
): Promise<{ items: Opportunity[]; schemaMissing: boolean }> {
  let query = supabase
    .from('opportunities')
    .select(
      '*, poster:profiles!opportunities_posted_by_fkey(id, full_name, avatar_url, headline)'
    )
    .eq('status', 'open');

  if (filters.category && filters.category !== 'all') {
    query = query.eq('category', filters.category);
  }
  if (filters.workMode && filters.workMode !== 'all') {
    query = query.eq('work_mode', filters.workMode);
  }
  if (filters.experienceLevel && filters.experienceLevel !== 'all') {
    query = query.eq('experience_level', filters.experienceLevel);
  }
  if (filters.tag && filters.tag.trim()) {
    query = query.contains('tags', [filters.tag.trim()]);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().replace(/[,%]/g, '');
    query = query.or(
      `title.ilike.%${q}%,organization.ilike.%${q}%,summary.ilike.%${q}%,location.ilike.%${q}%`
    );
  }

  if (filters.sort === 'deadline') {
    query = query.order('deadline', { ascending: true, nullsFirst: false });
  } else if (filters.sort === 'newest') {
    query = query.order('created_at', { ascending: false });
  } else {
    query = query
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });
  }

  const { data, error } = await query;

  if (error) {
    if (isSchemaMissingError(error)) {
      return { items: [], schemaMissing: true };
    }
    throw error;
  }

  return { items: (data || []) as Opportunity[], schemaMissing: false };
}

export async function fetchOpportunityById(id: string): Promise<Opportunity | null> {
  const { data, error } = await supabase
    .from('opportunities')
    .select(
      '*, poster:profiles!opportunities_posted_by_fkey(id, full_name, avatar_url, headline)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return (data as Opportunity | null) ?? null;
}

export interface CreateOpportunityInput {
  posted_by: string;
  title: string;
  organization: string;
  organization_logo_url?: string;
  category: OpportunityCategory;
  work_mode: WorkMode;
  location: string;
  compensation_text: string;
  experience_level: ExperienceLevel;
  duration: string;
  summary: string;
  description: string;
  requirements: string[];
  perks: string[];
  tags: string[];
  apply_url: string;
  allow_native_apply: boolean;
  deadline: string | null;
  starts_at: string | null;
  status?: OpportunityStatus;
}

export async function createOpportunity(input: CreateOpportunityInput): Promise<Opportunity> {
  const { data, error } = await supabase
    .from('opportunities')
    .insert({
      ...input,
      status: input.status ?? 'open',
    })
    .select()
    .single();

  if (error) throw error;
  return data as Opportunity;
}

export async function updateOpportunity(
  id: string,
  patch: Partial<Opportunity>
): Promise<Opportunity> {
  const { data, error } = await supabase
    .from('opportunities')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as Opportunity;
}

export async function deleteOpportunity(id: string): Promise<void> {
  const { error } = await supabase.from('opportunities').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchSavedOpportunityIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('saved_opportunities')
    .select('opportunity_id')
    .eq('user_id', userId);

  if (error) {
    if (isSchemaMissingError(error)) return new Set();
    throw error;
  }

  return new Set((data || []).map((row) => row.opportunity_id as string));
}

export async function fetchSavedOpportunities(userId: string): Promise<SavedOpportunity[]> {
  const { data, error } = await supabase
    .from('saved_opportunities')
    .select('*, opportunity:opportunities(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as SavedOpportunity[];
}

export async function toggleSaveOpportunity(
  userId: string,
  opportunityId: string,
  currentlySaved: boolean
): Promise<boolean> {
  if (currentlySaved) {
    const { error } = await supabase
      .from('saved_opportunities')
      .delete()
      .eq('user_id', userId)
      .eq('opportunity_id', opportunityId);
    if (error) throw error;
    return false;
  }

  const { error } = await supabase.from('saved_opportunities').insert({
    user_id: userId,
    opportunity_id: opportunityId,
  });
  if (error) throw error;
  return true;
}

export async function updateSavedNote(savedId: string, notes: string): Promise<void> {
  const { error } = await supabase
    .from('saved_opportunities')
    .update({ notes })
    .eq('id', savedId);
  if (error) throw error;
}

export async function fetchMyApplications(userId: string): Promise<Application[]> {
  const { data, error } = await supabase
    .from('applications')
    .select('*, opportunity:opportunities(*)')
    .eq('applicant_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as Application[];
}

export async function fetchApplicationForOpportunity(
  userId: string,
  opportunityId: string
): Promise<Application | null> {
  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .eq('applicant_id', userId)
    .eq('opportunity_id', opportunityId)
    .maybeSingle();

  if (error) throw error;
  return (data as Application | null) ?? null;
}

export async function submitApplication(input: {
  opportunity_id: string;
  applicant_id: string;
  cover_letter: string;
  resume_url: string;
  resume_filename: string;
  portfolio_url: string;
  answers?: Record<string, string>;
}): Promise<Application> {
  const { data, error } = await supabase
    .from('applications')
    .insert({
      ...input,
      answers: input.answers ?? {},
      status: 'submitted',
    })
    .select('*, opportunity:opportunities(*)')
    .single();

  if (error) throw error;
  return data as Application;
}

export async function withdrawApplication(applicationId: string): Promise<Application> {
  const { data, error } = await supabase
    .from('applications')
    .update({ status: 'withdrawn' })
    .eq('id', applicationId)
    .select('*, opportunity:opportunities(*)')
    .single();

  if (error) throw error;
  return data as Application;
}

export async function fetchMyPostedOpportunities(userId: string): Promise<Opportunity[]> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .eq('posted_by', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as Opportunity[];
}

export async function fetchApplicationsForOpportunity(
  opportunityId: string
): Promise<Application[]> {
  const { data, error } = await supabase
    .from('applications')
    .select(
      '*, applicant:profiles!applications_applicant_id_fkey(id, full_name, email, headline, university, graduation_year, avatar_url, skills, github_url, linkedin_url, portfolio_url)'
    )
    .eq('opportunity_id', opportunityId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as Application[];
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus,
  reviewerNotes?: string
): Promise<Application> {
  const patch: Partial<Application> = { status };
  if (reviewerNotes !== undefined) {
    patch.reviewer_notes = reviewerNotes;
  }

  const { data, error } = await supabase
    .from('applications')
    .update(patch)
    .eq('id', applicationId)
    .select(
      '*, applicant:profiles!applications_applicant_id_fkey(id, full_name, email, headline, university, graduation_year, avatar_url, skills, github_url, linkedin_url, portfolio_url)'
    )
    .single();

  if (error) throw error;
  return data as Application;
}
