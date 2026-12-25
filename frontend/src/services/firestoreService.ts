import {
  db,
  type FirebaseUser,
} from '@/lib/firebase';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  UserProfile,
  UserPreferences,
  VideoProjectDoc,
  GeneratedClipDoc,
  SocialAccountDoc,
  PublishingScheduleDoc,
  BrandSettingsDoc,
} from '@/types/firestore';
import { Platform } from '@/types';

export async function updateUserDisplayName(uid: string, displayName: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized. Please verify frontend/.env credentials.');
  }
  await updateDoc(doc(db, 'users', uid), {
    displayName,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * 1. Ensure user profile and initial preferences exist upon registration or first login.
 */
export async function ensureUserProfile(user: FirebaseUser): Promise<{
  profile: UserProfile;
  preferences: UserPreferences;
  brandSettings: BrandSettingsDoc;
}> {
  if (!db) {
    throw new Error('Firestore is not initialized. Please verify frontend/.env credentials.');
  }

  const now = new Date().toISOString();
  const userRef = doc(db, 'users', user.uid);
  const prefRef = doc(db, 'userPreferences', user.uid);
  const brandRef = doc(db, 'brandSettings', user.uid);

  const userSnap = await getDoc(userRef);

  let profile: UserProfile;
  if (!userSnap.exists()) {
    profile = {
      uid: user.uid,
      displayName: user.displayName || user.email?.split('@')[0] || 'Creator',
      email: user.email || '',
      photoURL: user.photoURL || null,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(userRef, profile);
  } else {
    profile = userSnap.data() as UserProfile;
    await updateDoc(userRef, { updatedAt: now });
  }

  // Ensure userPreferences
  const prefSnap = await getDoc(prefRef);
  let preferences: UserPreferences;
  if (!prefSnap.exists()) {
    preferences = {
      uid: user.uid,
      preferredPlatforms: ['youtube', 'tiktok', 'instagram'],
      preferredLanguage: 'en',
      defaultVideoFormat: '9:16',
      captionStyle: 'sub_hormozi',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    };
    await setDoc(prefRef, preferences);
  } else {
    preferences = prefSnap.data() as UserPreferences;
  }

  // Ensure brandSettings
  const brandSnap = await getDoc(brandRef);
  let brandSettings: BrandSettingsDoc;
  if (!brandSnap.exists()) {
    brandSettings = {
      userId: user.uid,
      brandName: (profile.displayName || 'Creator') + ' Studio',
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
    await setDoc(brandRef, brandSettings);
  } else {
    const raw = brandSnap.data();
    brandSettings = {
      ...raw,
      fontFamily: raw.fontPreference || 'Montserrat',
      fontPreference: raw.fontPreference || 'Montserrat',
      customVocabulary: raw.customVocabulary || [],
    } as BrandSettingsDoc;
  }

  return { profile, preferences, brandSettings };
}

/**
 * 2. Video Projects Listeners & Mutations
 */
export function subscribeToVideoProjects(
  userId: string,
  onUpdate: (projects: VideoProjectDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !userId) return () => {};

  const q = query(collection(db, 'videoProjects'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const projects = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          ...raw,
          projectId: d.id,
          id: d.id,
          originalFileName: raw.originalFileName || raw.title || 'Untitled Project',
          title: raw.originalFileName || raw.title || 'Untitled Project',
          durationSeconds: raw.durationSeconds || 0,
          status: raw.status || 'pending',
          detectedHighlightsCount: raw.detectedHighlightsCount || 0,
        };
      }) as VideoProjectDoc[];

      projects.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(projects);
    },
    (err) => {
      console.warn('[Firestore] videoProjects subscription notice:', err.message);
      if (onError) onError(err);
    }
  );
}

export async function createVideoProject(
  userId: string,
  data: {
    originalFileName: string;
    sourceType: 'upload' | 'youtube_url' | 'tiktok_url' | 'drive_url' | 'vimeo_url';
    sourceUrl?: string;
    durationSeconds?: number;
    status?: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  }
): Promise<string> {
  if (!db) throw new Error('Firestore not initialized');
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, 'videoProjects'), {
    ...data,
    userId,
    status: data.status || 'pending',
    durationSeconds: data.durationSeconds || 0,
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function deleteVideoProject(projectId: string): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  await deleteDoc(doc(db, 'videoProjects', projectId));
}

export async function updateVideoProject(
  projectId: string,
  updates: Partial<VideoProjectDoc>
): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const now = new Date().toISOString();
  await updateDoc(doc(db, 'videoProjects', projectId), {
    ...updates,
    updatedAt: now,
  });
}

