import React, { useState } from 'react';
import { AutopilotTask, AutopilotTemplateId, GameState } from '../simulation/types';
import { AUTOPILOT_TEMPLATES } from '../simulation/extendedFeatures';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';

interface CrabAutopilotPanelProps {
  gameState: GameState;
  crabSrc: string;
  onStartTask: (templateId: AutopilotTemplateId, modelId: string, budgetCap: number, continueOnPartial: boolean) => void;
  onControlTask: (taskId: string, action: 'pause' | 'resume' | 'cancel' | 'step_now') => void;
  onCaptureTask: (task: AutopilotTask) => void;
}

export const CrabAutopilotPanel: React.FC<CrabAutopilotPanelProps> = ({
  gameState,
  crabSrc,
  onStartTask,
  onControlTask,
  onCaptureTask,
}) => {
  const models = gameState.trainedModels;
  const [templateId, setTemplateId] = useState<AutopilotTemplateId>('demo_readiness');
  const [modelId, setModelId] = useState<string>(models[0]?.id || '');
  const [budgetCap, setBudgetCap] = useState<number>(4500);
  const [continueOnPartial, setContinueOnPartial] = useState<boolean>(false);

  const selectedTpl = AUTOPILOT_TEMPLATES.find((t) => t.id === templateId) || AUTOPILOT_TEMPLATES[0];
  const activeModel = models.find((m) => m.id === modelId) || models[0];
  const tasks = gameState.autopilotTasks || [];
  const history = gameState.autopilotHistory || [];

  const needsHarnessBlock = selectedTpl.requiresHarness && !!activeModel && !activeModel.hasAgentHarness;

  const moodLabel = (mood: AutopilotTask['mood']) =>
    mood === 'celebrating' ? 'Celebrating' : mood === 'confused' ? 'Puzzled' : mood === 'blocked' ? 'Blocked' : mood === 'reporting' ? 'Reporting' : 'Focused';

  return (
    <div className="space-y-4">
      {/* Queue new autonomous task */}
      <div className="obsidian-card rounded-2xl p-4 space-y-3 border border-cyan-400/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
              Persistent Task Terminal
            </div>
            <h3 className="text-sm font-bold text-white">Assign Autonomous Crab Job</h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Advances automatically on simulation ticks
          </span>
        </div>

        {models.length === 0 ? (
          <div className="obsidian-well rounded-xl p-4 text-center text-xs text-slate-400">
            Train at least one model in Model Lab to assign autonomous Crab Autopilot task chains.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AUTOPILOT_TEMPLATES.map((tpl) => {
                const active = tpl.id === templateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setTemplateId(tpl.id);
                      setBudgetCap(tpl.recommendedBudget);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400/50 text-white'
                        : 'bg-[#090d16] border-white/[0.08] text-slate-300 hover:border-white/[0.2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{tpl.title}</span>
                      {tpl.requiresHarness && (
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 border border-violet-400/30">
                          Harness
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{tpl.objective}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <label className="block space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Target Model</span>
                <select
                  value={activeModel?.id || ''}
                  onChange={(e) => setModelId(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#090d16] border border-white/[0.12] px-2.5 text-xs text-white"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.benchmarks.overallScore} pts{m.hasAgentHarness ? ' · Agent' : ''})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Max Budget ($)</span>
                <input
                  type="number"
                  min={500}
                  max={100000}
                  step={500}
                  value={budgetCap}
                  onChange={(e) => setBudgetCap(Math.max(500, Math.min(100000, Number(e.target.value) || 500)))}
                  className="w-full h-9 rounded-lg bg-[#090d16] border border-white/[0.12] px-2.5 text-xs font-mono text-white"
                />
              </label>

              <div className="flex flex-col justify-end gap-1">
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none pb-1.5">
                  <input
                    type="checkbox"
                    checked={continueOnPartial}
                    onChange={(e) => setContinueOnPartial(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  Continue after partial failure
                </label>
              </div>
            </div>

            {needsHarnessBlock && (
              <div className="text-[11px] text-amber-300 font-mono bg-amber-500/10 border border-amber-400/30 rounded-lg px-3 py-2">
                Selected task requires an AI Agent Harness on {activeModel.name}.
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="text-[11px] font-mono text-slate-400">
                4 sequential steps · Rec. budget ${selectedTpl.recommendedBudget.toLocaleString()}
              </div>
              <button
                type="button"
                disabled={needsHarnessBlock || !activeModel}
                onClick={() => {
                  if (!activeModel) return;
                  triggerHaptic('medium');
                  soundManager.playClick();
                  onStartTask(templateId, activeModel.id, budgetCap, continueOnPartial);
                }}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  needsHarnessBlock
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-cyan-400 hover:bg-cyan-300 text-[#070a12] cursor-pointer'
                }`}
              >
                Dispatch Autopilot
              </button>
            </div>
          </>
        )}
      </div>

      {/* Active Queue */}
      {tasks.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Active &amp; Recent Assignments ({tasks.length})
          </div>
          {tasks.map((task) => {
            const doneCount = task.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length;
            const pct = Math.round((doneCount / Math.max(1, task.steps.length)) * 100);
            const isFinished = task.status === 'completed' || task.status === 'partial' || task.status === 'failed' || task.status === 'cancelled';
            return (
              <div key={task.id} className="obsidian-well rounded-2xl p-4 space-y-3 border border-white/[0.08]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={crabSrc}
                      alt="Crab Mascot"
                      className="w-8 h-8 object-contain shrink-0"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-white">{task.title}</span>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.07] text-cyan-200">
                          {task.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Mood: {moodLabel(task.mood)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">{task.statusLine}</div>
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 shrink-0 text-right">
                    <div>{task.modelName}</div>
                    <div>
                      ${task.spentSoFar.toLocaleString()} / ${task.budgetCap.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      task.status === 'completed'
                        ? 'bg-emerald-400'
                        : task.status === 'failed'
                        ? 'bg-rose-400'
                        : 'bg-cyan-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {task.steps.map((s) => (
                    <div
                      key={s.id}
                      className="px-2.5 py-1.5 rounded-lg bg-[#080b12] border border-white/[0.06] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-200 truncate">{s.label}</div>
                        <div className="text-[10px] text-slate-500 truncate">{s.detail}</div>
                      </div>
                      <span
                        className={`text-[9px] font-mono uppercase shrink-0 ${
                          s.status === 'passed'
                            ? 'text-emerald-300'
                            : s.status === 'failed' || s.status === 'blocked'
                            ? 'text-rose-300'
                            : s.status === 'running'
                            ? 'text-cyan-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {task.status === 'running' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onControlTask(task.id, 'step_now')}
                        className="min-h-[32px] px-3 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Advance Step
                      </button>
                      <button
                        type="button"
                        onClick={() => onControlTask(task.id, 'pause')}
                        className="min-h-[32px] px-3 rounded-lg bg-white/[0.06] border border-white/[0.12] text-slate-200 text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        Pause
                      </button>
                      <button
                        type="button"
                        onClick={() => onControlTask(task.id, 'cancel')}
                        className="min-h-[32px] px-3 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {task.status === 'paused' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onControlTask(task.id, 'resume')}
                        className="min-h-[32px] px-3 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => onControlTask(task.id, 'cancel')}
                        className="min-h-[32px] px-3 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {isFinished && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onCaptureTask(task);
                      }}
                      className="min-h-[32px] px-3 rounded-lg bg-violet-500/20 border border-violet-400/40 text-violet-100 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Send Replay to CrabCam
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="obsidian-well rounded-2xl p-3 space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Completed Report Ledger ({history.length})
          </div>
          {history.slice(0, 5).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1 border-b last:border-b-0 border-white/[0.06]">
              <span className="text-slate-200 font-medium">{r.title} · {r.modelName}</span>
              <span className="font-mono text-slate-400">
                {r.outcome.toUpperCase()} · ${r.spent.toLocaleString()} · #{r.checksum.slice(0, 6)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
