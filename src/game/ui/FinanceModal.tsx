import React, { useState } from 'react';
import { GameState } from '../simulation/types';
import { calculateMonthlyFinances } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import {
  X,
  LineChart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Building,
  Award,
  Zap,
} from 'lucide-react';

interface FinanceModalProps {
  gameState: GameState;
  onClose: () => void;
  onUpdateMarketingSpend: (spend: number) => void;
  onFundraise: (amount: number, equityPct: number) => void;
}

export const FinanceModal: React.FC<FinanceModalProps> = ({
  gameState,
  onClose,
  onUpdateMarketingSpend,
  onFundraise,
}) => {
  const fin = calculateMonthlyFinances(gameState);
  const [marketingSlider, setMarketingSlider] = useState<number>(gameState.marketingMonthlySpend);

  const canRaiseSeed = gameState.reputation >= 15 && gameState.milestones.firstModelTrained;
  const canRaiseSeriesA = gameState.reputation >= 35 && gameState.milestones.firstProductLaunched;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative w-full max-w-5xl h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="h-16 px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <LineChart className="w-5 h-5" />
            </div>
            <div>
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
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Scorecard */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">Cash Treasury</div>
              <div className={`text-xl font-mono font-bold tabular-nums ${!gameState.infiniteCash && gameState.cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {gameState.infiniteCash ? '$∞ (Unlimited)' : `$${gameState.cash.toLocaleString()}`}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">Monthly Gross Revenue</div>
              <div className="text-xl font-mono font-bold text-cyan-400">
                ${fin.totalRevenue.toLocaleString()}/mo
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">Monthly Operating Burn</div>
              <div className="text-xl font-mono font-bold text-rose-400">
                ${fin.totalExpenses.toLocaleString()}/mo
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">Runway</div>
              <div className="text-xl font-mono font-bold text-amber-300">
                {gameState.infiniteCash || fin.runwayMonths > 120 ? 'Infinite' : `${fin.runwayMonths} months`}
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Seed Round */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-sm font-bold text-white">Seed Venture Round</h4>
                    <span className="text-xs text-slate-400">Raise $150,000 for 12% equity</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-emerald-400">+$150,000</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Requirement: Train at least 1 proprietary model and achieve &ge;15 reputation.
                </div>
                <button
                  disabled={!canRaiseSeed}
                  onClick={() => {
                    soundManager.playSuccess();
                    onFundraise(150000, 12);
                  }}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all ${
                    canRaiseSeed
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  Close Seed Round
                </button>
              </div>

              {/* Series A */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-sm font-bold text-white">Series A Frontier Round</h4>
                    <span className="text-xs text-slate-400">Raise $1,500,000 for 18% equity</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-emerald-400">+$1,500,000</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Requirement: Launch at least 1 commercial product and achieve &ge;35 reputation.
                </div>
                <button
                  disabled={!canRaiseSeriesA}
                  onClick={() => {
                    soundManager.playSuccess();
                    onFundraise(1500000, 18);
                  }}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all ${
                    canRaiseSeriesA
                      ? 'bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  Close Series A
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
