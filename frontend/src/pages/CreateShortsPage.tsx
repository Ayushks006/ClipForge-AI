import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Badge } from '@/components/common/Badge';
import { useProjects } from '@/context/ProjectContext';
import { subtitleStylePresets } from '@/constants/subtitlePresets';
import { AspectRatio } from '@/types';
import {
  Link as LinkIcon,
  UploadCloud,
  Sparkles,
  Video,
  Sliders,
  ArrowRight,
  Globe,
  Loader2,
  AlertCircle,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Info,
} from 'lucide-react';

interface CreateShortsPageProps {
  onNavigate: (path: string) => void;
}

interface YouTubeMetadata {
  video_id: string;
  title: string;
  author_name: string;
  thumbnail_url: string;
  url: string;
}

export const CreateShortsPage: React.FC<CreateShortsPageProps> = ({ onNavigate }) => {
  const { createProjectFromFile, cancelProject } = useProjects();
  const [activeSourceTab, setActiveSourceTab] = useState<'url' | 'upload'>('url');

  // URL Import State
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const [youtubePreview, setYoutubePreview] = useState<YouTubeMetadata | null>(null);
  const [youtubeSourceFile, setYoutubeSourceFile] = useState<File | null>(null);
  const [urlValidationError, setUrlValidationError] = useState<string | null>(null);

  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // AI Style & Formatting Settings
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [clipDuration, setClipDuration] = useState<'15-30' | '30-60' | '60-90'>('30-60');
  const [selectedSubtitlePreset, setSelectedSubtitlePreset] = useState<string>('sub_hormozi');
  const [targetLanguage, setTargetLanguage] = useState<string>('en');

  // Submission & Cancellation State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [submittedProject, setSubmittedProject] = useState<any | null>(null);

  // Validate YouTube URL structure
  const isValidYouTubeUrl = (url: string): boolean => {
    const trimmed = url.trim();
    return (
      trimmed.includes('youtube.com/watch') ||
      trimmed.includes('youtu.be/') ||
      trimmed.includes('youtube.com/shorts/') ||
      trimmed.includes('youtube.com/embed/')
    );
  };

  // Fetch YouTube Metadata via Backend oEmbed Endpoint
  const handleFetchYouTubeMetadata = async (targetUrl?: string) => {
    const urlToFetch = (targetUrl || videoUrl).trim();
    if (!urlToFetch) {
      setUrlValidationError('Please enter a YouTube video URL.');
      return;
    }

    if (!isValidYouTubeUrl(urlToFetch)) {
      setUrlValidationError('Invalid YouTube URL format. Expected youtube.com/watch?v=... or youtu.be/...');
      setYoutubePreview(null);
      return;
    }

    setUrlValidationError(null);
    setIsLoadingMetadata(true);
    setMetadataError(null);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const resp = await fetch(
        `${apiBase}/videos/youtube/metadata?url=${encodeURIComponent(urlToFetch)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      const json = await resp.json();
      if (resp.ok && json.data) {
        setYoutubePreview(json.data);
        if (!videoTitle && json.data.title) {
          setVideoTitle(json.data.title);
        }
      } else {
        setMetadataError(json.detail || 'Unable to fetch video details from YouTube.');
        setYoutubePreview(null);
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setMetadataError('YouTube metadata request timed out. Click retry to try again.');
      } else {
        setMetadataError('Network error connecting to video inspector. Please check your backend connection.');
      }
      setYoutubePreview(null);
    } finally {
      setIsLoadingMetadata(false);
    }
  };

  // Submission for URL Import Tab
  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!youtubePreview && !videoUrl) {
      setUrlValidationError('Please provide a valid video link.');
      return;
    }

    // Check if source file is attached
    if (!youtubeSourceFile) {
      setUrlValidationError(
        'Source video file required: YouTube Data API does not provide raw video stream downloads. Please attach the local video file (MP4/MOV) below to generate clips.'
      );
      return;
    }

    setIsSubmitting(true);
    setUrlValidationError(null);

    try {
      const titleToUse = videoTitle || youtubePreview?.title || youtubeSourceFile.name;
      const projId = await createProjectFromFile(youtubeSourceFile, {
        title: titleToUse,
        aspectRatio,
      });
      setActiveProjectId(projId);
      setSubmittedProject({ id: projId, title: titleToUse });
    } catch (err: any) {
      setUrlValidationError(`Failed to submit project: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submission for File Upload Tab
  const handleFileUploadSubmit = async () => {
    if (!selectedFile) return;

    setIsSubmitting(true);
    try {
      const projId = await createProjectFromFile(selectedFile, {
        title: videoTitle || selectedFile.name,
        aspectRatio,
      });
      setActiveProjectId(projId);
      setSubmittedProject({ id: projId, title: videoTitle || selectedFile.name });
    } catch (err: any) {
      alert(`Upload error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancel in-flight upload or processing
  const handleCancelActiveJob = async () => {
    if (activeProjectId) {
      await cancelProject(activeProjectId);
    }
    setIsSubmitting(false);
    setActiveProjectId(null);
    setSubmittedProject(null);
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Create AI Shorts
          </h1>
          <Badge variant="primary" size="sm">
            Local FFmpeg & Multimodal Engine
          </Badge>
        </div>
        <p className="text-sm text-slate-400 mt-1">
          Import your long-form video, choose your target aspect ratio, and generate viral vertical clips.
        </p>
      </div>

      {/* Success / Queued State */}
      {submittedProject ? (
        <Card className="p-8 bg-charcoal-900 border-electric-500/40 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-electric-500/10 border border-electric-500/30 text-electric-400 flex items-center justify-center mx-auto shadow-xl shadow-electric-500/10 animate-bounce">
            <Sparkles className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Video Ingestion Started!</h2>
            <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
              ClipForge AI is processing "{submittedProject.title}" with local FFmpeg to extract high-retention clips.
            </p>
          </div>

          <div className="max-w-md mx-auto p-4 rounded-xl bg-charcoal-850 border border-slate-800 text-left space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Target Aspect Ratio:</span>
              <span className="text-white font-mono">{aspectRatio}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Target Duration:</span>
              <span className="text-white font-mono">{clipDuration} seconds</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Selected Subtitle Style:</span>
              <span className="text-white font-mono">
                {subtitleStylePresets.find((s) => s.id === selectedSubtitlePreset)?.name}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 pt-4">
            <Button
              variant="destructive"
              size="sm"
              leftIcon={<XCircle className="w-4 h-4" />}
              onClick={handleCancelActiveJob}
            >
              Cancel Processing
            </Button>
            <Button variant="secondary" onClick={() => onNavigate('/dashboard')}>
              Go to Dashboard
            </Button>
            <Button
              variant="glow"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => onNavigate('/studio')}
            >
              Open AI Studio
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Source Selection Card */}
          <Card className="p-6 bg-charcoal-900/90 border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-electric-400" /> 1. Select Video Source
              </h2>

              <div className="flex rounded-xl bg-charcoal-850 p-1 border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveSourceTab('url')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    activeSourceTab === 'url'
                      ? 'bg-electric-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Import Video URL
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSourceTab('upload')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    activeSourceTab === 'upload'
                      ? 'bg-electric-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Upload File
                </button>
              </div>
            </div>

            {activeSourceTab === 'url' ? (
              <form onSubmit={handleUrlSubmit} className="pt-6 space-y-4">
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        label="YouTube Video Link"
                        type="url"
                        value={videoUrl}
                        onChange={(e) => {
                          setVideoUrl(e.target.value);
                          setUrlValidationError(null);
                          if (youtubePreview) setYoutubePreview(null);
                        }}
                        placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                        leftIcon={<LinkIcon className="w-4 h-4" />}
                        required
                      />
                    </div>
                    <div className="self-end pb-0.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="md"
                        isLoading={isLoadingMetadata}
                        onClick={() => handleFetchYouTubeMetadata()}
                        leftIcon={<Sparkles className="w-4 h-4 text-electric-400" />}
                      >
                        Inspect URL
                      </Button>
                    </div>
                  </div>

                  {urlValidationError && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{urlValidationError}</span>
                    </div>
                  )}

                  {metadataError && (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{metadataError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleFetchYouTubeMetadata()}
                        className="flex items-center gap-1 text-xs font-semibold text-white underline hover:no-underline ml-2"
                      >
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                    </div>
                  )}
                </div>

                {/* YouTube Preview Card */}
                {youtubePreview && (
                  <div className="p-4 rounded-2xl bg-charcoal-850 border border-slate-700/80 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-4 items-start">
                      <img
                        src={youtubePreview.thumbnail_url}
                        alt={youtubePreview.title}
                        className="w-full sm:w-40 aspect-video object-cover rounded-xl border border-slate-700 shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="primary" size="sm">
                            YouTube Metadata Verified
                          </Badge>
                          <span className="text-[10px] font-mono text-slate-400">
                            ID: {youtubePreview.video_id}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white line-clamp-2">
                          {youtubePreview.title}
                        </h4>
                        <p className="text-xs text-slate-400">Channel: {youtubePreview.author_name}</p>
                      </div>
                    </div>

                    {/* Source File Requirement Explanation */}
                    <div className="p-3.5 rounded-xl bg-charcoal-900 border border-electric-500/30 text-xs space-y-2">
                      <div className="flex items-start gap-2 text-slate-200">
                        <Info className="w-4 h-4 text-electric-400 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                          <strong className="text-white">Source File Required for Local FFmpeg:</strong>{' '}
                          YouTube Data API and platform policies provide video metadata but do not allow
                          downloading raw video streams. To cut and reframe clips locally, please attach the
                          source video file (MP4/MOV) below.
                        </p>
                      </div>

                      <div className="pt-2">
                        <input
                          id="youtube-source-file-input"
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setYoutubeSourceFile(e.target.files[0]);
                              setUrlValidationError(null);
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => document.getElementById('youtube-source-file-input')?.click()}
                          className="px-3 py-1.5 rounded-lg bg-charcoal-800 hover:bg-charcoal-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
                        >
                          <UploadCloud className="w-3.5 h-3.5 text-electric-400" />
                          {youtubeSourceFile
                            ? `Attached: ${youtubeSourceFile.name} (${(youtubeSourceFile.size / (1024 * 1024)).toFixed(1)} MB)`
                            : 'Attach Local Video File (MP4/MOV)'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <Input
                  label="Project Title (Optional)"
                  type="text"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="e.g. AI Keynote 2026 - Episode 1"
                  helperText="Leave empty to automatically use the imported video title."
                />
              </form>
            ) : (
              <div className="pt-6">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                  className="border-2 border-dashed border-slate-700/80 hover:border-electric-500/60 rounded-2xl p-8 text-center bg-charcoal-850/50 transition-colors cursor-pointer"
                  onClick={() => document.getElementById('video-upload-input')?.click()}
                >
                  <input
                    id="video-upload-input"
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,video/x-matroska"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                      }
                    }}
                  />
                  <div className="w-12 h-12 rounded-2xl bg-electric-500/10 text-electric-400 flex items-center justify-center mx-auto mb-3">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  {selectedFile ? (
                    <div>
                      <p className="text-sm font-bold text-white">{selectedFile.name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB - Ready for processing
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-bold text-white">
                        Click to upload or drag & drop video file
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        MP4, MOV, WebM or MKV up to 500 MB (1080p / 4K supported)
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>

          {/* AI Extraction Settings */}
          <Card className="p-6 bg-charcoal-900/90 border-slate-800 space-y-6">
            <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
              <Sliders className="w-4 h-4 text-violet-400" /> 2. AI Formatting & Style Settings
            </h2>

            {/* Aspect Ratio */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Target Aspect Ratio
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: '9:16', label: '9:16 Vertical', desc: 'Shorts, TikTok, Reels (1080x1920)' },
                  { id: '1:1', label: '1:1 Square', desc: 'Instagram Feed, LinkedIn (1080x1080)' },
                  { id: '16:9', label: '16:9 Landscape', desc: 'Standard YouTube clips (1920x1080)' },
                ].map((ratio) => (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => setAspectRatio(ratio.id as AspectRatio)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      aspectRatio === ratio.id
                        ? 'border-electric-500 bg-electric-500/10 text-white shadow-sm'
                        : 'border-slate-800 bg-charcoal-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{ratio.label}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{ratio.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Target Duration */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Clip Duration Target
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: '15-30', label: '15 - 30s', desc: 'Maximum viral retention' },
                  { id: '30-60', label: '30 - 60s', desc: 'Balanced insight & hook' },
                  { id: '60-90', label: '60 - 90s', desc: 'Deep-dive explanation' },
                ].map((dur) => (
                  <button
                    key={dur.id}
                    type="button"
                    onClick={() => setClipDuration(dur.id as any)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      clipDuration === dur.id
                        ? 'border-electric-500 bg-electric-500/10 text-white'
                        : 'border-slate-800 bg-charcoal-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{dur.label}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{dur.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Subtitle Style Presets */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Caption & Subtitle Style Preset
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {subtitleStylePresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedSubtitlePreset(preset.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      selectedSubtitlePreset === preset.id
                        ? 'border-violet-500 bg-violet-500/10 text-white'
                        : 'border-slate-800 bg-charcoal-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-white">{preset.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 capitalize">
                        {preset.animation} anim
                      </p>
                    </div>
                    <div className="mt-3 text-[11px] font-black uppercase text-center py-1 bg-black/40 rounded border border-slate-700/60 text-yellow-300">
                      Sample Word
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Target Language */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-electric-400" /> Target Subtitle Language
              </label>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full rounded-xl bg-charcoal-850 border border-slate-800 text-slate-100 text-sm px-4 py-2.5 focus:outline-none focus:border-electric-500"
              >
                <option value="en">English (Original Audio)</option>
                <option value="es">Spanish (Auto-Translated Captions)</option>
                <option value="fr">French (Auto-Translated Captions)</option>
                <option value="de">German (Auto-Translated Captions)</option>
                <option value="hi">Hindi (Auto-Translated Captions)</option>
                <option value="ja">Japanese (Auto-Translated Captions)</option>
              </select>
            </div>
          </Card>

          {/* Action Trigger */}
          <div className="flex items-center justify-end gap-3 pt-2">
            {isSubmitting && (
              <Button
                variant="destructive"
                size="md"
                leftIcon={<XCircle className="w-4 h-4" />}
                onClick={handleCancelActiveJob}
              >
                Cancel Upload
              </Button>
            )}
            <Button variant="secondary" onClick={() => onNavigate('/dashboard')}>
              Cancel
            </Button>
            <Button
              variant="glow"
              size="lg"
              isLoading={isSubmitting}
              disabled={activeSourceTab === 'url' ? !videoUrl : !selectedFile}
              onClick={activeSourceTab === 'url' ? handleUrlSubmit : handleFileUploadSubmit}
              rightIcon={<Sparkles className="w-4 h-4" />}
            >
              Generate Shorts ({aspectRatio})
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
