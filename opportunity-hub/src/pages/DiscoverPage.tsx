import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  X,
  Briefcase,
  Code2,
  Trophy,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchMyApplications,
  fetchOpportunities,
  fetchSavedOpportunityIds,
  toggleSaveOpportunity,
} from '../lib/api';
import { CATEGORY_META, EXPERIENCE_LABELS, WORK_MODE_LABELS } from '../lib/constants';
import { formatSupabaseError } from '../lib/supabase';
import type {
  ExperienceLevel,
  Opportunity,
  OpportunityCategory,
  WorkMode,
} from '../types/database';
import { OpportunityCard } from '../components/OpportunityCard';
import { DatabaseSetupBanner } from '../components/DatabaseSetupBanner';

interface DiscoverPageProps {
  onRequireAuth: (message: string) => void;
}

const CATEGORY_TABS: {
  id: OpportunityCategory | 'all';
  label: string;
  icon: typeof Sparkles;
}[] = [
  { id: 'all', label: 'All Roles', icon: Sparkles },
  { id: 'internship', label: 'Internships', icon: GraduationCap },
  { id: 'full_time', label: 'Full-time Jobs', icon: Briefcase },
  { id: 'freelance', label: 'Freelance', icon: Code2 },
  { id: 'hackathon', label: 'Hackathons', icon: Trophy },
];

export function DiscoverPage({ onRequireAuth }: DiscoverPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [category, setCategory] = useState<OpportunityCategory | 'all'>('all');
  const [workMode, setWorkMode] = useState<WorkMode | 'all'>('all');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | 'all'>('all');
  const [sort, setSort] = useState<'featured' | 'newest' | 'deadline'>('featured');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchOpportunities({
        category,
        workMode,
        experienceLevel,
        search: debouncedSearch,
        tag: activeTag,
        sort,
      });
      setOpportunities(result.items);
      setSchemaMissing(result.schemaMissing);
    } catch (err) {
      showToast(formatSupabaseError(err, 'Failed to load opportunities.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [category, workMode, experienceLevel, debouncedSearch, activeTag, sort, showToast]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      setAppliedIds(new Set());
      return;
    }

    fetchSavedOpportunityIds(user.id)
      .then(setSavedIds)
      .catch(() => {});

    fetchMyApplications(user.id)
      .then((apps) => {
        setAppliedIds(
          new Set(
            apps.filter((a) => a.status !== 'withdrawn').map((a) => a.opportunity_id)
          )
        );
      })
      .catch(() => {});
  }, [user]);

  const handleToggleSave = async (opportunityId: string) => {
    if (!user) {
      onRequireAuth('Sign in to bookmark opportunities and add private notes.');
      return;
    }
    const currentlySaved = savedIds.has(opportunityId);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (currentlySaved) next.delete(opportunityId);
      else next.add(opportunityId);
      return next;
    });

    try {
      const saved = await toggleSaveOpportunity(user.id, opportunityId, currentlySaved);
      showToast(saved ? 'Saved to your shortlist' : 'Removed from saved', 'info');
    } catch (err) {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.add(opportunityId);
        else next.delete(opportunityId);
        return next;
      });
      showToast(formatSupabaseError(err, 'Could not update bookmark'), 'error');
    }
  };

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    opportunities.forEach((opp) => {
      opp.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [opportunities]);

  const hasActiveFilters =
    category !== 'all' ||
    workMode !== 'all' ||
    experienceLevel !== 'all' ||
    Boolean(debouncedSearch) ||
    Boolean(activeTag);

  const resetFilters = () => {
    setCategory('all');
    setWorkMode('all');
    setExperienceLevel('all');
    setSearchInput('');
    setDebouncedSearch('');
    setActiveTag('');
    setSort('featured');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Minimal editorial hero */}
      <section className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Curated live opportunities for students & builders
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-zinc-100">
            Discover what you&apos;ll build next.
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-zinc-400">
            Internships, early-career full-time roles, paid freelance contracts, and
            student hackathons — all in one distraction-free hub.
          </p>
        </div>

        {/* Search input */}
        <div className="w-full lg:max-w-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search role, company, or city..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-2xs outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-2.5 rounded-md p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {schemaMissing && <DatabaseSetupBanner onRetry={loadListings} />}

      {/* Category tabs + Filter controls */}
      <section className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Category pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {CATEGORY_TABS.map(({ id, label, icon: Icon }) => {
              const active = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Right filters */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition md:hidden ${
                filtersOpen
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>

            <div
              className={`${
                filtersOpen ? 'flex' : 'hidden'
              } w-full flex-wrap items-center gap-2 md:flex md:w-auto`}
            >
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode | 'all')}
                aria-label="Filter by work mode"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <option value="all">Any Work Mode</option>
                {(Object.keys(WORK_MODE_LABELS) as WorkMode[]).map((mode) => (
                  <option key={mode} value={mode}>
                    {WORK_MODE_LABELS[mode]}
                  </option>
                ))}
              </select>

              <select
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(e.target.value as ExperienceLevel | 'all')
                }
                aria-label="Filter by experience level"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <option value="all">Any Experience</option>
                {(Object.keys(EXPERIENCE_LABELS) as ExperienceLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {EXPERIENCE_LABELS[lvl]}
                  </option>
                ))}
              </select>

              <select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value as 'featured' | 'newest' | 'deadline')
                }
                aria-label="Sort opportunities"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <option value="featured">Sort: Featured</option>
                <option value="newest">Sort: Newest</option>
                <option value="deadline">Sort: Closing Soon</option>
              </select>
            </div>
          </div>
        </div>

        {/* Popular tags & active tag bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {popularTags.map((tag) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(selected ? '' : tag)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    selected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
            <span>
              {loading
                ? 'Loading...'
                : `${opportunities.length} ${
                    opportunities.length === 1 ? 'opportunity' : 'opportunities'
                  }`}
              {category !== 'all' ? ` in ${CATEGORY_META[category].plural}` : ''}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Listings grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-zinc-800" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-28 rounded bg-slate-200 dark:bg-zinc-800" />
                  <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-zinc-800/70" />
                </div>
              </div>
              <div className="mt-5 h-4 w-3/4 rounded bg-slate-200 dark:bg-zinc-800" />
              <div className="mt-2 h-3 w-full rounded bg-slate-100 dark:bg-zinc-800/70" />
              <div className="mt-1.5 h-3 w-2/3 rounded bg-slate-100 dark:bg-zinc-800/70" />
            </div>
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
          <p className="text-base font-medium text-slate-900 dark:text-zinc-100">
            No matching opportunities found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Try clearing your search query or switching category filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950"
            >
              Show all opportunities
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              isSaved={savedIds.has(opp.id)}
              isApplied={appliedIds.has(opp.id)}
              onToggleSave={handleToggleSave}
              onTagClick={(tag) => setActiveTag((prev) => (prev === tag ? '' : tag))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
