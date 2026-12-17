import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { DiscoverPage } from './pages/DiscoverPage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { SavedPage } from './pages/SavedPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { PostOpportunityPage } from './pages/PostOpportunityPage';
import { ProfilePage } from './pages/ProfilePage';
import { AuthPage } from './pages/AuthPage';

function AppShell() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authPrompt, setAuthPrompt] = useState<string | undefined>(undefined);

  const openAuth = (mode: 'signin' | 'signup' = 'signin', message?: string) => {
    setAuthMode(mode);
    setAuthPrompt(message);
    setAuthModalOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa] text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Navbar onOpenAuth={(mode) => openAuth(mode)} />

      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <DiscoverPage
                onRequireAuth={(msg) => openAuth('signin', msg)}
              />
            }
          />
          <Route
            path="/opportunity/:id"
            element={
              <OpportunityDetailPage
                onRequireAuth={(msg) => openAuth('signin', msg)}
              />
            }
          />
          <Route
            path="/saved"
            element={
              <SavedPage onRequireAuth={(msg) => openAuth('signin', msg)} />
            }
          />
          <Route
            path="/applications"
            element={
              <ApplicationsPage
                onRequireAuth={(msg) => openAuth('signin', msg)}
              />
            }
          />
          <Route
            path="/post"
            element={
              <PostOpportunityPage
                onRequireAuth={(msg) => openAuth('signin', msg)}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ProfilePage onRequireAuth={(msg) => openAuth('signin', msg)} />
            }
          />
          <Route path="/auth" element={<AuthPage />} />
        </Routes>
      </main>

      <Footer />

      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        promptMessage={authPrompt}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
