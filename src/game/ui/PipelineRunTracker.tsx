import React, { useState } from 'react';
import { ActiveTrainingJob } from '../simulation/types';
import { AlertTriangle, Check, HardDrive, ShieldCheck, Activity, Terminal, XCircle } from 'lucide-react';

interface PipelineRunTrackerProps {
  job: ActiveTrainingJob;
  onResolveSpike?: (action: 'rollback_lr' | 'clip_continue') => void;
  onCancel?: () => void;
}

const SvgLineChart: React.FC<{
  data: number[];
  maxVal?: number;
  minVal?: number;
  stroke: string;
  fillId: string;
  fillColor: string;
  height?: number;
  emptyLabel?: string;
}> = ({ data, maxVal, minVal, stroke, fillId, fillColor, height = 148, emptyLabel = 'Awaiting samples...' }) => {
  if (!data || data.length < 2) {
    return (
      <div
        className="modal-chart-fit w-full flex items-center justify-center text-xs text-slate-500 bg-[#070d17] rounded-lg border border-white/[0.06]"
        style={{ height }}
      >
        {emptyLabel}
      </div>
    );
  }

  const w = 520;
  const h = height;
  const pad = 12;
  const hi = maxVal ?? Math.max(...data) * 1.05;
  const lo = minVal ?? Math.min(...data) * 0.92;
  const span = Math.max(0.01, hi - lo);

  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - lo) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${pts.join(' L ')}`;
  const areaPath = `${linePath} L ${(w - pad).toFixed(1)},${(h - pad).toFixed(1)} L ${pad},${(h - pad).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="modal-chart-fit w-full rounded-lg bg-[#070d17] border border-white/[0.06]"
      style={{ height }}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={fillColor} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={pad}
          y1={pad + f * (h - pad * 2)}
          x2={w - pad}
          y2={pad + f * (h - pad * 2)}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
      ))}
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
};

