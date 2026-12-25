import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge, AiScoreBadge, PlatformBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { VideoPlayer } from '@/components/common/VideoPlayer';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { Modal } from '@/components/common/Modal';
import { useProjects } from '@/context/ProjectContext';
import { formatDuration, formatDate } from '@/utils/formatters';
import { GeneratedClipDoc, VideoProjectDoc } from '@/types/firestore';
import {
  Search,
  Sparkles,
  Calendar,
  Trash2,
  Film,
  Video,
  Plus,
  Play,
  XCircle,
} from 'lucide-react';

interface ContentLibraryPageProps {
  onNavigate: (path: string) => void;
}

export const ContentLibraryPage: React.FC<ContentLibraryPageProps> = ({ onNavigate }) => {
  const { clips, projects, setActiveClip, deleteClip, deleteProject, cancelProject, scheduleClip } =
    useProjects();
  const [activeTab, setActiveTab] = useState<'clips' | 'sources'>('clips');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [clipToDelete, setClipToDelete] = useState<GeneratedClipDoc | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<VideoProjectDoc | null>(null);
  const [previewClip, setPreviewClip] = useState<GeneratedClipDoc | null>(null);
  const [cancellingProjectId, setCancellingProjectId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const filteredClips = clips.filter((clip) => {
    const q = searchQuery.toLowerCase();
    const clipTags: string[] = clip.tags || clip.suggestedHashtags || [];
    const matchesSearch =
      (clip.title || '').toLowerCase().includes(q) ||
      (clip.transcript || '').toLowerCase().includes(q) ||
      clipTags.some((t: string) => t.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'all' || clip.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleEdit = (clip: any) => {
    setActiveClip(clip);
    onNavigate('/studio');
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

  const handleConfirmDeleteProject = async () => {
    if (!projectToDelete) return;
    setIsDeleting(true);
    try {
      await deleteProject(projectToDelete.projectId || projectToDelete.id);
      setProjectToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelProject = async (projectId: string) => {
    setCancellingProjectId(projectId);
    try {
      await cancelProject(projectId);
    } finally {
      setCancellingProjectId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">
            My Content Library
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review rendered clips and source projects, with the transcript behind every cut.
          </p>
        </div>

        <Button
          variant="glow"
          size="md"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => onNavigate('/create')}
        >
          Create New Shorts
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-charcoal-900/80 p-4 rounded-lg border border-slate-800">
        <div className="flex items-center gap-1 rounded-xl bg-charcoal-850 p-1 border border-slate-800 text-xs w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('clips')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg font-bold transition-all ${
              activeTab === 'clips'
                ? 'bg-electric-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Generated Clips ({clips.length})
          </button>
          <button
            onClick={() => setActiveTab('sources')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg font-bold transition-all ${
              activeTab === 'sources'
                ? 'bg-electric-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Source Videos ({projects.length})
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search title, tag, quote..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-charcoal-850 border border-slate-800 text-white placeholder:text-slate-500 focus:outline-none focus:border-electric-500"
            />
          </div>

          {activeTab === 'clips' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl bg-charcoal-850 border border-slate-800 text-xs px-3 py-2 text-slate-300 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="rendered">Rendered</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
            </select>
          )}
        </div>
      </div>

      {/* Clips View */}
      {activeTab === 'clips' ? (
        filteredClips.length === 0 ? (
          <EmptyState
            icon={<Film className="w-8 h-8 text-electric-400" />}
            title={clips.length === 0 ? 'No clips generated yet' : 'No clips match your search'}
            description={
              clips.length === 0
                ? 'Import a YouTube URL or upload an MP4 file to generate your first AI shorts.'
                : 'Try adjusting your search query or status filter.'
            }
            actionLabel="Create Shorts"
            onAction={() => onNavigate('/create')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClips.map((clip) => (
              <Card
                key={clip.clipId || clip.id}
                className="overflow-hidden bg-charcoal-900 border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-[16/10] bg-charcoal-950 border-b border-slate-800 relative flex flex-col justify-between p-4 overflow-hidden">
                    {(clip.videoUrl || clip.videoPath) && (
                      <video src={clip.videoUrl || clip.videoPath} preload="metadata" muted playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-70" aria-hidden="true" />
                    )}
                    {(clip.videoUrl || clip.videoPath) && (
                      <div className="absolute inset-0 flex items-center justify-center z-0">
                        <button
                          type="button"
                          onClick={() => setPreviewClip(clip)}
                          aria-label="Play clip preview"
                          className="w-10 h-10 rounded-full bg-electric-600/90 hover:bg-electric-500 text-white flex items-center justify-center shadow-lg transition-transform transform group-hover:scale-110 z-10"
                        >
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center justify-between relative z-10">
                      <AiScoreBadge score={clip.aiScore || 0} />
                      <span className="text-[10px] font-mono bg-black/60 text-slate-300 px-2 py-0.5 rounded">
                        {formatDuration(clip.duration)}
                      </span>
                    </div>

                    <div className="text-center px-2 relative z-10">
                      <p className="text-xs font-black uppercase text-white tracking-wide line-clamp-2">
                        "{clip.transcript ? `${clip.transcript.slice(0, 80)}...` : clip.title}"
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 relative z-10">
                      <span className="flex items-center gap-1 text-electric-400">
                        <Sparkles className="w-3 h-3" /> {clip.subtitleStyle?.name || 'Modern Subtitles'}
                      </span>
                      <span className="text-slate-400">{formatDate(clip.createdAt)}</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <h3 className="font-bold text-sm text-white line-clamp-1">{clip.title}</h3>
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
                    onClick={() => handleEdit(clip)}
                  >
                    AI Studio
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    leftIcon={<Calendar className="w-3.5 h-3.5" />}
                    onClick={() => {
                      scheduleClip(
                        clip.clipId,
                        clip.targetPlatforms || ['youtube', 'tiktok'],
                        new Date(Date.now() + 86400000).toISOString()
                      );
                      onNavigate('/calendar');
                    }}
                  >
                    Schedule
                  </Button>
                  <button
                    onClick={() => setClipToDelete(clip)}
                    title="Delete clip"
                    aria-label="Delete clip"
                    className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        /* Sources View */
        projects.length === 0 ? (
          <EmptyState
            icon={<Video className="w-8 h-8 text-violet-400" />}
            title="No source videos ingested yet"
            description="Upload a recording you own to generate your first clips."
            actionLabel="Import Source Video"
            onAction={() => onNavigate('/create')}
          />
        ) : (
          <div className="space-y-4">
            {projects.map((proj) => {
              const projId = proj.projectId || proj.id;
              const isProcessing = proj.status === 'processing' || proj.status === 'pending';
              const isCancelling = cancellingProjectId === projId;

              return (
                <Card
                  key={projId}
                  className="p-5 bg-charcoal-900 border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-charcoal-850 border border-slate-700/80 flex items-center justify-center text-electric-400 shrink-0">
                      <Video className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        {proj.title || proj.originalFileName}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                        <span>Source: {proj.sourceType}</span>
                        <span>&bull;</span>
                        <span>{formatDate(proj.createdAt)}</span>
                        {proj.aspectRatio && (
                          <>
                            <span>&bull;</span>
                            <span className="font-mono text-slate-300">{proj.aspectRatio}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${
                        proj.status === 'completed'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : proj.status === 'cancelled'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {proj.status}
                    </span>

                    {isProcessing && (
                      <Button
                        variant="destructive"
                        size="sm"
                        isLoading={isCancelling}
                        leftIcon={<XCircle className="w-3.5 h-3.5" />}
                        onClick={() => handleCancelProject(projId)}
                      >
                        Cancel
                      </Button>
                    )}

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setActiveTab('clips');
                        setSearchQuery((proj.title || proj.originalFileName).slice(0, 15));
                      }}
                    >
                      View Clips
                    </Button>

                    <button
                      type="button"
                      title="Delete project"
                      aria-label="Delete project"
                      onClick={() => setProjectToDelete(proj)}
                      className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* Video Preview Modal */}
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

      {/* Delete Clip Confirmation Modal */}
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

      {/* Delete Project Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(projectToDelete)}
        onClose={() => setProjectToDelete(null)}
        onConfirm={handleConfirmDeleteProject}
        title="Delete Source Project"
        message={
          projectToDelete
            ? `Are you sure you want to delete "${projectToDelete.title || projectToDelete.originalFileName}"? All associated generated clips, uploaded source files, and renders will be permanently removed.`
            : ''
        }
        confirmLabel="Delete Project & Clips"
        isLoading={isDeleting}
      />
    </div>
  );
};
