import React, { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Badge } from '@/components/common/Badge';
import { useProjects } from '@/context/ProjectContext';
import {
  Palette,
  Sparkles,
  BookOpen,
  Check,
  Plus,
  X,
} from 'lucide-react';

interface BrandKitPageProps {
  onNavigate: (path: string) => void;
}

export const BrandKitPage: React.FC<BrandKitPageProps> = () => {
  const { brandKit, updateBrandKit } = useProjects();
  const [newWord, setNewWord] = useState('');
  const [saveFeedback, setSaveFeedback] = useState(false);

  const customVocab = brandKit.customVocabulary || [];

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWord.trim();
    if (!trimmed) return;
    if (!customVocab.includes(trimmed)) {
      updateBrandKit({
        customVocabulary: [...customVocab, trimmed],
      });
    }
    setNewWord('');
  };

  const handleRemoveWord = (word: string) => {
    updateBrandKit({
      customVocabulary: customVocab.filter((w) => w !== word),
    });
  };

  const handleSave = () => {
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Creator Brand Kit & Memory
            </h1>
            <Badge variant="secondary">Persistent Memory</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Gemini remembers your visual identity, custom terminology, and subtitle presets across all videos.
          </p>
        </div>

        <Button
          variant="glow"
          size="md"
          leftIcon={saveFeedback ? <Check className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          onClick={handleSave}
        >
          {saveFeedback ? 'Changes Saved!' : 'Save Brand Settings'}
        </Button>
      </div>

      {/* Brand Identity & Visual Elements */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-6">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <Palette className="w-4 h-4 text-electric-400" /> Visual Identity
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Brand / Channel Name"
            value={brandKit.brandName || ''}
            onChange={(e) => updateBrandKit({ brandName: e.target.value })}
            placeholder="e.g. TechFrontiers Media"
          />

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-1.5">
              Primary Font Family
            </label>
            <select
              value={brandKit.fontFamily || brandKit.fontPreference || 'Montserrat'}
              onChange={(e) =>
                updateBrandKit({ fontFamily: e.target.value, fontPreference: e.target.value })
              }
              className="w-full rounded-xl bg-charcoal-850 border border-slate-800 text-xs p-3 text-white"
            >
              <option value="Montserrat">Montserrat (Bold & Modern)</option>
              <option value="Inter">Inter (Clean & Tech-Forward)</option>
              <option value="Bebas Neue">Bebas Neue (Punchy Headline)</option>
              <option value="Poppins">Poppins (Friendly & Rounded)</option>
            </select>
          </div>
        </div>

        {/* Color Palette */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-300">Primary Brand Accent</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={brandKit.primaryColor || '#3B82F6'}
                onChange={(e) => updateBrandKit({ primaryColor: e.target.value })}
                className="w-10 h-10 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
              <div>
                <p className="text-xs font-mono text-white font-bold">{brandKit.primaryColor}</p>
                <p className="text-[10px] text-slate-400">Used for viral score, buttons & captions</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-300">Secondary Accent</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={brandKit.secondaryColor || '#8B5CF6'}
                onChange={(e) => updateBrandKit({ secondaryColor: e.target.value })}
                className="w-10 h-10 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
              <div>
                <p className="text-xs font-mono text-white font-bold">{brandKit.secondaryColor}</p>
                <p className="text-[10px] text-slate-400">Used for glowing gradients & badges</p>
              </div>
            </div>
          </div>
        </div>

        {/* Watermark & Logo Configuration */}
        <div className="p-4 rounded-xl bg-charcoal-850 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Watermark Overlay Position</span>
            <span className="text-xs text-slate-400 font-mono">
              Opacity: {brandKit.watermarkOpacity || 80}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'top-left', label: 'Top Left' },
              { id: 'top-right', label: 'Top Right' },
              { id: 'bottom-left', label: 'Bottom Left' },
              { id: 'bottom-right', label: 'Bottom Right' },
            ].map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => updateBrandKit({ watermarkPosition: pos.id as any })}
                className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${
                  brandKit.watermarkPosition === pos.id
                    ? 'border-electric-500 bg-electric-500/20 text-white'
                    : 'border-slate-800 bg-charcoal-900 text-slate-400'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>

          <div>
            <input
              type="range"
              min="20"
              max="100"
              value={brandKit.watermarkOpacity || 80}
              onChange={(e) => updateBrandKit({ watermarkOpacity: parseInt(e.target.value) })}
              className="w-full accent-electric-500 cursor-pointer"
            />
          </div>
        </div>
      </Card>

      {/* Creator Vocabulary & Voice Tone */}
      <Card className="p-6 bg-charcoal-900 border-slate-800 space-y-6">
        <h2 className="text-base font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
          <BookOpen className="w-4 h-4 text-violet-400" /> Custom Jargon & AI Vocabulary Dictionary
        </h2>

        <p className="text-xs text-slate-400 leading-relaxed">
          Add specific brand names, acronyms, or technical keywords that normal speech-to-text models
          often misspell. Gemini prioritizes these spellings during highlight extraction.
        </p>

        <form onSubmit={handleAddWord} className="flex gap-2">
          <input
            type="text"
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            placeholder="Add keyword (e.g. Anthropic, FastAPI, Solopreneur)..."
            className="flex-1 rounded-xl bg-charcoal-850 border border-slate-800 text-xs px-4 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-electric-500"
          />
          <Button type="submit" variant="secondary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Add Keyword
          </Button>
        </form>

        <div className="flex flex-wrap gap-2 pt-1">
          {customVocab.map((word) => (
            <span
              key={word}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-charcoal-850 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              {word}
              <button
                type="button"
                onClick={() => handleRemoveWord(word)}
                className="text-slate-500 hover:text-red-400"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>

        {/* Brand Voice Tone */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
            Brand Voice & Caption Tone
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: 'authoritative', label: 'Authoritative' },
              { id: 'energetic', label: 'Energetic' },
              { id: 'conversational', label: 'Conversational' },
              { id: 'humorous', label: 'Humorous' },
              { id: 'minimalist', label: 'Minimalist' },
            ].map((tone) => (
              <button
                key={tone.id}
                type="button"
                onClick={() => updateBrandKit({ brandVoiceTone: tone.id as any })}
                className={`py-2 px-3 rounded-lg text-xs font-medium border text-center transition-colors ${
                  brandKit.brandVoiceTone === tone.id
                    ? 'border-violet-500 bg-violet-500/20 text-white font-bold'
                    : 'border-slate-800 bg-charcoal-850 text-slate-400'
                }`}
              >
                {tone.label}
              </button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};