export const PipelineRunTracker: React.FC<PipelineRunTrackerProps> = ({
  job,
  onResolveSpike,
  onCancel,
}) => {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const pipe = job.pipeline;
  const overallPct = Math.min(
    100,
    Math.round((job.daysCompleted / Math.max(1, job.totalDays)) * 100)
  );
  const safeTotalSteps = Math.max(1, job.totalSteps || 1);

  return (
    <div className="modal-body-fit flex-1 p-3 sm:p-5 overflow-y-auto space-y-3.5 bg-[#070d17]">
      {/* Run Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pb-2.5 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base sm:text-lg font-semibold text-white tracking-tight">
              {job.modelName}
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {job.parametersBillion >= 1000
                ? `${(job.parametersBillion / 1000).toFixed(2)}T`
                : `${job.parametersBillion}B`}
              {' · '}
              {job.precision}
              {pipe && pipe.config.evalExport.exportQuant !== 'bf16'
                ? ` → ${pipe.config.evalExport.exportQuant.toUpperCase().replace('_', ' ')}`
                : ''}
              {' · '}
              {job.allocatedGpus.toLocaleString()} GPUs
              {' · '}
              {job.contextLengthTokens.toLocaleString()} ctx
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            Day {Math.min(job.totalDays, Math.round(job.daysCompleted))} of {job.totalDays} ({overallPct}%)
            {' · '}
            Step {job.currentStep.toLocaleString()} / {safeTotalSteps.toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
          <div>
            <div className="text-[10px] text-slate-500">Loss</div>
            <div className="text-base font-semibold text-amber-300">{job.currentLoss}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Val PPL</div>
            <div className="text-base font-semibold text-cyan-300">{job.validationPerplexity}</div>
          </div>
          {pipe && pipe.rlRewardHistory.length > 0 && (
            <div>
              <div className="text-[10px] text-slate-500">RL Reward</div>
              <div className="text-base font-semibold text-emerald-400">{pipe.currentRlReward}</div>
            </div>
          )}
          <div>
            <div className="text-[10px] text-slate-500">MFU</div>
            <div className="text-base font-semibold text-white">{job.mfuPercent}%</div>
          </div>
          {onCancel && !confirmCancel && (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-sans text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-white/[0.08] cursor-pointer transition-colors"
            >
              Cancel run
            </button>
          )}
          {onCancel && confirmCancel && (
            <div className="flex items-center gap-1.5 font-sans">
              <button
                type="button"
                onClick={onCancel}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="px-2 py-1.5 rounded-lg text-[11px] text-slate-400 hover:text-white cursor-pointer"
              >
                Keep
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 5-Phase Execution Stepper */}
      {pipe && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {pipe.phasePlan.map((phase) => {
              const isDone = job.daysCompleted >= phase.endDay || pipe.currentPhase === 'completed';
              const isActive = !isDone && pipe.currentPhase === phase.id;
              return (
                <div
                  key={phase.id}
                  className={`p-2 sm:p-2.5 rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-indigo-500/12 border-indigo-400/50'
                      : isDone
                      ? 'bg-emerald-500/[0.06] border-emerald-500/25'
                      : 'bg-white/[0.02] border-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-xs font-semibold truncate ${isActive ? 'text-white' : isDone ? 'text-emerald-300' : 'text-slate-400'}`}>
                      {phase.shortLabel}
                    </span>
                    {isDone && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    {isActive && (
                      <span className="text-[10px] font-mono text-indigo-300 tabular-nums">
                        {pipe.phaseProgressPct}%
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                    {phase.durationDays}d · ${phase.cost.toLocaleString()}
                  </div>
                  <div className="mt-2 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${isDone ? 'bg-emerald-400' : isActive ? 'bg-indigo-400' : 'bg-transparent'}`}
                      style={{ width: isDone ? '100%' : isActive ? `${pipe.phaseProgressPct}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Gradient Loss Spike Recovery */}
      {pipe?.activeSpike && onResolveSpike && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>
                Gradient loss spike at step {pipe.activeSpike.step.toLocaleString()} ({pipe.activeSpike.lossBefore} → {pipe.activeSpike.lossAfter})
              </span>
            </div>
            <p className="text-xs text-slate-300">{pipe.activeSpike.cause}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onResolveSpike('rollback_lr')}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer whitespace-nowrap"
            >
              Rollback & halve LR (+1d)
            </button>
            <button
              type="button"
              onClick={() => onResolveSpike('clip_continue')}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-white/[0.07] hover:bg-white/[0.12] text-slate-200 cursor-pointer whitespace-nowrap"
            >
              Clip norm & continue
            </button>
          </div>
        </div>
      )}

      {/* Live Telemetry Charts */}
      <div className={`grid grid-cols-1 ${pipe ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-3`}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">Training & SFT loss</span>
            <span className="font-mono text-amber-300 tabular-nums">{job.currentLoss}</span>
          </div>
          <SvgLineChart
            data={job.lossHistory}
            minVal={0.4}
            maxVal={Math.max(4.6, ...job.lossHistory)}
            stroke="#818cf8"
            fillId="lossArea"
            fillColor="#6366f1"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">Validation perplexity</span>
            <span className="font-mono text-cyan-300 tabular-nums">{job.validationPerplexity}</span>
          </div>
          <SvgLineChart
            data={job.perplexityHistory}
            minVal={1}
            maxVal={Math.max(85, ...job.perplexityHistory)}
            stroke="#22d3ee"
            fillId="pplArea"
            fillColor="#06b6d4"
          />
        </div>

        {pipe && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">RL reward ({pipe.config.alignment.method.toUpperCase()})</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {pipe.rlRewardHistory.length > 0 ? `${pipe.currentRlReward} · KL ${pipe.currentKl}` : 'Waiting for RL'}
              </span>
            </div>
            <SvgLineChart
              data={pipe.rlRewardHistory}
              minVal={0}
              maxVal={1.05}
              stroke="#34d399"
              fillId="rlArea"
              fillColor="#10b981"
              emptyLabel="Populates during Alignment phase"
            />
          </div>
        )}
      </div>

      {/* Bottom Row: Engineering Log + Checkpoints + Topology */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
        <div className="lg:col-span-2 p-4 rounded-xl bg-[#050a12] border border-white/[0.07] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-cyan-400" />
              <span>Pipeline engineering log</span>
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {pipe ? `${pipe.logs.length} entries` : 'Legacy run'}
            </span>
          </div>
          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]">
            {pipe && pipe.logs.length > 0 ? (
              [...pipe.logs].reverse().map((entry) => (
                <div key={entry.id} className="flex items-start gap-2.5 py-1 border-b border-white/[0.04] last:border-0">
                  <span className="text-slate-500 tabular-nums shrink-0 w-9">d{entry.day}</span>
                  <span
                    className={
                      entry.level === 'success'
                        ? 'text-emerald-300'
                        : entry.level === 'warn'
                        ? 'text-amber-300'
                        : entry.level === 'metric'
                        ? 'text-cyan-300'
                        : 'text-slate-300'
                    }
                  >
                    {entry.message}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-slate-500 font-sans">Advance time via top HUD speed controls to generate phase telemetry.</div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-[#050a12] border border-white/[0.07] space-y-2 text-xs font-mono">
            <div className="font-sans font-semibold text-slate-200 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-amber-400" />
              <span>Checkpoint shards</span>
            </div>
            {job.checkpointsSaved.length === 0 ? (
              <div className="text-[11px] text-slate-500 font-sans">First shard scheduled at 25% of pretraining.</div>
            ) : (
              job.checkpointsSaved.map((s) => (
                <div key={s} className="flex justify-between text-[11px] text-slate-300 tabular-nums">
                  <span>step-{s.toLocaleString()}.pt</span>
                  <span className="text-emerald-400">Saved</span>
                </div>
              ))
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-[#050a12] border border-white/[0.07] space-y-1.5 text-[11px] font-mono">
            <div className="font-sans font-semibold text-xs text-slate-200 flex items-center gap-1.5 mb-1">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>Cluster state</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Learning rate</span>
              <span className="text-cyan-300">{job.learningRateNow}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Parallelism</span>
              <span className="text-slate-200">
                TP={job.trainingHyperparams.tensorParallelism} · PP={job.trainingHyperparams.pipelineParallelism}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Optimizer</span>
              <span className="text-slate-200">{job.trainingHyperparams.optimizer}</span>
            </div>
            {pipe && (
              <div className="flex justify-between">
                <span className="text-slate-400">Data / Tok</span>
                <span className="text-emerald-300">{pipe.dataCleanlinessPct}% · {pipe.tokenizerFertility} t/w</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-1 border-t border-white/[0.06]">
              <span className="text-slate-400">Stability</span>
              <span className={job.hadLossSpike ? 'text-amber-300 flex items-center gap-1' : 'text-emerald-400 flex items-center gap-1'}>
                {job.hadLossSpike ? <XCircle className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                {job.hadLossSpike ? 'Recovered' : 'Nominal'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">
        Advance time with the top HUD speed controls to watch data curation, pretraining, SFT, RL alignment, and evaluation complete live.
      </p>
    </div>
  );
};
