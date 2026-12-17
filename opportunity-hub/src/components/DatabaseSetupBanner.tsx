import { Database, ExternalLink, Terminal } from 'lucide-react';
import { SUPABASE_DASHBOARD_URL } from '../lib/supabase';

export function DatabaseSetupBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto my-8 max-w-3xl rounded-2xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-900/60 dark:bg-amber-950/30">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-amber-100 p-2.5 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
          <Database className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
            Initialize Supabase Database Tables
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
            OpportunityHub is connected to your Supabase project{' '}
            <code className="rounded bg-amber-100/80 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
              uwoysjmrxmkdninciraz
            </code>
            , and needs the SQL migrations applied once in the Supabase SQL Editor.
          </p>
          <ol className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-zinc-400">
            <li className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              Open <code className="font-mono">db/schema.sql</code> in this project and copy its contents.
            </li>
            <li>
              2. Paste and run it inside your Supabase Dashboard SQL Editor to create tables, indexes, RLS policies, storage buckets, and starter listings.
            </li>
          </ol>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <a
              href={`${SUPABASE_DASHBOARD_URL}/sql/new`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950"
            >
              Open Supabase SQL Editor
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              Re-check Connection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
