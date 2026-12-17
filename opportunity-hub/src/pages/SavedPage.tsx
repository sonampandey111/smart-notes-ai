import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, ArrowUpRight, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchSavedOpportunities,
  toggleSaveOpportunity,
  updateSavedNote,
} from '../lib/api';
import { CATEGORY_META, formatDeadline } from '../lib/constants';
import { formatSupabaseError } from '../lib/supabase';
import type { SavedOpportunity } from '../types/database';

interface SavedPageProps {
  onRequireAuth: (message: string) => void;
}

export function SavedPage({ onRequireAuth }: SavedPageProps) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<SavedOpportunity[]>([]);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchSavedOpportunities(user.id);
      setItems(data);
      const drafts: Record<string, string> = {};
      data.forEach((row) => {
        drafts[row.id] = row.notes || '';
      });
      setNotesDraft(drafts);
    } catch (err) {
      showToast(formatSupabaseError(err, 'Could not load saved opportunities.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (!authLoading) {
      loadSaved();
    }
  }, [authLoading, loadSaved]);

  const handleRemove = async (opportunityId: string) => {
    if (!user) return;
    try {
      await toggleSaveOpportunity(user.id, opportunityId, true);
      setItems((prev) => prev.filter((item) => item.opportunity_id !== opportunityId));
      showToast('Removed from saved', 'info');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Failed to remove bookmark'), 'error');
    }
  };

  const handleSaveNote = async (savedId: string) => {
    setSavingNoteId(savedId);
    try {
      await updateSavedNote(savedId, notesDraft[savedId] || '');
      showToast('Note saved');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Could not save note'), 'error');
    } finally {
      setSavingNoteId(null);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
          <Bookmark className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-zinc-100">
          Your Saved Shortlist
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
          Sign in to bookmark internships, jobs, freelance contracts, and hackathons with
          private notes.
        </p>
        <button
          type="button"
          onClick={() => onRequireAuth('Sign in to view your saved opportunities.')}
          className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Saved Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Keep track of deadlines and jot down private prep notes before you apply.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
          {items.length} saved
        </span>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
          <p className="text-base font-medium text-slate-900 dark:text-zinc-100">
            No saved opportunities yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Click the bookmark icon on any listing in Discover to save it here.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-950"
          >
            Browse opportunities
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const opp = item.opportunity;
            if (!opp) return null;
            const cat = CATEGORY_META[opp.category];
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cat.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                        {cat.label}
                      </span>
                      <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                        {opp.organization}
                      </span>
                      <span className="font-mono text-xs text-slate-400">·</span>
                      <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                        {formatDeadline(opp.deadline)}
                      </span>
                    </div>

                    <Link
                      to={`/opportunity/${opp.id}`}
                      className="mt-2 inline-flex items-center gap-1 text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                    >
                      {opp.title}
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                    <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
                      {opp.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(opp.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-rose-900/50 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center dark:border-zinc-800">
                  <input
                    type="text"
                    value={notesDraft[item.id] ?? ''}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Add a private note (e.g., referral contact, portfolio link to highlight)..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                  />
                  <button
                    type="button"
                    disabled={savingNoteId === item.id}
                    onClick={() => handleSaveNote(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingNoteId === item.id ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
