import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  RotateCcw,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { formatDuration } from '@/utils/formatters';

export interface VideoPlayerProps {
  src: string;
  poster?: string;
  aspectRatio?: '9:16' | '1:1' | '16:9' | 'auto';
  className?: string;
  overlay?: React.ReactNode;
  title?: string;
  showStopButton?: boolean;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  poster,
  aspectRatio = '9:16',
  className = '',
  overlay,
  title,
  showStopButton = true,
  onTimeUpdate,
  onEnded,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerId = useRef<string>(`player_${Math.random().toString(36).substring(2, 9)}`);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isSeeking, setIsSeeking] = useState<boolean>(false);

  // Cross-player coordination: Stop playing if another player starts
  useEffect(() => {
    const handleGlobalPlay = (e: Event) => {
      const customEvent = e as CustomEvent<{ playerId: string }>;
      if (customEvent.detail && customEvent.detail.playerId !== playerId.current) {
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
          setIsPlaying(false);
        }
      }
    };

    window.addEventListener('clipforge-video-play', handleGlobalPlay);
    return () => {
      window.removeEventListener('clipforge-video-play', handleGlobalPlay);
    };
  }, []);

  // Update volume & muted on video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  // Video event handlers
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const vidDuration = videoRef.current.duration;
      setDuration(isNaN(vidDuration) ? 0 : vidDuration);
      setPlaybackError(null);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && !isSeeking) {
      const time = videoRef.current.currentTime;
      setCurrentTime(time);
      if (onTimeUpdate) {
        onTimeUpdate(time, videoRef.current.duration || duration);
      }
    }
  };

  const handlePlayStateChange = () => {
    if (videoRef.current) {
      const playing = !videoRef.current.paused && !videoRef.current.ended;
      setIsPlaying(playing);
      if (playing) {
        window.dispatchEvent(
          new CustomEvent('clipforge-video-play', {
            detail: { playerId: playerId.current },
          })
        );
      }
    }
  };

  const handleWaiting = () => setIsBuffering(true);
  const handlePlaying = () => {
    setIsBuffering(false);
    setIsPlaying(true);
  };
  const handleCanPlay = () => setIsBuffering(false);

  const handleError = () => {
    setIsBuffering(false);
    setIsPlaying(false);
    setPlaybackError('Unable to load video stream. The file may be processing or unavailable.');
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      setCurrentTime(0);
    }
    if (onEnded) onEnded();
  };

  // Playback Control Actions
  const handleTogglePlay = useCallback(async () => {
    if (!videoRef.current) return;
    try {
      if (videoRef.current.paused) {
        setPlaybackError(null);
        await videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } catch (err: any) {
      console.warn('[VideoPlayer] Playback action failed:', err);
      // AbortError is common when pausing before play finishes loading
      if (err.name !== 'AbortError') {
        setPlaybackError('Playback error occurred. Click play to retry.');
      }
    }
  }, []);

  const handlePause = useCallback(() => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleStop = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
    }
  }, []);

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseFloat(e.target.value);
    setCurrentTime(targetTime);
    if (videoRef.current) {
      videoRef.current.currentTime = targetTime;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (newVolume === 0) {
      setIsMuted(true);
    } else if (isMuted) {
      setIsMuted(false);
    }
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  // Aspect ratio class mapping
  const aspectClass = {
    '9:16': 'aspect-[9/16]',
    '1:1': 'aspect-square',
    '16:9': 'aspect-video',
    auto: 'aspect-auto',
  }[aspectRatio];

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-charcoal-950 border border-slate-800 shadow-xl flex flex-col justify-between group ${aspectClass} ${className}`}
    >
      {/* HTML5 Native Video Element */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handlePlayStateChange}
        onPause={handlePlayStateChange}
        onWaiting={handleWaiting}
        onPlaying={handlePlaying}
        onCanPlay={handleCanPlay}
        onError={handleError}
        onEnded={handleVideoEnded}
      />

      {/* Buffering Indicator */}
      {isBuffering && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-[1px] pointer-events-none">
          <div className="p-3 rounded-2xl bg-charcoal-900/90 border border-slate-700 text-electric-400 flex items-center gap-2 text-xs font-semibold">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Buffering...</span>
          </div>
        </div>
      )}

      {/* Playback Error Overlay */}
      {playbackError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-charcoal-950/90 p-4 text-center">
          <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
          <p className="text-xs font-medium text-slate-200 max-w-xs">{playbackError}</p>
          <button
            onClick={handleTogglePlay}
            className="mt-3 px-3 py-1.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Retry Playback
          </button>
        </div>
      )}

      {/* Optional Custom Subtitle / Visual Overlay Slot */}
      {overlay && <div className="absolute inset-0 z-10 pointer-events-none">{overlay}</div>}

      {/* Top Header / Title Badge */}
      <div className="relative z-20 flex items-center justify-between p-3 bg-gradient-to-b from-black/80 via-black/30 to-transparent">
        {title ? (
          <span className="text-[11px] font-semibold text-white/90 truncate max-w-[200px] drop-shadow">
            {title}
          </span>
        ) : (
          <div />
        )}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/60 text-slate-300 border border-white/10 backdrop-blur-sm">
            {aspectRatio}
          </span>
        </div>
      </div>

      {/* Bottom Control Bar */}
      <div className="relative z-20 p-3 bg-gradient-to-t from-black/95 via-black/80 to-transparent space-y-2 select-none">
        {/* Working Progress / Seek Slider */}
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={handleSeekChange}
            onMouseDown={() => setIsSeeking(true)}
            onMouseUp={() => setIsSeeking(false)}
            onTouchStart={() => setIsSeeking(true)}
            onTouchEnd={() => setIsSeeking(false)}
            aria-label="Video seek slider"
            className="w-full h-1.5 bg-slate-700/80 rounded-lg appearance-none cursor-pointer accent-electric-500 hover:h-2 transition-all focus:outline-none"
            style={{
              background: `linear-gradient(to right, #3B82F6 ${progressPercent}%, rgba(51, 65, 85, 0.8) ${progressPercent}%)`,
            }}
          />
        </div>

        {/* Action Controls Row */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
          <div className="flex items-center gap-1.5">
            {/* Play Button */}
            {!isPlaying ? (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Play video"
                title="Play"
                className="p-1.5 rounded-lg bg-electric-600 hover:bg-electric-500 text-white transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
              </button>
            ) : (
              /* Pause Button */
              <button
                type="button"
                onClick={handlePause}
                aria-label="Pause video"
                title="Pause"
                className="p-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-colors"
              >
                <Pause className="w-3.5 h-3.5 fill-white" />
              </button>
            )}

            {/* Stop Button */}
            {showStopButton && (
              <button
                type="button"
                onClick={handleStop}
                aria-label="Stop and reset playback"
                title="Stop & Reset to 0"
                className="p-1.5 rounded-lg bg-charcoal-800 hover:bg-charcoal-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            )}

            {/* Time Indicator */}
            <span className="text-[11px] font-mono text-slate-300 pl-1">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          {/* Volume and Mute Control */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              title={isMuted ? 'Unmute' : 'Mute'}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Volume slider"
              className="w-14 sm:w-16 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-electric-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
