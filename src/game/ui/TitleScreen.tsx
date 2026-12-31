import React, { useState } from 'react';
import { GameMode, SandboxConfig, EconomicDifficulty, OfficeTier } from '../simulation/types';
import { SaveSummary } from '../simulation/storage';
import { ENVIRONMENT_ASSETS } from '../world/assets';
import { soundManager } from '../sound/audio';
import { PWAInstallButton } from './PWAControls';
import {
  Play,
  Sparkles,
  Sliders,
  History,
  Volume2,
  VolumeX,
  Download,
} from 'lucide-react';

interface TitleScreenProps {
  onStartGame: (
    mode: GameMode,
    companyName: string,
    founderName: string,
    sandboxConfig?: SandboxConfig
  ) => void;
  onContinueSaved?: () => void;
  hasSavedGame: boolean;
  saveSummary?: SaveSummary | null;
  audioEnabled: boolean;
  onToggleAudio: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartGame,
  onContinueSaved,
  hasSavedGame,
  saveSummary,
  audioEnabled,
  onToggleAudio,
}) => {
  const [mode, setMode] = useState<GameMode>('historical');
  const [companyName, setCompanyName] = useState<string>('Apex AI');
  const [founderName, setFounderName] = useState<string>('Solo Founder');
  const [startingYear, setStartingYear] = useState<number>(2019);
  const [startingCash, setStartingCash] = useState<number>(500000);
  const [startingTier, setStartingTier] = useState<OfficeTier>(2);
  const [difficulty, setDifficulty] = useState<EconomicDifficulty>('standard');
  const [infiniteCash, setInfiniteCash] = useState<boolean>(false);
  const [starterScale, setStarterScale] = useState<SandboxConfig['starterScale']>('seed');

  const applyScalePreset = (preset: NonNullable<SandboxConfig['starterScale']>) => {
    soundManager.playClick();
    setStarterScale(preset);
    if (preset === 'bedroom_infinite') {
      setStartingYear(2025);
      setStartingCash(999999999999);
      setStartingTier(1);
      setDifficulty('relaxed');
      setInfiniteCash(true);
    } else if (preset === 'seed') {
      setStartingYear(2019);
      setStartingCash(500000);
      setStartingTier(2);
      setDifficulty('standard');
      setInfiniteCash(false);
    } else if (preset === 'bedroom') {
      setStartingYear(2024);
      setStartingCash(25000000);
      setStartingTier(3);
      setDifficulty('standard');
      setInfiniteCash(false);
    } else if (preset === 'frontier_billionaire') {
      setStartingYear(2026);
      setStartingCash(5000000000);
      setStartingTier(5);
      setDifficulty('relaxed');
      setInfiniteCash(false);
    }
  };

  const handleStart = () => {
    soundManager.playSuccess();
    onStartGame(
      mode,
      companyName.trim() || 'Apex AI',
      founderName.trim() || 'Solo Founder',
      mode === 'sandbox'
        ? {
            startingYear,
            startingCash: infiniteCash ? 999999999999 : startingCash,
            startingTier,
            difficulty,
            infiniteCash,
            starterScale,
          }
        : undefined
    );
  };

  return (
    <div className="title-screen-fit relative w-full h-full overflow-hidden bg-slate-950 flex items-center justify-center select-none text-slate-100 p-2 sm:p-3 pt-safe pb-safe">
      {/* 3D Key Art Backdrop */}
      <img
        src={ENVIRONMENT_ASSETS.titleHero}
        alt="AI Tycoon Campus"
        className="absolute inset-0 w-full h-full object-cover opacity-50 scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/40" />

      {/* Main Content Modal Card */}
      <div className="title-card-fit relative z-10 w-full max-w-xl max-h-[95dvh] overflow-y-auto p-3.5 sm:p-5 rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl space-y-2.5 sm:space-y-3.5">
        {/* Title Emblem & Subtitle */}
        <div className="text-center space-y-0.5">
          <div className="landscape-hide-short inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-[10px] sm:text-[11px] font-mono font-semibold">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>2.5D Isometric Company Simulation</span>
          </div>

          <h1 className="title-heading-fit text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            AI TYCOON
          </h1>

          <p className={`text-[11px] sm:text-xs text-slate-300 font-medium ${mode === 'sandbox' ? 'landscape-hide-short' : ''}`}>
            Build the intelligence industry from garage GPU rig to frontier supercluster.
          </p>
        </div>

        {/* Campaign Selection */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setMode('historical');
            }}
            className={`title-mode-card p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer ${
              mode === 'historical'
                ? 'bg-cyan-950/80 border-cyan-400 ring-2 ring-cyan-500/30'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-white">
              <History className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">Historical Campaign</span>
            </div>
            <p className={`text-[10px] sm:text-[11px] text-slate-300 leading-snug line-clamp-2 mt-0.5 ${mode === 'sandbox' ? 'landscape-hide-short' : ''}`}>
              Jan 1, 2019 solo founder in a rented room. Grow from freelance gigs to AI frontier.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setMode('sandbox');
            }}
            className={`title-mode-card p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer ${
              mode === 'sandbox'
                ? 'bg-purple-950/80 border-purple-400 ring-2 ring-purple-500/30'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-white">
              <Sliders className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span className="truncate">Sandbox Mode</span>
            </div>
            <p className={`text-[10px] sm:text-[11px] text-slate-300 leading-snug line-clamp-2 mt-0.5 ${mode === 'sandbox' ? 'landscape-hide-short' : ''}`}>
              Customize starting year, treasury capital, HQ tier, and economy rules.
            </p>
          </button>
        </div>

        {/* Sandbox Customizer Panel */}
        {mode === 'sandbox' && (
          <div className="p-2 sm:p-2.5 rounded-xl bg-purple-950/35 border border-purple-500/40 space-y-1.5 text-xs">
            {/* Quick Founder Scale Presets */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[10px] font-mono uppercase text-purple-300 font-bold truncate">
                  Scale Presets
                </label>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setInfiniteCash((v) => !v);
                  }}
                  className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border transition-all cursor-pointer shrink-0 ${
                    infiniteCash
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {infiniteCash ? '✓ $∞ ON' : '$∞ OFF'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyScalePreset('bedroom_infinite')}
                  className={`px-1.5 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                    starterScale === 'bedroom_infinite'
                      ? 'bg-cyan-950/80 border-cyan-400 text-white'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <div className="font-bold text-[10px] leading-tight truncate">Bedroom ($∞)</div>
                  <div className="text-[9px] text-cyan-300 font-mono truncate">T1 · Test</div>
                </button>
                <button
                  type="button"
                  onClick={() => applyScalePreset('seed')}
                  className={`px-1.5 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                    starterScale === 'seed'
                      ? 'bg-purple-950/80 border-purple-400 text-white'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <div className="font-bold text-[10px] leading-tight truncate">Seed ($500k)</div>
                  <div className="text-[9px] text-emerald-300 font-mono truncate">T2 · 2019</div>
                </button>
                <button
                  type="button"
                  onClick={() => applyScalePreset('bedroom')}
                  className={`px-1.5 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                    starterScale === 'bedroom'
                      ? 'bg-purple-950/80 border-purple-400 text-white'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <div className="font-bold text-[10px] leading-tight truncate">Ser. B ($25M)</div>
                  <div className="text-[9px] text-amber-300 font-mono truncate">T3 · 2024</div>
                </button>
                <button
                  type="button"
                  onClick={() => applyScalePreset('frontier_billionaire')}
                  className={`px-1.5 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                    starterScale === 'frontier_billionaire'
                      ? 'bg-amber-950/80 border-amber-400 text-white'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <div className="font-bold text-[10px] leading-tight truncate">Frontier ($5B)</div>
                  <div className="text-[9px] text-amber-300 font-mono truncate">T5 · B200</div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <div>
                <label className="block text-[9px] font-mono uppercase text-purple-300 mb-0.5">Year</label>
                <select
                  value={startingYear}
                  onChange={(e) => setStartingYear(+e.target.value)}
                  className="w-full px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] font-mono text-white"
                >
                  <option value={2019}>2019 Dawn</option>
                  <option value={2021}>2021 Scale</option>
                  <option value={2023}>2023 MoE</option>
                  <option value={2025}>2025 Reasoning</option>
                  <option value={2026}>2026 Frontier</option>
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-mono uppercase text-purple-300 mb-0.5">Capital</label>
                <select
                  value={infiniteCash ? -1 : startingCash}
                  onChange={(e) => {
                    const v = +e.target.value;
                    if (v === -1) {
                      setInfiniteCash(true);
                      setStartingCash(999999999999);
                    } else {
                      setInfiniteCash(false);
                      setStartingCash(v);
                    }
                  }}
                  className="w-full px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] font-mono text-emerald-300"
                >
                  <option value={-1}>Unlimited ($∞)</option>
                  <option value={150000}>$150k Seed</option>
                  <option value={500000}>$500k Angel</option>
                  <option value={2500000}>$2.5M Ser.A</option>
                  <option value={25000000}>$25M Ser.B</option>
                  <option value={2000000000}>$2B Billionaire</option>
                  <option value={10000000000}>$10B Sovereign</option>
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-mono uppercase text-purple-300 mb-0.5">HQ</label>
                <select
                  value={startingTier}
                  onChange={(e) => setStartingTier(+e.target.value as OfficeTier)}
                  className="w-full px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] font-mono text-white"
                >
                  <option value={1}>T1 Bedroom</option>
                  <option value={2}>T2 Loft</option>
                  <option value={3}>T3 Lab</option>
                  <option value={4}>T4 HQ</option>
                  <option value={5}>T5 Campus</option>
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-mono uppercase text-purple-300 mb-0.5">Economy</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as EconomicDifficulty)}
                  className="w-full px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] font-mono text-white"
                >
                  <option value="relaxed">Relaxed</option>
                  <option value="standard">Standard</option>
                  <option value="hardcore">Strict Cash</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Inputs */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="block text-slate-400 mb-0.5 text-[10px] font-medium">Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="title-input-fit w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-0.5 text-[10px] font-medium">Founder Name</label>
            <input
              type="text"
              value={founderName}
              onChange={(e) => setFounderName(e.target.value)}
              className="title-input-fit w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-1.5">
          <button
            type="button"
            data-start="true"
            onClick={handleStart}
            className="title-cta-fit w-full py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all tracking-wider uppercase ring-1 ring-white/20"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Launch Simulation</span>
          </button>

          {hasSavedGame && onContinueSaved && (
            <button
              type="button"
              onClick={() => {
                soundManager.playSuccess();
                onContinueSaved();
              }}
              className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer border border-slate-700 transition-colors truncate"
            >
              {saveSummary
                ? `Continue — ${saveSummary.companyName} · ${saveSummary.dateLabel} · ${saveSummary.cashLabel}`
                : 'Continue Saved Game'}
            </button>
          )}

          <div className="landscape-hide-short">
            <PWAInstallButton variant="card" />
          </div>
        </div>

        {/* Bottom Bar: Sound, Offline Zip & Control Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-[10px] sm:text-[11px] text-slate-400">
          <span className="hidden sm:inline">2.5D Isometric AI Lab · Offline Ready</span>
          <span className="sm:hidden">Offline Ready · Touch</span>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/ai-tycoon-netlify.zip"
              download="ai-tycoon-netlify.zip"
              className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
            >
              <Download className="w-3 h-3" />
              <span>Offline ZIP</span>
            </a>
            <button
              type="button"
              onClick={onToggleAudio}
              className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              {audioEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3 text-slate-500" />}
              <span>{audioEnabled ? 'Audio On' : 'Muted'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

