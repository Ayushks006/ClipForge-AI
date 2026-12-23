import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge, AiScoreBadge, PlatformBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { VideoPlayer } from '@/components/common/VideoPlayer';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/context/AuthContext';
import { useProjects } from '@/context/ProjectContext';
import { formatCompactNumber, formatDuration } from '@/utils/formatters';
import {
  Plus,
  Sparkles,
  Flame,
  Clock,
  Eye,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Film,
  Share2,
  XCircle,
  Trash2,
  Play,
} from 'lucide-react';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { projects, clips, setActiveClip, accounts, scheduledPosts, cancelProject, deleteClip } = useProjects();
  const [cancellingProjectId, setCancellingProjectId] = useState<string | null>(null);
  const [clipToDelete, setClipToDelete] = useState<any | null>(null);
  const [previewClip, setPreviewClip] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const activeProjects = projects.filter(
    (p) => p.status === 'pending' || p.status === 'processing'
  );
  const recentClips = clips.slice(0, 4);
  const connectedAccounts = accounts.filter((a) => a.connected);

  // Real calculations
  const totalClips = clips.length;
  const clipsWithAiScore = clips.filter((c) => typeof c.aiScore === 'number' && c.aiScore > 0);
  const avgAiScore =
    clipsWithAiScore.length > 0
      ? (
          clipsWithAiScore.reduce((sum, c) => sum + (c.aiScore || 0), 0) /
          clipsWithAiScore.length
        ).toFixed(1)
      : 'N/A';
  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const failedProjects = projects.filter((p) => p.status === 'failed' || p.status === 'cancelled');

  const handleEditClip = (clip: any) => {
    setActiveClip(clip);
    onNavigate('/studio');
  };

  const handleCancelProject = async (projectId: string) => {
    setCancellingProjectId(projectId);
    try {
      await cancelProject(projectId);
    } finally {
      setCancellingProjectId(null);
    }
  };

  const handleConfirmDeleteClip = async () => {
    if (!clipToDelete) return;
    setIsDeleting(true);
    try {
      await deleteClip(clipToDelete.clipId || clipToDelete.id);
      setClipToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">
              {user?.name.split(' ')[0] || 'Creator'}&rsquo;s studio
            </h1>
            <Badge variant="secondary" size="sm">
              {(user?.plan || 'Free').toUpperCase()} TIER
            </Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            {connectedAccounts.length > 0
              ? `Your pipeline is connected across ${connectedAccounts.length} channel(s).`
              : 'Your projects, clips, and processing pipeline at a glance.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Calendar className="w-4 h-4 text-violet-400" />}
            onClick={() => onNavigate('/calendar')}
          >
            Calendar ({scheduledPosts.length})
          </Button>
          <Button
            variant="glow"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => onNavigate('/create')}
          >
            Create New Shorts
          </Button>
        </div>
      </div>

      {/* KPI Stats Grid - Pure Real Data */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Views */}
        <Card className="p-5 bg-charcoal-900/80 border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Source Projects
            </span>
            <div className="w-8 h-8 rounded-lg bg-electric-500/10 flex items-center justify-center text-electric-400">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl text-slate-50">{projects.length}</span>
            <span className="text-xs font-medium text-slate-400">{completedProjects} completed</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">{activeProjects.length} in progress · {failedProjects.length} need attention</p>
        </Card>

        {/* Clips Generated */}
        <Card className="p-5 bg-charcoal-900/80 border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Clips Generated
            </span>
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{totalClips}</span>
            <span className="text-xs font-bold text-slate-400">
              from {projects.length} source {projects.length === 1 ? 'video' : 'videos'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {totalClips > 0
              ? `${(totalClips / Math.max(projects.length, 1)).toFixed(1)} clips per episode avg`
              : 'Upload a video to start clipping'}
          </p>
        </Card>

        {/* Average AI Score */}
        <Card className="p-5 bg-charcoal-900/80 border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Avg. AI Score
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{avgAiScore}</span>
            {avgAiScore !== 'N/A' && <span className="text-xs font-bold text-amber-400">/ 100</span>}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Estimate from clip selection, not a guarantee</p>
        </Card>

        {/* Scheduled Posts */}
        <Card className="p-5 bg-charcoal-900/80 border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Scheduled Posts
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl text-slate-50">{scheduledPosts.length}</span>
            <span className="text-xs font-bold text-emerald-400">
              {connectedAccounts.length} connected channel(s)
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">From your publishing calendar</p>
        </Card>
      </div>

      {/* Active Pipeline Status (Only shown if video is actively processing in backend) */}
      {activeProjects.length > 0 && (
        <Card className="p-5 bg-charcoal-900 border-electric-500/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-electric-500/20 text-electric-400 flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">
                    Processing Video: {activeProjects[0].title || activeProjects[0].originalFileName}
                  </h4>
                  <span className="text-[10px] font-mono bg-electric-500/20 text-electric-300 px-2 py-0.5 rounded uppercase">
                    {activeProjects[0].status}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {({
                    probing: 'Checking your video file…',
                    transcribing: 'Transcribing speech with Whisper…',
                    selecting_clips: 'Selecting the best moments from the transcript…',
                    rendering: 'Rendering clips and burning in subtitles…',
                    saving: 'Saving your clips…',
                  } as Record<string, string>)[activeProjects[0].processingStage || ''] ||
                    'Analyzing your video…'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-auto">
              <span className="text-xs font-bold font-mono text-electric-400">
                {activeProjects[0].progressPercent || 0}%
              </span>
              <Button
                variant="destructive"
                size="sm"
                leftIcon={<XCircle className="w-3.5 h-3.5" />}
                isLoading={cancellingProjectId === (activeProjects[0].projectId || activeProjects[0].id)}
                onClick={() => handleCancelProject(activeProjects[0].projectId || activeProjects[0].id)}
              >
                Cancel Processing
              </Button>
            </div>
          </div>

          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-electric-500 h-full transition-all duration-300"
              style={{ width: `${activeProjects[0].progressPercent || 15}%` }}
            />
          </div>
        </Card>
      )}

      {/* Quick Launch Callout */}
      <div className="rounded-lg p-6 sm:p-8 bg-charcoal-900 border border-slate-800">
        <div className="relative z-10 max-w-2xl">
          <Badge variant="primary" className="mb-3">
            NEW PROJECT
          </Badge>
          <h2 className="font-display text-2xl sm:text-3xl text-slate-50 mb-2">
            Have a new recording to clip?
          </h2>
          <p className="text-sm text-slate-300 mb-6 leading-relaxed">
            Upload a video you own. ClipForge transcribes it, selects moments from the transcript,
            renders your chosen format, and burns in word-timed subtitles.
          </p>
          <Button
            variant="glow"
            size="md"
            rightIcon={<ArrowRight className="w-4 h-4" />}
            onClick={() => onNavigate('/create')}
          >
            Create clips
          </Button>
        </div>
      </div>

      {/* Recent High-Scoring Clips */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl text-slate-50">Recent clips</h2>
            <p className="text-xs text-slate-400">Real rendered clips, ready for review</p>
          </div>
          {clips.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => onNavigate('/content')}>
              View All ({clips.length}) <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          )}
        </div>

        {clips.length === 0 ? (
          <EmptyState
            icon={<Film className="w-8 h-8 text-electric-400" />}
            title="No clips generated yet"
            description="Upload your first long-form video or paste a YouTube link to generate AI-curated shorts."
            actionLabel="Create Shorts"
            onAction={() => onNavigate('/create')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentClips.map((clip) => (
              <Card
                key={clip.clipId || clip.id}
                className="overflow-hidden bg-charcoal-900/90 border-slate-800 hover:border-slate-700 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] bg-charcoal-950 border-b border-slate-800 relative flex flex-col justify-between p-4 overflow-hidden">
                    {(clip.videoUrl || clip.videoPath) && (
                      <video
                        src={clip.videoUrl || clip.videoPath}
                        preload="metadata"
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-70"
                        aria-hidden="true"
                      />
                    )}
                    {(clip.videoUrl || clip.videoPath) && (
                      <div className="absolute inset-0 flex items-center justify-center z-0">
                        <button
                          type="button"
                          onClick={() => setPreviewClip(clip)}
                          aria-label="Preview video clip"
                          className="w-11 h-11 rounded-full bg-electric-600/90 hover:bg-electric-500 text-white flex items-center justify-center shadow-lg transition-transform transform group-hover:scale-110 z-10"
                        >
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center justify-between relative z-10">
                      <AiScoreBadge score={clip.aiScore || 0} />
                      <span className="text-[10px] font-mono font-semibold bg-black/60 text-slate-300 px-2 py-0.5 rounded">
                        {formatDuration(clip.duration)}
                      </span>
                    </div>

                    <div className="text-center relative z-10 px-2">
                      <p className="text-xs font-black uppercase text-white tracking-wide line-clamp-2 drop-shadow">
                        "{clip.transcript ? `${clip.transcript.slice(0, 75)}...` : clip.title}"
                      </p>
                    </div>

                    <div className="flex items-center justify-between relative z-10 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-electric-400" />{' '}
                        {clip.subtitleStyle?.name || 'Modern Subtitles'}
                      </span>
                      <span className="capitalize font-medium text-emerald-400">
                        {clip.status}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <h3 className="font-bold text-sm text-white group-hover:text-electric-400 transition-colors line-clamp-1">
                      {clip.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {clip.selectionReason || clip.description || clip.summary || 'Ready for review in AI Studio'}
                    </p>
                    {typeof clip.startSeconds === 'number' && typeof clip.endSeconds === 'number' && (
                      <p className="font-mono text-[11px] text-slate-400">
                        {formatDuration(Math.round(clip.startSeconds))}–{formatDuration(Math.round(clip.endSeconds))}
                        {clip.selectionMethod ? ` · ${clip.selectionMethod}` : ''}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(clip.targetPlatforms || ['youtube']).map((p) => (
                        <PlatformBadge key={p} platform={p} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-slate-800/40 mt-4 flex items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full text-xs"
                    leftIcon={<Sparkles className="w-3.5 h-3.5 text-electric-400" />}
                    onClick={() => handleEditClip(clip)}
                  >
                    AI Studio
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    leftIcon={<Play className="w-3.5 h-3.5 text-slate-300" />}
                    onClick={() => setPreviewClip(clip)}
                  >
                    Play
                  </Button>
                  <button
                    type="button"
                    title="Delete clip"
                    aria-label="Delete clip"
                    onClick={() => setClipToDelete(clip)}
                    className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Video Preview Modal with Full Controls */}
      {previewClip && (
        <Modal
          isOpen={Boolean(previewClip)}
          onClose={() => setPreviewClip(null)}
          title={previewClip.title}
          maxWidth="md"
        >
          <div className="flex flex-col items-center pt-2">
            <div className="w-full max-w-[320px]">
              <VideoPlayer
                src={previewClip.videoUrl || previewClip.videoPath || ''}
                aspectRatio={(previewClip.aspectRatio as any) || '9:16'}
                title={previewClip.title}
              />
            </div>
            <div className="w-full flex items-center justify-between pt-4 mt-4 border-t border-slate-800 text-xs">
              <span className="text-slate-400">
                AI Score: <span className="text-white font-bold">{previewClip.aiScore}/100</span>
              </span>
              <Button
                variant="glow"
                size="sm"
                onClick={() => {
                  setActiveClip(previewClip);
                  setPreviewClip(null);
                  onNavigate('/studio');
                }}
              >
                Open in AI Studio
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(clipToDelete)}
        onClose={() => setClipToDelete(null)}
        onConfirm={handleConfirmDeleteClip}
        title="Delete Generated Clip"
        message={
          clipToDelete
            ? `Are you sure you want to permanently delete "${clipToDelete.title}"? The media file and all metadata will be removed.`
            : ''
        }
        confirmLabel="Delete Clip"
        isLoading={isDeleting}
      />

      {/* Connected Channels & Scheduled Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connected Social Accounts */}
        <Card className="p-6 bg-charcoal-900/80 border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Connected Distribution Channels</h3>
              <p className="text-xs text-slate-400">Direct OAuth publishing status</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('/accounts')}>
              Manage
            </Button>
          </div>

          {connectedAccounts.length === 0 ? (
            <div className="p-6 rounded-lg bg-charcoal-850/60 border border-slate-800 text-center space-y-3">
              <Share2 className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-300">No social accounts connected yet</p>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Connect YouTube Shorts, TikTok, or Instagram Reels to enable one-click scheduling.
              </p>
              <Button variant="secondary" size="sm" onClick={() => onNavigate('/accounts')}>
                Connect Channels
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {connectedAccounts.map((acc) => (
                <div
                  key={acc.accountId || acc.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-charcoal-850 border border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-xs uppercase text-white">
                      {acc.platform.slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-white">{acc.accountName}</p>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <p className="text-[11px] text-slate-400">{acc.username || `@${acc.platform}`}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Connected
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {acc.followersCount > 0
                        ? `${formatCompactNumber(acc.followersCount)} followers`
                        : 'Active'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Next Scheduled Slot */}
        <Card className="p-6 bg-charcoal-900/80 border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Upcoming Publishing Queue</h3>
              <p className="text-xs text-slate-400">Automated queue for next 7 days</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('/calendar')}>
              Open Calendar
            </Button>
          </div>

          {scheduledPosts.length === 0 ? (
            <div className="p-6 rounded-lg bg-charcoal-850/60 border border-slate-800 text-center space-y-3">
              <Calendar className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-300">No scheduled posts yet</p>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Select any generated clip from your library or AI Studio and set an automated publishing time.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate(clips.length > 0 ? '/calendar' : '/create')}
              >
                {clips.length > 0 ? 'Schedule a Clip' : 'Create First Clip'}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledPosts.map((post) => (
                <div
                  key={post.scheduleId || post.id}
                  className="p-3.5 rounded-xl bg-charcoal-850 border border-slate-800 flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-white line-clamp-1">{post.clipTitle}</h4>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-electric-400" />
                        {post.scheduledAt
                          ? new Date(post.scheduledAt).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })
                          : 'Scheduled'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(post.platforms || [post.platform]).map((p) => (
                      <span
                        key={p}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 capitalize"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
