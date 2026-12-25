import React from 'react';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  Captions,
  Clapperboard,
  FileAudio,
  ListVideo,
  Palette,
  Scissors,
  Upload,
  Zap,
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const pipeline = [
  {
    step: '01',
    icon: Upload,
    title: 'Bring the long cut',
    body: 'Upload a podcast, talk, stream, or interview you own. ClipForge keeps the source in your workspace and prepares it for analysis.',
  },
  {
    step: '02',
    icon: FileAudio,
    title: 'Hear every word',
    body: 'Local Whisper transcription creates a word-timed transcript, so every suggested moment can be traced back to real speech.',
  },
  {
    step: '03',
    icon: Scissors,
    title: 'Find the moments',
    body: 'Gemini reads the transcript and proposes self-contained clips with titles, hooks, and a plain-language reason for each selection.',
  },
  {
    step: '04',
    icon: Captions,
    title: 'Finish the frame',
    body: 'FFmpeg renders vertical, square, or landscape clips and burns in word-timed subtitles in the preset you choose.',
  },
];

const features = [
  {
    icon: ListVideo,
    title: 'Transparent AI choices',
    body: 'Every clip shows its timestamps, transcript, AI score source, and why it was selected. No invented viral guarantees.',
  },
  {
    icon: Clapperboard,
    title: 'A studio, not a slot machine',
    body: 'Review clips in a focused editor, compare subtitle presets, and keep the final creative call with you.',
  },
  {
    icon: Palette,
    title: 'Your brand, remembered',
    body: 'Save brand colours, fonts, vocabulary, and voice so generated titles and captions stay recognisably yours.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { isAuthenticated } = useAuth();
  const primaryPath = isAuthenticated ? '/create' : '/register';

  return (
    <div className="min-h-screen bg-charcoal-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-charcoal-950 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 text-left"
            aria-label="ClipForge home"
          >
            <span className="w-9 h-9 rounded-sm bg-electric-500 flex items-center justify-center text-charcoal-950">
              <Zap className="w-5 h-5" />
            </span>
            <span>
              <span className="block font-display text-lg leading-none text-slate-50">ClipForge</span>
              <span className="block text-[10px] uppercase tracking-[0.22em] text-slate-400 mt-1">
                Creator Studio
              </span>
            </span>
          </button>
          <nav className="hidden md:flex items-center gap-8 text-sm text-slate-300" aria-label="Landing">
            <a href="#pipeline" className="hover:text-slate-50">Pipeline</a>
            <a href="#studio" className="hover:text-slate-50">Studio</a>
            <a href="#beta" className="hover:text-slate-50">Free beta</a>
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button size="sm" onClick={() => onNavigate('/dashboard')} rightIcon={<ArrowRight className="w-4 h-4" />}>
                Open studio
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('/login')}>Sign in</Button>
                <Button size="sm" onClick={() => onNavigate('/register')} rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Start free
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-12 gap-12 items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-electric-400 mb-6">
                Long-form in · Short-form out
              </p>
              <h1 className="font-display text-5xl sm:text-7xl leading-[0.98] tracking-tight text-slate-50">
                The best moments were already in your video.
              </h1>
              <p className="mt-7 text-lg leading-relaxed text-slate-300 max-w-2xl">
                ClipForge transcribes your recording, finds the passages that can stand alone,
                and renders them as captioned short clips — with the reasoning shown, not hidden.
              </p>
              <div className="mt-9 flex flex-col sm:flex-row gap-3">
                <Button size="lg" onClick={() => onNavigate(primaryPath)} rightIcon={<ArrowRight className="w-5 h-5" />}>
                  Create your first clips
                </Button>
                <Button variant="outline" size="lg" onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}>
                  {isAuthenticated ? 'View your projects' : 'Sign in to the studio'}
                </Button>
              </div>
              <p className="mt-5 text-sm text-slate-400">
                Built for a zero-cost beta: local transcription, free-tier AI, no card required to start.
              </p>
            </div>

            <div className="lg:col-span-5" aria-label="How a clip is made">
              <div className="border border-slate-800 bg-charcoal-900">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Edit decision list</span>
                  <span className="font-mono text-xs text-electric-400">9:16</span>
                </div>
                <ol className="divide-y divide-slate-800">
                  {[
                    ['00:00', 'Source uploaded', 'Your long-form recording'],
                    ['00:01', 'Transcript ready', 'Word-level timestamps'],
                    ['00:02', 'Moments selected', 'Hook, reason, AI score'],
                    ['00:03', 'Clip rendered', 'Subtitles burned in'],
                  ].map(([time, title, detail]) => (
                    <li key={time} className="grid grid-cols-[3.5rem_1fr] gap-4 px-5 py-4">
                      <span className="font-mono text-xs text-slate-400 pt-0.5">{time}</span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-50">{title}</span>
                        <span className="block text-sm text-slate-400 mt-0.5">{detail}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="px-5 py-3 text-xs text-slate-400 border-t border-slate-800">
                  Illustrative workflow — your clips are generated from your own transcript.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="pipeline" className="border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="grid lg:grid-cols-12 gap-8 mb-12">
              <h2 className="lg:col-span-5 font-display text-4xl sm:text-5xl text-slate-50 leading-tight">
                From recording to ready clip, in four honest steps.
              </h2>
              <p className="lg:col-span-5 lg:col-start-8 text-slate-300 leading-relaxed self-end">
                No black-box promises. You can see the transcript behind every cut,
                the stage your project is in, and exactly why a moment was chosen.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 border border-slate-800 divide-y sm:divide-y-0 lg:divide-x divide-slate-800">
              {pipeline.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.step} className="p-6 bg-charcoal-900">
                    <div className="flex items-center justify-between mb-10">
                      <Icon className="w-6 h-6 text-electric-400" />
                      <span className="font-mono text-xs text-slate-400">{item.step}</span>
                    </div>
                    <h3 className="font-display text-2xl text-slate-50 mb-3">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-300">{item.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="studio" className="border-b border-slate-800 bg-charcoal-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-electric-400 mb-4">Inside the studio</p>
              <h2 className="font-display text-4xl text-slate-50 leading-tight">
                Premium tools should explain themselves.
              </h2>
            </div>
            <div className="lg:col-span-8 grid md:grid-cols-3 gap-px bg-slate-800 border border-slate-800">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article key={feature.title} className="bg-charcoal-950 p-6">
                    <Icon className="w-6 h-6 text-electric-400 mb-8" />
                    <h3 className="text-base font-semibold text-slate-50 mb-2">{feature.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-300">{feature.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="beta" className="border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-electric-400 mb-4">Zero-cost beta</p>
              <h2 className="font-display text-4xl sm:text-5xl text-slate-50 leading-tight">
                Start free. Keep creative control.
              </h2>
              <p className="mt-5 text-slate-300 leading-relaxed max-w-2xl">
                The beta is designed around free tiers and sensible limits: upload videos you own,
                generate a small set of captioned clips, review them, and download the result.
                Publishing automation and larger quotas come after the core studio earns its keep.
              </p>
            </div>
            <div className="lg:col-span-4 lg:col-start-9 border border-slate-800 bg-charcoal-900 p-6">
              <p className="font-display text-5xl text-slate-50">₹0</p>
              <p className="text-sm text-slate-400 mt-1 mb-6">to begin the beta</p>
              <Button className="w-full" size="lg" onClick={() => onNavigate(primaryPath)}>
                Enter the studio
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-xl text-slate-50">ClipForge</p>
            <p className="text-sm text-slate-400 mt-1">A cinematic creator studio for short-form video.</p>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-300">
            <button onClick={() => onNavigate('/dashboard')} className="hover:text-slate-50">Studio</button>
            <button onClick={() => onNavigate('/create')} className="hover:text-slate-50">Create</button>
            <button onClick={() => onNavigate('/brand')} className="hover:text-slate-50">Brand kit</button>
          </div>
          <p className="text-xs text-slate-400">© 2026 ClipForge AI</p>
        </div>
      </footer>
    </div>
  );
};
