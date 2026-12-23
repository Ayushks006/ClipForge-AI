import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/context/AuthContext';
import {
  Zap,
  Sparkles,
  Play,
  ArrowRight,
  CheckCircle2,
  Share2,
  Cpu,
  Subtitles,
  Flame,
  ShieldCheck,
  Video,
  Layers,
  Calendar,
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'before' | 'after'>('after');

  const features = [
    {
      icon: Cpu,
      title: 'Gemini Video Intelligence',
      description:
        'Analyzes speech, sentiment, narrative pacing, and visual energy to pin-point high-retention moments with 90+ viral scores.',
    },
    {
      icon: Subtitles,
      title: 'Dynamic Animated Subtitles',
      description:
        'Generate Hormozi-style bold subtitles, Karaoke word-highlights, and Cyberpunk effects with 99.4% speech-to-text accuracy.',
    },
    {
      icon: Video,
      title: 'Intelligent Vertical Reframing',
      description:
        'Automated facial detection & active speaker tracking smartly crops 16:9 widescreen footage into flawless 9:16 vertical shorts.',
    },
    {
      icon: Layers,
      title: 'Creator Brand Memory',
      description:
        'Memorizes your custom fonts, brand color accents, logos, outros, and custom vocabulary so every short feels authentically yours.',
    },
    {
      icon: Calendar,
      title: 'Autonomous Multi-Platform Publishing',
      description:
        'Schedule directly to YouTube Shorts, Instagram Reels, and TikTok with platform-optimized titles, hooks, and hashtags.',
    },
    {
      icon: Flame,
      title: 'Viral Hook Optimization',
      description:
        'AI rewrites first 3-second hooks and tests multiple emotional triggers to maximize swipe-through rates and watch completion.',
    },
  ];

  const pricingPlans = [
    {
      name: 'Starter',
      price: '$0',
      period: 'forever',
      description: 'Ideal for trying out AI highlight extraction on your first videos.',
      features: [
        '30 AI credits per month',
        '720p HD export',
        'Gemini highlight detection',
        'Standard subtitle styles',
        'Watermark included',
      ],
      cta: 'Start Free',
      highlighted: false,
    },
    {
      name: 'Creator Pro',
      price: '$29',
      period: 'per month',
      description: 'Everything solo content creators need to dominate Shorts, Reels, and TikTok.',
      features: [
        '150 AI credits per month',
        '1080p Full HD vertical exports',
        'Hormozi & Karaoke subtitle animations',
        'Custom Brand Kit memory',
        'No watermarks',
        'Automated multi-platform scheduling',
        'Viral score prediction analytics',
      ],
      cta: 'Get Creator Pro',
      highlighted: true,
      badge: 'Most Popular',
    },
    {
      name: 'Agency & Studio',
      price: '$99',
      period: 'per month',
      description: 'For podcast networks, media agencies, and high-output creator teams.',
      features: [
        '600 AI credits per month',
        '4K Ultra HD exports',
        'Unlimited social account connections',
        'Custom vocabulary dictionaries',
        'Priority Cloud Run rendering queue',
        'Dedicated API access & webhooks',
        'Team collaboration (5 seats)',
      ],
      cta: 'Scale Your Studio',
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen bg-charcoal-950 text-slate-100 flex flex-col selection:bg-electric-500/30">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-charcoal-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-electric-600 via-electric-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-electric-600/30">
              <Zap className="w-5 h-5 fill-white text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-white">ClipForge</span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-electric-500/20 text-electric-400 border border-electric-500/30">
                AI
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Button
                variant="glow"
                size="sm"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                onClick={() => onNavigate('/dashboard')}
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('/login')}>
                  Sign In
                </Button>
                <Button
                  variant="glow"
                  size="sm"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => onNavigate('/register')}
                >
                  Start Free
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 overflow-hidden">
        {/* Ambient Gradient Glows */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-electric-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-[500px] h-[300px] bg-violet-600/15 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-electric-500/30 text-electric-300 text-xs font-semibold mb-6 shadow-md shadow-electric-500/10">
            <Sparkles className="w-3.5 h-3.5 text-electric-400 animate-spin" />
            Powered by Google Gemini 2.0 Multimodal AI
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1] mb-6">
            Turn Long-Form Videos Into{' '}
            <span className="bg-gradient-to-r from-electric-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
              Viral Short-Form Gold
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed">
            ClipForge AI automatically identifies engaging moments, crops to 9:16, generates animated
            subtitles, and schedules distribution across YouTube Shorts, Instagram Reels, and TikTok.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Button
              variant="glow"
              size="lg"
              className="w-full sm:w-auto text-base"
              rightIcon={<ArrowRight className="w-5 h-5" />}
              onClick={() => onNavigate(isAuthenticated ? '/create' : '/register')}
            >
              Start Generating Shorts Free
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto"
              leftIcon={<Play className="w-4 h-4 text-electric-400" />}
              onClick={() => onNavigate('/studio')}
            >
              Explore AI Studio
            </Button>
          </div>

          {/* Interactive Product Transformation Showcase */}
          <div className="rounded-3xl border border-slate-800 bg-charcoal-900/90 p-4 sm:p-6 shadow-2xl backdrop-blur-xl max-w-4xl mx-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-6">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500/80" />
                <span className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <span className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="text-xs text-slate-400 ml-2 font-mono">clipforge-engine // live-preview</span>
              </div>
              <div className="flex items-center gap-1 bg-charcoal-850 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setActiveTab('before')}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                    activeTab === 'before'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Raw 16:9 Video
                </button>
                <button
                  onClick={() => setActiveTab('after')}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                    activeTab === 'after'
                      ? 'bg-electric-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ClipForge 9:16 Short ✨
                </button>
              </div>
            </div>

            {activeTab === 'after' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-5 flex justify-center">
                  {/* Smartphone 9:16 Frame */}
                  <div className="w-56 h-[380px] rounded-3xl bg-charcoal-950 border-4 border-slate-700 relative overflow-hidden shadow-2xl flex flex-col justify-between p-3">
                    <div className="flex items-center justify-between text-[10px] text-white/70">
                      <span className="font-bold">ClipForge AI</span>
                      <span className="bg-red-500 text-white px-1.5 py-0.2 rounded font-extrabold text-[8px]">
                        94 VIRAL
                      </span>
                    </div>

                    <div className="text-center px-2 py-4">
                      <div className="w-16 h-16 rounded-full bg-electric-500/20 border border-electric-500/40 mx-auto flex items-center justify-center text-electric-400 mb-3 animate-pulse">
                        <Sparkles className="w-8 h-8" />
                      </div>
                      <p className="text-xs font-extrabold uppercase tracking-wide text-white drop-shadow-md">
                        "AUTONOMOUS AGENTS DON'T NEED YOUR{' '}
                        <span className="text-yellow-400 bg-black/60 px-1 rounded">SCAFFOLDING</span>"
                      </p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[9px] text-slate-300">
                        <span>Hook Strength: 9.8/10</span>
                        <span>0:42</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                        <div className="bg-electric-500 h-full w-2/3" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-7 text-left space-y-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ready for YouTube Shorts, Reels & TikTok
                  </div>
                  <h3 className="text-xl font-bold text-white">
                    The Death of Traditional Junior Dev Roles
                  </h3>
                  <p className="text-sm text-slate-300">
                    Gemini detected this high-density quote from minute 02:22 of the source keynote, automatically framed the speaker, and applied high-retention Hormozi subtitles.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Badge variant="primary">94/100 Viral Score</Badge>
                    <Badge variant="secondary">Auto Speaker Tracking</Badge>
                    <Badge variant="outline">Voice Equalized</Badge>
                  </div>
                  <div className="pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onNavigate('/studio')}
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Open in AI Studio
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="aspect-video w-full rounded-2xl bg-charcoal-950 border border-slate-800 flex flex-col items-center justify-center text-slate-400 p-8">
                <Video className="w-12 h-12 text-slate-600 mb-3" />
                <p className="text-sm font-semibold text-slate-300">Raw 45-Minute Unedited Landscape Video</p>
                <p className="text-xs text-slate-400 mt-1">
                  Manual editing requires 3+ hours of scrubbing, manual trimming, subtitles, and exports.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 border-t border-slate-800/80 bg-charcoal-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-electric-400 mb-3">
              Engineered for High Retention
            </h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              An Entire Video Production Agency In One Platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card
                  key={feat.title}
                  className="p-6 bg-charcoal-900/60 border-slate-800/80 hover:border-electric-500/40 transition-all group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-electric-500/10 border border-electric-500/20 flex items-center justify-center text-electric-400 mb-5 group-hover:scale-105 group-hover:bg-electric-500/20 transition-all">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{feat.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{feat.description}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="how-it-works" className="py-20 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-violet-400 mb-3">
              Frictionless Pipeline
            </h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white">How ClipForge Operates</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="p-6 rounded-2xl bg-charcoal-900/60 border border-slate-800 space-y-3">
              <span className="text-3xl font-extrabold text-electric-500/40">01</span>
              <h3 className="text-lg font-bold text-white">Paste URL or Upload</h3>
              <p className="text-sm text-slate-400">
                Drop in a YouTube URL, podcast MP4 file, or Google Drive link. ClipForge downloads and indexes audio/video streams instantly.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-charcoal-900/60 border border-slate-800 space-y-3">
              <span className="text-3xl font-extrabold text-violet-500/40">02</span>
              <h3 className="text-lg font-bold text-white">Gemini Extract & Render</h3>
              <p className="text-sm text-slate-400">
                AI scores transcript density, extracts viral clips, applies smart 9:16 vertical crop, and overlays animated subtitles.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-charcoal-900/60 border border-slate-800 space-y-3">
              <span className="text-3xl font-extrabold text-emerald-500/40">03</span>
              <h3 className="text-lg font-bold text-white">Autonomous Publishing</h3>
              <p className="text-sm text-slate-400">
                Approve or tweak captions, then schedule synchronized distribution to YouTube Shorts, TikTok, and Instagram Reels.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 border-t border-slate-800/80 bg-charcoal-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-electric-400 mb-3">
              Transparent Pricing
            </h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white">
              Invest in Autonomous Growth
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {pricingPlans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-3xl p-8 transition-all relative flex flex-col justify-between ${
                  plan.highlighted
                    ? 'bg-charcoal-900 border-2 border-electric-500/60 shadow-2xl shadow-electric-500/10'
                    : 'bg-charcoal-900/60 border border-slate-800'
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-3 right-8 bg-gradient-to-r from-electric-600 to-violet-600 text-white text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                    {plan.badge}
                  </span>
                )}

                <div>
                  <h3 className="text-xl font-bold text-white mb-2">{plan.name}</h3>
                  <p className="text-sm text-slate-400 mb-6">{plan.description}</p>
                  <div className="flex items-baseline gap-2 mb-8">
                    <span className="text-4xl sm:text-5xl font-black text-white">{plan.price}</span>
                    <span className="text-sm text-slate-400">{plan.period}</span>
                  </div>

                  <div className="space-y-3 mb-8">
                    {plan.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-3 text-sm text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-electric-400 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  variant={plan.highlighted ? 'glow' : 'secondary'}
                  size="lg"
                  className="w-full"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/register')}
                >
                  {plan.cta}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-charcoal-950 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-electric-600 flex items-center justify-center text-white">
              <Zap className="w-4 h-4 fill-white" />
            </div>
            <span className="font-bold text-white">ClipForge AI</span>
            <span className="text-xs text-slate-400 ml-2">
              Autonomous Video Production & Distribution
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-400">
            <button onClick={() => onNavigate('/dashboard')} className="hover:text-white">
              App
            </button>
            <button onClick={() => onNavigate('/settings')} className="hover:text-white">
              API Docs
            </button>
            <button onClick={() => onNavigate('/brand')} className="hover:text-white">
              Brand
            </button>
          </div>
          <p className="text-xs text-slate-400">
            &copy; 2026 ClipForge AI Inc. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};
