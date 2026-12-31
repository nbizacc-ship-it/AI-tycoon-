import React, { useEffect } from 'react';
import { BreakingHeadline } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { Newspaper, Sparkles, ArrowRight, Quote, TrendingUp } from 'lucide-react';
import keynoteScene from '../../assets/images/keynote_stage_scene_1798358824854.jpg';
import blackoutScene from '../../assets/images/blackout_datacenter_scene_1798358824178.jpg';
import industryScene from '../../assets/images/industry_events_scene_1798358826119.jpg';
import awardsGalaArt from '../../assets/images/awards_gala_stage_1798363719893.jpg';

interface BreakingNewsModalProps {
  headline: BreakingHeadline;
  onDismiss: () => void;
}

const TONE_STYLES: Record<
  BreakingHeadline['tone'],
  {
    banner: string;
    border: string;
    tag: string;
    badge: string;
    button: string;
    glow: string;
  }
> = {
  warning: {
    banner: 'bg-gradient-to-r from-rose-700 via-red-600 to-rose-700',
    border: 'border-rose-500/70',
    tag: 'bg-rose-950/90 text-rose-200 border-rose-500/50',
    badge: 'text-rose-300',
    button: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30',
    glow: 'from-[#2a0a12] via-[#090d16] to-[#060910]',
  },
  breakthrough: {
    banner: 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600',
    border: 'border-amber-400/70',
    tag: 'bg-amber-950/90 text-amber-200 border-amber-500/50',
    badge: 'text-amber-300',
    button: 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/30',
    glow: 'from-[#271608] via-[#090d16] to-[#060910]',
  },
  market: {
    banner: 'bg-gradient-to-r from-cyan-700 via-sky-600 to-indigo-700',
    border: 'border-cyan-400/70',
    tag: 'bg-cyan-950/90 text-cyan-200 border-cyan-500/50',
    badge: 'text-cyan-300',
    button: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/30',
    glow: 'from-[#081f2c] via-[#090d16] to-[#060910]',
  },
  triumph: {
    banner: 'bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700',
    border: 'border-emerald-400/70',
    tag: 'bg-emerald-950/90 text-emerald-200 border-emerald-500/50',
    badge: 'text-emerald-300',
    button: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/30',
    glow: 'from-[#07231b] via-[#090d16] to-[#060910]',
  },
};

export const BreakingNewsModal: React.FC<BreakingNewsModalProps> = ({
  headline,
  onDismiss,
}) => {
  const style = TONE_STYLES[headline.tone] || TONE_STYLES.market;

  useEffect(() => {
    soundManager.playSuccess();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        soundManager.playClick();
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onDismiss]);

  const formattedDate = `${String(headline.date.month).padStart(2, '0')}/${String(headline.date.day).padStart(2, '0')}/${headline.date.year}`;

  const bgArt =
    headline.tone === 'warning'
      ? blackoutScene
      : headline.tone === 'breakthrough'
      ? keynoteScene
      : headline.tone === 'triumph'
      ? awardsGalaArt
      : industryScene;

  return (
    <div
      className={`fixed inset-0 z-[120] flex flex-col justify-between bg-[#070b14] bg-gradient-to-b ${style.glow} text-slate-100 overflow-y-auto`}
      role="dialog"
      aria-modal="true"
      aria-label={`Breaking News: ${headline.headline}`}
    >
      {/* Subtle Full-Bleed Editorial Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <img
          src={bgArt}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-25 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060910]/85 via-[#070b14]/75 to-[#060910]/95" />
      </div>
      {/* Top Breaking Ticker Ribbon */}
      <div className={`relative z-10 ${style.banner} px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 border-b border-white/20 shadow-lg shrink-0`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2 py-0.5 rounded bg-black/35 border border-white/30 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white shrink-0">
            ● Breaking
          </span>
          <span className="text-[11px] sm:text-xs font-mono uppercase tracking-widest text-white/95 truncate font-bold">
            {headline.kicker}
          </span>
        </div>
        <div className="text-[11px] sm:text-xs font-mono text-white/90 shrink-0 tabular-nums">
          {formattedDate}
        </div>
      </div>

      {/* Main Full-Screen Front Page Edition */}
      <div className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-10 py-6 sm:py-10 flex flex-col justify-center">
        {/* Masthead */}
        <div className="border-y-2 border-slate-700/90 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
          <div className="flex items-center gap-2.5">
            <Newspaper className={`w-5 h-5 sm:w-6 sm:h-6 ${style.badge}`} />
            <span className="font-serif text-lg sm:text-2xl font-black tracking-tight uppercase text-white">
              {headline.source}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-wider text-slate-400">
            <Sparkles className={`w-3.5 h-3.5 ${style.badge}`} />
            <span>Global Special Edition</span>
          </div>
        </div>

        {/* Giant Editorial Headline */}
        <div className="space-y-4 sm:space-y-5">
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.05]">
            {headline.headline}
          </h1>

          <p className="text-base sm:text-xl text-slate-300 font-medium leading-snug max-w-3xl">
            {headline.subheadline}
          </p>
        </div>

        {/* Article Body + Analyst Quote */}
        <div className="mt-7 sm:mt-10 pt-6 sm:pt-8 border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="md:col-span-2 space-y-4">
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-serif">
              {headline.body}
            </p>

            {/* Market Impact Pills */}
            {headline.impacts && headline.impacts.length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Market &amp; Industry Impact</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {headline.impacts.map((imp, i) => (
                    <span
                      key={i}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-1.5 ${
                        imp.positive
                          ? style.tag
                          : 'bg-rose-950/90 text-rose-200 border-rose-500/50'
                      }`}
                    >
                      <span className="opacity-80">{imp.label}:</span>
                      <span>{imp.value}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`p-5 rounded-2xl bg-slate-900/90 border ${style.border} flex flex-col justify-between gap-4`}>
            <Quote className={`w-6 h-6 ${style.badge} opacity-80`} />
            <blockquote className="text-sm sm:text-[15px] italic text-slate-100 leading-relaxed font-serif">
              "{headline.analystQuote}"
            </blockquote>
            <div className="pt-3 border-t border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              — {headline.analystName}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Press Bar & Continue CTA */}
      <div className="px-5 sm:px-10 py-4 sm:py-5 bg-slate-950/95 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 pb-safe">
        <div className="text-[11px] font-mono text-slate-400 text-center sm:text-left">
          Simulation paused · Press Enter or click Continue to return to HQ
        </div>
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            onDismiss();
          }}
          className={`w-full sm:w-auto px-7 py-3 rounded-xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl transition-transform active:scale-95 cursor-pointer ${style.button}`}
        >
          <span>Continue Simulation</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
