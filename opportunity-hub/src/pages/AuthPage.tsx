import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthFormCard } from '../components/AuthModal';
import { useAuth } from '../contexts/AuthContext';

export function AuthPage() {
  const { user, loading, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/', { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-4 py-12">
      {authError && (
        <div className="mb-4 w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
          <div className="flex items-center justify-between gap-2">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="font-medium underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      <AuthFormCard onSuccess={() => navigate('/', { replace: true })} />
    </div>
  );
}
