import React, { useState } from 'react';
import { GameState } from '../simulation/types';
import { calculateCompanyValuation, calculateMonthlyFinances } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import {
  X,
  LineChart,
  TrendingUp,
  TrendingDown,
  Award,
} from 'lucide-react';

interface FinanceModalProps {
  gameState: GameState;
  onClose: () => void;
  onUpdateMarketingSpend: (spend: number) => void;
  onFundraise: (amount: number, equityPct: number, roundId: string) => void;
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

  const seedClosed = closedRounds.includes('seed');
  const seriesAClosed = closedRounds.includes('series_a');
  const seriesBClosed = closedRounds.includes('series_b');

  const canRaiseSeed = !seedClosed && gameState.reputation >= 15 && gameState.milestones.firstModelTrained;
  const canRaiseSeriesA = !seriesAClosed && gameState.reputation >= 35 && gameState.milestones.firstProductLaunched;
  const canRaiseSeriesB =
    !seriesBClosed && gameState.reputation >= 55 && gameState.products.length >= 1 && fin.totalRevenue >= 25000;

  const formatShort = (v: number) => {
    if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
    if (v >= 1e3) return `$${Math.round(v / 1e3)}k`;
    return `$${Math.round(v)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="relative w-full max-w-5xl h-[92dvh] sm:h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="h-14 sm:h-16 px-4 sm:px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <LineChart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-100 tracking-tight">Financial Treasury & P&L</h2>
              <p className="text-xs text-slate-400">
                Monitor income statements, burn rate, cash runway, and venture fundraising rounds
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

          {/* Venture Capital Fundraising Rounds */}
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Venture Capital Rounds</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Seed Round */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">Seed Venture Round</h4>
                    <span className="text-xs text-slate-400">12% equity dilution</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-emerald-400 shrink-0">+$150k</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Req: Train 1 model &amp; &ge;15 reputation.
                </div>
                <button
                  disabled={!canRaiseSeed}
                  onClick={() => {
                    onFundraise(150000, 12, 'seed');
                  }}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all ${
                    seedClosed
                      ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 cursor-default'
                      : canRaiseSeed
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  {seedClosed ? 'Closed ✓' : 'Close Seed Round'}
                </button>
              </div>

              {/* Series A */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">Series A Round</h4>
                    <span className="text-xs text-slate-400">18% equity dilution</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-cyan-400 shrink-0">+$1.5M</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Req: Launch 1 product &amp; &ge;35 reputation.
                </div>
                <button
                  disabled={!canRaiseSeriesA}
                  onClick={() => {
                    onFundraise(1500000, 18, 'series_a');
                  }}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all ${
                    seriesAClosed
                      ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-500/40 cursor-default'
                      : canRaiseSeriesA
                      ? 'bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  {seriesAClosed ? 'Closed ✓' : 'Close Series A'}
                </button>
              </div>

              {/* Series B */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">Series B Growth</h4>
                    <span className="text-xs text-slate-400">15% equity dilution</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-purple-300 shrink-0">+$15M</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Req: $25k+/mo rev &amp; &ge;55 reputation.
                </div>
                <button
                  disabled={!canRaiseSeriesB}
                  onClick={() => {
                    onFundraise(15000000, 15, 'series_b');
                  }}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all ${
                    seriesBClosed
                      ? 'bg-purple-950/60 text-purple-300 border border-purple-500/40 cursor-default'
                      : canRaiseSeriesB
                      ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  {seriesBClosed ? 'Closed ✓' : 'Close Series B'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
