export type Platform = 'youtube' | 'tiktok' | 'instagram' | 'linkedin' | 'facebook';

export type VideoSource = 'upload' | 'youtube_url' | 'tiktok_url' | 'drive_url' | 'vimeo_url';

export type AspectRatio = '9:16' | '1:1' | '16:9' | '4:5';

export type ProcessingStatus = 'pending' | 'downloading' | 'analyzing' | 'cutting' | 'captioning' | 'completed' | 'failed';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  plan: 'free' | 'creator' | 'pro' | 'agency';
  creditsRemaining?: number;
  creditsTotal?: number;
  createdAt?: string;
}

export interface VideoProject {
  id: string;
  title: string;
  source: VideoSource;
  sourceUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  durationSeconds: number;
  thumbnailUrl: string;
  status: ProcessingStatus;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
  detectedHighlightsCount: number;
  tags: string[];
}

export interface SubtitleStyle {
  id: string;
  name: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  highlightColor: string;
  backgroundColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  position: 'top' | 'middle' | 'bottom';
  animation: 'karaoke' | 'pop' | 'typewriter' | 'none';
  uppercase: boolean;
  maxWordsPerLine: number;
}

export interface VideoClip {
  id: string;
  projectId: string;
  title: string;
  summary: string;
  startTime: number;
  endTime: number;
  duration: number;
  viralScore: number; // 0-100
  hookQuality: 'Exceptional' | 'Strong' | 'Average' | 'Needs Work';
  aspectRatio: AspectRatio;
  videoUrl: string;
  thumbnailUrl: string;
  transcript: string;
  tags: string[];
  suggestedTitles: string[];
  suggestedCaptions: {
    youtube: string;
    tiktok: string;
    instagram: string;
  };
  suggestedHashtags: string[];
  subtitleStyle: SubtitleStyle;
  status: 'draft' | 'rendered' | 'scheduled' | 'published';
  scheduledTime?: string;
  targetPlatforms: Platform[];
  createdAt: string;
}

export interface ScheduledPost {
  id: string;
  clipId: string;
  clipTitle: string;
  clipThumbnail: string;
  platforms: Platform[];
  scheduledTime: string;
  status: 'scheduled' | 'publishing' | 'published' | 'failed';
  caption: string;
  hashtags: string[];
}

export interface ConnectedAccount {
  id: string;
  platform: Platform;
  accountName: string;
  username: string;
  avatarUrl: string;
  connected: boolean;
  lastSyncAt: string;
  followersCount: number;
  autoPublishEnabled: boolean;
  requiredScopes: string[];
}

export interface BrandKit {
  id: string;
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  logoUrl?: string;
  watermarkPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'none';
  watermarkOpacity: number;
  introUrl?: string;
  outroUrl?: string;
  defaultSubtitleStyleId: string;
  customVocabulary: string[];
  targetAudience: string;
  brandVoiceTone: 'energetic' | 'authoritative' | 'conversational' | 'humorous' | 'minimalist';
}

export interface AnalyticsSummary {
  totalViews: number;
  totalEngagements: number;
  totalClipsGenerated: number;
  averageViralScore: number;
  hoursSaved: number;
  platformBreakdown: {
    platform: Platform;
    views: number;
    shares: number;
    engagementRate: number;
  }[];
  viewHistory: {
    date: string;
    views: number;
    clips: number;
  }[];
  topPerformingClips: {
    id: string;
    title: string;
    platform: Platform;
    views: number;
    shares: number;
    completionRate: number;
  }[];
}