/**
 * 3. Generated Clips Listeners & Mutations
 */
export function subscribeToGeneratedClips(
  userId: string,
  onUpdate: (clips: GeneratedClipDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !userId) return () => {};

  const q = query(collection(db, 'generatedClips'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const clips = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          ...raw,
          clipId: d.id,
          id: d.id,
          title: raw.title || 'Short Clip',
          description: raw.description || raw.summary || '',
          summary: raw.description || raw.summary || '',
          duration: raw.duration || 0,
          aiScore: typeof raw.aiScore === 'number' ? raw.aiScore : (typeof raw.viralScore === 'number' ? raw.viralScore : undefined),
          transcript: raw.transcript || '',
          suggestedTitles: raw.suggestedTitles || [],
          suggestedCaptions: raw.suggestedCaptions || {},
          suggestedHashtags: raw.suggestedHashtags || [],
          targetPlatforms: raw.targetPlatforms || ['youtube'],
          aspectRatio: raw.aspectRatio || '9:16',
          status: raw.status || 'rendered',
        };
      }) as GeneratedClipDoc[];

      clips.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(clips);
    },
    (err) => {
      console.warn('[Firestore] generatedClips subscription notice:', err.message);
      if (onError) onError(err);
    }
  );
}

export async function createGeneratedClip(
  userId: string,
  data: {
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
  }
): Promise<string> {
  if (!db) throw new Error('Firestore not initialized');
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, 'generatedClips'), {
    ...data,
    userId,
    status: data.status || 'rendered',
    createdAt: now,
  });
  return docRef.id;
}

export async function updateGeneratedClip(
  clipId: string,
  updates: Partial<GeneratedClipDoc>
): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  await updateDoc(doc(db, 'generatedClips', clipId), updates);
}

export async function deleteGeneratedClip(clipId: string): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  await deleteDoc(doc(db, 'generatedClips', clipId));
}

/**
 * 4. Publishing Schedules Listeners & Mutations
 */
