import React from 'react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard,
  Video,
  Sparkles,
  Film,
  Calendar,
  Share2,
  Palette,
  BarChart3,
  Settings,
  Zap,
  LogOut,
  ChevronRight,
  PlusCircle,
} from 'lucide-react';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  className?: string;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPath,
  onNavigate,
  className,
  onCloseMobile,
}) => {
  const { user, logout } = useAuth();

  const navSections = [
    {
      title: 'CREATION',
      items: [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/create', label: 'Create Shorts', icon: PlusCircle, badge: 'AI' },
        { path: '/studio', label: 'AI Studio', icon: Sparkles },
        { path: '/content', label: 'My Content', icon: Film },
      ],
    },
    {
      title: 'DISTRIBUTION',
      items: [
        { path: '/calendar', label: 'Publishing Calendar', icon: Calendar },
        { path: '/accounts', label: 'Social Accounts', icon: Share2 },
      ],
    },
    {
      title: 'INTELLIGENCE & ASSETS',
      items: [
        { path: '/brand', label: 'Brand Kit', icon: Palette },
        { path: '/analytics', label: 'Analytics', icon: BarChart3 },
      ],
    },
    {
      title: 'PREFERENCES',
      items: [{ path: '/settings', label: 'Settings', icon: Settings }],
    },
  ];

  const handleItemClick = (path: string) => {
    onNavigate(path);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <aside
      className={cn(
        'w-64 h-screen bg-charcoal-950 border-r border-slate-800/80 flex flex-col shrink-0 select-none overflow-hidden z-30',
        className
      )}
    >
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-800/60">
        <button
          onClick={() => handleItemClick('/dashboard')}
          className="flex items-center gap-3 text-left group focus:outline-none"
        >
          <div className="w-9 h-9 rounded-sm bg-electric-500 flex items-center justify-center text-charcoal-950">
            <Zap className="w-5 h-5 fill-white text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg tracking-tight text-slate-50">
                ClipForge
              </span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-electric-500/20 text-electric-400 border border-electric-500/30">
                AI
              </span>
            </div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Creator Studio</p>
          </div>
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            <h4 className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {section.title}
            </h4>
            <div className="space-y-0.5 pt-1">
              {section.items.map((item) => {
                const isActive = currentPath === item.path;
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    onClick={() => handleItemClick(item.path)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150 group text-left border-l-2 border-transparent',
                      isActive
                        ? 'bg-charcoal-850 text-slate-50 border-l-electric-500'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-charcoal-850'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          'w-4 h-4 transition-colors',
                          isActive
                            ? 'text-electric-400'
                            : 'text-slate-400 group-hover:text-slate-200'
                        )}
                      />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-electric-500/20 text-electric-300 border border-electric-500/30">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Plan Status Card */}
      {user && (
        <div className="p-3 mx-3 mb-3 rounded-md bg-charcoal-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-electric-400" />
              Plan Tier
            </span>
            <span className="text-emerald-400 font-bold uppercase tracking-wider text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {(user.plan || 'Free').toUpperCase()} SPARK
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            Firebase & Gemini Free Architecture
          </p>
        </div>
      )}

      {/* User Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-charcoal-900/60 flex items-center justify-between">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-sm bg-charcoal-700 flex items-center justify-center text-slate-50 font-bold text-xs shrink-0">
            {user ? user.name.slice(0, 2).toUpperCase() : 'CF'}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-white truncate">{user?.name || 'Guest User'}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email || 'Sign in'}</p>
          </div>
        </div>
        <button
          onClick={async () => {
            await logout();
            onNavigate('/login');
          }}
          title="Sign out"
          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-charcoal-800 transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
