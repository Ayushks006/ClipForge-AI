import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Card } from '@/components/common/Card';
import { useAuth } from '@/context/AuthContext';
import { getAuthErrorMessage } from '@/lib/firebase';
import {
  Zap,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Info,
} from 'lucide-react';

interface LoginPageProps {
  onNavigate: (path: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { loginWithEmail, loginWithGoogle, resetPassword, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setErrorMessage(null);
    setIsLoading(true);

    try {
      await loginWithEmail(email, password);
      onNavigate('/dashboard');
    } catch (err: any) {
      setErrorMessage(getAuthErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const openResetForm = () => {
    setResetEmail(email);
    setResetError(null);
    setResetSuccess(null);
    setShowResetForm(true);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isResetLoading) return;
    const trimmed = resetEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResetError('Please enter a valid email address.');
      return;
    }
    setResetError(null);
    setResetSuccess(null);
    setIsResetLoading(true);
    try {
      await resetPassword(trimmed);
      setResetSuccess(
        `If an account exists for ${trimmed}, a password reset email has been requested. Check your inbox and spam folder.`
      );
    } catch (err: any) {
      setResetError(getAuthErrorMessage(err));
    } finally {
      setIsResetLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsGoogleLoading(true);

    try {
      await loginWithGoogle();
      onNavigate('/dashboard');
    } catch (err: any) {
      setErrorMessage(getAuthErrorMessage(err));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient glow backgrounds */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-electric-600/10 blur-[130px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <div
            onClick={() => onNavigate('/')}
            className="cursor-pointer inline-flex items-center gap-3 mb-4 group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-electric-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-electric-600/30 group-hover:scale-105 transition-transform">
              <Zap className="w-6 h-6 fill-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-2xl text-white">ClipForge</span>
              <span className="text-xs font-black uppercase px-1.5 py-0.5 rounded bg-electric-500/20 text-electric-400 border border-electric-500/30">
                AI
              </span>
            </div>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-slate-50 tracking-tight">Welcome Back</h1>
          <p className="text-sm text-slate-400 mt-1">
            Sign in to your creator studio
          </p>
        </div>

        {/* Configuration Notice if .env is missing API key */}
        {!isConfigured && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div>
              <p className="font-bold">Firebase Configuration Required</p>
              <p className="text-slate-300 mt-0.5 text-[11px] leading-relaxed">
                Add your Web API key to <code className="bg-charcoal-900 px-1 py-0.5 rounded text-amber-200">frontend/.env</code> from Firebase Console (Project: <span className="font-mono text-white">clipforge-ai-b0215</span>).
              </p>
            </div>
          </div>
        )}

        <Card className="p-8 bg-charcoal-900/90 border-slate-800">
          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {showResetForm ? (
            <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
              <div>
                <h2 className="font-display text-2xl text-slate-50">Reset your password</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Enter the email for your ClipForge account and Firebase will send a reset link.
                </p>
              </div>
              {resetSuccess && (
                <div role="status" className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                  <p className="leading-relaxed">{resetSuccess}</p>
                </div>
              )}
              {resetError && (
                <div role="alert" className="p-3 rounded-md bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <p className="leading-relaxed">{resetError}</p>
                </div>
              )}
              <Input
                label="Account Email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="alex@creatorstudio.io"
                leftIcon={<Mail className="w-4 h-4" />}
                autoComplete="email"
                disabled={isResetLoading}
                required
              />
              <Button
                type="submit"
                size="lg"
                className="w-full"
                isLoading={isResetLoading}
                disabled={isResetLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {isResetLoading ? 'Sending reset email…' : 'Send reset email'}
              </Button>
              <button
                type="button"
                onClick={() => setShowResetForm(false)}
                disabled={isResetLoading}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
              </button>
            </form>
          ) : (
            <>
          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-slate-700/80 hover:border-slate-600 text-slate-200 hover:text-white font-medium text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-electric-500/40 disabled:opacity-50 disabled:cursor-not-allowed select-none mb-5 shadow-sm"
          >
            {isGoogleLoading ? (
              <span className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.87c2.27-2.09 3.675-5.17 3.675-9.15z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.05c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.25v3.15C3.26 21.36 7.35 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.25C.45 8.22 0 10.06 0 12s.45 3.78 1.25 5.39l4.02-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.61l4.02 3.15c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-slate-800 w-full" />
            <span className="bg-charcoal-900 px-3 text-[11px] uppercase tracking-wider text-slate-500 font-semibold absolute">
              or with email
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Work Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@creatorstudio.io"
              leftIcon={<Mail className="w-4 h-4" />}
              autoComplete="email"
              required
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="current-password"
              rightAction={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-slate-700 bg-charcoal-850 text-electric-500 focus:ring-electric-500"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={openResetForm}
                className="text-electric-400 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              variant="glow"
              size="lg"
              className="w-full mt-2"
              isLoading={isLoading}
              disabled={isGoogleLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In to Workspace
            </Button>
          </form>

            </>
          )}

          <div className="mt-6 pt-6 border-t border-slate-800 text-center">
            <p className="text-xs text-slate-400">
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="text-electric-400 font-semibold hover:underline"
              >
                Create an account
              </button>
            </p>
          </div>
        </Card>

        <div className="text-center mt-6">
          <button
            onClick={() => onNavigate('/')}
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            &larr; Back to Landing Page
          </button>
        </div>
      </div>
    </div>
  );
};
