import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Share2,
  Users,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchApplicationForOpportunity,
  fetchOpportunityById,
  fetchSavedOpportunityIds,
  toggleSaveOpportunity,
} from '../lib/api';
import {
  APPLICATION_STATUS_META,
  CATEGORY_META,
  EXPERIENCE_LABELS,
  WORK_MODE_LABELS,
  formatDeadline,
  formatFullDate,
  getOrgAvatarClass,
  getOrgInitials,
  timeAgo,
} from '../lib/constants';
import { formatSupabaseError } from '../lib/supabase';
import type { Application, Opportunity } from '../types/database';
import { ApplyModal } from '../components/ApplyModal';

interface OpportunityDetailPageProps {
  onRequireAuth: (message: string) => void;
}

export function OpportunityDetailPage({ onRequireAuth }: OpportunityDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [existingApp, setExistingApp] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const opp = await fetchOpportunityById(id);
      setOpportunity(opp);

      if (user && opp) {
        const [savedSet, app] = await Promise.all([
          fetchSavedOpportunityIds(user.id),
          fetchApplicationForOpportunity(user.id, opp.id),
        ]);
        setIsSaved(savedSet.has(opp.id));
        setExistingApp(app);
      }
    } catch (err) {
      showToast(formatSupabaseError(err, 'Failed to load opportunity.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, user, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleSave = async () => {
    if (!opportunity) return;
    if (!user) {
      onRequireAuth('Sign in to bookmark this opportunity.');
      return;
    }
    try {
      const next = await toggleSaveOpportunity(user.id, opportunity.id, isSaved);
      setIsSaved(next);
      showToast(next ? 'Saved to your shortlist' : 'Removed from saved', 'info');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Could not update bookmark'), 'error');
    }
  };

  const handleOpenApply = () => {
    if (!user) {
      onRequireAuth('Sign in to submit your application and attach your resume.');
      return;
    }
    setApplyOpen(true);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Link copied to clipboard', 'info');
    } catch {
      showToast('Copy the URL from your browser address bar', 'info');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-32 animate-pulse rounded-lg bg-slate-200 dark:bg-zinc-800" />
        <div className="mt-6 h-72 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-zinc-900" />
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-zinc-100">
          Opportunity not found
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
          This listing may have been closed or removed.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover
        </Link>
      </div>
    );
  }

  const category = CATEGORY_META[opportunity.category];
  const hasActiveApplication =
    existingApp && existingApp.status !== 'withdrawn';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        All opportunities
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {opportunity.organization_logo_url ? (
                  <img
                    src={opportunity.organization_logo_url}
                    alt={opportunity.organization}
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover dark:border-zinc-700"
                  />
                ) : (
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl text-sm font-semibold ${getOrgAvatarClass(
                      opportunity.organization
                    )}`}
                  >
                    {getOrgInitials(opportunity.organization)}
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                      {opportunity.organization}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${category.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${category.dotClass}`} />
                      {category.label}
                    </span>
                    {opportunity.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        <Sparkles className="h-3 w-3" />
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    Posted {timeAgo(opportunity.created_at)} ·{' '}
                    {WORK_MODE_LABELS[opportunity.work_mode]} · {opportunity.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share opportunity"
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    isSaved
                      ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>

            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-zinc-100">
              {opportunity.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-zinc-300">
              {opportunity.summary}
            </p>

            {/* Tags */}
            {opportunity.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {opportunity.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-zinc-800 dark:bg-zinc-900/70">
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
              About this opportunity
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
              {opportunity.description}
            </p>

            {opportunity.requirements.length > 0 && (
              <div className="mt-7">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  What we&apos;re looking for
                </h3>
                <ul className="mt-3 space-y-2">
                  {opportunity.requirements.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-zinc-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {opportunity.perks.length > 0 && (
              <div className="mt-7">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  Perks & benefits
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {opportunity.perks.map((perk, idx) => (
                    <span
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      {perk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Sidebar */}
        <aside className="space-y-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70">
            {opportunity.compensation_text && (
              <div className="mb-5 border-b border-slate-100 pb-4 dark:border-zinc-800">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  {opportunity.category === 'hackathon' ? 'Prize Pool' : 'Compensation'}
                </p>
                <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-zinc-100">
                  {opportunity.compensation_text}
                </p>
              </div>
            )}

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-slate-500 dark:text-zinc-400">
                  <Clock className="h-4 w-4" />
                  Deadline
                </dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-zinc-100">
                  {formatDeadline(opportunity.deadline)}
                </dd>
              </div>

              {opportunity.duration && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-slate-500 dark:text-zinc-400">
                    <Calendar className="h-4 w-4" />
                    Duration
                  </dt>
                  <dd className="font-medium text-slate-900 dark:text-zinc-100">
                    {opportunity.duration}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-slate-500 dark:text-zinc-400">
                  <MapPin className="h-4 w-4" />
                  Location
                </dt>
                <dd className="text-right font-medium text-slate-900 dark:text-zinc-100">
                  {opportunity.location}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-zinc-400">Level</dt>
                <dd className="font-medium text-slate-900 dark:text-zinc-100">
                  {EXPERIENCE_LABELS[opportunity.experience_level]}
                </dd>
              </div>

              {opportunity.starts_at && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-zinc-400">Starts</dt>
                  <dd className="font-medium text-slate-900 dark:text-zinc-100">
                    {formatFullDate(opportunity.starts_at)}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-slate-500 dark:text-zinc-400">
                  <Users className="h-4 w-4" />
                  Applicants
                </dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-zinc-100">
                  {opportunity.applicants_count}
                </dd>
              </div>
            </dl>

            <div className="mt-6 space-y-2.5">
              {hasActiveApplication ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center dark:border-emerald-800/60 dark:bg-emerald-950/50">
                  <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    Application status:{' '}
                    <span className="font-semibold">
                      {APPLICATION_STATUS_META[existingApp.status].label}
                    </span>
                  </p>
                  <Link
                    to="/applications"
                    className="mt-1 inline-block text-xs font-medium text-emerald-700 underline dark:text-emerald-400"
                  >
                    Track in Applications →
                  </Link>
                </div>
              ) : (
                opportunity.allow_native_apply && (
                  <button
                    type="button"
                    onClick={handleOpenApply}
                    className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    {opportunity.category === 'hackathon'
                      ? 'Register on OpportunityHub'
                      : 'Apply on OpportunityHub'}
                  </button>
                )
              )}

              {opportunity.apply_url && (
                <a
                  href={opportunity.apply_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Official Site
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>

      <ApplyModal
        opportunity={opportunity}
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        onSubmitted={(app) => {
          setExistingApp(app);
          setOpportunity((prev) =>
            prev ? { ...prev, applicants_count: prev.applicants_count + 1 } : prev
          );
        }}
      />
    </div>
  );
}
