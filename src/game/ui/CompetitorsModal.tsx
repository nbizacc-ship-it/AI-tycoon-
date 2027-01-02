import React, { useState } from 'react';
import { GameState, CompetitorCompany, ArenaDuelResult, HackathonRecord } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { CompanyLogo } from './CompanyLogos';
import { ArenaDuelModal } from './ArenaDuelModal';
import { HackathonsPanel } from './HackathonsPanel';
import boardroomArt from '../../assets/images/dt_boardroom_negotiation_1798859025195.jpg';
import {
  calculateRivalEquityCost,
  createDefaultAntitrustState,
  createDefaultRivalHoldings,
} from '../simulation/devicesTycoon';
import {
  X,
  Globe2,
  Trophy,
  Swords,
  Building2,
  ShieldAlert,
  GitMerge,
  FileSignature,
} from 'lucide-react';

interface CompetitorsModalProps {
  gameState: GameState;
  onClose: () => void;
  onArenaDuelComplete?: (result: ArenaDuelResult) => void;
  onCompleteHackathon?: (record: HackathonRecord) => void;
  onStartShowdown?: () => void;
  onBuyRivalStake?: (rivalId: string, pct: number) => void;
  onSellRivalStake?: (rivalId: string, pct: number) => void;
  onResolveBuyoutMode?: (rivalId: string, mode: 'subsidiary' | 'merged') => void;
  onPayAntitrustFine?: () => void;
}

