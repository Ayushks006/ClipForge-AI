import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ProjectProvider } from '@/context/ProjectContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { Zap, Loader2 } from 'lucide-react';

// All 12 Initial Pages
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CreateShortsPage } from '@/pages/CreateShortsPage';
import { AIStudioPage } from '@/pages/AIStudioPage';
import { ContentLibraryPage } from '@/pages/ContentLibraryPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { SocialAccountsPage } from '@/pages/SocialAccountsPage';
import { BrandKitPage } from '@/pages/BrandKitPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';

const PROTECTED_ROUTES = [
  '/dashboard',
  '/create',
  '/studio',
  '/content',
  '/calendar',
  '/accounts',
  '/brand',
  '/analytics',
  '/settings',
];

function AppContent() {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Support path routing with hash fallback for seamless Vite dev server preview
  const getInitialPath = () => {
    if (window.location.hash) {
      return window.location.hash.replace('#', '') || '/';
    }
    const pathname = window.location.pathname;
    if (pathname && pathname !== '/') {
      return pathname;
    }
    return '/';
  };

  const [currentPath, setCurrentPath] = useState<string>(getInitialPath);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(getInitialPath());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Route protection and redirection effects
  useEffect(() => {
    if (isLoading) return;

    // Rule 1: Redirect unauthenticated users trying to access protected routes to /login
    if (!isAuthenticated && PROTECTED_ROUTES.includes(currentPath)) {
      navigate('/login');
      return;
    }

    // Rule 2: Redirect authenticated users away from /login and /register to /dashboard
    if (isAuthenticated && (currentPath === '/login' || currentPath === '/register')) {
      navigate('/dashboard');
      return;
    }
  }, [isAuthenticated, isLoading, currentPath]);

  // Loading state while Firebase restores authentication session
  if (isLoading) {
    return (
      <div className="min-h-screen w-screen bg-charcoal-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-electric-600 to-violet-600 flex items-center justify-center text-white shadow-xl shadow-electric-500/20 mb-4 animate-pulse">
          <Zap className="w-7 h-7 fill-white" />
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-electric-400" />
          <span>Verifying authentication...</span>
        </div>
      </div>
    );
  }

  // Standalone marketing landing page
  if (currentPath === '/' || currentPath === '/landing') {
    return <LandingPage onNavigate={navigate} />;
  }

  // Authentication pages (only rendered if NOT authenticated)
  if (currentPath === '/login') {
    return <LoginPage onNavigate={navigate} />;
  }

  if (currentPath === '/register') {
    return <RegisterPage onNavigate={navigate} />;
  }

  // Protected application pages
  // If not authenticated and somehow here, redirect to login
  if (!isAuthenticated) {
    return <LoginPage onNavigate={navigate} />;
  }

  const renderAppPage = () => {
    switch (currentPath) {
      case '/dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case '/create':
        return <CreateShortsPage onNavigate={navigate} />;
      case '/studio':
        return <AIStudioPage onNavigate={navigate} />;
      case '/content':
        return <ContentLibraryPage onNavigate={navigate} />;
      case '/calendar':
        return <CalendarPage onNavigate={navigate} />;
      case '/accounts':
        return <SocialAccountsPage onNavigate={navigate} />;
      case '/brand':
        return <BrandKitPage onNavigate={navigate} />;
      case '/analytics':
        return <AnalyticsPage onNavigate={navigate} />;
      case '/settings':
        return <SettingsPage onNavigate={navigate} />;
      default:
        return <DashboardPage onNavigate={navigate} />;
    }
  };

  return (
    <AppLayout currentPath={currentPath} onNavigate={navigate}>
      {renderAppPage()}
    </AppLayout>
  );
}

export function App() {
  return (
    <AuthProvider>
      <ProjectProvider>
        <AppContent />
      </ProjectProvider>
    </AuthProvider>
  );
}

export default App;
