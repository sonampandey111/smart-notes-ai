import React, { useState } from 'react';
import { X, Upload, FileText, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { submitApplication } from '../lib/api';
import { uploadResume } from '../lib/storage';
import { formatSupabaseError } from '../lib/supabase';
import type { Application, Opportunity } from '../types/database';

interface ApplyModalProps {
  opportunity: Opportunity;
  open: boolean;
  onClose: () => void;
  onSubmitted: (application: Application) => void;
}

export function ApplyModal({
  opportunity,
  open,
  onClose,
  onSubmitted,
}: ApplyModalProps) {
  const { user, profile, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [coverLetter, setCoverLetter] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState(
    profile?.portfolio_url || profile?.github_url || ''
  );
  const [availability, setAvailability] = useState('');
  const [teamPreference, setTeamPreference] = useState('Solo or Open to Team');
  const [resumePath, setResumePath] = useState(profile?.resume_url || '');
  const [resumeFilename, setResumeFilename] = useState(profile?.resume_filename || '');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open || !user) return null;

  const isHackathon = opportunity.category === 'hackathon';

  const handleResumeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingResume(true);
    try {
      const uploaded = await uploadResume(user.id, file);
      setResumePath(uploaded.path);
      setResumeFilename(uploaded.filename);
      if (!profile?.resume_url) {
        await updateProfile({
          resume_url: uploaded.path,
          resume_filename: uploaded.filename,
        });
      }
      showToast('Resume uploaded securely');
    } catch (err) {
      setErrorMsg(formatSupabaseError(err, 'Failed to upload resume.'));
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const created = await submitApplication({
        opportunity_id: opportunity.id,
        applicant_id: user.id,
        cover_letter: coverLetter.trim(),
        resume_url: resumePath,
        resume_filename: resumeFilename,
        portfolio_url: portfolioUrl.trim(),
        answers: isHackathon
          ? { team_preference: teamPreference, availability: availability.trim() }
          : { availability: availability.trim() },
      });
      showToast('Application submitted!');
      onSubmitted(created);
      onClose();
    } catch (err) {
      setErrorMsg(formatSupabaseError(err, 'Could not submit application.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-900"
          aria-label="Close application modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 pr-6">
          <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {opportunity.organization}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-zinc-100">
            {isHackathon ? 'Register for ' : 'Apply to '}
            {opportunity.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Applying as {profile?.full_name || user.email}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              {isHackathon ? 'What do you want to build?' : 'Short pitch / Cover note'}
            </label>
            <textarea
              required
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder={
                isHackathon
                  ? 'Share your idea, primary stack, and what makes you excited about this hackathon...'
                  : 'Highlight 1–2 relevant projects, skills, and why this opportunity is a strong match...'
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Portfolio / GitHub / Demo URL
            </label>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          {isHackathon ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Team Preference
              </label>
              <select
                value={teamPreference}
                onChange={(e) => setTeamPreference(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value="Solo or Open to Team">Solo or Open to Team</option>
                <option value="Already Have a Team">Already Have a Team</option>
                <option value="Looking for Teammates">Looking for Teammates</option>
                <option value="Participating Solo">Participating Solo</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Earliest Start / Availability
              </label>
              <input
                type="text"
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                placeholder="e.g., May 2027 (20 hrs/wk or full-time)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Resume / CV (Private Storage)
            </label>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 dark:border-zinc-700 dark:bg-zinc-900/60">
              <div className="flex items-center gap-2.5 min-w-0">
                {resumeFilename ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className="truncate text-xs text-slate-700 dark:text-zinc-300">
                  {resumeFilename || 'No resume attached yet (PDF or DOCX)'}
                </span>
              </div>
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {uploadingResume ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {resumeFilename ? 'Replace' : 'Upload'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleResumeChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingResume}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isHackathon ? 'Submit Registration' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
