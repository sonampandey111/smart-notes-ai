import { Link } from 'react-router-dom';
import { Database, ExternalLink } from 'lucide-react';
import { SUPABASE_DASHBOARD_URL } from '../lib/supabase';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white/60 py-8 dark:border-zinc-800/80 dark:bg-zinc-950/60">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-zinc-400">
          <span className="font-semibold text-slate-900 dark:text-zinc-100">
            OpportunityHub
          </span>
          <span>·</span>
          <span>Internships, Full-time, Freelance & Hackathons for Students</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-zinc-400">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-zinc-200">
            Discover
          </Link>
          <Link to="/saved" className="hover:text-slate-900 dark:hover:text-zinc-200">
            Saved
          </Link>
          <Link to="/post" className="hover:text-slate-900 dark:hover:text-zinc-200">
            Post Opportunity
          </Link>
          <a
            href="https://sonampandey111.github.io/smart-notes-ai/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            Live Site
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://github.com/sonampandey111/smart-notes-ai/tree/main/opportunity-hub"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-900 dark:hover:text-zinc-200"
          >
            GitHub
          </a>
          <a
            href={SUPABASE_DASHBOARD_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            <Database className="h-3.5 w-3.5" />
            Powered by Supabase
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
}
