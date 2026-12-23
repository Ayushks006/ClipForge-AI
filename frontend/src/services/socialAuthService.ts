import { auth } from '@/lib/firebase';
import { Platform } from '@/types';
import { disconnectSocialAccount } from './firestoreService';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/**
 * Server-Side YouTube OAuth 2.0 Authorization Flow.
 * Obtains cryptographically secure consent URL from FastAPI backend.
 */
export async function initiateYouTubeOAuth(): Promise<{
  success: boolean;
  authUrl?: string;
  error?: string;
}> {
  if (!auth?.currentUser) {
    return {
      success: false,
      error: 'User must be authenticated with ClipForge to connect YouTube.',
    };
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(`${API_BASE}/auth/youtube/url`, {
      headers: {
        Authorization: `Bearer ${idToken}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = errJson.detail || `Server error (${res.status}): Make sure backend is running.`;
      throw new Error(msg);
    }

    const data = await res.json();
    return {
      success: true,
      authUrl: data.auth_url,
    };
  } catch (err: any) {
    console.error('[SocialAuth] Failed to get YouTube auth URL:', err);
    return {
      success: false,
      error: err.message || 'Unable to connect to backend YouTube OAuth service. Verify backend is running on port 8000.',
    };
  }
}

/**
 * Disconnect YouTube integration via backend
 */
export async function disconnectYouTubeBackend(): Promise<{ success: boolean; error?: string }> {
  if (!auth?.currentUser) {
    return { success: false, error: 'User not authenticated' };
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(`${API_BASE}/auth/youtube`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.detail || 'Failed to disconnect YouTube channel.');
    }

    return { success: true };
  } catch (err: any) {
    // Fallback directly to client-side Firestore record update if backend is unreachable
    if (auth.currentUser) {
      await disconnectSocialAccount(auth.currentUser.uid, 'youtube').catch(() => {});
    }
    return { success: false, error: err.message };
  }
}

/**
 * Explicitly trigger backend token refresh
 */
export async function refreshYouTubeTokenBackend(): Promise<{ success: boolean; error?: string }> {
  if (!auth?.currentUser) {
    return { success: false, error: 'User not authenticated' };
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(`${API_BASE}/auth/youtube/refresh`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.detail || 'Failed to refresh YouTube token.');
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * General disconnect handler for platforms
 */
export async function disconnectAccount(userId: string, platform: Platform): Promise<void> {
  if (platform === 'youtube') {
    await disconnectYouTubeBackend();
  }
  await disconnectSocialAccount(userId, platform);
}

/**
 * Check configuration availability for third-party platforms (Meta, TikTok, LinkedIn)
 */
export function getPlatformCredentialsStatus(platform: Platform): {
  isConfigured: boolean;
  clientId?: string;
  missingEnvVar?: string;
} {
  switch (platform) {
    case 'youtube':
      // Handled via dedicated server-side OAuth
      return { isConfigured: true };
    case 'tiktok': {
      const key = import.meta.env.VITE_TIKTOK_CLIENT_KEY;
      return {
        isConfigured: Boolean(key && key.trim()),
        clientId: key,
        missingEnvVar: 'VITE_TIKTOK_CLIENT_KEY',
      };
    }
    case 'instagram':
    case 'facebook': {
      const id = import.meta.env.VITE_META_APP_ID;
      return {
        isConfigured: Boolean(id && id.trim()),
        clientId: id,
        missingEnvVar: 'VITE_META_APP_ID',
      };
    }
    case 'linkedin': {
      const id = import.meta.env.VITE_LINKEDIN_CLIENT_ID;
      return {
        isConfigured: Boolean(id && id.trim()),
        clientId: id,
        missingEnvVar: 'VITE_LINKEDIN_CLIENT_ID',
      };
    }
    default:
      return { isConfigured: false };
  }
}
