import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  FileText,
  ExternalLink,
  Loader2,
  ChevronDown,
  ChevronUp,
  Trash2,
  Plus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  deleteOpportunity,
  fetchApplicationsForOpportunity,
  fetchMyApplications,
  fetchMyPostedOpportunities,
  updateApplicationStatus,
  updateOpportunity,
  withdrawApplication,
} from '../lib/api';
import {
  APPLICATION_STATUS_META,
  CATEGORY_META,
  timeAgo,
} from '../lib/constants';
import { getResumeSignedUrl } from '../lib/storage';
import { formatSupabaseError } from '../lib/supabase';
import type {
  Application,
  ApplicationStatus,
  Opportunity,
} from '../types/database';

interface ApplicationsPageProps {
  onRequireAuth: (message: string) => void;
}

const REVIEW_STATUSES: ApplicationStatus[] = [
  'submitted',
  'reviewing',
  'shortlisted',
  'interview',
  'accepted',
  'rejected',
];

export function ApplicationsPage({ onRequireAuth }: ApplicationsPageProps) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'applied' | 'posted'>('applied');
  const [applications, setApplications] = useState<Application[]>([]);
  const [postedOpps, setPostedOpps] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const [expandedOppId, setExpandedOppId] = useState<string | null>(null);
  const [oppApplicants, setOppApplicants] = useState<Record<string, Application[]>>({});
  const [loadingApplicantsId, setLoadingApplicantsId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [myApps, myPosts] = await Promise.all([
        fetchMyApplications(user.id),
        fetchMyPostedOpportunities(user.id),
      ]);
      setApplications(myApps);
      setPostedOpps(myPosts);
    } catch (err) {
      showToast(formatSupabaseError(err, 'Failed to load applications.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (!authLoading) {
      loadAll();
    }
  }, [authLoading, loadAll]);

  const handleOpenResume = async (path: string) => {
    try {
      const signed = await getResumeSignedUrl(path);
      if (signed) window.open(signed, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Unable to open resume'), 'error');
    }
  };

  const handleWithdraw = async (applicationId: string) => {
    try {
      const updated = await withdrawApplication(applicationId);
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? updated : a))
      );
      showToast('Application withdrawn', 'info');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Could not withdraw application'), 'error');
    }
  };

  const toggleExpandApplicants = async (oppId: string) => {
    if (expandedOppId === oppId) {
      setExpandedOppId(null);
      return;
    }
    setExpandedOppId(oppId);
    if (!oppApplicants[oppId]) {
      setLoadingApplicantsId(oppId);
      try {
        const list = await fetchApplicationsForOpportunity(oppId);
        setOppApplicants((prev) => ({ ...prev, [oppId]: list }));
      } catch (err) {
        showToast(formatSupabaseError(err, 'Failed to load applicants'), 'error');
      } finally {
        setLoadingApplicantsId(null);
      }
    }
  };

  const handleStatusChange = async (
    oppId: string,
    appId: string,
    nextStatus: ApplicationStatus
  ) => {
    try {
      const updated = await updateApplicationStatus(appId, nextStatus);
      setOppApplicants((prev) => ({
        ...prev,
        [oppId]: (prev[oppId] || []).map((a) => (a.id === appId ? updated : a)),
      }));
      showToast(`Updated status to ${APPLICATION_STATUS_META[nextStatus].label}`);
    } catch (err) {
      showToast(formatSupabaseError(err, 'Failed to update status'), 'error');
    }
  };

  const handleToggleOppStatus = async (opp: Opportunity) => {
    const nextStatus = opp.status === 'open' ? 'closed' : 'open';
    try {
      const updated = await updateOpportunity(opp.id, { status: nextStatus });
      setPostedOpps((prev) => prev.map((item) => (item.id === opp.id ? updated : item)));
      showToast(nextStatus === 'open' ? 'Listing reopened' : 'Listing closed', 'info');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Could not update listing'), 'error');
    }
  };

  const handleDeleteOpp = async (oppId: string) => {
    try {
      await deleteOpportunity(oppId);
      setPostedOpps((prev) => prev.filter((item) => item.id !== oppId));
      showToast('Listing deleted', 'info');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Could not delete listing'), 'error');
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
          <Briefcase className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-zinc-100">
          Track Your Applications
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
          Sign in to monitor application statuses, download submitted resumes, or review
          applicants for roles you posted.
        </p>
        <button
          type="button"
          onClick={() => onRequireAuth('Sign in to manage your applications.')}
          className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Applications & Posts
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Track roles you&apos;ve applied to and review candidates for listings you host.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setTab('applied')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              tab === 'applied'
                ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            My Applications ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('posted')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              tab === 'posted'
                ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Posted by Me ({postedOpps.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50"
            />
          ))}
        </div>
      ) : tab === 'applied' ? (
        applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
            <p className="text-base font-medium text-slate-900 dark:text-zinc-100">
              No applications submitted yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              Explore open internships, jobs, freelance gigs, and hackathons to apply in a
              few clicks.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-950"
            >
              Discover Opportunities
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => {
              const opp = app.opportunity;
              const statusMeta = APPLICATION_STATUS_META[app.status];
              return (
                <div
                  key={app.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                        {opp && (
                          <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                            {CATEGORY_META[opp.category].label} · {opp.organization}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          · Applied {timeAgo(app.created_at)}
                        </span>
                      </div>

                      {opp ? (
                        <Link
                          to={`/opportunity/${opp.id}`}
                          className="mt-2 block text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                        >
                          {opp.title}
                        </Link>
                      ) : (
                        <p className="mt-2 text-base font-semibold text-slate-900 dark:text-zinc-100">
                          Listing unavailable
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {app.resume_url && (
                        <button
                          type="button"
                          onClick={() => handleOpenResume(app.resume_url)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Resume
                        </button>
                      )}
                      {app.portfolio_url && (
                        <a
                          href={app.portfolio_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          Portfolio
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {app.status === 'submitted' && (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(app.id)}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>

                  {app.cover_letter && (
                    <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-zinc-950/70 dark:text-zinc-400">
                      {app.cover_letter}
                    </p>
                  )}

                  {app.reviewer_notes && (
                    <p className="mt-2 text-xs text-blue-700 dark:text-blue-400">
                      Reviewer note: {app.reviewer_notes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : postedOpps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
          <p className="text-base font-medium text-slate-900 dark:text-zinc-100">
            You haven&apos;t posted any opportunities yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Post an internship, full-time opening, freelance project, or hackathon to start
            receiving applications.
          </p>
          <Link
            to="/post"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Post Opportunity
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {postedOpps.map((opp) => {
            const expanded = expandedOppId === opp.id;
            const applicants = oppApplicants[opp.id] || [];
            return (
              <div
                key={opp.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          opp.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {opp.status.toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400">
                        {CATEGORY_META[opp.category].label} · {opp.applicants_count}{' '}
                        {opp.applicants_count === 1 ? 'applicant' : 'applicants'}
                      </span>
                    </div>
                    <Link
                      to={`/opportunity/${opp.id}`}
                      className="mt-1.5 block text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                    >
                      {opp.title}
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpandApplicants(opp.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                    >
                      Review Applicants
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleOppStatus(opp)}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      {opp.status === 'open' ? 'Close' : 'Reopen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOpp(opp.id)}
                      aria-label="Delete listing"
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-800 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-4 border-t border-slate-100 pt-4 dark:border-zinc-800">
                    {loadingApplicantsId === opp.id ? (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading applicants...
                      </div>
                    ) : applicants.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        No applications received yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {applicants.map((app) => (
                          <div
                            key={app.id}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                                  {app.applicant?.full_name || app.applicant?.email || 'Applicant'}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-zinc-400">
                                  {[
                                    app.applicant?.headline,
                                    app.applicant?.university,
                                    app.applicant?.graduation_year
                                      ? `Class of ${app.applicant.graduation_year}`
                                      : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' · ') || app.applicant?.email}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {app.resume_url && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenResume(app.resume_url)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    Resume
                                  </button>
                                )}
                                {app.portfolio_url && (
                                  <a
                                    href={app.portfolio_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                                  >
                                    Portfolio
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                                <select
                                  value={app.status}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      opp.id,
                                      app.id,
                                      e.target.value as ApplicationStatus
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                                >
                                  {REVIEW_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {APPLICATION_STATUS_META[st].label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {app.cover_letter && (
                              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
                                {app.cover_letter}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
