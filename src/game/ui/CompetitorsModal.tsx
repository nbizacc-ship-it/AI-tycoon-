import React, { useState } from 'react';
import { GameState, CompetitorCompany, ArenaDuelResult, HackathonRecord } from '../simulation/types';
import { ENVIRONMENT_ASSETS } from '../world/assets';
import { soundManager } from '../sound/audio';
import { CompanyLogo } from './CompanyLogos';
import { ArenaDuelModal } from './ArenaDuelModal';
import { HackathonsPanel } from './HackathonsPanel';
import arenaStageArt from '../../assets/images/arena_gauntlet_stage_1798358824319.jpg';
import {
  X,
  Globe2,
  Trophy,
  Swords,
} from 'lucide-react';

interface CompetitorsModalProps {
  gameState: GameState;
  onClose: () => void;
  onArenaDuelComplete?: (result: ArenaDuelResult) => void;
  onCompleteHackathon?: (record: HackathonRecord) => void;
  onStartShowdown?: () => void;
}

export const CompetitorsModal: React.FC<CompetitorsModalProps> = ({
  gameState,
  onClose,
  onArenaDuelComplete,
  onCompleteHackathon,
  onStartShowdown,
}) => {
  const [duelRival, setDuelRival] = useState<CompetitorCompany | null>(null);
  const [hubTab, setHubTab] = useState<'leaderboard' | 'hackathons'>('leaderboard');
  const canDuel = gameState.trainedModels.length > 0;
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
        id: c.id,
        name: c.name,
        founder: c.founder,
        score: c.latestModelScore,
        latestModel: c.latestModelName,
        reputation: c.reputation,
        isPlayer: false,
        logoIndex: c.logoIndex,
        logoKey: c.logoKey,
        bio: c.bio,
        competitorRef: c,
      })),
  ].sort((a, b) => b.score - a.score);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="relative w-full max-w-4xl h-[94dvh] sm:h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="relative px-4 py-3 sm:h-20 sm:px-6 border-b border-slate-800 flex items-center justify-between gap-2 overflow-hidden shrink-0">
          <img
            src={arenaStageArt}
            alt="Global AI Arena competition stage"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/95 via-[#060912]/80 to-[#060912]/60" />
          <div className="relative flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-sky-600/35 border border-sky-400/50 flex items-center justify-center text-sky-300 shrink-0 backdrop-blur-sm">
              <Globe2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight truncate drop-shadow">
                Global AI Rivals
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-200/90 truncate drop-shadow">
                Benchmark rankings and frontier research labs
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close Competitors"
            className="relative z-10 p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-hub tabs */}
        <div className="px-4 sm:px-6 py-2 border-b border-slate-800 bg-slate-950/85 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setHubTab('leaderboard');
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                hubTab === 'leaderboard'
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                  : 'border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              Leaderboard &amp; Arena
            </button>
            {onCompleteHackathon && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setHubTab('hackathons');
                }}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                  hubTab === 'hackathons'
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-100'
                    : 'border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Hackathons
              </button>
            )}
          </div>
          {onStartShowdown && (
            <button
              type="button"
              disabled={!canDuel}
              onClick={() => {
                soundManager.playClick();
                onStartShowdown();
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border whitespace-nowrap ${
                canDuel
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100 hover:bg-cyan-500/30 cursor-pointer'
                  : 'bg-white/[0.03] border-white/[0.06] text-slate-600 cursor-not-allowed'
              }`}
            >
              Rival Showdown
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4">
          {hubTab === 'hackathons' && onCompleteHackathon ? (
            <HackathonsPanel gameState={gameState} onCompleteHackathon={onCompleteHackathon} />
          ) : (
            <>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Frontier Benchmark Leaderboard</span>
          </h3>

          <div className="space-y-3">
            {leaderboard.map((item, idx) => (
              <div
                key={item.name}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.isPlayer
                    ? 'bg-indigo-950/60 border-indigo-500/70 ring-1 ring-indigo-400/40 shadow-lg'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs sm:text-sm shrink-0 ${
                      idx === 0
                        ? 'bg-amber-500 text-slate-950 shadow-md'
                        : idx === 1
                        ? 'bg-slate-300 text-slate-950'
                        : idx === 2
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </div>

                  {/* Company Logo Badge */}
                  {item.isPlayer ? (
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 border border-cyan-400/50 flex items-center justify-center font-bold text-white text-sm sm:text-base shadow-md shrink-0">
                      {item.name.substring(0, 2).toUpperCase()}
                    </div>
                  ) : (
                    <CompanyLogo company={item.logoKey} size={44} className="rounded-xl shadow-md shrink-0" />
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-white truncate">{item.name}</h4>
                      {item.isPlayer && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-600 text-white uppercase font-bold">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5 break-words">
                      Lead: <span className="text-slate-300">{item.founder}</span> · Latest:{' '}
                      <span className="text-indigo-300 font-mono font-medium">{item.latestModel}</span>
                    </div>
                    <p className="text-[11px] text-slate-400/90 leading-tight mt-1 line-clamp-2 sm:line-clamp-1">
                      {item.bio}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/80 text-left sm:text-right font-mono shrink-0">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Reputation</div>
                    <div className="text-sm font-bold text-slate-200">{item.reputation}%</div>
                  </div>

                  <div className="text-right">
                    <div className="text-[10px] text-slate-500 uppercase">Score</div>
                    <div className="text-lg sm:text-xl font-bold text-amber-300">
                      {item.score > 0 ? `${item.score}` : '--'}
                      <span className="text-xs text-slate-500 font-normal">/100</span>
                    </div>
                  </div>

                  {!item.isPlayer && 'competitorRef' in item && item.competitorRef && onArenaDuelComplete && (
                    <button
                      type="button"
                      disabled={!canDuel}
                      onClick={() => {
                        soundManager.playClick();
                        setDuelRival(item.competitorRef);
                      }}
                      title={canDuel ? `Challenge ${item.name} in the 5-Round Model Arena` : 'Train a model first to challenge rivals'}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        canDuel
                          ? 'bg-white/[0.08] hover:bg-indigo-500/25 border border-white/[0.14] text-white cursor-pointer'
                          : 'bg-white/[0.02] border border-white/[0.05] text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <Swords className="w-3.5 h-3.5 text-indigo-300" />
                      <span>Duel</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Recent Arena Match History */}
          {gameState.arenaHistory && gameState.arenaHistory.length > 0 && (
            <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-indigo-400" />
                <span>Recent Arena Duels</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {gameState.arenaHistory.slice(0, 6).map((h) => (
                  <div
                    key={h.id}
                    className="obsidian-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-slate-100 font-medium truncate">
                        {h.playerModelName} <span className="text-slate-500">vs</span> {h.rivalModelName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {h.rivalName} · {h.scoreLine}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold shrink-0 ${
                        h.overallWinner === 'player'
                          ? 'text-emerald-300'
                          : h.overallWinner === 'draw'
                          ? 'text-slate-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {h.eloDelta >= 0 ? `+${h.eloDelta}` : h.eloDelta} Elo
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {duelRival && onArenaDuelComplete && gameState.trainedModels.length > 0 && (() => {
        const bestModel = [...gameState.trainedModels].sort(
          (a, b) => b.benchmarks.overallScore - a.benchmarks.overallScore
        )[0];
        return (
          <ArenaDuelModal
            playerModel={bestModel}
            rival={duelRival}
            currentDate={gameState.currentDate}
            cash={gameState.cash}
            infiniteCash={gameState.infiniteCash}
            claimedMatchKeys={gameState.claimedArenaMatchKeys || []}
            onComplete={onArenaDuelComplete}
            onClose={() => setDuelRival(null)}
          />
        );
      })()}
    </div>
  );
};
