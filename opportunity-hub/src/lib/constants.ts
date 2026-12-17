import type {
  ApplicationStatus,
  ExperienceLevel,
  OpportunityCategory,
  WorkMode,
} from '../types/database';

export const CATEGORY_META: Record<
  OpportunityCategory,
  {
    label: string;
    shortLabel: string;
    plural: string;
    description: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  internship: {
    label: 'Internship',
    shortLabel: 'Internship',
    plural: 'Internships',
    description: 'Summer, co-op, and academic-term roles with mentorship.',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
    dotClass: 'bg-blue-500',
  },
  full_time: {
    label: 'Full-time Job',
    shortLabel: 'Full-time',
    plural: 'Full-time Jobs',
    description: 'New-grad and early-career roles at high-growth teams.',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    dotClass: 'bg-emerald-500',
  },
  freelance: {
    label: 'Freelance',
    shortLabel: 'Freelance',
    plural: 'Freelance Gigs',
    description: 'Scoped paid contracts, MVPs, and flexible student gigs.',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    dotClass: 'bg-amber-500',
  },
  hackathon: {
    label: 'Hackathon',
    shortLabel: 'Hackathon',
    plural: 'Hackathons',
    description: 'Weekend sprints, prize pools, and builder competitions.',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
    dotClass: 'bg-violet-500',
  },
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  onsite: 'On-site',
};

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'Beginner Friendly',
  entry: 'Entry / Student',
  intermediate: 'Intermediate',
  all: 'All Levels',
};

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; className: string }
> = {
  submitted: {
    label: 'Submitted',
    className:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  reviewing: {
    label: 'In Review',
    className:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
  },
  shortlisted: {
    label: 'Shortlisted',
    className:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  },
  interview: {
    label: 'Interview',
    className:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
  },
  accepted: {
    label: 'Accepted',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  rejected: {
    label: 'Not Selected',
    className:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  },
  withdrawn: {
    label: 'Withdrawn',
    className:
      'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800',
  },
};

export function daysUntil(isoDate: string | null): number | null {
  if (!isoDate) return null;
  const target = new Date(isoDate).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatDeadline(isoDate: string | null): string {
  if (!isoDate) return 'Rolling';
  const days = daysUntil(isoDate);
  if (days === null) return 'Rolling';
  if (days < 0) return 'Closed';
  if (days === 0) return 'Due today';
  if (days === 1) return '1 day left';
  if (days <= 14) return `${days}d left`;
  return new Date(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatFullDate(isoDate: string | null): string {
  if (!isoDate) return 'Not specified';
  return new Date(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeAgo(isoDate: string): string {
  const seconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function getOrgInitials(org: string): string {
  const words = org.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'OH';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const ORG_COLORS = [
  'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900',
  'bg-blue-600 text-white',
  'bg-indigo-600 text-white',
  'bg-emerald-600 text-white',
  'bg-violet-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
];

export function getOrgAvatarClass(org: string): string {
  let hash = 0;
  for (let i = 0; i < org.length; i += 1) {
    hash = (hash * 31 + org.charCodeAt(i)) >>> 0;
  }
  return ORG_COLORS[hash % ORG_COLORS.length];
}
