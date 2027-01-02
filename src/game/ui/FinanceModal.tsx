import React, { useState } from 'react';
import { GameState, VcTermSheet } from '../simulation/types';
import { calculateCompanyValuation, calculateMonthlyFinances, generateVcTermSheets } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import vcBoardroomArt from '../../assets/images/vc_boardroom_scene_1798363720647.jpg';
import {
  X,
  LineChart,
  TrendingUp,
  TrendingDown,
  Award,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface FinanceModalProps {
  gameState: GameState;
  onClose: () => void;
  onUpdateMarketingSpend: (spend: number) => void;
  onFundraise: (amount: number, equityPct: number, roundId: string, perk?: { type: VcTermSheet['perkType']; value: number; investorName: string }) => void;
}

export const FinanceModal: React.FC<FinanceModalProps> = ({
  gameState,
  onClose,
  onUpdateMarketingSpend,
  onFundraise,
}) => {
  const fin = calculateMonthlyFinances(gameState);
  const valuation = calculateCompanyValuation(gameState);
  const equityPct = gameState.founderEquityPercent ?? 100;
  const closedRounds = gameState.completedFundingRounds || [];
  const [marketingSlider, setMarketingSlider] = useState<number>(gameState.marketingMonthlySpend);
  const [selectedRound, setSelectedRound] = useState<'seed' | 'series_a' | 'series_b' | 'series_c'>(() => {
    if (!closedRounds.includes('seed')) return 'seed';
    if (!closedRounds.includes('series_a')) return 'series_a';
    if (!closedRounds.includes('series_b')) return 'series_b';
    return 'series_c';
  });

  const roundEligibility: Record<'seed' | 'series_a' | 'series_b' | 'series_c', { label: string; req: string; unlocked: boolean; closed: boolean }> = {
    seed: {
      label: 'Seed',
      req: 'Train 1 model & ≥15 rep',
      unlocked: gameState.reputation >= 15 && gameState.milestones.firstModelTrained,
      closed: closedRounds.includes('seed'),
    },
    series_a: {
      label: 'Series A',
      req: 'Launch 1 product & ≥35 rep',
      unlocked: gameState.reputation >= 35 && gameState.milestones.firstProductLaunched,
      closed: closedRounds.includes('series_a'),
    },
    series_b: {
      label: 'Series B',
      req: '$25k+/mo rev & ≥55 rep',
      unlocked: gameState.reputation >= 55 && gameState.products.length >= 1 && fin.totalRevenue >= 25000,
      closed: closedRounds.includes('series_b'),
    },
    series_c: {
      label: 'Series C',
      req: '$250k+/mo rev & ≥72 rep',
      unlocked: gameState.reputation >= 72 && fin.totalRevenue >= 250000,
      closed: closedRounds.includes('series_c'),
    },
  };

  const activeRoundMeta = roundEligibility[selectedRound];
  const termSheets = generateVcTermSheets(gameState, selectedRound);
  const pitchConfidence = Math.min(
    99,
    Math.max(
      28,
      Math.round(
        gameState.reputation * 0.55 +
          Math.min(30, gameState.trainedModels.length * 10) +
          Math.min(18, gameState.products.length * 9)
      )
    )
  );

  const formatShort = (v: number) => {
    if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
    if (v >= 1e3) return `$${Math.round(v / 1e3)}k`;
    return `$${Math.round(v)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 modal-backdrop-fit">
      <div className="relative w-full max-w-5xl h-[92dvh] sm:h-[85vh] dt-shell rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 modal-shell-fit">
        {/* Header */}
        <div className="relative h-20 sm:h-24 px-4 sm:px-6 border-b border-slate-800 flex items-center justify-between overflow-hidden shrink-0 modal-header-fit">
          <img
            src={vcBoardroomArt}
            alt="Executive VC boardroom overlooking San Francisco at twilight"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/95 via-[#060912]/80 to-[#060912]/60" />
          <div className="relative flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-600/35 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0 backdrop-blur-sm">
              <LineChart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-100 tracking-tight drop-shadow">Financial Treasury & P&L</h2>
              <p className="text-xs text-slate-200/90 drop-shadow">
                Monitor income statements, burn rate, cash runway, and venture fundraising rounds
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close Finance"
            className="relative z-10 p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* Top Scorecard */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">Cash Treasury</div>
              <div className={`text-base sm:text-lg font-mono font-bold tabular-nums truncate ${!gameState.infiniteCash && gameState.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {gameState.infiniteCash ? '$∞' : formatShort(gameState.cash)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">Valuation</div>
              <div className="text-base sm:text-lg font-mono font-bold text-indigo-300 tabular-nums">
                {formatShort(valuation)}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">Founder Equity</div>
              <div className="text-base sm:text-lg font-mono font-bold text-purple-300 tabular-nums">
                {equityPct}%
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">Monthly Revenue</div>
              <div className="text-base sm:text-lg font-mono font-bold text-cyan-400 tabular-nums">
                {formatShort(fin.totalRevenue)}/m
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">Monthly Burn</div>
              <div className="text-base sm:text-lg font-mono font-bold text-rose-400 tabular-nums">
                {formatShort(fin.totalExpenses)}/m
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1">Runway</div>
              <div className="text-base sm:text-lg font-mono font-bold text-amber-300 tabular-nums">
                {gameState.infiniteCash || fin.runwayMonths > 120 ? 'Infinite' : `${fin.runwayMonths} mo`}
              </div>
            </div>
          </div>

          {/* Income & Expense Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Revenue Sources */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                <span>Monthly Inflows</span>
              </h3>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between py-1.5 border-b border-slate-900">
                  <span className="text-slate-400">Consumer Subscriptions:</span>
                  <span className="text-white font-bold">${fin.breakdown.subscriptions.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-900">
                  <span className="text-slate-400">Developer API Usage:</span>
                  <span className="text-white font-bold">${fin.breakdown.api.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-900">
                  <span className="text-slate-400">Enterprise B2B Licensing:</span>
                  <span className="text-amber-300 font-bold">${(fin.breakdown.enterprise || 0).toLocaleString()}</span>
                </div>
                {(fin.breakdown.hardwareSales || 0) > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-slate-900">
                    <span className="text-slate-400">Hardware Device Sales:</span>
                    <span className="text-sky-300 font-bold">${(fin.breakdown.hardwareSales || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.subsidiaryProfit || 0) > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-slate-900">
                    <span className="text-slate-400">Subsidiary Profit Share:</span>
                    <span className="text-cyan-300 font-bold">${(fin.breakdown.subsidiaryProfit || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.stockDividendsIn || 0) > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-slate-900">
                    <span className="text-slate-400">Rival Stock Dividends:</span>
                    <span className="text-emerald-300 font-bold">${(fin.breakdown.stockDividendsIn || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 font-bold text-emerald-400 border-t border-slate-800">
                  <span>Total Revenue:</span>
                  <span>${fin.totalRevenue.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Expenses */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4" />
                <span>Monthly Outflows</span>
              </h3>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-slate-900">
                  <span className="text-slate-400">Team Salaries ({gameState.employees.length} staff):</span>
                  <span className="text-slate-200">${fin.breakdown.salaries.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900">
                  <span className="text-slate-400">Cloud GPU Rental:</span>
                  <span className="text-slate-200">${fin.breakdown.hardwareRent.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900">
                  <span className="text-slate-400">Electricity & Power:</span>
                  <span className="text-slate-200">${fin.breakdown.electricity.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900">
                  <span className="text-slate-400">Office Lease:</span>
                  <span className="text-slate-200">${fin.breakdown.officeRent.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900">
                  <span className="text-slate-400">Product Inference & Serving Ops:</span>
                  <span className="text-rose-400 font-semibold">${(fin.breakdown.productOperations || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900">
                  <span className="text-slate-400">
                    Growth Marketing ({gameState.marketingCampaigns.length} active{' '}
                    {gameState.marketingCampaigns.length === 1 ? 'campaign' : 'campaigns'}):
                  </span>
                  <span className="text-slate-200">
                    ${fin.breakdown.marketing.toLocaleString()}
                    {fin.breakdown.campaignMarketing > 0 && (
                      <span className="text-[10px] text-pink-400 ml-1">
                        (${fin.breakdown.campaignMarketing.toLocaleString()} campaigns)
                      </span>
                    )}
                  </span>
                </div>
                {(fin.breakdown.retailLeases || 0) > 0 && (
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-400">Retail Store Leases:</span>
                    <span className="text-slate-200">${(fin.breakdown.retailLeases || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.manufacturingCost || 0) > 0 && (
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-400">Device Manufacturing BOM:</span>
                    <span className="text-slate-200">${(fin.breakdown.manufacturingCost || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.warehouseHoldingFee || 0) > 0 && (
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-400">Warehouse Holding Fees:</span>
                    <span className="text-amber-300 font-semibold">${(fin.breakdown.warehouseHoldingFee || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.shareholderDividendsOut || 0) > 0 && (
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-400">Shareholder Dividends:</span>
                    <span className="text-rose-300">${(fin.breakdown.shareholderDividendsOut || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.shortBorrowFees || 0) > 0 && (
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-400">Short Borrow Fees:</span>
                    <span className="text-rose-300">${(fin.breakdown.shortBorrowFees || 0).toLocaleString()}</span>
                  </div>
                )}
                {(fin.breakdown.antitrustCompliance || 0) > 0 && (
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-400">Antitrust Compliance:</span>
                    <span className="text-amber-300 font-semibold">${(fin.breakdown.antitrustCompliance || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 font-bold text-rose-400 border-t border-slate-800">
                  <span>Total Burn:</span>
                  <span>${fin.totalExpenses.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Marketing Spend Controller */}
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Marketing & Brand Awareness Budget
                </h3>
                <p className="text-xs text-slate-400">
                  Current Brand Awareness: <span className="text-amber-400 font-bold">{gameState.brandAwareness}%</span>
                </p>
              </div>
              <span className="text-base font-mono font-bold text-cyan-400">
                ${marketingSlider.toLocaleString()}/mo
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="25000"
              step="500"
              value={marketingSlider}
              onChange={(e) => {
                const val = +e.target.value;
                setMarketingSlider(val);
                onUpdateMarketingSpend(val);
              }}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          {/* VC Pitch & Investor Term-Sheet Boardroom */}
          <div className="obsidian-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>VC Pitch &amp; Term-Sheet Boardroom</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Compare competing investor term sheets balancing capital, dilution, and strategic perks.
                </p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(['seed', 'series_a', 'series_b', 'series_c'] as const).map((rid) => {
                  const meta = roundEligibility[rid];
                  const active = selectedRound === rid;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setSelectedRound(rid);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                        active
                          ? 'bg-white text-[#08090d] border-white'
                          : meta.closed
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-white'
                      }`}
                    >
                      {meta.label} {meta.closed ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pitch Confidence Meter */}
            <div className="obsidian-well rounded-xl px-4 py-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Investor Pitch Confidence
                </span>
                <span className="font-mono font-bold text-indigo-300 tabular-nums">{pitchConfidence}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${pitchConfidence}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                <span>Requirement ({activeRoundMeta.label}): {activeRoundMeta.req}</span>
                <span className={activeRoundMeta.closed ? 'text-emerald-300' : activeRoundMeta.unlocked ? 'text-emerald-300' : 'text-amber-300'}>
                  {activeRoundMeta.closed ? 'Round Closed' : activeRoundMeta.unlocked ? 'Term Sheets Ready' : 'Locked'}
                </span>
              </div>
            </div>

            {/* 3 Selectable Term Sheets */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {termSheets.map((sheet) => {
                const canSign = !activeRoundMeta.closed && activeRoundMeta.unlocked;
                const accentText =
                  sheet.accent === 'emerald'
                    ? 'text-emerald-300'
                    : sheet.accent === 'amber'
                    ? 'text-amber-300'
                    : 'text-cyan-300';
                const accentBorder =
                  sheet.accent === 'emerald'
                    ? 'hover:border-emerald-400/45'
                    : sheet.accent === 'amber'
                    ? 'hover:border-amber-400/45'
                    : 'hover:border-cyan-400/45';

                return (
                  <div
                    key={sheet.id}
                    className={`rounded-xl p-4 bg-[#0b0e15] border border-white/[0.08] ${canSign ? accentBorder : ''} flex flex-col justify-between gap-3 transition-colors`}
                  >
                    <div className="space-y-2.5">
                      <div>
                        <div className={`text-[10px] font-mono uppercase tracking-wider ${accentText}`}>
                          {sheet.archetype === 'founder_friendly'
                            ? 'Founder Friendly'
                            : sheet.archetype === 'blitzscale'
                            ? 'Blitzscale Capital'
                            : 'Strategic Partner'}
                        </div>
                        <h4 className="text-sm font-bold text-white mt-0.5">{sheet.investorName}</h4>
                        <p className="text-[11px] text-slate-400">
                          {sheet.partnerName} · {sheet.partnerTitle}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 py-2.5 border-y border-white/[0.07] font-mono text-xs tabular-nums">
                        <div>
                          <div className="text-[10px] text-slate-500">Capital</div>
                          <div className={`font-bold ${accentText}`}>+{formatShort(sheet.cashAmount)}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Dilution</div>
                          <div className="font-bold text-white">{sheet.equityPct}%</div>
                        </div>
                      </div>

                      <div className="space-y-1 text-[11px]">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{sheet.boardControl}</span>
                        </div>
                        <div className={`font-mono text-[11px] ${accentText}`}>
                          Perk: {sheet.perkLabel}
                        </div>
                        <p className="text-slate-400 leading-relaxed pt-0.5">{sheet.pitchNote}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canSign}
                      onClick={() => {
                        soundManager.playSuccess();
                        onFundraise(sheet.cashAmount, sheet.equityPct, sheet.roundId, {
                          type: sheet.perkType,
                          value: sheet.perkValue,
                          investorName: sheet.investorName,
                        });
                      }}
                      className={`min-h-[42px] w-full rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        activeRoundMeta.closed
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 cursor-default'
                          : canSign
                          ? 'bg-white hover:bg-slate-200 text-[#08090d] cursor-pointer'
                          : 'bg-white/[0.04] text-slate-500 border border-white/[0.06] cursor-not-allowed'
                      }`}
                    >
                      {activeRoundMeta.closed ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Round Closed</span>
                        </>
                      ) : canSign ? (
                        <span>Sign Term Sheet</span>
                      ) : (
                        <span>Meet Requirements</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
