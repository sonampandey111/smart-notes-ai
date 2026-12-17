import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Sparkles,
  Loader2,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { formatSupabaseError } from '../lib/supabase';
import type { UserRole } from '../types/database';

type AuthView = 'signin' | 'signup' | 'forgot' | 'confirm_email' | 'reset_sent';

interface AuthFormCardProps {
  initialMode?: 'signin' | 'signup';
  promptMessage?: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

export function AuthFormCard({
  initialMode = 'signin',
  promptMessage,
  onSuccess,
  onClose,
}: AuthFormCardProps) {
  const {
    signInWithEmail,
    signUpWithEmail,
    resendConfirmationEmail,
    sendPasswordReset,
    signInWithOAuth,
  } = useAuth();
  const { showToast } = useToast();

  const [view, setView] = useState<AuthView>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setView(initialMode);
    setErrorMsg('');
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      if (view === 'signin') {
        await signInWithEmail(email.trim(), password);
        showToast('Signed in to OpportunityHub');
        onSuccess?.();
      } else if (view === 'signup') {
        const res = await signUpWithEmail({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          role,
        });
        if (res.needsEmailConfirmation) {
          setView('confirm_email');
        } else {
          showToast('Welcome to OpportunityHub!');
          onSuccess?.();
        }
      } else if (view === 'forgot') {
        await sendPasswordReset(email.trim());
        setView('reset_sent');
      }
    } catch (err) {
      setErrorMsg(formatSupabaseError(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    setErrorMsg('');
    try {
      await resendConfirmationEmail(email.trim());
      showToast('Confirmation email sent again', 'info');
    } catch (err) {
      setErrorMsg(formatSupabaseError(err, 'Could not resend confirmation email.'));
    } finally {
      setResending(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    setErrorMsg('');
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      setErrorMsg(formatSupabaseError(err, `Could not sign in with ${provider}.`));
    }
  };

  if (view === 'confirm_email' || view === 'reset_sent') {
    const isConfirm = view === 'confirm_email';
    return (
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-900 dark:hover:text-zinc-300"
            aria-label="Close authentication dialog"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          {isConfirm ? 'Check your email' : 'Reset link sent'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
          {isConfirm
            ? `We sent a confirmation link to ${email}. Click the link in your inbox to verify your account and create your profile.`
            : `We sent a password reset link to ${email}. Follow the instructions in your inbox to set a new password.`}
        </p>

        {errorMsg && (
          <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2">
          {isConfirm && (
            <button
              type="button"
              disabled={resending}
              onClick={handleResend}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              {resending && <Loader2 className="h-4 w-4 animate-spin" />}
              Resend confirmation email
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setView('signin');
              setErrorMsg('');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-900 dark:hover:text-zinc-300"
          aria-label="Close authentication modal"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="mb-5">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          OpportunityHub Account
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          {view === 'signin'
            ? 'Welcome back'
            : view === 'signup'
            ? 'Create your student profile'
            : 'Reset your password'}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          {view === 'forgot'
            ? 'Enter your email and we will send you a password reset link.'
            : promptMessage ||
              (view === 'signin'
                ? 'Sign in to save roles, track applications, and upload your resume.'
                : 'One profile for internships, jobs, freelance gigs, and hackathons.')}
        </p>
      </div>

      {view !== 'forgot' && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOAuth('github')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              GitHub
            </button>
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Google
            </button>
          </div>

          <div className="relative my-4 flex items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-zinc-800" />
            <span className="mx-3 text-xs uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              or with email
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-zinc-800" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {view === 'signup' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Full name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-zinc-300">
                I am joining as
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['student', 'organizer'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRole(option)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      role === option
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900'
                    }`}
                  >
                    {option === 'student' ? 'Student / Builder' : 'Recruiter / Host'}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-zinc-300">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {view !== 'forgot' && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Password
              </label>
              {view === 'signin' && (
                <button
                  type="button"
                  onClick={() => {
                    setView('forgot');
                    setErrorMsg('');
                  }}
                  className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {view === 'signin'
            ? 'Sign In'
            : view === 'signup'
            ? 'Create Account'
            : 'Send Reset Link'}
        </button>
      </form>

      <div className="mt-4 text-center text-xs text-slate-500 dark:text-zinc-400">
        {view === 'forgot' ? (
          <button
            type="button"
            onClick={() => {
              setView('signin');
              setErrorMsg('');
            }}
            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </button>
        ) : (
          <>
            {view === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setView(view === 'signin' ? 'signup' : 'signin');
                setErrorMsg('');
              }}
              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              {view === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
  promptMessage?: string;
}

export function AuthModal({
  open,
  onClose,
  initialMode = 'signin',
  promptMessage,
}: AuthModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <AuthFormCard
        initialMode={initialMode}
        promptMessage={promptMessage}
        onSuccess={onClose}
        onClose={onClose}
      />
    </div>
  );
}
