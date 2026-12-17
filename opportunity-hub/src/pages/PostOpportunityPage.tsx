import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Upload, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { createOpportunity } from '../lib/api';
import { uploadOrganizationLogo } from '../lib/storage';
import { formatSupabaseError } from '../lib/supabase';
import type {
  ExperienceLevel,
  OpportunityCategory,
  WorkMode,
} from '../types/database';

interface PostOpportunityPageProps {
  onRequireAuth: (message: string) => void;
}

export function PostOpportunityPage({ onRequireAuth }: PostOpportunityPageProps) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [category, setCategory] = useState<OpportunityCategory>('internship');
  const [workMode, setWorkMode] = useState<WorkMode>('remote');
  const [location, setLocation] = useState('Remote');
  const [compensationText, setCompensationText] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('entry');
  const [duration, setDuration] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [requirementsInput, setRequirementsInput] = useState('');
  const [perksInput, setPerksInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [allowNativeApply, setAllowNativeApply] = useState(true);
  const [deadline, setDeadline] = useState('');

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingLogo(true);
    try {
      const publicUrl = await uploadOrganizationLogo(user.id, file);
      setLogoUrl(publicUrl);
      showToast('Organization logo uploaded');
    } catch (err) {
      showToast(formatSupabaseError(err, 'Logo upload failed'), 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth('Sign in to publish an opportunity.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const splitLines = (val: string) =>
        val
          .split(/\n+/)
          .map((s) => s.trim())
          .filter(Boolean);

      const splitTags = (val: string) =>
        val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8);

      const created = await createOpportunity({
        posted_by: user.id,
        title: title.trim(),
        organization: organization.trim(),
        organization_logo_url: logoUrl,
        category,
        work_mode: workMode,
        location: location.trim() || 'Remote',
        compensation_text: compensationText.trim(),
        experience_level: experienceLevel,
        duration: duration.trim(),
        summary: summary.trim(),
        description: description.trim(),
        requirements: splitLines(requirementsInput),
        perks: splitLines(perksInput),
        tags: splitTags(tagsInput),
        apply_url: applyUrl.trim(),
        allow_native_apply: allowNativeApply,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        starts_at: null,
      });

      showToast('Opportunity published live!');
      navigate(`/opportunity/${created.id}`);
    } catch (err) {
      setErrorMsg(formatSupabaseError(err, 'Could not publish opportunity.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
          <Sparkles className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-zinc-100">
          Post to OpportunityHub
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
          Sign in to share internships, entry-level jobs, freelance projects, or student
          hackathons.
        </p>
        <button
          type="button"
          onClick={() => onRequireAuth('Sign in to publish an opportunity.')}
          className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950"
        >
          Sign In to Post
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          Post an Opportunity
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          Publish a role or hackathon directly to the OpportunityHub feed.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/70"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Opportunity Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Frontend Engineering Intern or AI Campus Hackathon"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Organization / Host *
            </label>
            <input
              type="text"
              required
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="e.g., Acme Labs or MIT ACM"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Organization Logo (Optional)
            </label>
            <div className="flex items-center gap-3">
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt="Organization logo preview"
                  className="h-9 w-9 rounded-lg border border-slate-200 object-cover dark:border-zinc-700"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                {uploadingLogo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {logoUrl ? 'Change Logo' : 'Upload Logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="internship">Internship</option>
              <option value="full_time">Full-time Job</option>
              <option value="freelance">Freelance Opportunity</option>
              <option value="hackathon">Hackathon</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Work Mode *
            </label>
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as WorkMode)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Location *
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Remote, San Francisco, CA, or London"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Compensation / Prize Pool
            </label>
            <input
              type="text"
              value={compensationText}
              onChange={(e) => setCompensationText(e.target.value)}
              placeholder="$45/hr, $115k–$130k, $2,500 fixed, or $20k prizes"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="beginner">Beginner Friendly</option>
              <option value="entry">Entry / Student</option>
              <option value="intermediate">Intermediate</option>
              <option value="all">All Levels</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Duration & Deadline
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="12 Weeks / 48h"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                aria-label="Application deadline"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              One-line Summary *
            </label>
            <input
              type="text"
              required
              maxLength={180}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise pitch shown on the discovery card..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Full Description *
            </label>
            <textarea
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the project, team, deliverables, or hackathon tracks..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Requirements (one per line)
            </label>
            <textarea
              rows={3}
              value={requirementsInput}
              onChange={(e) => setRequirementsInput(e.target.value)}
              placeholder={'React & TypeScript fluency\nCurrently enrolled in BS/MS'}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Perks & Benefits (one per line)
            </label>
            <textarea
              rows={3}
              value={perksInput}
              onChange={(e) => setPerksInput(e.target.value)}
              placeholder={'1:1 engineering mentorship\nTravel stipend'}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              Skill Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="React, TypeScript, PostgreSQL, AI"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-zinc-300">
              External Application URL (Optional)
            </label>
            <input
              type="url"
              value={applyUrl}
              onChange={(e) => setApplyUrl(e.target.value)}
              placeholder="https://company.com/apply"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={allowNativeApply}
            onChange={(e) => setAllowNativeApply(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Accept direct applications & resumes on OpportunityHub
        </label>

        {errorMsg && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Publish Opportunity
          </button>
        </div>
      </form>
    </div>
  );
}
