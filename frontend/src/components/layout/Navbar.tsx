import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/common/Button';
import {
  Menu,
  Bell,
  Search,
  Plus,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onToggleMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPath,
  onNavigate,
  onToggleMobileMenu,
}) => {
  const { user } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);

  const getPageTitle = (path: string) => {
    switch (path) {
      case '/dashboard':
        return 'Dashboard Overview';
      case '/create':
        return 'Create Shorts';
      case '/studio':
        return 'AI Studio Editor';
      case '/content':
        return 'My Content Library';
      case '/calendar':
        return 'Publishing Calendar';
      case '/accounts':
        return 'Social Accounts';
      case '/brand':
        return 'Brand Kit & Voice';
      case '/analytics':
        return 'Performance Analytics';
      case '/settings':
        return 'Workspace Settings';
      default:
        return 'ClipForge AI';
    }
  };

  return (
    <header className="h-16 border-b border-slate-800/80 bg-charcoal-900/60 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">
            {getPageTitle(currentPath)}
          </h1>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Gemini 2.0 Ready
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Create CTA */}
        {currentPath !== '/create' && (
          <Button
            variant="glow"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => onNavigate('/create')}
            className="hidden sm:inline-flex"
          >
            Create Shorts
          </Button>
        )}

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-electric-500 ring-2 ring-charcoal-900" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-charcoal-900 border border-slate-800 shadow-2xl p-4 z-50 text-left">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">Notifications</h4>
                <span className="text-[10px] text-electric-400 font-medium">3 unread</span>
              </div>
              <div className="divide-y divide-slate-800/60 mt-1 max-h-64 overflow-y-auto">
                <div className="py-2.5">
                  <p className="text-xs text-slate-200 font-semibold">Clip rendered successfully</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    "The Death of Traditional Junior Dev Roles" (94/100 viral score) is ready.
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">10 mins ago</span>
                </div>
                <div className="py-2.5">
                  <p className="text-xs text-slate-200 font-semibold">Scheduled post reminder</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Scheduled for YouTube Shorts & TikTok on Nov 14 at 6:00 PM.
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">1 hour ago</span>
                </div>
                <div className="py-2.5">
                  <p className="text-xs text-slate-200 font-semibold">YouTube token refreshed</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">TechFrontiers channel synced.</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">3 hours ago</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar & Plan */}
        <button
          onClick={() => onNavigate('/settings')}
          className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-800/60 transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-electric-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold">
            {user ? user.name.slice(0, 1) : 'U'}
          </div>
          <span className="hidden md:inline text-xs font-medium text-slate-300">
            {user?.name || 'Account'}
          </span>
        </button>
      </div>
    </header>
  );
};
