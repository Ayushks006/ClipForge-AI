import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { useProjects } from '@/context/ProjectContext';
import { Platform } from '@/types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  Plus,
  Trash2,
} from 'lucide-react';

interface CalendarPageProps {
  onNavigate: (path: string) => void;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ onNavigate }) => {
  const { scheduledPosts, clips, scheduleClip, deleteSchedule } = useProjects();
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedClipId, setSelectedClipId] = useState(clips[0]?.clipId || clips[0]?.id || '');
  const [scheduleDate, setScheduleDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    return d.toISOString().slice(0, 16);
  });
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([
    'youtube',
    'tiktok',
    'instagram',
  ]);

  const currentDate = new Date();
  const currentMonthName = currentDate.toLocaleString('default', { month: 'long' });
  const currentYear = currentDate.getFullYear();
  const daysInMonth = new Date(currentYear, currentDate.getMonth() + 1, 0).getDate();

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClipId) return;
    await scheduleClip(selectedClipId, selectedPlatforms, new Date(scheduleDate).toISOString());
    setIsScheduleModalOpen(false);
  };

  const handleDeletePost = async (scheduleId: string) => {
    await deleteSchedule(scheduleId);
    setSelectedPost(null);
  };

  const togglePlatform = (p: Platform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Publishing Calendar
            </h1>
            <Badge variant="primary">Autonomous Schedule</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Visual calendar for scheduled automated distribution to Shorts, Reels & TikTok.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="glow"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => {
              if (clips.length > 0 && !selectedClipId) {
                setSelectedClipId(clips[0].clipId || clips[0].id);
              }
              setIsScheduleModalOpen(true);
            }}
          >
            Schedule Clip
          </Button>
        </div>
      </div>

      {/* AI Optimal Posting Time Notification */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-electric-950/40 via-charcoal-900 to-violet-950/40 border border-electric-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-electric-500/20 text-electric-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Gemini Viral Velocity Recommendation
            </h3>
            <p className="text-xs text-slate-300">
              Peak short-form algorithmic engagement window is{' '}
              <span className="text-electric-300 font-bold">6:00 PM – 8:30 PM local</span>.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono bg-charcoal-850 px-2.5 py-1 rounded-lg border border-slate-700 text-slate-300">
          Smart Pacing Ready
        </span>
      </div>

      {/* Calendar Grid Container */}
      <Card className="p-6 bg-charcoal-900 border-slate-800">
        <div className="flex items-center justify-between pb-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white">
              {currentMonthName} {currentYear}
            </h2>
            <span className="text-xs text-slate-400">({scheduledPosts.length} posts scheduled)</span>
          </div>

          <div className="flex items-center gap-1 bg-charcoal-850 p-1 rounded-xl border border-slate-800">
            <button className="p-1 rounded text-slate-400 hover:text-white">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold px-2 text-white">Today</span>
            <button className="p-1 rounded text-slate-400 hover:text-white">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-2 pt-4 text-center text-xs font-bold uppercase tracking-wider text-slate-400">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Month Day Cells */}
        <div className="grid grid-cols-7 gap-2 pt-2">
          {Array.from({ length: daysInMonth }).map((_, index) => {
            const dayNumber = index + 1;
            const isToday = dayNumber === currentDate.getDate();

            // Find posts scheduled on this date
            const dayPosts = scheduledPosts.filter((p) => {
              const dateStr = p.scheduledAt || p.scheduledTime;
              if (!dateStr) return false;
              const d = new Date(dateStr);
              return d.getDate() === dayNumber && d.getMonth() === currentDate.getMonth();
            });

            return (
              <div
                key={dayNumber}
                className={`min-h-[110px] p-2 rounded-xl border flex flex-col justify-between transition-all ${
                  isToday
                    ? 'border-electric-500/60 bg-electric-500/5'
                    : 'border-slate-800/80 bg-charcoal-850/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`font-bold ${
                      isToday
                        ? 'w-6 h-6 rounded-full bg-electric-600 text-white flex items-center justify-center'
                        : 'text-slate-400'
                    }`}
                  >
                    {dayNumber}
                  </span>
                  {dayPosts.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-electric-400" />
                  )}
                </div>

                {/* Day Posts List */}
                <div className="space-y-1 my-1 overflow-hidden">
                  {dayPosts.map((post) => (
                    <div
                      key={post.scheduleId || post.id}
                      onClick={() => setSelectedPost(post)}
                      className="p-1.5 rounded-lg bg-charcoal-800 border border-slate-700 hover:border-electric-400 cursor-pointer text-left transition-colors"
                    >
                      <p className="text-[11px] font-bold text-white truncate">{post.clipTitle}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[9px] font-mono text-slate-400">
                          {new Date(post.scheduledAt || post.scheduledTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <div className="flex items-center gap-0.5 ml-auto">
                          {(post.platforms || [post.platform]).map((p) => (
                            <span
                              key={p}
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                backgroundColor:
                                  p === 'youtube'
                                    ? '#EF4444'
                                    : p === 'tiktok'
                                    ? '#06B6D4'
                                    : '#EC4899',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Post Detail Modal */}
      {selectedPost && (
        <Modal
          isOpen={!!selectedPost}
          onClose={() => setSelectedPost(null)}
          title="Scheduled Publication Details"
          description="Review automated distribution settings and caption payloads."
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
              <h3 className="text-sm font-bold text-white">{selectedPost.clipTitle}</h3>
              {selectedPost.caption && (
                <p className="text-xs text-slate-300 leading-relaxed italic">
                  "{selectedPost.caption}"
                </p>
              )}
              {selectedPost.hashtags && selectedPost.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {selectedPost.hashtags.map((h: string) => (
                    <span key={h} className="text-[10px] text-electric-400 font-mono">
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block mb-1">Scheduled Time:</span>
                <span className="font-mono text-white font-bold">
                  {new Date(selectedPost.scheduledAt || selectedPost.scheduledTime).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Platforms:</span>
                <div className="flex gap-1">
                  {(selectedPost.platforms || [selectedPost.platform]).map((p: string) => (
                    <span key={p} className="px-2 py-0.5 rounded bg-slate-800 capitalize font-mono text-white">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <Button
                variant="destructive"
                size="sm"
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => handleDeletePost(selectedPost.scheduleId || selectedPost.id)}
              >
                Delete Schedule
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setSelectedPost(null)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Schedule New Clip Modal */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Schedule a Short for Autonomous Distribution"
        description="Select a rendered clip and set publishing targets."
      >
        {clips.length === 0 ? (
          <div className="p-6 text-center space-y-4">
            <p className="text-xs text-slate-300">
              No clips are available to schedule. You must generate clips first before publishing.
            </p>
            <Button
              variant="glow"
              onClick={() => {
                setIsScheduleModalOpen(false);
                onNavigate('/create');
              }}
            >
              Go to Create Shorts
            </Button>
          </div>
        ) : (
          <form onSubmit={handleCreateSchedule} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                Select Video Clip
              </label>
              <select
                value={selectedClipId}
                onChange={(e) => setSelectedClipId(e.target.value)}
                className="w-full rounded-xl bg-charcoal-850 border border-slate-800 text-xs p-3 text-white"
                required
              >
                {clips.map((clip) => (
                  <option key={clip.clipId || clip.id} value={clip.clipId || clip.id}>
                    {clip.title} {clip.viralScore ? `(${clip.viralScore}/100)` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                Publishing Date & Time
              </label>
              <input
                type="datetime-local"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full rounded-xl bg-charcoal-850 border border-slate-800 text-xs p-3 text-white"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
                Target Channels
              </label>
              <div className="flex gap-2">
                {(['youtube', 'tiktok', 'instagram'] as Platform[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold capitalize transition-colors ${
                      selectedPlatforms.includes(p)
                        ? 'border-electric-500 bg-electric-500/20 text-white'
                        : 'border-slate-800 bg-charcoal-850 text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsScheduleModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="glow">
                Confirm Schedule
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
