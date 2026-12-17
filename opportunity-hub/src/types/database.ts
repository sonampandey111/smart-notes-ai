export type OpportunityCategory = 'internship' | 'full_time' | 'freelance' | 'hackathon';
export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type ExperienceLevel = 'beginner' | 'entry' | 'intermediate' | 'all';
export type OpportunityStatus = 'open' | 'closed' | 'draft';
export type UserRole = 'student' | 'organizer' | 'admin';
export type ApplicationStatus =
  | 'submitted'
  | 'reviewing'
  | 'shortlisted'
  | 'interview'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  headline: string;
  bio: string;
  university: string;
  degree: string;
  graduation_year: number | null;
  location: string;
  skills: string[];
  interests: OpportunityCategory[];
  portfolio_url: string;
  github_url: string;
  linkedin_url: string;
  avatar_url: string;
  resume_url: string;
  resume_filename: string;
  role: UserRole;
  is_open_to_work: boolean;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  posted_by: string | null;
  title: string;
  organization: string;
  organization_logo_url: string;
  category: OpportunityCategory;
  work_mode: WorkMode;
  location: string;
  compensation_text: string;
  compensation_min: number | null;
  compensation_max: number | null;
  currency: string;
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
  is_featured: boolean;
  status: OpportunityStatus;
  applicants_count: number;
  created_at: string;
  updated_at: string;
  poster?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'headline'> | null;
}

export interface SavedOpportunity {
  id: string;
  user_id: string;
  opportunity_id: string;
  notes: string;
  created_at: string;
  opportunity?: Opportunity;
}

export interface Application {
  id: string;
  opportunity_id: string;
  applicant_id: string;
  cover_letter: string;
  resume_url: string;
  resume_filename: string;
  portfolio_url: string;
  answers: Record<string, string>;
  status: ApplicationStatus;
  reviewer_notes: string;
  created_at: string;
  updated_at: string;
  opportunity?: Opportunity;
  applicant?: Pick<
    Profile,
    'id' | 'full_name' | 'email' | 'headline' | 'university' | 'graduation_year' | 'avatar_url' | 'skills' | 'github_url' | 'linkedin_url' | 'portfolio_url'
  >;
}
