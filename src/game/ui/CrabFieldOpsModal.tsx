import React, { useEffect, useRef, useState } from 'react';
import { FieldOpInstance } from '../simulation/types';
import { evaluateFieldOp } from '../simulation/features';
import crabOpsScene from '../../assets/images/crab_field_ops_scene_1798358824829.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface CrabFieldOpsModalProps {
  op: FieldOpInstance;
  onUpdate: (next: FieldOpInstance) => void;
  onClaimAndClose: (finalOp: FieldOpInstance) => void;
  onCaptureFieldOp?: (finalOp: FieldOpInstance) => void;
  onClose: () => void;
}

function useTransparentCrab(): string {
  const [src, setSrc] = useState<string>('/assets/aistudio/images_e995c459.jpeg');
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] < 28 && d[i + 1] < 28 && d[i + 2] < 28) d[i + 3] = 0;
        }
        ctx.putImageData(frame, 0, 0);
        setSrc(canvas.toDataURL('image/png'));
      } catch {
        // Fallback to raw image
      }
    };
    img.src = '/assets/aistudio/images_e995c459.jpeg';
  }, []);

  return src;
}

export const CrabFieldOpsModal: React.FC<CrabFieldOpsModalProps> = ({
  op,
  onUpdate,
  onClaimAndClose,
  onCaptureFieldOp,
  onClose,
}) => {
  const crabSrc = useTransparentCrab();

  const toggleInspect = (id: string) => {
    soundManager.playClick();
    triggerHaptic('light');
    if (op.inspectedIds.includes(id)) return;
    onUpdate({
      ...op,
      inspectedIds: [...op.inspectedIds, id],
      verificationLog: [
        ...op.verificationLog,
        `Inspected artifact: ${op.evidence.find((e) => e.id === id)?.label || id}`,
      ],
    });
  };

  const submitEvaluation = () => {
    if (!op.selectedOptionId) return;
    const evaluated = evaluateFieldOp(op);
    if (evaluated.testPassed) {
      soundManager.playSuccess();
      triggerHaptic('heavy');
    } else {
      soundManager.playWarning();
      triggerHaptic('medium');
    }
    onUpdate(evaluated);
  };

  const familyLabel =
    op.family === 'bug_bounty'
      ? 'Bug Bounty Investigation'
      : op.family === 'data_crawl'
      ? 'Dataset Curation Op'
      : 'Safety Red-Team Audit';

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#06070c]/94 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={op.title}
    >
      <div className="w-full max-w-4xl obsidian-shell rounded-2xl overflow-hidden border border-cyan-400/25 my-auto max-h-[94dvh] flex flex-col">
        {/* 16:9 Scene Banner */}
        <div className="relative h-28 sm:h-36 shrink-0 overflow-hidden border-b border-white/[0.08]">
          <img
            src={crabOpsScene}
            alt="Autonomous crab field operations terminal"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/60 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#090d16]/90 border border-white/[0.14] flex items-center justify-center shrink-0">
                <img
                  src={crabSrc}
                  alt="Crab Agent"
                  className="w-9 h-9 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
                  {familyLabel} · {op.modelName}
                </div>
                <h2 className="text-base sm:text-xl font-bold text-white truncate">{op.title}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Field Op"
              className="w-9 h-9 rounded-lg bg-[#090d16]/80 border border-white/[0.12] text-slate-300 hover:text-white cursor-pointer shrink-0 font-bold"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">{op.brief}</p>

          {op.step !== 'result' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Step 1: Inspect Evidence */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <span>1. Inspect Evidence</span>
                  <span className="text-cyan-300">
                    {op.inspectedIds.length}/{op.evidence.length} scanned
                  </span>
                </div>
                <div className="space-y-2">
                  {op.evidence.map((ev) => {
                    const inspected = op.inspectedIds.includes(ev.id);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => toggleInspect(ev.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          inspected
                            ? ev.isIssue
                              ? 'bg-rose-500/[0.08] border-rose-400/40'
                              : ev.isDuplicate
                              ? 'bg-amber-500/[0.08] border-amber-400/35'
                              : 'bg-cyan-500/[0.08] border-cyan-400/35'
                            : 'bg-white/[0.02] border-white/[0.08] hover:border-white/[0.2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-white">
                            {ev.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {inspected
                              ? ev.isIssue
                                ? 'ISSUE'
                                : ev.isDuplicate
                                ? 'DUP'
                                : 'VERIFIED'
                              : 'Tap to inspect'}
                          </span>
                        </div>
                        {inspected && (
                          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                            {ev.snippet}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Select Resolution */}
              <div className="space-y-2.5 flex flex-col">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  2. Submit Fix / Curation Plan
                </div>
                <div className="space-y-2 flex-1">
                  {op.options.map((opt) => {
                    const selected = op.selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          onUpdate({ ...op, selectedOptionId: opt.id });
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-indigo-500/15 border-indigo-400/60'
                            : 'bg-white/[0.02] border-white/[0.08] hover:border-white/[0.2]'
                        }`}
                      >
                        <div className="text-xs font-bold text-white">{opt.label}</div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={!op.selectedOptionId}
                  onClick={submitEvaluation}
                  className={`min-h-[42px] w-full rounded-xl text-xs font-bold transition-colors ${
                    op.selectedOptionId
                      ? 'bg-white hover:bg-slate-200 text-[#08090d] cursor-pointer'
                      : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Run Verification Suite
                </button>
              </div>
            </div>
          ) : (
            <div className="obsidian-well rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div
                    className={`text-[11px] font-mono uppercase tracking-[0.2em] ${
                      op.testPassed ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {op.testPassed ? 'Field Op Verified' : 'Partial / Incomplete Result'}
                  </div>
                  <div className="text-2xl font-mono font-bold text-white tabular-nums mt-0.5">
                    Score: {op.score}/100
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onCaptureFieldOp && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onCaptureFieldOp(op);
                      }}
                      className="min-h-[42px] px-3.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-100 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Send to CrabCam
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onClaimAndClose(op)}
                    className={`min-h-[42px] px-5 rounded-xl text-xs font-bold cursor-pointer ${
                      op.testPassed
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-[#08090d]'
                        : 'bg-white hover:bg-slate-200 text-[#08090d]'
                    }`}
                  >
                    {op.rewardClaimed ? 'Close Report' : op.cashReward > 0 ? `Claim $${op.cashReward.toLocaleString()}` : 'Close Report'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-2.5">
                  <div className="text-[10px] text-slate-400">Cash</div>
                  <div className="text-emerald-300 font-bold tabular-nums">
                    +${op.cashReward.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-2.5">
                  <div className="text-[10px] text-slate-400">Reputation</div>
                  <div className="text-indigo-300 font-bold tabular-nums">+{op.repReward}%</div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-2.5">
                  <div className="text-[10px] text-slate-400">Benchmark</div>
                  <div className="text-cyan-300 font-bold tabular-nums">+{op.benchmarkBoost}</div>
                </div>
              </div>

              <div className="space-y-1 max-h-32 overflow-y-auto pt-2 border-t border-white/[0.06]">
                {op.verificationLog.map((line, i) => (
                  <div key={i} className="text-[11px] font-mono text-slate-300">
                    &gt; {line}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
