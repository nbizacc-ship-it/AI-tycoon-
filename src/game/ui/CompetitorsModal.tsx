import React from 'react';
import { GameState } from '../simulation/types';
import { ENVIRONMENT_ASSETS } from '../world/assets';
import { soundManager } from '../sound/audio';
import { CompanyLogo } from './CompanyLogos';
import {
  X,
  Globe2,
  Trophy,
  Award,
  Sparkles,
} from 'lucide-react';

interface CompetitorsModalProps {
  gameState: GameState;
  onClose: () => void;
}

export const CompetitorsModal: React.FC<CompetitorsModalProps> = ({
  gameState,
  onClose,
}) => {
  const bestPlayerScore = gameState.trainedModels.reduce(
    (max, m) => Math.max(max, m.benchmarks.overallScore),
    0
  );

  const getLogoStyle = (index: number) => {
    // 0: top-left (Aeterna), 1: top-right (Lumina), 2: bottom-left (Terra), 3: bottom-right (Synthex)
    const positions = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
    return {
      backgroundImage: `url(${ENVIRONMENT_ASSETS.techLogosSheet})`,
      backgroundSize: '200% 200%',
      backgroundPosition: positions[index % 4],
    };
  };

  const leaderboard = [
    {
      name: gameState.companyName,
      founder: gameState.founderName,
      score: bestPlayerScore,
      latestModel: gameState.trainedModels[gameState.trainedModels.length - 1]?.name || 'None',
      reputation: gameState.reputation,
      isPlayer: true,
      logoIndex: 0,
      logoKey: 'openai' as const,
      bio: 'Player-founded frontier artificial intelligence venture.',
    },
    ...gameState.competitors
      .filter((c) => gameState.currentDate.year >= c.foundedYear)
      .map((c) => ({
        name: c.name,
        founder: c.founder,
        score: c.latestModelScore,
        latestModel: c.latestModelName,
        reputation: c.reputation,
        isPlayer: false,
        logoIndex: c.logoIndex,
        logoKey: c.logoKey,
        bio: c.bio,
      })),
  ].sort((a, b) => b.score - a.score);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="relative w-full max-w-4xl h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="h-16 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600/30 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 tracking-tight">
                Global AI Industry & Frontier Rivals
              </h2>
              <p className="text-xs text-slate-400">
                Track frontier research competitors, benchmark rankings, and corporate logos
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Frontier Benchmark Leaderboard</span>
          </h3>

          <div className="space-y-3">
            {leaderboard.map((item, idx) => (
              <div
                key={item.name}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
                  item.isPlayer
                    ? 'bg-indigo-950/60 border-indigo-500/70 ring-1 ring-indigo-400/40 shadow-lg'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-sm shrink-0 ${
                      idx === 0
                        ? 'bg-amber-500 text-slate-950 shadow-md'
                        : idx === 1
                        ? 'bg-slate-300 text-slate-950'
                        : idx === 2
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-850 text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </div>

                  {/* Company Logo Badge */}
                  {item.isPlayer ? (
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 border border-cyan-400/50 flex items-center justify-center font-bold text-white text-base shadow-md shrink-0">
                      {item.name.substring(0, 2).toUpperCase()}
                    </div>
                  ) : (
                    <CompanyLogo company={item.logoKey} size={48} className="rounded-xl shadow-md shrink-0" />
                  )}

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white">{item.name}</h4>
                      {item.isPlayer && (
                        <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-indigo-600 text-white uppercase font-bold">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Leadership: <span className="text-slate-300">{item.founder}</span> · Latest:{' '}
                      <span className="text-indigo-300 font-mono font-medium">{item.latestModel}</span>
                    </div>
                    <p className="text-[11px] text-slate-400/90 leading-tight mt-1 line-clamp-1">
                      {item.bio}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-right font-mono shrink-0">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Reputation</div>
                    <div className="text-sm font-bold text-slate-200">{item.reputation}%</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Score</div>
                    <div className="text-xl font-bold text-amber-300">
                      {item.score > 0 ? `${item.score}` : '--'}
                      <span className="text-xs text-slate-500 font-normal">/100</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
