import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import {
  VideoProjectDoc,
  GeneratedClipDoc,
  PublishingScheduleDoc,
  SocialAccountDoc,
  BrandSettingsDoc,
} from '@/types/firestore';
import { Platform, AspectRatio } from '@/types';
import {
  subscribeToVideoProjects,
  createVideoProject as firestoreCreateProject,
  deleteVideoProject as firestoreDeleteProject,
  updateVideoProject as firestoreUpdateProject,
  subscribeToGeneratedClips,
  createGeneratedClip as firestoreCreateClip,
  updateGeneratedClip as firestoreUpdateClip,
  deleteGeneratedClip as firestoreDeleteClip,
  subscribeToPublishingSchedules,
  createPublishingSchedule as firestoreCreateSchedule,
  deletePublishingSchedule as firestoreDeleteSchedule,
  subscribeToSocialAccounts,
  toggleSocialAccountConnection as firestoreToggleAccount,
  subscribeToBrandSettings,
  saveBrandSettings as firestoreSaveBrandSettings,
} from '@/services/firestoreService';
import {
  initiateYouTubeOAuth,
  disconnectAccount,
} from '@/services/socialAuthService';

interface ProjectContextType {
  projects: VideoProjectDoc[];
  clips: GeneratedClipDoc[];
  activeClip: GeneratedClipDoc | null;
  setActiveClip: (clip: GeneratedClipDoc | null) => void;
  scheduledPosts: PublishingScheduleDoc[];
  accounts: SocialAccountDoc[];
  brandKit: BrandSettingsDoc;
  isLoadingData: boolean;
  updateBrandKit: (updated: Partial<BrandSettingsDoc>) => Promise<void>;
  connectYouTube: () => Promise<{ success: boolean; authUrl?: string; error?: string }>;
  disconnectPlatformAccount: (platform: Platform) => Promise<void>;
  toggleAccountConnection: (
    platform: Platform,
    accountName: string,
    connect: boolean,
    username?: string
  ) => Promise<void>;
  createProjectFromUrl: (url: string, title?: string, aspectRatio?: AspectRatio) => Promise<string>;
  createProjectFromFile: (file: File, options?: { title?: string; aspectRatio?: AspectRatio; subtitlePreset?: string }) => Promise<string>;
  cancelProject: (projectId: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  createClip: (clip: {
    projectId: string;
    title: string;
    description: string;
    duration: number;
    videoPath: string;
    aiScore?: number;
    hookQuality?: 'Exceptional' | 'Strong' | 'Average' | 'Needs Work';
    status?: 'draft' | 'rendered' | 'scheduled' | 'published';
    transcript?: string;
    suggestedTitles?: string[];
    suggestedCaptions?: { youtube?: string; tiktok?: string; instagram?: string };
    suggestedHashtags?: string[];
    targetPlatforms?: Platform[];
    aspectRatio?: '9:16' | '1:1' | '16:9';
  }) => Promise<string>;
  updateClip: (clipId: string, updates: Partial<GeneratedClipDoc>) => Promise<void>;
  scheduleClip: (
    clipId: string,
    platforms: Platform[],
    scheduledTime: string,
    caption?: string
  ) => Promise<string>;
  deleteSchedule: (scheduleId: string) => Promise<void>;
  deleteClip: (clipId: string) => Promise<void>;
}

const defaultBrandKit: BrandSettingsDoc = {
  userId: '',
  brandName: 'My Channel',
  primaryColor: '#3B82F6',
  secondaryColor: '#8B5CF6',
  fontPreference: 'Montserrat',
  fontFamily: 'Montserrat',
  logoPath: null,
  watermarkPosition: 'top-right',
  watermarkOpacity: 80,
  customVocabulary: [],
  brandVoiceTone: 'authoritative',
};

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, isAuthenticated } = useAuth();

  const [projects, setProjects] = useState<VideoProjectDoc[]>([]);
  const [clips, setClips] = useState<GeneratedClipDoc[]>([]);
  const [activeClip, setActiveClip] = useState<GeneratedClipDoc | null>(null);
  const [scheduledPosts, setScheduledPosts] = useState<PublishingScheduleDoc[]>([]);
  const [accounts, setAccounts] = useState<SocialAccountDoc[]>([]);
  const [brandKit, setBrandKit] = useState<BrandSettingsDoc>(defaultBrandKit);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  // In-flight upload abort controllers by project ID
  const uploadAbortControllers = useRef<{ [projectId: string]: AbortController }>({});

  // Subscribe to user-scoped collections when authenticated
  useEffect(() => {
    if (!isAuthenticated || !firebaseUser) {
      setProjects([]);
      setClips([]);
      setActiveClip(null);
      setScheduledPosts([]);
      setAccounts([]);
      setBrandKit(defaultBrandKit);
      setIsLoadingData(false);
      return;
    }

    const uid = firebaseUser.uid;
    setIsLoadingData(true);

    const unsubProjects = subscribeToVideoProjects(uid, (data) => {
      setProjects(data);
    });

    const unsubClips = subscribeToGeneratedClips(uid, (data) => {
      setClips(data);
      setActiveClip((current) => {
        if (!current && data.length > 0) return data[0];
        if (current && !data.some((c) => c.clipId === current.clipId)) {
          return data.length > 0 ? data[0] : null;
        }
        return current;
      });
      setIsLoadingData(false);
    });

    const unsubSchedules = subscribeToPublishingSchedules(uid, (data) => {
      setScheduledPosts(data);
    });

    const unsubAccounts = subscribeToSocialAccounts(uid, (data) => {
      setAccounts(data);
    });

    const unsubBrand = subscribeToBrandSettings(uid, (data) => {
      setBrandKit(data);
    });

    return () => {
      unsubProjects();
      unsubClips();
      unsubSchedules();
      unsubAccounts();
      unsubBrand();
    };
  }, [isAuthenticated, firebaseUser]);

  const updateBrandKit = async (updated: Partial<BrandSettingsDoc>) => {
    if (!firebaseUser) return;
    setBrandKit((prev) => ({ ...prev, ...updated }));
    await firestoreSaveBrandSettings(firebaseUser.uid, updated);
  };

  const connectYouTube = async (): Promise<{ success: boolean; authUrl?: string; error?: string }> => {
    return await initiateYouTubeOAuth();
  };

  const disconnectPlatformAccount = async (platform: Platform): Promise<void> => {
    if (!firebaseUser) return;
    await disconnectAccount(firebaseUser.uid, platform);
  };

  const toggleAccountConnection = async (
    platform: Platform,
    accountName: string,
    connect: boolean,
    username?: string
  ) => {
    if (!firebaseUser) return;
    await firestoreToggleAccount(firebaseUser.uid, platform, accountName, connect, username);
  };

  const createProjectFromUrl = async (
    url: string,
    title?: string,
    aspectRatio: AspectRatio = '9:16'
  ): Promise<string> => {
    if (!firebaseUser) throw new Error('User not authenticated');
    const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');
    const isTiktok = url.includes('tiktok.com');
    const sourceType = isYoutube ? 'youtube_url' : isTiktok ? 'tiktok_url' : 'drive_url';
    const computedTitle = title?.trim() || (isYoutube ? 'Imported YouTube Video' : 'Imported Video Stream');

    // Create record in Firestore
    const projectId = await firestoreCreateProject(firebaseUser.uid, {
      originalFileName: computedTitle,
      sourceType,
      sourceUrl: url,
      durationSeconds: 0,
      status: 'pending',
    });

    return projectId;
  };

  const createProjectFromFile = async (
    file: File,
    options?: { title?: string; aspectRatio?: AspectRatio; subtitlePreset?: string }
  ): Promise<string> => {
    if (!firebaseUser) throw new Error('User not authenticated');
    const targetAspect = options?.aspectRatio || '9:16';
    const projectTitle = options?.title?.trim() || file.name;

    const projectId = await firestoreCreateProject(firebaseUser.uid, {
      originalFileName: projectTitle,
      sourceType: 'upload',
      durationSeconds: 0,
      status: 'pending',
    });

    // Create abort controller for upload cancellation
    const abortController = new AbortController();
    uploadAbortControllers.current[projectId] = abortController;

    try {
      const token = await firebaseUser.getIdToken();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('project_id', projectId);
      formData.append('title', projectTitle);
      formData.append('aspect_ratio', targetAspect);
      if (options?.subtitlePreset) formData.append('subtitle_preset', options.subtitlePreset);

      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
      fetch(`${apiBase}/videos/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
        signal: abortController.signal,
      })
        .then((resp) => {
          delete uploadAbortControllers.current[projectId];
          if (!resp.ok) {
            console.warn('[ClipForge] Video upload responded with status:', resp.status);
          }
        })
        .catch((err) => {
          delete uploadAbortControllers.current[projectId];
          if (err.name === 'AbortError') {
            console.info(`[ClipForge] Upload for project ${projectId} was cancelled by user.`);
          } else {
            console.warn('[ClipForge] Backend video upload dispatch notice:', err);
          }
        });
    } catch (err) {
      delete uploadAbortControllers.current[projectId];
      console.warn('[ClipForge] Failed to dispatch video to backend:', err);
    }

    return projectId;
  };

  const cancelProject = async (projectId: string): Promise<void> => {
    // 1. Abort network upload if in-flight
    const controller = uploadAbortControllers.current[projectId];
    if (controller) {
      try {
        controller.abort();
      } catch (err) {
        console.warn('[ClipForge] Abort controller notice:', err);
      }
      delete uploadAbortControllers.current[projectId];
    }

    // 2. Call backend cancel endpoint with verified Firebase bearer token
    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : '';
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
      await fetch(`${apiBase}/videos/${projectId}/cancel`, {
        method: 'POST',
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      });
    } catch (err) {
      console.warn('[ClipForge] Backend cancel request notice:', err);
    }

    // 3. Update Firestore status to 'cancelled'
    try {
      await firestoreUpdateProject(projectId, {
        status: 'cancelled',
        progressPercent: 0,
      });
    } catch (err) {
      console.warn('[ClipForge] Firestore update cancelled notice:', err);
    }
  };

  const deleteProject = async (projectId: string): Promise<void> => {
    if (!firebaseUser) throw new Error('User not authenticated');

    // 1. Call backend delete endpoint to purge local media files and Firestore clips
    try {
      const token = await firebaseUser.getIdToken();
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
      await fetch(`${apiBase}/videos/${projectId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.warn('[ClipForge] Backend delete project notice:', err);
    }

    // 2. Delete Firestore project document
    await firestoreDeleteProject(projectId);
  };

  const createClip = async (clipData: {
    projectId: string;
    title: string;
    description: string;
    duration: number;
    videoPath: string;
    aiScore?: number;
    hookQuality?: 'Exceptional' | 'Strong' | 'Average' | 'Needs Work';
    status?: 'draft' | 'rendered' | 'scheduled' | 'published';
    transcript?: string;
    suggestedTitles?: string[];
    suggestedCaptions?: { youtube?: string; tiktok?: string; instagram?: string };
    suggestedHashtags?: string[];
    targetPlatforms?: Platform[];
    aspectRatio?: '9:16' | '1:1' | '16:9';
  }): Promise<string> => {
    if (!firebaseUser) throw new Error('User not authenticated');
    const clipId = await firestoreCreateClip(firebaseUser.uid, clipData);
    return clipId;
  };

  const updateClip = async (clipId: string, updates: Partial<GeneratedClipDoc>) => {
    if (!firebaseUser) return;
    await firestoreUpdateClip(clipId, updates);
    if (activeClip?.clipId === clipId) {
      setActiveClip((prev) => (prev ? { ...prev, ...updates } : null));
    }
  };

  const scheduleClip = async (
    clipId: string,
    platforms: Platform[],
    scheduledTime: string,
    caption?: string
  ): Promise<string> => {
    if (!firebaseUser) throw new Error('User not authenticated');
    const clip = clips.find((c) => c.clipId === clipId) || activeClip;
    const clipTitle = clip?.title || 'Short Clip';

    const scheduleId = await firestoreCreateSchedule(firebaseUser.uid, {
      clipId,
      clipTitle,
      platform: platforms[0] || 'youtube',
      platforms,
      scheduledAt: scheduledTime,
      caption: caption || clip?.description || '',
      hashtags: clip?.suggestedHashtags || [],
      status: 'scheduled',
    });

    return scheduleId;
  };

  const deleteSchedule = async (scheduleId: string) => {
    await firestoreDeleteSchedule(scheduleId);
  };

  const deleteClip = async (clipId: string) => {
    if (!firebaseUser) return;

    // 1. Call backend delete endpoint with verified Firebase token to purge media file from disk
    try {
      const token = await firebaseUser.getIdToken();
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
      await fetch(`${apiBase}/clips/${clipId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.warn('[ClipForge] Backend delete clip notice:', err);
    }

    // 2. Delete Firestore document
    await firestoreDeleteClip(clipId);
    if (activeClip?.clipId === clipId) {
      const remaining = clips.filter((c) => c.clipId !== clipId);
      setActiveClip(remaining.length > 0 ? remaining[0] : null);
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        clips,
        activeClip,
        setActiveClip,
        scheduledPosts,
        accounts,
        brandKit,
        isLoadingData,
        updateBrandKit,
        connectYouTube,
        disconnectPlatformAccount,
        toggleAccountConnection,
        createProjectFromUrl,
        createProjectFromFile,
        cancelProject,
        deleteProject,
        createClip,
        updateClip,
        scheduleClip,
        deleteSchedule,
        deleteClip,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
};
