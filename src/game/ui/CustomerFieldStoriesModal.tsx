import React, { useState } from 'react';
import { CustomerStoryConfig, CustomerStoryId, CustomerStoryRun, GameState } from '../simulation/types';
import { CUSTOMER_STORY_CATALOG, evaluateCustomerFieldStory } from '../simulation/extendedFeatures';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import customerStudioArt from '../../assets/images/customer_pilot_studio_1798363722572.jpg';

interface CustomerFieldStoriesModalProps {
  gameState: GameState;
  onSaveDecision: (run: CustomerStoryRun, decision: 'pilot' | 'revise' | 'decline') => void;
  onCaptureStory?: (run: CustomerStoryRun) => void;
  onClose: () => void;
}

export const CustomerFieldStoriesModal: React.FC<CustomerFieldStoriesModalProps> = ({
  gameState,
  onSaveDecision,
  onCaptureStory,
  onClose,
}) => {
  const models = gameState.trainedModels;
  const [scenarioId, setScenarioId] = useState<CustomerStoryId>('bug_triage');
  const [modelId, setModelId] = useState<string>(models[0]?.id || '');
  const [config, setConfig] = useState<CustomerStoryConfig>({
    priority: 'balanced',
    humanReview: true,
    enableTools: true,
  });
  const [activeRun, setActiveRun] = useState<CustomerStoryRun | null>(null);
  const claimedSet = new Set(gameState.claimedCustomerStoryIds || []);
  const sc = CUSTOMER_STORY_CATALOG.find((c) => c.id === scenarioId) || CUSTOMER_STORY_CATALOG[0];

  const handleEvaluate = () => {
    const id = models.some((m) => m.id === modelId) ? modelId : models[0]?.id || '';
    const res = evaluateCustomerFieldStory(gameState, scenarioId, id, config);
    if (res.run) {
      triggerHaptic('medium');
      soundManager.playClick();
      setActiveRun(res.run);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[109] bg-black/86 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Field Stories"
    >
      <div className="w-full max-w-4xl obsidian-shell rounded-2xl overflow-hidden my-auto max-h-[94dvh] flex flex-col">
        <div className="relative h-24 sm:h-28 px-5 py-3.5 border-b border-white/[0.08] flex items-end justify-between gap-3 overflow-hidden shrink-0">
          <img
            src={customerStudioArt}
            alt="Enterprise engineering team reviewing live AI pilot workflows at blue hour"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/72 to-[#090d16]/30" />
          <div className="relative min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300 drop-shadow">
              Customer Field Stories · AI in the Wild
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white truncate drop-shadow">
              Playable Customer Use-Case Simulations
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Stories"
            className="relative w-9 h-9 rounded-lg bg-black/55 hover:bg-black/75 border border-white/[0.18] text-slate-200 hover:text-white cursor-pointer font-bold shrink-0 self-start"
          >
            ×
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {CUSTOMER_STORY_CATALOG.map((c) => {
              const active = c.id === scenarioId;
              const claimed = claimedSet.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setScenarioId(c.id);
                    setActiveRun(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
                      : 'bg-[#090d16] border-white/[0.08] text-slate-300 hover:border-white/[0.2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{c.customerName}</span>
                    <span className="text-[9px] font-mono uppercase text-slate-400">
                      {claimed ? 'Done' : c.sector}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{c.problemSummary}</p>
                  <div className="text-[10px] font-mono text-emerald-200/90 mt-1.5">
                    Q≥{c.reqQuality} · L≥{c.reqLatency} · S≥{c.reqSafety} · +{c.potentialLeads} leads
                  </div>
                </button>
              );
            })}
          </div>

          {models.length === 0 ? (
            <div className="obsidian-well rounded-xl p-5 text-center text-xs text-slate-400">
              Train at least one model in Model Lab before simulating customer pilots.
            </div>
          ) : !activeRun ? (
            <div className="obsidian-card rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Model / Product Backend</span>
                  <select
                    value={models.some((m) => m.id === modelId) ? modelId : models[0]?.id || ''}
                    onChange={(e) => setModelId(e.target.value)}
                    className="w-full h-9 rounded-lg bg-[#090d16] border border-white/[0.12] px-2.5 text-xs text-white"
                  >
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.parametersBillion}B)
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Routing Priority</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['latency', 'balanced', 'quality'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, priority: p }))}
                        className={`h-9 rounded-lg text-[10px] font-mono capitalize border cursor-pointer ${
                          config.priority === p
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                            : 'bg-[#090d16] border-white/[0.08] text-slate-400'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-1.5 text-[11px] text-slate-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.humanReview}
                      onChange={(e) => setConfig((p) => ({ ...p, humanReview: e.target.checked }))}
                      className="accent-emerald-400"
                    />
                    Human review step (+quality/safety, -latency)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enableTools}
                      onChange={(e) => setConfig((p) => ({ ...p, enableTools: e.target.checked }))}
                      className="accent-emerald-400"
                    />
                    Tool permissions (+completion if harness)
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-400">
                  Qualified leads enter your acquisition funnel gradually (never instant cash).
                </span>
                <button
                  type="button"
                  onClick={handleEvaluate}
                  className="min-h-[38px] px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#070a12] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Run {sc.customerName} Pilot
                </button>
              </div>
            </div>
          ) : (
            <div className="obsidian-card rounded-2xl p-4 space-y-3 border border-emerald-400/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className={`text-[10px] font-mono uppercase ${activeRun.passed ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {activeRun.passed ? 'Pilot Passed · Case Study Ready' : 'Needs Tuning · Below Requirements'}
                  </div>
                  <h3 className="text-sm font-bold text-white">{activeRun.caseStudySummary}</h3>
                </div>
                <span className="text-lg font-mono font-bold text-white">{activeRun.overallScore}/100</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono">
                {[
                  ['Completion', activeRun.taskCompletion],
                  ['Correctness', activeRun.correctness],
                  ['Latency Fit', activeRun.latencyFit],
                  ['Cost Fit', activeRun.costFit],
                  ['Safety Fit', activeRun.safetyFit],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-lg bg-[#080b12] border border-white/[0.06] py-2">
                    <div className="text-[9px] uppercase text-slate-500">{label}</div>
                    <div className="text-sm font-bold text-white">{val}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono text-emerald-200">
                  {activeRun.leadsAwarded > 0
                    ? `Proposing pilot adds +${activeRun.leadsAwarded} qualified leads to funnel`
                    : claimedSet.has(activeRun.scenarioId)
                    ? 'Scenario leads already claimed once.'
                    : 'No leads awarded for failed run.'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {onCaptureStory && (
                    <button
                      type="button"
                      onClick={() => onCaptureStory(activeRun)}
                      className="min-h-[34px] px-3 rounded-lg bg-violet-500/20 border border-violet-400/40 text-violet-100 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Share Case Study to CrabCam
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSaveDecision(activeRun, 'revise');
                      setActiveRun(null);
                    }}
                    className="min-h-[34px] px-3 rounded-lg bg-white/[0.06] border border-white/[0.12] text-slate-200 text-xs cursor-pointer whitespace-nowrap"
                  >
                    Revise Config
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveDecision(activeRun, activeRun.passed ? 'pilot' : 'decline');
                      setActiveRun(null);
                    }}
                    className="min-h-[34px] px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#070a12] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {activeRun.passed ? 'Propose Pilot & Log Case' : 'Decline Use Case'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {(gameState.customerStoryHistory || []).length > 0 && (
            <div className="obsidian-well rounded-2xl p-3 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Verified Case-Study History ({gameState.customerStoryHistory!.length})
              </div>
              {gameState.customerStoryHistory!.slice(0, 5).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1 border-b last:border-b-0 border-white/[0.06]">
                  <span className="text-slate-200">{r.customerName} · {r.modelName}</span>
                  <span className="font-mono text-slate-400">
                    {r.overallScore}/100 · {r.playerDecision?.toUpperCase()} · +{r.leadsAwarded} leads
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