export const CompetitorsModal: React.FC<CompetitorsModalProps> = ({
  gameState,
  onClose,
  onArenaDuelComplete,
  onCompleteHackathon,
  onStartShowdown,
  onBuyRivalStake,
  onSellRivalStake,
  onResolveBuyoutMode,
  onPayAntitrustFine,
}) => {
  const [duelRival, setDuelRival] = useState<CompetitorCompany | null>(null);
  const [hubTab, setHubTab] = useState<'leaderboard' | 'hackathons'>('leaderboard');
  const canDuel = gameState.trainedModels.length > 0;
  const holdings =
    gameState.rivalHoldings && Object.keys(gameState.rivalHoldings).length > 0
      ? gameState.rivalHoldings
      : createDefaultRivalHoldings(gameState.competitors);
  const antitrust = gameState.antitrustState || createDefaultAntitrustState();
  const pendingBuyouts = gameState.competitors.filter(
    (c) => holdings[c.id]?.awaitingBuyoutChoice
  );
  const bestPlayerScore = gameState.trainedModels.reduce(
    (max, m) => Math.max(max, m.benchmarks.overallScore),
    0
  );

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-1.5 sm:p-3 modal-backdrop-fit">
      <div className="relative w-full max-w-5xl h-[95dvh] sm:h-[90vh] dt-shell rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 modal-shell-fit">
        {/* Executive Walnut Boardroom Banner Header */}
        <div className="relative px-4 py-3 sm:h-24 sm:px-6 border-b border-white/12 flex items-center justify-between gap-2 overflow-hidden shrink-0 modal-header-fit">
          <img
            src={boardroomArt}
            alt="Executive M&A boardroom at dusk"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#120b06]/90 via-[#140e0a]/68 to-[#071426]/65" />
          <div className="relative flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 border border-amber-200/60 flex items-center justify-center text-slate-950 shrink-0 shadow-lg shadow-orange-500/30">
              <Globe2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="dt-display text-xl sm:text-3xl font-bold uppercase tracking-wider text-white leading-none truncate drop-shadow">
                Rivals &amp; Boardroom M&amp;A
              </h2>
              <p className="landscape-hide-short text-[11px] sm:text-xs text-amber-100/85 truncate drop-shadow mt-0.5">
                Frontier leaderboard · staged equity buyouts · subsidiary integration &amp; Arena duels
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close Competitors"
            className="relative z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-black/45 hover:bg-black/70 border border-white/20 text-slate-100 hover:text-white transition-colors shrink-0 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Sub-hub tabs */}
        <div className="px-4 sm:px-6 py-2 border-b border-white/10 bg-[#0c101d]/90 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setHubTab('leaderboard');
              }}
              className={`min-h-[32px] px-3.5 rounded-lg text-xs font-bold uppercase tracking-wide border cursor-pointer transition-all ${
                hubTab === 'leaderboard' ? 'dt-tab-active' : 'dt-tab-idle'
              }`}
            >
              Leaderboard &amp; M&amp;A
            </button>
            {onCompleteHackathon && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setHubTab('hackathons');
                }}
                className={`min-h-[32px] px-3.5 rounded-lg text-xs font-bold uppercase tracking-wide border cursor-pointer transition-all ${
                  hubTab === 'hackathons' ? 'dt-tab-active' : 'dt-tab-idle'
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
              className={`min-h-[32px] px-3.5 rounded-lg text-xs font-bold uppercase tracking-wide border whitespace-nowrap ${
                canDuel
                  ? 'bg-cyan-500/25 border-cyan-300/60 text-cyan-100 hover:bg-cyan-500/35 cursor-pointer'
                  : 'bg-white/[0.04] border-white/[0.08] text-slate-500 cursor-not-allowed'
              }`}
            >
              Rival Showdown
            </button>
          )}
        </div>

        {/* Content */}
        <div className="modal-body-fit flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
          {hubTab === 'hackathons' && onCompleteHackathon ? (
            <HackathonsPanel gameState={gameState} onCompleteHackathon={onCompleteHackathon} />
          ) : (
            <>
              {/* Post-Buyout Integration — Warm Boardroom Backdrop + Paper Contract Sheet */}
              {pendingBuyouts.length > 0 && onResolveBuyoutMode && (
                <div className="space-y-3">
                  {pendingBuyouts.map((rival) => {
                    const h = holdings[rival.id];
                    return (
                      <div
                        key={`buyout_${rival.id}`}
                        className="relative rounded-2xl overflow-hidden border border-amber-300/50 p-3.5 sm:p-5"
                      >
                        <img
                          src={boardroomArt}
                          alt="Acquisition signing table"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-bottom"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/70" />
                        <div className="relative dt-contract-paper rounded-xl p-4 sm:p-5 max-w-2xl mx-auto border border-slate-300/80">
                          <div className="flex items-start justify-between gap-3 border-b border-slate-300 pb-2.5">
                            <div>
                              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-amber-700 font-bold">
                                <FileSignature className="w-3.5 h-3.5" />
                                <span>Definitive Acquisition Agreement · 100% Ownership</span>
                              </div>
                              <h4 className="dt-display text-2xl sm:text-3xl font-bold uppercase text-slate-900 leading-none mt-1">
                                {rival.name}
                              </h4>
                            </div>
                            <span className="font-mono text-[10px] px-2 py-1 rounded bg-slate-900 text-amber-300 font-bold shrink-0">
                              SIGN TO CLOSE
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 mt-2.5">
                            Choose whether to operate <strong>{rival.name}</strong> as an independent subsidiary returning monthly profits, or merge their lab to absorb <strong>{rival.latestModelName}</strong> ({rival.latestModelScore}/100) and raise company reputation.
                          </p>
                          <div className="flex items-center gap-2.5 mt-4 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playSuccess();
                                onResolveBuyoutMode(rival.id, 'subsidiary');
                              }}
                              className="flex-1 min-w-[180px] py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 shadow cursor-pointer"
                            >
                              <Building2 className="w-4 h-4" />
                              <span>Subsidiary (+${Math.round((h?.subsidiaryMonthlyProfit || 0) / 1000)}k/mo)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playSuccess();
                                onResolveBuyoutMode(rival.id, 'merged');
                              }}
                              className="flex-1 min-w-[180px] py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 shadow cursor-pointer"
                            >
                              <GitMerge className="w-4 h-4 text-sky-300" />
                              <span>Merge into Core Lab</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Antitrust Oversight Meter */}
              {antitrust.scrutinyScore >= 15 && (
                <div
                  className={`rounded-xl border p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    antitrust.breakupWarningActive
                      ? 'border-rose-400/60 bg-rose-950/40'
                      : 'border-amber-400/45 bg-amber-950/28'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="dt-display text-lg uppercase font-bold tracking-wide flex items-center gap-1.5 text-white">
                        <ShieldAlert className={`w-4 h-4 ${antitrust.breakupWarningActive ? 'text-rose-400' : 'text-amber-300'}`} />
                        <span>{antitrust.breakupWarningActive ? 'Antitrust Breakup Threat' : 'Regulatory Antitrust Scrutiny'}</span>
                      </span>
                      <span className="font-mono text-[11px] text-white/90 tabular-nums">
                        {antitrust.combinedMarketSharePct}% Share · {antitrust.scrutinyScore}/100 Risk
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/45 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          antitrust.breakupWarningActive
                            ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                            : antitrust.scrutinyScore >= 50
                            ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                            : 'bg-sky-400'
                        }`}
                        style={{ width: `${Math.min(100, antitrust.scrutinyScore)}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-mono text-white/75">
                      Compliance drag: ${antitrust.complianceMonthlyCost.toLocaleString()}/mo
                      {antitrust.breakupWarningActive && ` · ${antitrust.breakupMonthsLeft} mo before forced divestiture`}
                    </div>
                  </div>
                  {onPayAntitrustFine && antitrust.scrutinyScore >= 40 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onPayAntitrustFine();
                      }}
                      className="min-h-[34px] px-3.5 rounded-lg border border-amber-300/60 bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 text-xs font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer shrink-0"
                    >
                      Pay Settlement
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <h3 className="dt-display text-lg sm:text-xl font-bold text-amber-200/90 uppercase tracking-wider flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Frontier Benchmark Leaderboard &amp; Staged M&amp;A</span>
                </h3>
              </div>

              <div className="space-y-2.5">
                {leaderboard.map((item, idx) => (
                  <div
                    key={item.name}
                    className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      item.isPlayer
                        ? 'bg-gradient-to-r from-indigo-900/55 via-blue-900/40 to-cyan-900/30 border-cyan-400/60 ring-1 ring-cyan-400/30 shadow-lg shadow-cyan-500/10'
                        : 'bg-white/[0.045] hover:bg-white/[0.07] border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center dt-display font-bold text-base shrink-0 ${
                          idx === 0
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                            : idx === 1
                            ? 'bg-slate-200 text-slate-950'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        #{idx + 1}
                      </div>

                      {item.isPlayer ? (
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 border border-cyan-300/60 flex items-center justify-center dt-display font-bold text-white text-lg shadow-md shrink-0">
                          {item.name.substring(0, 2).toUpperCase()}
                        </div>
                      ) : (
                        <CompanyLogo company={item.logoKey} size={42} className="rounded-xl shadow-md shrink-0" />
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="dt-display text-xl font-bold uppercase tracking-wide text-white leading-none truncate">
                            {item.name}
                          </h4>
                          {item.isPlayer && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 uppercase font-bold">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-white/65 mt-0.5 truncate">
                          Lead: <span className="text-white/90">{item.founder}</span> · Latest:{' '}
                          <span className="text-cyan-300 font-mono font-medium">{item.latestModel}</span>
                        </div>
                        <p className="text-[11px] text-white/45 leading-tight mt-0.5 line-clamp-1">
                          {item.bio}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-4 sm:gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/10 text-left lg:text-right font-mono shrink-0">
                      <div>
                        <div className="text-[9px] text-white/45 uppercase">Rep</div>
                        <div className="text-sm font-bold text-white">{item.reputation}%</div>
                      </div>

                      <div className="text-right">
                        <div className="text-[9px] text-white/45 uppercase">Score</div>
                        <div className="dt-display text-2xl font-bold text-amber-300 leading-none">
                          {item.score > 0 ? `${item.score}` : '--'}
                          <span className="text-xs text-white/45 font-mono font-normal">/100</span>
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
                          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 whitespace-nowrap transition-all ${
                            canDuel
                              ? 'dt-tab-idle border cursor-pointer'
                              : 'bg-white/[0.03] border border-white/[0.06] text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Swords className="w-3.5 h-3.5 text-amber-300" />
                          <span>Duel</span>
                        </button>
                      )}
                    </div>

                    {/* Staged Equity / M&A Bar */}
                    {!item.isPlayer && 'competitorRef' in item && item.competitorRef && onBuyRivalStake && (() => {
                      const rival = item.competitorRef;
                      const h = holdings[rival.id];
                      if (!h) return null;
                      const pct = h.playerOwnershipPct;
                      const cost10 = calculateRivalEquityCost(h, 10);
                      const stepToControl = pct < 51 ? 51 - pct : 100 - pct;
                      const costMilestone = stepToControl > 0 ? calculateRivalEquityCost(h, stepToControl) : 0;
                      const fmtMoney = (v: number) =>
                        v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}M` : v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`;
                      const tierLabel =
                        h.postBuyoutMode === 'merged'
                          ? 'Merged Lab'
                          : h.postBuyoutMode === 'subsidiary'
                          ? 'Subsidiary'
                          : h.tier === 'acquired'
                          ? '100% Owned'
                          : h.tier === 'controlling'
                          ? 'Controlling'
                          : h.tier === 'minority'
                          ? 'Minority'
                          : h.tier === 'stake'
                          ? 'Stake'
                          : 'Independent';

                      return (
                        <div className="w-full lg:w-auto lg:min-w-[270px] pt-2.5 lg:pt-0 lg:pl-4 border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col gap-1.5 font-mono text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-white/80">
                              <strong className="text-cyan-300">{h.ticker}</strong> ${h.sharePrice.toFixed(2)}
                            </span>
                            <span className={pct >= 51 ? 'text-emerald-300 font-bold' : pct >= 25 ? 'text-sky-300' : 'text-white/55'}>
                              {pct}% · {tierLabel}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                pct >= 100
                                  ? 'bg-emerald-400'
                                  : pct >= 51
                                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                                  : 'bg-gradient-to-r from-sky-500 to-cyan-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {h.postBuyoutMode === 'none' && (
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              {pct < 100 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundManager.playClick();
                                    onBuyRivalStake(rival.id, Math.min(10, 100 - pct));
                                  }}
                                  className="px-2 py-1 rounded-md border border-sky-400/50 bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 text-[10px] font-bold cursor-pointer tabular-nums"
                                >
                                  +10% ({fmtMoney(cost10)})
                                </button>
                              )}
                              {stepToControl > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundManager.playClick();
                                    onBuyRivalStake(rival.id, stepToControl);
                                  }}
                                  className="px-2 py-1 rounded-md border border-amber-300/55 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-[10px] font-bold cursor-pointer tabular-nums"
                                >
                                  {pct < 51 ? '51% Tender' : '100% Buyout'} ({fmtMoney(costMilestone)})
                                </button>
                              )}
                              {pct > 0 && onSellRivalStake && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundManager.playClick();
                                    onSellRivalStake(rival.id, Math.min(10, pct));
                                  }}
                                  className="px-2 py-1 rounded-md border border-white/15 bg-white/8 hover:bg-white/16 text-white/80 text-[10px] cursor-pointer"
                                >
                                  -10%
                                </button>
                              )}
                            </div>
                          )}
                          {h.postBuyoutMode !== 'none' && (
                            <div className="text-[10px] text-emerald-300/95">
                              {h.postBuyoutMode === 'subsidiary'
                                ? `Contributing +$${h.subsidiaryMonthlyProfit.toLocaleString()}/mo`
                                : 'Model & talent integrated into your lab'}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>

              {/* Recent Arena Match History */}
              {gameState.arenaHistory && gameState.arenaHistory.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <h4 className="dt-display text-base font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5 text-amber-400" />
                    <span>Recent Arena Duels</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {gameState.arenaHistory.slice(0, 6).map((h) => (
                      <div
                        key={h.id}
                        className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-white font-semibold truncate">
                            {h.playerModelName} <span className="text-white/40">vs</span> {h.rivalModelName}
                          </div>
                          <div className="text-[11px] font-mono text-white/55">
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
