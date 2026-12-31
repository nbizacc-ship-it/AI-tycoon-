import React, { useEffect, useState } from 'react';
import { AwardCeremony } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import awardsGalaArt from '../../assets/images/awards_gala_stage_1798363719893.jpg';

interface AwardsCeremonyModalProps {
  ceremony: AwardCeremony;
  companyName: string;
  onClaim: () => void;
}

export const AwardsCeremonyModal: React.FC<AwardsCeremonyModalProps> = ({
  ceremony,
  companyName,
  onClaim,
}) => {
  const [revealed, setRevealed] = useState<number>(1);

  useEffect(() => {
    soundManager.playSuccess();
    const timer = window.setInterval(() => {
      setRevealed((prev) => {
        if (prev >= ceremony.categories.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [ceremony.categories.length]);

  const allShown = revealed >= ceremony.categories.length;

  return (
    <div
      className="fixed inset-0 z-[118] bg-[#06060a]/98 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${ceremony.year} Global AI Awards`}
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full blur-3xl opacity-25"
          style={{
            background:
              'radial-gradient(circle, #f59e0b 0%, rgba(251,191,36,0.25) 40%, transparent 72%)',
          }}
        />
      </div>

      <div
        className="relative w-full max-w-3xl obsidian-shell rounded-2xl overflow-hidden my-auto border border-amber-300/20"
        style={{ animation: 'cardRevealUp 420ms cubic-bezier(0.16,1,0.3,1) both' }}
      >
        <div className="relative h-36 sm:h-44 overflow-hidden border-b border-amber-300/20">
          <img
            src={awardsGalaArt}
            alt="Global AI Awards gala stage"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090c12] via-[#090c12]/65 to-[#090c12]/25" />
          <div className="relative h-full p-5 sm:px-7 sm:py-5 flex items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300 mb-1 drop-shadow">
                <span>{ceremony.year} Annual Global AI Awards</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow">
                The AI Oscars
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 mt-0.5 drop-shadow">{ceremony.hostLine}</p>
            </div>
            {!allShown && (
              <button
                type="button"
                onClick={() => setRevealed(ceremony.categories.length)}
                className="text-xs font-mono text-slate-200 hover:text-white bg-black/50 hover:bg-black/70 border border-white/15 rounded-lg px-3 py-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                Skip →
              </button>
            )}
          </div>
        </div>
        <div className="p-5 sm:p-7">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ceremony.categories.map((cat, idx) => {
              const shown = idx < revealed;
              return (
                <div
                  key={cat.id}
                  className={`rounded-xl p-4 border transition-all duration-500 ${
                    !shown
                      ? 'opacity-25 bg-white/[0.01] border-white/[0.05]'
                      : cat.playerWon
                      ? 'bg-amber-500/[0.09] border-amber-300/45 shadow-[0_0_24px_-10px_rgba(245,158,11,0.45)]'
                      : 'bg-white/[0.02] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">{cat.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{cat.subtitle}</div>
                    </div>
                    {shown && cat.playerWon && (
                      <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
                        WINNER
                      </span>
                    )}
                  </div>

                  {shown ? (
                    <div className="mt-3 pt-2.5 border-t border-white/[0.07] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={
                            cat.playerWon
                              ? 'text-amber-200 font-semibold truncate'
                              : 'text-slate-300 truncate'
                          }
                        >
                          {cat.playerWon
                            ? `Winner: ${cat.playerEntry}`
                            : `Winner: ${cat.rivalEntry}`}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-white shrink-0">
                          {cat.playerWon ? cat.playerScore : cat.rivalScore}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span className="truncate">
                          {cat.playerWon
                            ? `${companyName} · ${cat.trophyLabel}`
                            : `${cat.rivalLab} (You: ${cat.playerScore})`}
                        </span>
                        {cat.playerWon && (
                          <span className="text-emerald-300 shrink-0">
                            +{cat.repBonus}% Rep · +{cat.hypeBonus}% Hype
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 h-9 flex items-center text-[11px] font-mono text-slate-600">
                      Opening envelope…
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span>
                {ceremony.totalWins > 0
                  ? `${ceremony.totalWins} Trophy${
                      ceremony.totalWins > 1 ? 'ies' : ''
                    } · +${ceremony.totalRepGain}% Reputation · +${ceremony.totalHypeGain}% Brand Hype`
                  : 'Keep pushing benchmarks to claim next year’s trophies!'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                soundManager.playClick();
                onClaim();
              }}
              className="min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#08090d] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>
                {ceremony.totalWins > 0 ? 'Accept Trophies & Return →' : 'Return to Studio →'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
