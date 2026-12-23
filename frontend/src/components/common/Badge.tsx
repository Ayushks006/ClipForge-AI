import React from 'react';
import { cn } from '@/lib/utils';
import { Platform } from '@/types';
import { Flame, Sparkles, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-slate-800 text-slate-300 border-slate-700',
    primary: 'bg-electric-500/15 text-electric-400 border-electric-500/30',
    secondary: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    destructive: 'bg-red-500/15 text-red-400 border-red-500/30',
    outline: 'bg-transparent text-slate-300 border-slate-700',
  };

  const sizes = {
    sm: 'text-[10px] px-2 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-1 font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border tracking-wide select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export const ViralScoreBadge: React.FC<{ score: number; className?: string }> = ({ score, className }) => {
  const isUltra = score >= 90;
  const isHigh = score >= 75 && score < 90;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border',
        isUltra
          ? 'bg-gradient-to-r from-amber-500/20 to-rose-500/20 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/20'
          : isHigh
          ? 'bg-electric-500/20 text-electric-300 border-electric-500/40'
          : 'bg-slate-800 text-slate-300 border-slate-700',
        className
      )}
    >
      <Flame className={cn('w-3.5 h-3.5', isUltra ? 'text-amber-400 animate-pulse' : 'text-electric-400')} />
      <span>{score}/100</span>
      <span className="text-[10px] uppercase font-semibold text-slate-400">Viral</span>
    </span>
  );
};

export const PlatformBadge: React.FC<{ platform: Platform; className?: string }> = ({
  platform,
  className,
}) => {
  const config = {
    youtube: {
      label: 'YouTube Shorts',
      bg: 'bg-red-500/10 text-red-400 border-red-500/20',
      dot: 'bg-red-500',
    },
    tiktok: {
      label: 'TikTok',
      bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      dot: 'bg-cyan-400',
    },
    instagram: {
      label: 'Instagram Reels',
      bg: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
      dot: 'bg-pink-500',
    },
    linkedin: {
      label: 'LinkedIn',
      bg: 'bg-blue-600/10 text-blue-400 border-blue-600/20',
      dot: 'bg-blue-500',
    },
    facebook: {
      label: 'Facebook Reels',
      bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      dot: 'bg-indigo-500',
    },
  }[platform];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border',
        config.bg,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} />
      {config.label}
    </span>
  );
};
