import { Link } from 'react-router-dom';
import {
  Bookmark,
  MapPin,
  Clock,
  ArrowUpRight,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CATEGORY_META,
  WORK_MODE_LABELS,
  daysUntil,
  formatDeadline,
  getOrgAvatarClass,
  getOrgInitials,
} from '../lib/constants';
import type { Opportunity } from '../types/database';

interface OpportunityCardProps {
  opportunity: Opportunity;
  isSaved: boolean;
  isApplied?: boolean;
  onToggleSave: (opportunityId: string) => void;
  onTagClick?: (tag: string) => void;
}

export function OpportunityCard({
  opportunity,
  isSaved,
  isApplied = false,
  onToggleSave,
  onTagClick,
}: OpportunityCardProps) {
  const category = CATEGORY_META[opportunity.category];
  const remainingDays = daysUntil(opportunity.deadline);
  const urgent = remainingDays !== null && remainingDays >= 0 && remainingDays <= 7;

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/[0.04] dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700">
      <div>
        {/* Top bar */}
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {opportunity.organization_logo_url ? (
              <img
                src={opportunity.organization_logo_url}
                alt={opportunity.organization}
                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-zinc-700"
              />
            ) : (
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tracking-tight ${getOrgAvatarClass(
                  opportunity.organization
                )}`}
              >
                {getOrgInitials(opportunity.organization)}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-zinc-100">
                  {opportunity.organization}
                </p>
                {opportunity.is_featured && (
                  <span
                    title="Featured Opportunity"
                    className="inline-flex items-center gap-0.5 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    Featured
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                {WORK_MODE_LABELS[opportunity.work_mode]} · {opportunity.location}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleSave(opportunity.id);
            }}
            aria-label={isSaved ? 'Remove bookmark' : 'Save opportunity'}
            className={`rounded-lg border p-1.5 transition ${
              isSaved
                ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400'
                : 'border-transparent text-slate-400 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-700 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Category + Applied */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${category.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${category.dotClass}`} />
            {category.label}
          </span>
          {isApplied && (
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              Applied
            </span>
          )}
        </div>

        {/* Title + Summary */}
        <Link to={`/opportunity/${opportunity.id}`} className="block">
          <h3 className="text-base font-semibold leading-snug tracking-tight text-slate-900 transition group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
            {opportunity.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            {opportunity.summary}
          </p>
        </Link>

        {/* Key metrics */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-slate-500 dark:text-zinc-400">
          {opportunity.compensation_text && (
            <span className="font-mono font-medium text-slate-800 dark:text-zinc-200">
              {opportunity.compensation_text}
            </span>
          )}
          {opportunity.duration && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 opacity-60" />
              {opportunity.duration}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 font-mono ${
              urgent ? 'font-medium text-amber-600 dark:text-amber-400' : ''
            }`}
          >
            <Clock className="h-3 w-3 opacity-70" />
            {formatDeadline(opportunity.deadline)}
          </span>
        </div>
      </div>

      {/* Tags + Footer */}
      <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-zinc-800/80">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 overflow-hidden">
            {opportunity.tags.slice(0, 3).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick?.(tag)}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                {tag}
              </button>
            ))}
          </div>

          <Link
            to={`/opportunity/${opportunity.id}`}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-700 transition hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400"
          >
            {opportunity.applicants_count > 0 && (
              <span className="mr-1 inline-flex items-center gap-0.5 text-[11px] text-slate-400 dark:text-zinc-500">
                <Users className="h-3 w-3" />
                {opportunity.applicants_count}
              </span>
            )}
            Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
