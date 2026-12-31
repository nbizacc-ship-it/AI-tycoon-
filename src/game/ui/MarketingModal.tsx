import React, { useState } from 'react';
import { GameState, MarketingType, MarketingCampaign } from '../simulation/types';
import { MARKETING_CAMPAIGN_TEMPLATES } from '../simulation/constants';
import { soundManager } from '../sound/audio';
import keynoteSceneArt from '../../assets/images/keynote_stage_scene_1798358824854.jpg';
import {
  X,
  Megaphone,
  Youtube,
  Twitter,
  Newspaper,
  Calendar,
  Sparkles,
  TrendingUp,
  Clock,
  DollarSign,
  Award,
  Users,
} from 'lucide-react';

interface MarketingModalProps {
  gameState: GameState;
  onClose: () => void;
  onLaunchCampaign: (campaign: MarketingCampaign) => void;
  onCancelCampaign?: (campaignId: string) => void;
}

export const MarketingModal: React.FC<MarketingModalProps> = ({
  gameState,
  onClose,
  onLaunchCampaign,
  onCancelCampaign,
}) => {
  const [selectedType, setSelectedType] = useState<MarketingType>('tech_youtuber');
  const [durationMonths, setDurationMonths] = useState<number>(3);
  const [budgetMultiplier, setBudgetMultiplier] = useState<number>(1.0);

  const selectedTemplate =
    MARKETING_CAMPAIGN_TEMPLATES.find((t) => t.type === selectedType) ||
    MARKETING_CAMPAIGN_TEMPLATES[0];

  const monthlyCost = Math.round(selectedTemplate.defaultMonthlyCost * budgetMultiplier);
  const upfrontTotalCost = monthlyCost; // First month commitment
  const canAfford = gameState.infiniteCash || gameState.cash >= upfrontTotalCost;

  const handleStartCampaign = () => {
    if (!canAfford) return;
    soundManager.playCoin();

    const campaign: MarketingCampaign = {
      id: `camp_${Date.now()}_${selectedType}`,
      type: selectedType,
      name: selectedTemplate.name,
      description: selectedTemplate.description,
      monthlyCost,
      durationMonths,
      monthsRemaining: durationMonths,
      brandGrowthBonus: Math.round(selectedTemplate.brandBonus * budgetMultiplier),
      subscriberMultiplier: selectedTemplate.subBonus,
    };

    onLaunchCampaign(campaign);
  };

  const getMarketingIcon = (type: MarketingType) => {
    switch (type) {
      case 'tech_youtuber':
        return <Youtube className="w-5 h-5 text-rose-500" />;
      case 'tech_influencer':
        return <Twitter className="w-5 h-5 text-sky-400" />;
      case 'pr_agency':
        return <Newspaper className="w-5 h-5 text-indigo-400" />;
      case 'developer_hackathon':
        return <Award className="w-5 h-5 text-amber-400" />;
      case 'subway_billboards':
        return <TrendingUp className="w-5 h-5 text-emerald-400" />;
      default:
        return <Megaphone className="w-5 h-5 text-purple-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 sm:p-4">
      <div className="relative w-full max-w-5xl h-[94dvh] sm:h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="relative h-16 sm:h-20 px-4 sm:px-6 border-b border-slate-800 flex items-center justify-between overflow-hidden shrink-0">
          <img
            src={keynoteSceneArt}
            alt="Product launch keynote stage lighting"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/95 via-[#060912]/80 to-[#060912]/60" />
          <div className="relative flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-pink-600 to-purple-600 border border-pink-400/50 flex items-center justify-center text-white shadow-lg shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate drop-shadow">
                  Growth & Marketing
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-pink-950/90 text-pink-200 border border-pink-500/60 shrink-0">
                  {gameState.brandAwareness}% Aware
                </span>
              </div>
              <p className="text-xs text-slate-200/90 hidden sm:block truncate drop-shadow">
                Sponsor tech YouTubers, retain PR agencies, host global AI hackathons, and run viral campaigns
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close Marketing"
            className="relative z-10 p-2 rounded-lg bg-black/45 hover:bg-black/70 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main 2-Column Interface (stacks on mobile) */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Left Column: Channels List */}
          <div className="w-full lg:w-1/2 border-b lg:border-b-0 lg:border-r border-slate-800 lg:overflow-y-auto p-4 sm:p-6 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Select Marketing Channel
            </h3>

            {MARKETING_CAMPAIGN_TEMPLATES.map((tmpl) => {
              const isSelected = tmpl.type === selectedType;
              return (
                <div
                  key={tmpl.type}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedType(tmpl.type);
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-slate-800/90 border-pink-500/70 shadow-lg shadow-pink-500/10 ring-1 ring-pink-500/30'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
                    {getMarketingIcon(tmpl.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{tmpl.name}</span>
                      <span className="text-xs font-mono font-semibold text-pink-400">
                        ${tmpl.defaultMonthlyCost.toLocaleString()}/mo
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {tmpl.description}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-[10px] font-mono text-emerald-400">
                      <span>Brand: +{tmpl.brandBonus}%/mo</span>
                      <span>·</span>
                      <span>Subscribers: {tmpl.subBonus}x demand</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Campaign Customizer & Launch */}
          <div className="w-full lg:w-1/2 bg-slate-950/70 p-4 sm:p-6 flex flex-col justify-between lg:overflow-y-auto">
            <div className="space-y-6">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-pink-400">Campaign Configuration</span>
                <h3 className="text-base font-bold text-white mt-1">{selectedTemplate.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{selectedTemplate.description}</p>
              </div>

              {/* Budget Multiplier Slider */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Monthly Budget Scale:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ${monthlyCost.toLocaleString()} / month ({budgetMultiplier.toFixed(1)}x)
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={budgetMultiplier}
                  onChange={(e) => setBudgetMultiplier(+e.target.value)}
                  className="w-full accent-pink-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>0.5x Scale</span>
                  <span>1.0x Standard</span>
                  <span>2.0x High Reach</span>
                  <span>3.0x Max Blitz</span>
                </div>
              </div>

              {/* Duration Slider Bar */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Campaign Duration Selection:</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {durationMonths} calendar months
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="12"
                  step="1"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(+e.target.value)}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>1 Month Test</span>
                  <span>3 Months (Quarter)</span>
                  <span>6 Months</span>
                  <span>12 Months (Full Year)</span>
                </div>
              </div>

              {/* Projected Impact Scorecard */}
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Brand Growth Rate</div>
                  <div className="text-base font-bold text-pink-400">
                    +{Math.round(selectedTemplate.brandBonus * budgetMultiplier)}% / mo
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Total Commitment</div>
                  <div className="text-base font-bold text-white">
                    ${(monthlyCost * durationMonths).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Active Campaigns List */}
              {gameState.marketingCampaigns.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>Active Campaigns Running</span>
                    <span className="font-mono text-pink-400">
                      ${gameState.marketingCampaigns.reduce((s, c) => s + c.monthlyCost, 0).toLocaleString()}/mo
                    </span>
                  </div>
                  <div className="space-y-2">
                    {gameState.marketingCampaigns.map((camp) => (
                      <div key={camp.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs font-mono">
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate">{camp.name}</div>
                          <div className="text-[10px] text-slate-400">
                            ${camp.monthlyCost.toLocaleString()}/mo · {camp.monthsRemaining} mo left
                          </div>
                        </div>
                        {onCancelCampaign && (
                          <button
                            onClick={() => onCancelCampaign(camp.id)}
                            className="px-2.5 py-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/60 text-[10px] font-bold cursor-pointer shrink-0"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6">
              <button
                disabled={!canAfford}
                onClick={handleStartCampaign}
                className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  canAfford
                    ? 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-xl shadow-pink-500/25 ring-1 ring-purple-400/40'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                }`}
              >
                <Megaphone className="w-4 h-4" />
                <span>Launch Campaign (${monthlyCost.toLocaleString()}/mo)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
