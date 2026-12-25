import React, { useState, useEffect } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge, AiScoreBadge, PlatformBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { VideoPlayer } from '@/components/common/VideoPlayer';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { useProjects } from '@/context/ProjectContext';
import { subtitleStylePresets } from '@/constants/subtitlePresets';
import { SubtitleStyle, Platform } from '@/types';
import { formatDuration } from '@/utils/formatters';
import {
  Sparkles,
  Subtitles,
  Flame,
  Share2,
  Calendar,
  Download,
  Copy,
  Check,
  Palette,
  Wand2,
  Film,
  Trash2,
} from 'lucide-react';

interface AIStudioPageProps {
  onNavigate: (path: string) => void;
}

export const AIStudioPage: React.FC<AIStudioPageProps> = ({ onNavigate }) => {
  const { clips, activeClip, setActiveClip, updateClip, scheduleClip, deleteClip, brandKit } = useProjects();
  const [activeTab, setActiveTab] = useState<'subtitles' | 'hooks' | 'captions' | 'visuals'>('subtitles');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState(activeClip?.title || '');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Subtitle customizer state
  const defaultStyle = subtitleStylePresets[0];
  const [currentStyle, setCurrentStyle] = useState<SubtitleStyle>(
    activeClip?.subtitleStyle || defaultStyle
  );

  useEffect(() => {
    if (activeClip) {
      setCustomTitle(activeClip.title);
      if (activeClip.subtitleStyle) {
        setCurrentStyle(activeClip.subtitleStyle);
      }
    }
  }, [activeClip]);

  if (!activeClip || clips.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-800">
          <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">AI Studio</h1>
        </div>
        <EmptyState
          icon={<Film className="w-8 h-8 text-electric-400" />}
          title="No clips available in AI Studio"
          description="Import a long-form video or upload an MP4 in 'Create Shorts' to generate your first AI-edited vertical clips."
          actionLabel="Go to Create Shorts"
          onAction={() => onNavigate('/create')}
        />
      </div>
    );
  }

  const handleSelectClip = (clip: any) => {
    setActiveClip(clip);
    setCurrentStyle(clip.subtitleStyle || defaultStyle);
    setCustomTitle(clip.title);
  };

  const handleDeleteActiveClip = async () => {
    if (!activeClip) return;
    setIsDeleting(true);
    try {
      await deleteClip(activeClip.clipId);
      setIsDeleteModalOpen(false);
    } catch (err) {
      console.error('Failed to delete clip:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopy = (text: string | undefined, key: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSaveStyle = (style: SubtitleStyle) => {
    setCurrentStyle(style);
    updateClip(activeClip.clipId, { subtitleStyle: style });
  };

  const handleScheduleAction = () => {
    scheduleClip(
      activeClip.clipId,
      (activeClip.targetPlatforms as Platform[]) || ['youtube', 'tiktok', 'instagram'],
      new Date(Date.now() + 86400000).toISOString()
    );
    onNavigate('/calendar');
  };

  const currentTranscript = activeClip.transcript || activeClip.description || 'Speech transcript';
  const suggestedTitles = activeClip.suggestedTitles && activeClip.suggestedTitles.length > 0
    ? activeClip.suggestedTitles
    : [activeClip.title];
  const captions = activeClip.suggestedCaptions || {};

  return (
    <div className="space-y-6">
      {/* Studio Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">AI Studio</h1>
            <AiScoreBadge score={activeClip.aiScore || 0} />
            <Badge variant="outline" className="hidden sm:inline-flex">
              {activeClip.aspectRatio || '9:16'} Vertical
            </Badge>
          </div>
          <p className="text-sm text-slate-300 mt-1 max-w-xl">
            {activeClip.title}
          </p>
          {activeClip.selectionReason && (
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Why this moment: {activeClip.selectionReason}
              {activeClip.selectionMethod ? ` (${activeClip.selectionMethod})` : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {(activeClip.videoUrl || activeClip.videoPath) ? (
            <a
              href={activeClip.videoUrl || activeClip.videoPath}
              download
              className="inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-semibold rounded-md bg-charcoal-800 hover:bg-charcoal-700 text-slate-100 border border-slate-700"
            >
              <Download className="w-4 h-4" /> Download MP4
            </a>
          ) : (
            <Button variant="secondary" size="sm" disabled leftIcon={<Download className="w-4 h-4" />}>
              Download MP4
            </Button>
          )}
          <Button
            variant="glow"
            size="sm"
            leftIcon={<Calendar className="w-4 h-4" />}
            onClick={handleScheduleAction}
          >
            Schedule
          </Button>
          <Button
            variant="destructive"
            size="sm"
            leftIcon={<Trash2 className="w-4 h-4" />}
            onClick={() => setIsDeleteModalOpen(true)}
          >
            Delete Clip
          </Button>
        </div>
      </div>

      {/* Delete Clip Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteActiveClip}
        title="Delete Generated Clip"
        message={`Are you sure you want to permanently delete "${activeClip.title}"? The associated media file and all metadata will be removed.`}
        confirmLabel="Delete Clip"
        isLoading={isDeleting}
      />

      {/* Clip Selector Ribbon */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
          Highlights:
        </span>
        {clips.map((clip, index) => {
          const isCurrent = (clip.clipId || clip.id) === activeClip.clipId;
          return (
            <button
              key={clip.clipId || clip.id}
              onClick={() => handleSelectClip(clip)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium border shrink-0 transition-all ${
                isCurrent
                  ? 'bg-electric-600 text-white border-electric-500 shadow-md shadow-electric-600/30'
                  : 'bg-charcoal-850 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
              }`}
            >
              <span className="font-bold">#{index + 1}</span>
              <span className="max-w-[140px] truncate">{clip.title}</span>
              <span className="text-[10px] opacity-80 font-mono">
                {formatDuration(clip.duration)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Video Player Stage */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="w-full max-w-[340px] relative">
            <VideoPlayer
              key={activeClip.clipId || activeClip.id}
              src={activeClip.videoUrl || activeClip.videoPath || ''}
              aspectRatio={(activeClip.aspectRatio as any) || '9:16'}
              title={activeClip.title}
              className="border-2 border-slate-800 rounded-lg"
              overlay={
                <div className="flex flex-col h-full justify-between p-4 pointer-events-none">
                  {/* Top Overlay Badges */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold bg-black/60 px-2 py-0.5 rounded text-white flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-electric-400" /> ClipForge {activeClip.aspectRatio || '9:16'}
                    </span>
                  </div>

                  {/* Video Canvas Middle: Animated Captions Simulation */}
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-4 relative z-10">
                    <div
                      className={`transition-all duration-200 p-2 rounded-lg max-w-[95%] ${
                        currentStyle.animation === 'pop'
                          ? 'scale-105'
                          : currentStyle.animation === 'karaoke'
                          ? 'animate-pulse'
                          : ''
                      }`}
                      style={{
                        backgroundColor: currentStyle.backgroundColor || 'transparent',
                      }}
                    >
                      <p
                        className={`font-black tracking-tight leading-tight drop-shadow-lg ${
                          currentStyle.uppercase ? 'uppercase' : ''
                        }`}
                        style={{
                          fontFamily: currentStyle.fontFamily,
                          fontSize: `${currentStyle.fontSize}px`,
                          color: currentStyle.textColor,
                          textShadow: currentStyle.strokeColor
                            ? `0 0 ${currentStyle.strokeWidth || 3}px ${currentStyle.strokeColor}`
                            : '0 2px 4px rgba(0,0,0,0.8)',
                        }}
                      >
                        {currentTranscript.length > 50
                          ? currentTranscript.slice(0, 50)
                          : currentTranscript}{' '}
                        <span
                          style={{
                            color: currentStyle.highlightColor,
                            backgroundColor: 'rgba(0,0,0,0.7)',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          AI HIGHLIGHT
                        </span>
                      </p>
                    </div>

                    {/* Watermark preview bound to brandKit */}
                    <div
                      className="absolute text-[9px] font-mono text-white/50"
                      style={{
                        top: brandKit.watermarkPosition.includes('top') ? '16px' : 'auto',
                        bottom: brandKit.watermarkPosition.includes('bottom') ? '16px' : 'auto',
                        left: brandKit.watermarkPosition.includes('left') ? '16px' : 'auto',
                        right: brandKit.watermarkPosition.includes('right') ? '16px' : 'auto',
                        opacity: (brandKit.watermarkOpacity || 80) / 100,
                      }}
                    >
                      {brandKit.brandName || 'ClipForge AI'}
                    </div>
                  </div>

                  {/* Spacer for bottom controls area */}
                  <div className="h-10" />
                </div>
              }
            />
          </div>
        </div>

        {/* Right Column: AI Inspector & Customizer Tabs */}
        <div className="lg:col-span-6 space-y-4">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1 bg-charcoal-850 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            {[
              { id: 'subtitles', label: 'Captions & Subtitles', icon: Subtitles },
              { id: 'hooks', label: 'Hooks', icon: Flame },
              { id: 'captions', label: 'Platform Captions', icon: Share2 },
              { id: 'visuals', label: 'AI Visuals & B-Roll', icon: Wand2 },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg transition-all ${
                    isActive
                      ? 'bg-electric-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-charcoal-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Subtitles Customizer Panel */}
          {activeTab === 'subtitles' && (
            <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-electric-400" /> Subtitle Presets
                </h3>
                <span className="text-xs text-slate-400">Synced to Brand Kit</span>
              </div>

              {/* Presets Grid */}
              <div className="grid grid-cols-2 gap-3">
                {subtitleStylePresets.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSaveStyle(preset)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      currentStyle.id === preset.id
                        ? 'border-electric-500 bg-electric-500/10 text-white'
                        : 'border-slate-800 bg-charcoal-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{preset.name}</p>
                    <p className="text-[10px] text-slate-400 capitalize">{preset.animation} anim</p>
                  </button>
                ))}
              </div>

              {/* Styling Controls */}
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Font Size ({currentStyle.fontSize}px)
                    </label>
                    <input
                      type="range"
                      min="18"
                      max="38"
                      value={currentStyle.fontSize}
                      onChange={(e) =>
                        handleSaveStyle({ ...currentStyle, fontSize: parseInt(e.target.value) })
                      }
                      className="w-full accent-electric-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Animation Style
                    </label>
                    <select
                      value={currentStyle.animation}
                      onChange={(e) =>
                        handleSaveStyle({ ...currentStyle, animation: e.target.value as any })
                      }
                      className="w-full rounded-xl bg-charcoal-850 border border-slate-800 text-xs p-2 text-white"
                    >
                      <option value="pop">Pop & Scale (Hormozi)</option>
                      <option value="karaoke">Word Karaoke Highlight</option>
                      <option value="typewriter">Typewriter Neon</option>
                      <option value="none">Clean Static</option>
                    </select>
                  </div>
                </div>

                {/* Color Pickers */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Highlight Accent Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={currentStyle.highlightColor}
                        onChange={(e) =>
                          handleSaveStyle({ ...currentStyle, highlightColor: e.target.value })
                        }
                        className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-300">
                        {currentStyle.highlightColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Text Base Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={currentStyle.textColor}
                        onChange={(e) =>
                          handleSaveStyle({ ...currentStyle, textColor: e.target.value })
                        }
                        className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-300">
                        {currentStyle.textColor}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Hooks & Titles Tab */}
          {activeTab === 'hooks' && (
            <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" /> AI Hook Analysis
                </h3>
                <span className="text-xs text-emerald-400 font-bold">
                  Quality: {activeClip.hookQuality || 'Strong'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Full Clip Transcript
                </span>
                <p className="text-xs text-slate-200 leading-relaxed italic">
                  "{currentTranscript}"
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Gemini Suggested High-CTR Titles
                </label>
                <div className="space-y-2">
                  {suggestedTitles.map((title) => (
                    <div
                      key={title}
                      onClick={() => {
                        setCustomTitle(title);
                        updateClip(activeClip.clipId, { title });
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        customTitle === title
                          ? 'border-electric-500 bg-electric-500/10 text-white'
                          : 'border-slate-800 bg-charcoal-850 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-medium">{title}</span>
                      <span className="text-[10px] font-mono text-electric-400">Use</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {/* Platform Captions Tab */}
          {activeTab === 'captions' && (
            <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white">Platform-Tailored Captions</h3>
                <span className="text-xs text-slate-400">One-click copy</span>
              </div>

              {/* YouTube Shorts */}
              <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-red-400">YouTube Shorts</span>
                  <button
                    onClick={() => handleCopy(captions.youtube || activeClip.description, 'yt')}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    {copiedKey === 'yt' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'yt' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {captions.youtube || activeClip.description || 'Watch the full clip #shorts'}
                </p>
              </div>

              {/* TikTok */}
              <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400">TikTok</span>
                  <button
                    onClick={() => handleCopy(captions.tiktok || activeClip.description, 'tt')}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    {copiedKey === 'tt' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'tt' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {captions.tiktok || activeClip.description || 'You won\'t believe this moment 🔥 #fyp #foryou #viral'}
                </p>
              </div>

              {/* Instagram */}
              <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-pink-400">Instagram Reels</span>
                  <button
                    onClick={() => handleCopy(captions.instagram || activeClip.description, 'ig')}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    {copiedKey === 'ig' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'ig' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {captions.instagram || activeClip.description || 'Drop a comment if you agree! 🚀 #reels #explore'}
                </p>
              </div>
            </Card>
          )}

          {/* AI Visuals & B-Roll Tab */}
          {activeTab === 'visuals' && (
            <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-violet-400" /> Dynamic Visual Enhancements
                </h3>
                <span className="text-xs text-electric-400">Auto-Reframing Active</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-charcoal-850 border border-slate-800">
                  <div>
                    <p className="text-xs font-bold text-white">Active Speaker Facial Centering</p>
                    <p className="text-[11px] text-slate-400">
                      Crops 16:9 and pans dynamically to keep speaking subject centered.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">Enabled</span>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-charcoal-850 border border-slate-800">
                  <div>
                    <p className="text-xs font-bold text-white">Smart Zoom & Hook Punch-in</p>
                    <p className="text-[11px] text-slate-400">
                      Adds subtle 8% punch-in zooms at major sentence transitions.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">Enabled</span>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-charcoal-850 border border-slate-800">
                  <div>
                    <p className="text-xs font-bold text-white">Sound Effects on Keyword Pops</p>
                    <p className="text-[11px] text-slate-400">
                      Subtle whoosh sound when highlighted keywords flash on screen.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-400">Optional</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
