import { Platform, SubtitleStyle } from './index';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  uid: string;
  preferredPlatforms: Platform[];
  preferredLanguage: string;
  defaultVideoFormat: string; // '9:16', '1:1', '16:9'
  captionStyle: string;       // 'sub_hormozi', 'sub_karaoke', etc.
  timezone: string;
}

export interface VideoProjectDoc {
  projectId: string;
  id: string; // alias for projectId
  userId: string;
  originalFileName: string;
  title: string; // alias for originalFileName
  sourceType: 'upload' | 'youtube_url' | 'tiktok_url' | 'drive_url' | 'vimeo_url';
  source?: string;
  sourceUrl?: string;
  durationSeconds: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  progressPercent?: number;
  processingStage?: string;
  errorMessage?: string | null;
  selectionMethod?: string;
  subtitlePresetId?: string;
  aspectRatio?: string;
  createdAt: string;
  updatedAt: string;
  detectedHighlightsCount?: number;
}

export interface GeneratedClipDoc {
  clipId: string;
  id: string; // alias for clipId
  userId: string;
  projectId: string;
  title: string;
  description: string;
  summary: string; // alias for description
  duration: number;
  aiScore?: number | null;
  selectionMethod?: string;
  selectionReason?: string;
  hook?: string;
  startSeconds?: number;
  endSeconds?: number;
  hookQuality?: 'Exceptional' | 'Strong' | 'Average' | 'Needs Work';
  status: 'draft' | 'rendered' | 'scheduled' | 'published';
  videoPath: string;
  videoUrl?: string;
  transcript: string;
  suggestedTitles: string[];
  suggestedCaptions: {
    youtube?: string;
    tiktok?: string;
    instagram?: string;
  };
  suggestedHashtags: string[];
  tags?: string[];
  targetPlatforms: Platform[];
  aspectRatio: '9:16' | '1:1' | '16:9';
  subtitleStyle?: SubtitleStyle;
  subtitlePresetId?: string;
  createdAt: string;
}

export type SocialConnectionStatus =
  | 'connected'
  | 'disconnected'
  | 'credentials_required'
  | 'awaiting_approval'
  | 'token_expired'
  | 'failed';

export interface SocialAccountDoc {
  accountId: string;
  id: string; // alias for accountId
  userId: string;
  platform: Platform;
  accountName: string;
  username: string;
  profileImage?: string;
  connectionStatus: SocialConnectionStatus;
  connected: boolean; // boolean getter / helper
  connectedAt: string | null;
  tokenExpiry?: number | null;
  followersCount: number;
  autoPublishEnabled: boolean;
  permissions?: string[];
  channelId?: string;
  errorMessage?: string | null;
}

export interface PublishingScheduleDoc {
  scheduleId: string;
  id: string; // alias for scheduleId
  userId: string;
  clipId: string;
  clipTitle: string;
  platform: Platform;
  platforms: Platform[];
  scheduledAt: string;
  scheduledTime: string; // alias for scheduledAt
  caption: string;
  hashtags: string[];
  status: 'scheduled' | 'publishing' | 'published' | 'failed';
}

export interface BrandSettingsDoc {
  userId: string;
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  fontPreference: string;
  fontFamily: string; // alias for fontPreference
  logoPath: string | null;
  watermarkPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'none';
  watermarkOpacity: number;
  customVocabulary: string[];
  brandVoiceTone: 'authoritative' | 'energetic' | 'conversational' | 'humorous' | 'minimalist';
}

export interface AnalyticsSnapshotDoc {
  snapshotId: string;
  id: string; // alias for snapshotId
  userId: string;
  platform: Platform;
  videoId: string;
  clipId?: string;
  title?: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  capturedAt: string;
}
