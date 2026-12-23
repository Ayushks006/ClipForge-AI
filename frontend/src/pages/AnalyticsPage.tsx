import React from 'react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { useProjects } from '@/context/ProjectContext';
import {
  BarChart3,
  Flame,
  Eye,
  Calendar,
  Layers,
  Sparkles,
  Share2,
  Info,
} from 'lucide-react';

interface AnalyticsPageProps {
  onNavigate: (path: string) => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ onNavigate }) => {
  const { clips, projects, scheduledPosts, accounts } = useProjects();
  const connectedCount = accounts.filter((a) => a.connected).length;

  const totalClips = clips.length;
  const clipsWithViralScore = clips.filter(
    (c) => typeof c.viralScore === 'number' && c.viralScore > 0
  );
  const avgViralScore =
    clipsWithViralScore.length > 0
      ? (
          clipsWithViralScore.reduce((sum, c) => sum + (c.viralScore || 0), 0) /
          clipsWithViralScore.length
        ).toFixed(1)
      : 'N/A';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Content Performance & Retention
            </h1>
            <Badge variant="primary">Real-Time Telemetry</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Track watch-time retention curves, hook velocity, and cross-platform views.
          </p>
        </div>
      </div>

      {/* Information Banner */}
      <div className="p-4 rounded-2xl bg-charcoal-900 border border-slate-800 flex items-start gap-3">
        <Info className="w-5 h-5 text-electric-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300">
          <p className="font-bold text-white mb-0.5">Live Account Telemetry</p>
          <p className="text-slate-400 leading-relaxed">
            Live views and retention metrics will stream directly via YouTube Data API v3, TikTok Posting Webhooks,
            and Meta Graph API once scheduled clips are published.
          </p>
        </div>
      </div>

      {totalClips === 0 ? (
        <EmptyState
          icon={<BarChart3 className="w-8 h-8 text-electric-400" />}
          title="No publishing events recorded yet"
          description="Generate your first short clips and schedule them across your channels to view real-time audience metrics and retention telemetry."
          actionLabel="Create Shorts"
          onAction={() => onNavigate('/create')}
        />
      ) : (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 bg-charcoal-900 border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-400">Total Views</span>
                <Eye className="w-4 h-4 text-electric-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">0</span>
                <span className="text-xs font-medium text-slate-500">Live API</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Direct from connected social channels</p>
            </Card>

            <Card className="p-5 bg-charcoal-900 border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-400">Clips Produced</span>
                <Sparkles className="w-4 h-4 text-violet-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{totalClips}</span>
                <span className="text-xs font-bold text-slate-400">shorts</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">From {projects.length} source videos</p>
            </Card>

            <Card className="p-5 bg-charcoal-900 border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-400">Avg. Viral Score</span>
                <Flame className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{avgViralScore}</span>
                {avgViralScore !== 'N/A' && <span className="text-xs font-bold text-amber-400">/ 100</span>}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Gemini multimodal retention scoring</p>
            </Card>

            <Card className="p-5 bg-charcoal-900 border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-400">Active Schedules</span>
                <Calendar className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{scheduledPosts.length}</span>
                <span className="text-xs font-bold text-emerald-400">posts</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Across {connectedCount} connected platform{connectedCount === 1 ? '' : 's'}
              </p>
            </Card>
          </div>

          {/* Retention & Performance Status Card */}
          <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-electric-400" /> Multi-Platform Ingestion Overview
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-1">
                <span className="text-slate-400">Source Video Ingests</span>
                <p className="text-lg font-bold text-white">{projects.length} projects</p>
                <p className="text-[10px] text-slate-500">Processed through backend pipeline</p>
              </div>

              <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-1">
                <span className="text-slate-400">Connected Publishing Channels</span>
                <p className="text-lg font-bold text-white">{connectedCount} channels active</p>
                <p className="text-[10px] text-slate-500">OAuth authentication ready</p>
              </div>

              <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-1">
                <span className="text-slate-400">Scheduled Queue</span>
                <p className="text-lg font-bold text-white">{scheduledPosts.length} posts pending</p>
                <p className="text-[10px] text-slate-500">Ready for automated broadcast</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