export function subscribeToPublishingSchedules(
  userId: string,
  onUpdate: (schedules: PublishingScheduleDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !userId) return () => {};

  const q = query(collection(db, 'publishingSchedules'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const schedules = snapshot.docs.map((d) => {
        const raw = d.data();
        const rawPlatforms = raw.platforms || (raw.platform ? [raw.platform] : ['youtube']);
        return {
          ...raw,
          scheduleId: d.id,
          id: d.id,
          clipTitle: raw.clipTitle || 'Scheduled Short',
          platform: raw.platform || rawPlatforms[0],
          platforms: rawPlatforms,
          scheduledAt: raw.scheduledAt || raw.scheduledTime || '',
          scheduledTime: raw.scheduledAt || raw.scheduledTime || '',
          caption: raw.caption || '',
          hashtags: raw.hashtags || [],
          status: raw.status || 'scheduled',
        };
      }) as PublishingScheduleDoc[];

      schedules.sort(
        (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
      onUpdate(schedules);
    },
    (err) => {
      console.warn('[Firestore] publishingSchedules subscription notice:', err.message);
      if (onError) onError(err);
    }
  );
}

export async function createPublishingSchedule(
  userId: string,
  data: {
    clipId: string;
    clipTitle?: string;
    platform: string;
    platforms?: string[];
    scheduledAt: string;
    caption?: string;
    hashtags?: string[];
    status?: 'scheduled' | 'publishing' | 'published' | 'failed';
  }
): Promise<string> {
  if (!db) throw new Error('Firestore not initialized');
  const docRef = await addDoc(collection(db, 'publishingSchedules'), {
    ...data,
    userId,
    status: data.status || 'scheduled',
  });
  return docRef.id;
}

export async function deletePublishingSchedule(scheduleId: string): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  await deleteDoc(doc(db, 'publishingSchedules', scheduleId));
}

/**
 * 5. Social Accounts Listeners & Mutations
 */
export function subscribeToSocialAccounts(
  userId: string,
  onUpdate: (accounts: SocialAccountDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !userId) return () => {};

  const q = query(collection(db, 'socialAccounts'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const accounts = snapshot.docs.map((d) => {
        const raw = d.data();
        const isExpired = Boolean(raw.tokenExpiry && raw.tokenExpiry < Date.now());
        const effectiveStatus = isExpired && raw.connectionStatus === 'connected' ? 'token_expired' : raw.connectionStatus || 'disconnected';
        return {
          ...raw,
          accountId: d.id,
          id: d.id,
          username: raw.username || '',
          profileImage: raw.profileImage || undefined,
          channelId: raw.channelId || undefined,
          tokenExpiry: raw.tokenExpiry || null,
          permissions: raw.permissions || [],
          connectionStatus: effectiveStatus,
          connected: effectiveStatus === 'connected',
          followersCount: raw.followersCount || 0,
          autoPublishEnabled: Boolean(raw.autoPublishEnabled),
          errorMessage: raw.errorMessage || null,
        };
      }) as SocialAccountDoc[];
      onUpdate(accounts);
    },
    (err) => {
      console.warn('[Firestore] socialAccounts subscription notice:', err.message);
      if (onError) onError(err);
    }
  );
}

export async function saveSocialAccount(
  userId: string,
  platform: Platform,
  accountData: Partial<SocialAccountDoc>
): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const accountId = `${userId}_${platform}`;
  const accountRef = doc(db, 'socialAccounts', accountId);

  await setDoc(
    accountRef,
    {
      accountId,
      userId,
      platform,
      ...accountData,
    },
    { merge: true }
  );
}

export async function disconnectSocialAccount(
  userId: string,
  platform: Platform
): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const accountId = `${userId}_${platform}`;
  const accountRef = doc(db, 'socialAccounts', accountId);

  await setDoc(
    accountRef,
    {
      accountId,
      userId,
      platform,
      connectionStatus: 'disconnected',
      connectedAt: null,
      tokenExpiry: null,
      errorMessage: null,
    },
    { merge: true }
  );
}

export async function toggleSocialAccountConnection(
  userId: string,
  platform: Platform,
  accountName: string,
  connect: boolean,
  username?: string
): Promise<void> {
  if (connect) {
    await saveSocialAccount(userId, platform, {
      accountName,
      username: username || `@${accountName.toLowerCase().replace(/\s+/g, '_')}`,
      connectionStatus: 'connected',
      connectedAt: new Date().toISOString(),
      autoPublishEnabled: true,
    });
  } else {
    await disconnectSocialAccount(userId, platform);
  }
}

/**
 * 6. Brand Settings Listeners & Mutations
 */
export function subscribeToBrandSettings(
  userId: string,
  onUpdate: (brand: BrandSettingsDoc) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !userId) return () => {};

  const docRef = doc(db, 'brandSettings', userId);
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const raw = snap.data();
        onUpdate({
          ...raw,
          fontFamily: raw.fontPreference || 'Montserrat',
          fontPreference: raw.fontPreference || 'Montserrat',
          customVocabulary: raw.customVocabulary || [],
        } as BrandSettingsDoc);
      }
    },
    (err) => {
      console.warn('[Firestore] brandSettings subscription notice:', err.message);
      if (onError) onError(err);
    }
  );
}

export async function saveBrandSettings(
  userId: string,
  updates: Partial<BrandSettingsDoc>
): Promise<void> {
  if (!db) throw new Error('Firestore not initialized');
  const docRef = doc(db, 'brandSettings', userId);
  await setDoc(docRef, updates, { merge: true });
}
