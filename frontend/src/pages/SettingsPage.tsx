import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/context/AuthContext';
import { getAuthErrorMessage } from '@/lib/firebase';
import { AlertCircle, Check, Cpu, CreditCard, User } from 'lucide-react';

interface SettingsPageProps {
  onNavigate: (path: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const { user, updateDisplayName } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (user) setName(user.name);
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMessage(null);
    setSavedFeedback(false);
    setIsSaving(true);
    try {
      await updateDisplayName(name);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } catch (err: any) {
      setErrorMessage(getAuthErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Your profile, plan, and how the ClipForge pipeline runs.
        </p>
      </div>

      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <User className="w-4 h-4 text-electric-400" /> Account &amp; Profile
        </h2>
        {errorMessage && (
          <div role="alert" className="p-3 rounded-md bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              disabled={isSaving}
              required
            />
            <Input
              label="Account Email"
              type="email"
              value={user?.email || ''}
              readOnly
              helperText="Email changes require verification and are not available yet."
            />
          </div>
          <Button
            type="submit"
            size="md"
            isLoading={isSaving}
            disabled={isSaving || !name.trim() || name.trim() === user?.name}
            leftIcon={savedFeedback ? <Check className="w-4 h-4" /> : undefined}
          >
            {isSaving ? 'Saving…' : savedFeedback ? 'Saved' : 'Save profile'}
          </Button>
        </form>
      </Card>

      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-violet-400" /> Plan
          </h2>
          <Badge variant="secondary" className="uppercase font-mono text-emerald-400 bg-emerald-500/10 border-emerald-500/20">
            Free beta
          </Badge>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          ClipForge runs on free tiers during the beta: Firebase Spark for accounts and
          project data, local Whisper transcription, the Gemini free tier for clip
          selection, and FFmpeg rendering. No card or paid subscription is required.
          Sensible beta limits apply so the free tiers are not exhausted.
        </p>
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
          <div>
            <span className="text-slate-500 block">Transcription:</span>
            <span className="text-white font-mono">Whisper (local)</span>
          </div>
          <div>
            <span className="text-slate-500 block">Clip selection:</span>
            <span className="text-white font-mono">Gemini (server key)</span>
          </div>
          <div>
            <span className="text-slate-500 block">Rendering:</span>
            <span className="text-white font-mono">FFmpeg</span>
          </div>
          <div>
            <span className="text-slate-500 block">Render size:</span>
            <span className="text-white font-mono">1080 × 1920 (9:16)</span>
          </div>
        </div>
      </Card>

      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-3">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <Cpu className="w-4 h-4 text-electric-400" /> Coming later
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Bring-your-own Gemini key, custom render resolution, and email notifications
          are not available yet, so there are no controls for them here. Brand colours,
          fonts, and voice live in your{' '}
          <button type="button" onClick={() => onNavigate('/brand')} className="text-electric-400 hover:underline">
            Brand Kit
          </button>
          .
        </p>
      </Card>
    </div>
  );
};
