import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { useProjects } from '@/context/ProjectContext';
import { Platform } from '@/types';
import { formatCompactNumber } from '@/utils/formatters';
import { getPlatformCredentialsStatus } from '@/services/socialAuthService';
import {
  Share2,
  CheckCircle2,
  RefreshCw,
  Shield,
  AlertTriangle,
  ExternalLink,
  Key,
  Loader2,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

interface SocialAccountsPageProps {
  onNavigate?: (path: string) => void;
}

interface PlatformConfigGuide {
  portalName: string;
  portalUrl: string;
  envVar: string;
  scopes: string[];
  redirectUri: string;
  steps: string[];
}

const PLATFORM_GUIDES: Record<string, PlatformConfigGuide> = {
  tiktok: {
    portalName: 'TikTok for Developers',
    portalUrl: 'https://developers.tiktok.com',
    envVar: 'VITE_TIKTOK_CLIENT_KEY',
    scopes: ['user.info.basic', 'video.upload', 'video.publish'],
    redirectUri: `${window.location.origin}/accounts`,
    steps: [
      'Log into the TikTok for Developers portal and click "Create App".',
      'Select "Content Posting API" and "Login Kit" under product capabilities.',
      'Add Redirect URL: ' + window.location.origin + '/accounts',
      'Copy your "Client Key" and paste it into frontend/.env as VITE_TIKTOK_CLIENT_KEY.',
      'Submit your application for review or add test accounts in Sandbox mode.',
    ],
  },
  instagram: {
    portalName: 'Meta for Developers (Instagram Graph API)',
    portalUrl: 'https://developers.facebook.com',
    envVar: 'VITE_META_APP_ID',
    scopes: ['instagram_basic', 'instagram_content_publish', 'pages_show_list'],
    redirectUri: `${window.location.origin}/accounts`,
    steps: [
      'Visit developers.facebook.com and create a "Business" or "Consumer" type App.',
      'Add the "Instagram Graph API" product to your dashboard.',
      'Under App Settings > Basic, copy your "App ID" and set VITE_META_APP_ID in frontend/.env.',
      'Add ' + window.location.origin + '/accounts to Valid OAuth Redirect URIs.',
      'Ensure your Instagram account is an Instagram Professional / Creator account linked to a Facebook Page.',
    ],
  },
  facebook: {
    portalName: 'Meta for Developers (Facebook Graph API)',
    portalUrl: 'https://developers.facebook.com',
    envVar: 'VITE_META_APP_ID',
    scopes: ['pages_show_list', 'pages_read_engagement', 'publish_video'],
    redirectUri: `${window.location.origin}/accounts`,
    steps: [
      'Create or select your Meta App in developers.facebook.com.',
      'Add "Facebook Login for Business" to your app.',
      'Set VITE_META_APP_ID in frontend/.env with your App ID.',
      'Add ' + window.location.origin + '/accounts to Valid OAuth Redirect URIs.',
      'In App Review, add test users or request "publish_video" permission.',
    ],
  },
  linkedin: {
    portalName: 'LinkedIn Developer Portal',
    portalUrl: 'https://www.linkedin.com/developers',
    envVar: 'VITE_LINKEDIN_CLIENT_ID',
    scopes: ['w_member_social', 'r_liteprofile'],
    redirectUri: `${window.location.origin}/accounts`,
    steps: [
      'Visit linkedin.com/developers and click "Create App".',
      'Associate your app with your LinkedIn Company Page.',
      'Under Auth > OAuth 2.0 settings, add Authorized redirect URL: ' + window.location.origin + '/accounts',
      'Copy your "Client ID" and set VITE_LINKEDIN_CLIENT_ID in frontend/.env.',
      'Request the "Share on LinkedIn" and "Sign In with LinkedIn using OpenID Connect" products.',
    ],
  },
};

const SUPPORTED_PLATFORMS: Array<{
  platform: Platform;
  name: string;
  color: string;
  border: string;
  desc: string;
  scopes: string[];
}> = [
  {
    platform: 'youtube',
    name: 'YouTube Shorts',
    color: 'text-red-400',
    border: 'hover:border-red-500/40',
    desc: 'Publish vertical shorts up to 60 seconds directly to your verified YouTube channel using official YouTube Data API v3.',
    scopes: ['youtube.upload', 'youtube.readonly'],
  },
  {
    platform: 'tiktok',
    name: 'TikTok',
    color: 'text-cyan-400',
    border: 'hover:border-cyan-500/40',
    desc: 'Official TikTok Content Posting API for viral short video distribution and hashtag configuration.',
    scopes: ['video.upload', 'video.publish', 'user.info.basic'],
  },
  {
    platform: 'instagram',
    name: 'Instagram Reels',
    color: 'text-pink-400',
    border: 'hover:border-pink-500/40',
    desc: 'Publish high-retention vertical reels to Creator and Business accounts via Meta Graph API.',
    scopes: ['instagram_basic', 'instagram_content_publish'],
  },
  {
    platform: 'facebook',
    name: 'Facebook Reels',
    color: 'text-indigo-400',
    border: 'hover:border-indigo-500/40',
    desc: 'Publish short-form video reels to managed Facebook pages and creator profiles.',
    scopes: ['pages_show_list', 'pages_read_engagement', 'publish_video'],
  },
  {
    platform: 'linkedin',
    name: 'LinkedIn Video',
    color: 'text-blue-400',
    border: 'hover:border-blue-500/40',
    desc: 'Share high-CTR thought-leadership clips to personal profiles and company pages.',
    scopes: ['w_member_social', 'r_liteprofile'],
  },
];

export const SocialAccountsPage: React.FC<SocialAccountsPageProps> = () => {
  const { accounts, connectYouTube, disconnectPlatformAccount } = useProjects();
  const [connectingPlatform, setConnectingPlatform] = useState<Platform | null>(null);
  const [activeGuidePlatform, setActiveGuidePlatform] = useState<Platform | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  React.useEffect(() => {
    try {
      let searchParams = new URLSearchParams(window.location.search);
      if (!searchParams.has('youtube_connected') && !searchParams.has('youtube_error') && window.location.hash.includes('?')) {
        searchParams = new URLSearchParams(window.location.hash.split('?')[1]);
      }
      const isConnected = searchParams.get('youtube_connected');
      const channel = searchParams.get('channel');
      const ytError = searchParams.get('youtube_error');

      if (isConnected === 'true') {
        setActionSuccess(`YouTube Channel "${channel || 'Channel'}" connected successfully via Google OAuth!`);
        const cleanHash = window.location.hash.split('?')[0];
        window.history.replaceState({}, document.title, window.location.pathname + cleanHash);
      } else if (ytError) {
        setActionError(decodeURIComponent(ytError));
        const cleanHash = window.location.hash.split('?')[0];
        window.history.replaceState({}, document.title, window.location.pathname + cleanHash);
      }
    } catch (e) {
      // Ignore URL parsing notice
    }
  }, []);

  const handleConnectYouTube = async () => {
    setConnectingPlatform('youtube');
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await connectYouTube();
      if (res.success && res.authUrl) {
        // Redirect browser to Google's official consent screen
        window.location.href = res.authUrl;
        return;
      }
      if (!res.success && res.error) {
        setActionError(res.error);
      }
    } catch (err: any) {
      setActionError(err.message || 'Failed to initiate YouTube authorization.');
    } finally {
      setConnectingPlatform(null);
    }
  };

  const handleDisconnect = async (platform: Platform) => {
    setActionError(null);
    try {
      await disconnectPlatformAccount(platform);
    } catch (err: any) {
      setActionError(err.message || `Failed to disconnect ${platform}.`);
    }
  };

  const guideInfo = activeGuidePlatform ? PLATFORM_GUIDES[activeGuidePlatform] : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">
              Social Media Accounts
            </h1>
            <Badge variant="primary">Direct API Integrations</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Connect your creator channels to enable one-click scheduling and autonomous short-form publishing.
          </p>
        </div>
      </div>

      {/* Global Error Banner */}
      {actionError && (
        <div className="p-4 rounded-lg bg-red-950/40 border border-red-500/40 flex items-start gap-3 text-xs text-red-200">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-red-300 mb-0.5">Authentication Notice</p>
            <p className="text-red-300/90">{actionError}</p>
          </div>
          <button
            onClick={() => setActionError(null)}
            className="text-red-400 hover:text-red-200 font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Global Success Banner */}
      {actionSuccess && (
        <div className="p-4 rounded-lg bg-emerald-950/40 border border-emerald-500/40 flex items-start gap-3 text-xs text-emerald-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-emerald-300 mb-0.5">Connection Success</p>
            <p className="text-emerald-300/90">{actionSuccess}</p>
          </div>
          <button
            onClick={() => setActionSuccess(null)}
            className="text-emerald-400 hover:text-emerald-200 font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Security notice */}
      <div className="p-4 rounded-lg bg-charcoal-900 border border-slate-800 flex items-start gap-3">
        <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300">
          <p className="font-bold text-white mb-0.5">Official OAuth 2.0 Security</p>
          <p className="text-slate-400 leading-relaxed">
            ClipForge AI communicates directly through YouTube, TikTok, and Meta official developer APIs.
            We never store your passwords, access tokens remain in secure browser session memory, and all
            channel connections are isolated strictly by your Firebase UID.
          </p>
        </div>
      </div>

      {/* Account Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SUPPORTED_PLATFORMS.map((target) => {
          const acc = accounts.find((a) => a.platform === target.platform);
          const isConnected = Boolean(acc && acc.connected);
          const isTokenExpired = Boolean(acc && acc.connectionStatus === 'token_expired');
          const isYouTube = target.platform === 'youtube';
          const credStatus = getPlatformCredentialsStatus(target.platform);
          const isConfigured = credStatus.isConfigured;

          return (
            <Card
              key={target.platform}
              className={`p-6 bg-charcoal-900 border-slate-800 transition-all ${target.border}`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  {acc?.profileImage ? (
                    <img
                      src={acc.profileImage}
                      alt={acc.accountName || target.name}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-700 shadow-md"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-charcoal-800 border border-slate-700 flex items-center justify-center font-black text-sm uppercase text-white shadow-inner">
                      {target.platform.slice(0, 2)}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-base text-white">{target.name}</h3>
                    <p className="text-xs text-slate-400">
                      {isConnected
                        ? acc?.username || acc?.accountName || 'Connected'
                        : isConfigured
                        ? 'Ready to Connect'
                        : 'API Setup Required'}
                    </p>
                  </div>
                </div>

                {/* Status Badges */}
                {isConnected ? (
                  <span className="text-xs px-2.5 py-1 rounded-full font-bold border bg-emerald-500/10 text-emerald-400 border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                  </span>
                ) : isTokenExpired ? (
                  <span className="text-xs px-2.5 py-1 rounded-full font-bold border bg-amber-500/10 text-amber-400 border-amber-500/30 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Token Expired
                  </span>
                ) : isConfigured ? (
                  <span className="text-xs px-2.5 py-1 rounded-full font-bold border bg-slate-800 text-slate-400 border-slate-700">
                    Disconnected
                  </span>
                ) : (
                  <span className="text-[11px] px-2.5 py-1 rounded-full font-bold border bg-violet-500/10 text-violet-300 border-violet-500/20 flex items-center gap-1">
                    <Key className="w-3 h-3" /> Credentials Needed
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="py-4 space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">{target.desc}</p>

                {/* Connected Channel Details */}
                {isConnected && acc && (
                  <div className="p-3.5 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Channel / Account Name:</span>
                      <span className="text-white font-bold truncate max-w-[180px]">
                        {acc.accountName}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Audience:</span>
                      <span className="text-white font-bold">
                        {acc.followersCount > 0
                          ? `${formatCompactNumber(acc.followersCount)} subscribers`
                          : 'Channel Verified'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">OAuth Status:</span>
                      <span className="text-emerald-400 font-mono text-[11px] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Permissions Active
                      </span>
                    </div>
                  </div>
                )}

                {/* Token Expired Warning */}
                {isTokenExpired && (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                    <p className="font-bold flex items-center gap-1.5 text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5" /> OAuth Token Expired
                    </p>
                    <p className="text-[11px] text-amber-200/80">
                      The authorization token expired. Click "Reconnect" below to renew publishing permissions.
                    </p>
                  </div>
                )}

                {/* Required Scopes */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Required Scopes
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {target.scopes.map((scope) => (
                      <span
                        key={scope}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                      >
                        {scope.replace('https://www.googleapis.com/auth/', '')}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="pt-4 border-t border-slate-800/60 flex items-center justify-between gap-3">
                {isConnected ? (
                  <>
                    {isYouTube ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                        onClick={handleConnectYouTube}
                        disabled={connectingPlatform === target.platform}
                      >
                        Sync
                      </Button>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Reconnect unavailable — YouTube only in v1
                      </span>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDisconnect(target.platform)}
                    >
                      Disconnect
                    </Button>
                  </>
                ) : isTokenExpired && isYouTube ? (
                  <Button
                    variant="glow"
                    size="sm"
                    className="w-full"
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    onClick={handleConnectYouTube}
                    isLoading={connectingPlatform === target.platform}
                  >
                    Reconnect Channel
                  </Button>
                ) : isTokenExpired ? (
                  <p className="w-full text-center text-[11px] text-slate-400 py-2">
                    Reconnect unavailable — only YouTube can be connected in v1.
                    Other platforms arrive after their app reviews.
                  </p>
                ) : isYouTube ? (
                  <Button
                    variant="glow"
                    size="sm"
                    className="w-full"
                    leftIcon={
                      connectingPlatform === 'youtube' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={handleConnectYouTube}
                    isLoading={connectingPlatform === 'youtube'}
                  >
                    Connect with Google OAuth
                  </Button>
                ) : isConfigured ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => setActiveGuidePlatform(target.platform)}
                  >
                    Platform review pending
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    leftIcon={<Key className="w-3.5 h-3.5 text-violet-400" />}
                    onClick={() => setActiveGuidePlatform(target.platform)}
                  >
                    API Setup Guide
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Developer API Setup Modal */}
      {guideInfo && activeGuidePlatform && (
        <Modal
          isOpen={Boolean(activeGuidePlatform)}
          onClose={() => setActiveGuidePlatform(null)}
          title={`${guideInfo.portalName} Setup Guide`}
          description="Step-by-step instructions for obtaining free developer credentials."
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
              <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[10px]">
                Developer Portal Link
              </span>
              <a
                href={guideInfo.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="text-electric-400 hover:text-electric-300 font-bold flex items-center gap-1.5"
              >
                {guideInfo.portalName} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-3.5 rounded-xl bg-charcoal-850 border border-slate-800 space-y-1.5">
              <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[10px]">
                Required Environment Variable
              </span>
              <code className="text-xs font-mono text-emerald-400 bg-black/40 px-2 py-1 rounded block">
                {guideInfo.envVar}=your_client_id_here
              </code>
              <p className="text-[11px] text-slate-500">
                Add this variable to your <code className="text-slate-300">frontend/.env</code> file.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-slate-300 font-bold block">Setup Steps:</span>
              <ol className="space-y-2 list-decimal list-inside text-slate-300">
                {guideInfo.steps.map((step, idx) => (
                  <li key={idx} className="leading-relaxed text-[11px] bg-charcoal-850/60 p-2 rounded-lg border border-slate-800/80">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="p-3 rounded-xl bg-violet-950/30 border border-violet-500/30 text-violet-200 text-[11px] leading-relaxed">
              <span className="font-bold text-violet-300 block mb-0.5">Developer App Review Notice:</span>
              Direct posting via TikTok and Meta APIs requires app review before publishing to public audiences.
              In development mode, you can test with registered administrator and tester accounts.
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <Button variant="secondary" onClick={() => setActiveGuidePlatform(null)}>
                Got it
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
