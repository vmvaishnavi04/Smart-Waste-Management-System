import React, { useEffect, useState } from 'react';
import { Menu, Sun, Moon, CheckCircle2, X, Loader2 } from 'lucide-react';
import type { UserProfile } from './types';
import { api, PROJECT_TITLE } from './services/api';
import { Sidebar, type NavPageId } from './components/Sidebar';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { WasteDetectionPage } from './pages/WasteDetectionPage';
import { LiveCameraPage } from './pages/LiveCameraPage';
import { WasteCategoriesPage } from './pages/WasteCategoriesPage';
import { RecyclingGuidePage } from './pages/RecyclingGuidePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const PAGE_LABELS: Record<NavPageId, string> = {
  dashboard: 'Dashboard',
  detection: 'Waste Detection',
  camera: 'Live Camera',
  categories: 'Waste Categories',
  guide: 'Recycling Guide',
  analytics: 'Analytics',
  history: 'Detection History',
  profile: 'My Profile',
  settings: 'Settings',
};

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Check if user already has a valid HttpOnly Remember-Me session cookie on boot
  useEffect(() => {
    let active = true;
    api
      .getProfile()
      .then((res) => {
        if (active) {
          setUser(res.user);
          setTheme(res.user.theme_preference === 'dark' ? 'dark' : 'light');
        }
      })
      .catch(() => {
        // Not logged in yet — render AuthPage
      })
      .finally(() => {
        if (active) setBootstrapping(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAuthenticated = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    setTheme(loggedInUser.theme_preference === 'dark' ? 'dark' : 'light');
    setActivePage('dashboard');
    setRefreshTrigger((n) => n + 1);
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setActivePage('dashboard');
    setMobileMenuOpen(false);
    setToastMessage(null);
  };

  const handleDetectionSaved = () => {
    setRefreshTrigger((n) => n + 1);
    if (user?.notifications_enabled) {
      setToastMessage('Detection completed and saved to your history & analytics.');
      window.setTimeout(() => {
        setToastMessage((current) =>
          current === 'Detection completed and saved to your history & analytics.' ? null : current
        );
      }, 5000);
    }
  };

  const handleQuickThemeToggle = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (user) {
      try {
        const res = await api.updatePreferences({ theme_preference: nextTheme });
        setUser(res.user);
      } catch {
        // ignore transient persistence issue
      }
    }
  };

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-[#F6FAF7] dark:bg-[#091410] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#15803D] dark:text-[#4ADE80] mb-3" />
        <p className="font-display text-sm font-semibold text-[#0F2419] dark:text-white max-w-md">
          {PROJECT_TITLE}
        </p>
        <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1">
          Initializing secure session...
        </p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#F5F9F6] dark:bg-[#091410] text-[#0F2419] dark:text-[#ECF4EF] flex">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={() => void handleLogout()}
        user={user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-30 glass-panel border-b border-[#DCE7E0] dark:border-[#1E352A] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#E9F2EC] dark:hover:bg-[#173024] transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80] truncate hidden sm:block">
                {PROJECT_TITLE}
              </p>
              <h1 className="font-display text-base sm:text-lg font-semibold text-[#0F2419] dark:text-white truncate">
                {PAGE_LABELS[activePage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleQuickThemeToggle()}
              className="p-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#12241B] text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#EEF6F1] dark:hover:bg-[#193326] transition-colors cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActivePage('detection')}
              className="px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Detection
            </button>
          </div>
        </header>

        {/* Recent Detection Toast Notification */}
        {toastMessage && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="p-1 rounded hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              user={user}
              onNavigate={setActivePage}
              refreshTrigger={refreshTrigger}
            />
          )}
          {activePage === 'detection' && (
            <WasteDetectionPage
              user={user}
              onDetectionSaved={handleDetectionSaved}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'camera' && (
            <LiveCameraPage
              user={user}
              onDetectionSaved={handleDetectionSaved}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'categories' && <WasteCategoriesPage />}
          {activePage === 'guide' && <RecyclingGuidePage />}
          {activePage === 'analytics' && (
            <AnalyticsPage refreshTrigger={refreshTrigger} onNavigate={setActivePage} />
          )}
          {activePage === 'history' && (
            <HistoryPage
              user={user}
              refreshTrigger={refreshTrigger}
              onHistoryChanged={() => setRefreshTrigger((n) => n + 1)}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'profile' && (
            <ProfilePage
              user={user}
              refreshTrigger={refreshTrigger}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'settings' && (
            <SettingsPage
              user={user}
              theme={theme}
              onThemeChange={setTheme}
              onUserUpdated={setUser}
              onLogout={() => void handleLogout()}
            />
          )}
        </main>

        {/* Quiet footer */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-[#E2ECE5] dark:border-[#1B3025] text-xs text-[#547060] dark:text-[#8CA697] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>{PROJECT_TITLE}</span>
          <span>SQLite Persistent Storage · Environmental Computer Vision</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
