import React, { useState } from 'react';
import {
  AIProduct,
  GameDate,
  KeynoteDemoDebrief,
  KeynoteDemoType,
  TrainedModel,
} from '../simulation/types';
import { KEYNOTE_DEMO_OPTIONS, evaluateKeynoteDemo } from '../simulation/features';
import keynoteStage from '../../assets/images/keynote_stage_scene_1798358824854.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface KeynoteStageModalProps {
  companyName: string;
  product: AIProduct;
  model: TrainedModel | undefined;
  currentDate: GameDate;
  cash?: number;
  infiniteCash?: boolean;
  onDemoComplete?: (debrief: KeynoteDemoDebrief) => void;
  onContinueToReviews: (debrief?: KeynoteDemoDebrief) => void;
}

const COMPUTE_TIERS: { id: 'standard' | 'burst' | 'dedicated'; label: string; cost: number; desc: string }[] = [
  { id: 'standard', label: 'Standard', cost: 1500, desc: 'Shared stage cluster' },
  { id: 'burst', label: 'Burst (+7)', cost: 5000, desc: 'Redundant inference burst' },
  { id: 'dedicated', label: 'Dedicated (+14)', cost: 14000, desc: 'Isolated GPU rack guarantee' },
];

export const KeynoteStageModal: React.FC<KeynoteStageModalProps> = ({
  companyName,
  product,
  model,
  currentDate,
  cash = 0,
  infiniteCash = false,
  onDemoComplete,
  onContinueToReviews,
}) => {
  const [selectedDemo, setSelectedDemo] = useState<KeynoteDemoType>('coding_benchmark');
  const [computeTier, setComputeTier] = useState<'standard' | 'burst' | 'dedicated'>('burst');
  const [debrief, setDebrief] = useState<KeynoteDemoDebrief | null>(null);

  const selectedTierCost = COMPUTE_TIERS.find((t) => t.id === computeTier)?.cost ?? 1500;
  const canAfford = infiniteCash || cash >= selectedTierCost;

  const handleRunDemo = () => {
    if (!canAfford) return;
    const launchId = `${product.id}_${currentDate.year}_${currentDate.month}_${currentDate.day}`;
    const result = evaluateKeynoteDemo(product, model, selectedDemo, computeTier, currentDate, launchId);
    setDebrief(result);
    if (result.succeeded) {
      soundManager.playSuccess();
      triggerHaptic('heavy');
    } else {
      soundManager.playWarning();
      triggerHaptic('medium');
    }
    onDemoComplete?.(result);
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-[#05060b]/97 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Live Keynote Launch: ${product.name}`}
    >
      <div className="w-full max-w-4xl obsidian-shell rounded-2xl overflow-hidden border border-indigo-400/25 my-auto max-h-[94dvh] flex flex-col">
        {/* 16:9 Keynote Auditorium Banner */}
        <div className="relative h-32 sm:h-40 shrink-0 overflow-hidden border-b border-white/[0.08]">
          <img
            src={keynoteStage}
            alt="Keynote launch stage auditorium"
            className="w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/55 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-indigo-300">
                {companyName} Special Event · Live Demo
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Introducing {product.name}
              </h2>
            </div>
            <div className="text-xs font-mono text-slate-200 bg-[#090d16]/80 px-2.5 py-1 rounded-lg border border-white/[0.12]">
              {model?.name || 'Base Model'} · Score {model?.benchmarks.overallScore ?? 0} · Code {model?.benchmarks.coding ?? 0}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {!debrief ? (
            <>
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  1. Choose Your Live Stage Demo
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {KEYNOTE_DEMO_OPTIONS.map((opt) => {
                    const active = selectedDemo === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setSelectedDemo(opt.id);
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                          active
                            ? 'bg-indigo-500/15 border-indigo-400/60'
                            : 'bg-white/[0.02] border-white/[0.08] hover:border-white/[0.2]'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{opt.label}</div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            {opt.description}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-white/[0.06] space-y-0.5 text-[10px] font-mono">
                          <div className="text-emerald-300">{opt.upsideLabel}</div>
                          <div className="text-amber-300">{opt.riskLabel}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  2. Reserve Stage Inference Compute
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {COMPUTE_TIERS.map((tier) => {
                    const active = computeTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setComputeTier(tier.id);
                        }}
                        className={`text-left p-3 rounded-xl border cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400/55 text-white'
                            : 'bg-white/[0.02] border-white/[0.08] text-slate-300 hover:border-white/[0.2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold">{tier.label}</span>
                          <span className="text-[10px] font-mono text-cyan-300">
                            ${(tier.cost / 1000).toFixed(1)}k
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{tier.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                <span className="text-xs font-mono text-slate-400">
                  Live demo outcomes depend on your model benchmarks, harness &amp; compute tier.
                </span>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={handleRunDemo}
                  className={`min-h-[42px] px-6 rounded-xl text-xs font-bold ${
                    canAfford
                      ? 'bg-white hover:bg-slate-200 text-[#08090d] cursor-pointer'
                      : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Run Live Keynote Demo (${selectedTierCost.toLocaleString()})
                </button>
              </div>
            </>
          ) : (
            <div className="obsidian-well rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div
                    className={`text-[11px] font-mono uppercase tracking-[0.2em] ${
                      debrief.succeeded ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {debrief.succeeded ? 'Demo Success' : 'Live Demo Failure'} · {debrief.causeLabel}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white mt-1">{debrief.summary}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onContinueToReviews(debrief);
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-white hover:bg-slate-200 text-[#08090d] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Continue to Press Reviews →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs font-mono">
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] text-slate-400">Compute Cost</div>
                  <div className="text-rose-300 font-bold tabular-nums">
                    -${debrief.computeCost.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] text-slate-400">Lead Surge</div>
                  <div className="text-cyan-300 font-bold tabular-nums">
                    +{debrief.leadSubscribers} users
                  </div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] text-slate-400">Reputation</div>
                  <div
                    className={`font-bold tabular-nums ${
                      debrief.reputationDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {debrief.reputationDelta >= 0 ? '+' : ''}
                    {debrief.reputationDelta}%
                  </div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] text-slate-400">Brand Hype</div>
                  <div
                    className={`font-bold tabular-nums ${
                      debrief.brandDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {debrief.brandDelta >= 0 ? '+' : ''}
                    {debrief.brandDelta}%
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
