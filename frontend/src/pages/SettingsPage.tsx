import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Badge } from '@/components/common/Badge';
import { Switch } from '@/components/common/Switch';
import { useAuth } from '@/context/AuthContext';
import {
  User,
  Key,
  CreditCard,
  Bell,
  Video,
  Shield,
  Users,
  Check,
  ExternalLink,
} from 'lucide-react';

interface SettingsPageProps {
  onNavigate: (path: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  React.useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);
  const [geminiApiKey, setGeminiApiKey] = useState('••••••••••••••••••••••••••••••••');
  const [exportRes, setExportRes] = useState<'1080p' | '4k'>('1080p');
  const [notifyOnComplete, setNotifyOnComplete] = useState(true);
  const [notifyWeeklyDigest, setNotifyWeeklyDigest] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({ name, email });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Workspace Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure profile, video export defaults, Gemini API keys, and subscription details.
          </p>
        </div>

        <Button
          variant="glow"
          size="md"
          leftIcon={savedFeedback ? <Check className="w-4 h-4" /> : undefined}
          onClick={handleSaveProfile}
        >
          {savedFeedback ? 'Saved!' : 'Save Preferences'}
        </Button>
      </div>

      {/* Account Profile */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <User className="w-4 h-4 text-electric-400" /> Account & Profile
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Account Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </Card>

      {/* Plan & Infrastructure Tier */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-violet-400" /> Plan & Infrastructure Tier
          </h2>
          <Badge variant="secondary" className="uppercase font-mono text-emerald-400 bg-emerald-500/10 border-emerald-500/20">
            Spark Free Tier
          </Badge>
        </div>

        <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Zero-Investment Architecture</span>
            <span className="font-bold text-emerald-400">100% Free Plan</span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Running on Google Firebase Spark Plan and Google Gemini API free tier. No credit card or paid subscriptions required.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
            <div>
              <span className="text-slate-500 block">Firestore Free Quota:</span>
              <span className="text-white font-mono">50K Reads / 20K Writes daily</span>
            </div>
            <div>
              <span className="text-slate-500 block">Video Engine:</span>
              <span className="text-white font-mono">Local FFmpeg + FastAPI</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Gemini AI Engine & API Key */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-400" /> Google Gemini API Credentials
          </h2>
          <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
            Multimodal 2.0 Ready
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          ClipForge AI uses high-throughput Gemini video analysis. By default, your account uses our managed
          Cloud Run worker pool. You can optionally link your own Google AI Studio key for custom rate limits.
        </p>

        <Input
          label="Custom Gemini API Key (Optional)"
          type="password"
          value={geminiApiKey}
          onChange={(e) => setGeminiApiKey(e.target.value)}
          placeholder="AIzaSy..."
          helperText="Keys are encrypted at rest with AES-256 and never logged or exposed in client bundles."
        />
      </Card>

      {/* Video Export Defaults */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <Video className="w-4 h-4 text-electric-400" /> Video Render Defaults
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Default Render Resolution
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExportRes('1080p')}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-colors ${
                  exportRes === '1080p'
                    ? 'border-electric-500 bg-electric-500/20 text-white'
                    : 'border-slate-800 bg-charcoal-850 text-slate-400'
                }`}
              >
                1080p Full HD (60fps)
              </button>
              <button
                type="button"
                onClick={() => setExportRes('4k')}
                className={`p-2.5 rounded-xl border text-xs font-bold transition-colors ${
                  exportRes === '4k'
                    ? 'border-electric-500 bg-electric-500/20 text-white'
                    : 'border-slate-800 bg-charcoal-850 text-slate-400'
                }`}
              >
                4K Ultra HD (Pro)
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Audio Normalization
            </label>
            <div className="p-2.5 rounded-xl bg-charcoal-850 border border-slate-800 text-xs text-slate-300">
              EBU R128 (-14 LUFS standard for YouTube & TikTok)
            </div>
          </div>
        </div>
      </Card>

      {/* Notifications */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <Bell className="w-4 h-4 text-violet-400" /> Notifications & Alerts
        </h2>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-charcoal-850 border border-slate-800">
            <div>
              <p className="text-xs font-bold text-white">Email when Shorts rendering finishes</p>
              <p className="text-[11px] text-slate-400">
                Receive download links immediately when Cloud Run completes rendering.
              </p>
            </div>
            <Switch checked={notifyOnComplete} onChange={setNotifyOnComplete} />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-charcoal-850 border border-slate-800">
            <div>
              <p className="text-xs font-bold text-white">Weekly Performance Digest</p>
              <p className="text-[11px] text-slate-400">
                Weekly recap of cross-platform views and viral velocity.
              </p>
            </div>
            <Switch checked={notifyWeeklyDigest} onChange={setNotifyWeeklyDigest} />
          </div>
        </div>
      </Card>
    </div>
  );
};
