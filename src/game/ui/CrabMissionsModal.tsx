import React, { useEffect, useRef, useState } from 'react';
import {
  AutopilotTask,
  AutopilotTemplateId,
  CameraPresetId,
  CrabCamRecording,
  CrabMission,
  CrabMissionType,
  CrabRoomThemeId,
  GameState,
} from '../simulation/types';
import { CRAB_MISSION_CATALOG } from '../simulation/rules';
import { toDayStamp } from '../simulation/features';
import crabOpsScene from '../../assets/images/crab_field_ops_scene_1798358824829.jpg';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import { CrabAutopilotPanel } from './CrabAutopilotPanel';
import { CrabHqPanel } from './CrabHqPanel';
import { CrabCamStudioPanel } from './CrabCamStudioPanel';

export type CrabHubTab = 'ops' | 'autopilot' | 'hq' | 'crabcam';

interface CrabMissionsModalProps {
  gameState: GameState;
  initialTab?: CrabHubTab;
  onDispatch: (type: CrabMissionType, modelId: string) => void;
  onClaim: (missionId: string) => void;
  onOpenFieldOp?: (family: CrabMissionType, modelId: string) => void;
  onOpenSandbox: () => void;
  onStartAutopilot?: (templateId: AutopilotTemplateId, modelId: string, budgetCap: number, continueOnPartial: boolean) => void;
  onControlAutopilot?: (taskId: string, action: 'pause' | 'resume' | 'cancel' | 'step_now') => void;
  onCaptureAutopilot?: (task: AutopilotTask) => void;
  onEquipCosmetic?: (slot: 'outfit' | 'hat', id: string) => void;
  onEquipTheme?: (themeId: CrabRoomThemeId) => void;
  onTriggerEmote?: (emote: string) => void;
  onTriggerOfficeChaos?: () => void;
  onPublishRecording?: (recording: CrabCamRecording, title: string, caption: string, cameraPreset: CameraPresetId) => void;
  onUpdateTrim?: (recordingId: string, trimStart: number, trimEnd: number) => void;
  onDeleteRecording?: (recordingId: string) => void;
  onOpenClawFeed?: () => void;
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
        // Keep original asset if canvas fails
      }
    };
    img.src = '/assets/aistudio/images_e995c459.jpeg';
  }, []);

  return src;
}

export const CrabMissionsModal: React.FC<CrabMissionsModalProps> = ({
  gameState,
  initialTab = 'ops',
  onDispatch,
  onClaim,
  onOpenFieldOp,
  onOpenSandbox,
  onStartAutopilot,
  onControlAutopilot,
  onCaptureAutopilot,
  onEquipCosmetic,
  onEquipTheme,
  onTriggerEmote,
  onTriggerOfficeChaos,
  onPublishRecording,
  onUpdateTrim,
  onDeleteRecording,
  onOpenClawFeed,
  onClose,
}) => {
  const crabSrc = useTransparentCrab();
  const [hubTab, setHubTab] = useState<CrabHubTab>(initialTab);
  const agentModels = gameState.trainedModels.filter((m) => m.hasAgentHarness);
  const selectableModels = agentModels.length > 0 ? agentModels : gameState.trainedModels;
  const [selectedModelId, setSelectedModelId] = useState<string>(selectableModels[0]?.id || '');

  const isUnlocked = !!gameState.milestones?.firstAgentEscape;
  const missions: CrabMission[] = gameState.crabMissions || [];
  const activeCount = missions.filter((m) => m.status === 'running').length;
  const maxConcurrent = 2;
  const nowStamp = toDayStamp(gameState.currentDate);
  const cooldowns = gameState.crabMissionCooldowns || {};
  const catalogKeys: CrabMissionType[] = ['bug_bounty', 'data_crawl', 'safety_redteam'];

  return (
    <div
      className="fixed inset-0 z-[108] bg-black/88 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Autonomous Crab Agent Missions"
    >
      <div className="w-full max-w-4xl obsidian-shell rounded-2xl overflow-hidden my-auto max-h-[94dvh] flex flex-col">
        {/* Banner */}
        <div className="relative h-24 sm:h-28 shrink-0 overflow-hidden border-b border-white/[0.08]">
          <img
            src={crabOpsScene}
            alt="Crab agent field ops hub"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/70 to-transparent" />
          <div className="absolute inset-x-4 bottom-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#0d111a]/90 border border-white/[0.12] flex items-center justify-center shrink-0">
                <img
                  src={crabSrc}
                  alt="Crab Agent Mascot"
                  className="w-8 h-8 object-contain motion-safe-anim"
                  style={{ imageRendering: 'pixelated', animation: 'crabWalk 1.4s ease-in-out infinite' }}
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-white truncate">
                  Autonomous Crab Ops &amp; Field Missions
                </h2>
                <p className="text-[11px] text-slate-300 truncate">
                  Dispatch background runs or play hands-on Bug Bounty, Data Crawl &amp; Safety Red-Team ops
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Crab Missions"
              className="w-9 h-9 rounded-lg bg-[#090d16]/80 border border-white/[0.12] text-slate-300 hover:text-white cursor-pointer shrink-0 font-bold"
            >
              ×
            </button>
          </div>
        </div>

        <div className="px-4 py-2 border-b border-white/[0.08] bg-[#080b12] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {([
            ['ops', 'Field Ops'],
            ['autopilot', `Autopilot (${(gameState.autopilotTasks || []).filter((t) => t.status === 'running').length})`],
            ['hq', 'Crab HQ'],
            ['crabcam', `CrabCam (${(gameState.crabCamRecordings || []).length})`],
          ] as [CrabHubTab, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundManager.playClick();
                setHubTab(id);
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                hubTab === id
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                  : 'bg-transparent border-white/[0.08] text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {hubTab === 'autopilot' && onStartAutopilot && onControlAutopilot && onCaptureAutopilot ? (
            <CrabAutopilotPanel
              gameState={gameState}
              crabSrc={crabSrc}
              onStartTask={onStartAutopilot}
              onControlTask={onControlAutopilot}
              onCaptureTask={(task) => {
                onCaptureAutopilot(task);
                setHubTab('crabcam');
              }}
            />
          ) : hubTab === 'hq' && onEquipCosmetic && onEquipTheme && onTriggerEmote ? (
            <CrabHqPanel
              gameState={gameState}
              crabSrc={crabSrc}
              onEquipCosmetic={onEquipCosmetic}
              onEquipTheme={onEquipTheme}
              onTriggerEmote={onTriggerEmote}
              onTriggerOfficeChaos={onTriggerOfficeChaos}
            />
          ) : hubTab === 'crabcam' && onPublishRecording && onUpdateTrim && onDeleteRecording ? (
            <CrabCamStudioPanel
              gameState={gameState}
              crabSrc={crabSrc}
              onPublishRecording={onPublishRecording}
              onUpdateTrim={onUpdateTrim}
              onDeleteRecording={onDeleteRecording}
              onOpenClawFeed={onOpenClawFeed}
            />
          ) : !isUnlocked ? (
            <div className="obsidian-well rounded-2xl p-6 text-center space-y-3">
              <div className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300">
                Locked · Containment Required
              </div>
              <h3 className="text-sm font-bold text-white">
                Complete Your First Sandbox Escape to Unlock
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Train a model with an AI Agent Harness, run the offline OS Sandbox Escape test, and prove your crab agent can break out to unlock autonomous &amp; playable field operations.
              </p>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                  onOpenSandbox();
                }}
                className="min-h-[42px] px-5 rounded-xl bg-white hover:bg-slate-200 text-[#08090d] text-xs font-bold cursor-pointer"
              >
                Open Agent Sandbox →
              </button>
            </div>
          ) : (
            <>
              {missions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Active &amp; Completed Runs ({activeCount}/{maxConcurrent} slots running)
                  </div>
                  {missions.map((m) => {
                    const progressPct =
                      m.status === 'completed'
                        ? 100
                        : Math.max(
                            8,
                            Math.round(
                              ((m.totalDays - m.daysRemaining) / Math.max(1, m.totalDays)) * 100
                            )
                          );
                    return (
                      <div
                        key={m.id}
                        className={`obsidian-well rounded-xl p-3 border ${
                          m.status === 'completed' ? 'border-emerald-400/45' : 'border-white/[0.07]'
                        } space-y-2`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{m.title}</span>
                              {m.status === 'completed' && (
                                <span className="text-[10px] font-mono text-emerald-300">
                                  READY
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {m.modelName} · ${m.cashReward.toLocaleString()} · +{m.repReward}% Rep · +{m.benchmarkBoost} Bench
                            </div>
                          </div>
                          {m.status === 'completed' ? (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('medium');
                                soundManager.playSuccess();
                                onClaim(m.id);
                              }}
                              className="min-h-[36px] px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#08090d] text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              Claim Reward
                            </button>
                          ) : (
                            <span className="text-xs font-mono text-indigo-300 whitespace-nowrap">
                              {m.daysRemaining}d left
                            </span>
                          )}
                        </div>
                        <div className="relative h-8 rounded-full bg-white/[0.05] overflow-hidden flex items-center px-1">
                          <div
                            className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${
                              m.status === 'completed' ? 'bg-emerald-500/25' : 'bg-indigo-500/25'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                          <img
                            src={crabSrc}
                            alt=""
                            aria-hidden="true"
                            className="absolute w-8 h-8 object-contain motion-safe-anim transition-all duration-500"
                            style={{
                              left: `calc(${Math.min(93, progressPct)}% - 16px)`,
                              imageRendering: 'pixelated',
                              animation:
                                m.status === 'running' ? 'crabWalk 0.9s ease-in-out infinite' : 'none',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    Dispatch Background Run or Play Interactive Field Op
                  </span>
                  <select
                    value={selectedModelId}
                    onChange={(e) => setSelectedModelId(e.target.value)}
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-[#0b0e15] border border-white/[0.12] text-xs font-medium text-white"
                  >
                    {selectableModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (Score {m.benchmarks.overallScore})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {catalogKeys.map((key) => {
                    const tpl = CRAB_MISSION_CATALOG[key];
                    const full = activeCount >= maxConcurrent;
                    const cdUntil = cooldowns[key] || 0;
                    const cdLeft = Math.max(0, cdUntil - nowStamp);
                    const canAfford = gameState.infiniteCash || gameState.cash >= tpl.dispatchCost;
                    const disabled = full || !selectedModelId || cdLeft > 0 || !canAfford;

                    return (
                      <div
                        key={key}
                        className="rounded-xl p-3.5 bg-[#0b0e15] border border-white/[0.08] flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                            {tpl.badge}
                          </div>
                          <h4 className="text-sm font-bold text-white mt-1">{tpl.title}</h4>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            {tpl.description}
                          </p>
                        </div>
                        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                          <div className="text-[10px] font-mono text-slate-300 tabular-nums">
                            Fee: ${(tpl.dispatchCost / 1000).toFixed(1)}k · {tpl.days}d · ~${Math.round(tpl.baseCash / 1000)}k+
                          </div>
                          <div className="grid grid-cols-1 gap-1.5">
                            {onOpenFieldOp && (
                              <button
                                type="button"
                                disabled={!selectedModelId || cdLeft > 0 || !canAfford}
                                onClick={() => {
                                  triggerHaptic('medium');
                                  soundManager.playClick();
                                  onOpenFieldOp(key, selectedModelId);
                                }}
                                className={`min-h-[36px] w-full rounded-lg text-[11px] font-bold transition-colors ${
                                  !selectedModelId || cdLeft > 0 || !canAfford
                                    ? 'bg-white/[0.04] text-slate-500 cursor-not-allowed'
                                    : 'bg-cyan-400 hover:bg-cyan-300 text-[#08090d] cursor-pointer'
                                }`}
                              >
                                {cdLeft > 0 ? `Cooldown ${cdLeft}d` : 'Play Field Op'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => {
                                triggerHaptic('light');
                                soundManager.playClick();
                                onDispatch(key, selectedModelId);
                              }}
                              className={`min-h-[36px] w-full rounded-lg text-[11px] font-bold border transition-colors ${
                                disabled
                                  ? 'bg-white/[0.03] border-white/[0.06] text-slate-500 cursor-not-allowed'
                                  : 'bg-white/[0.08] border-white/[0.16] hover:bg-white/[0.16] text-white cursor-pointer'
                              }`}
                            >
                              {full
                                ? 'Slots Full (2/2)'
                                : cdLeft > 0
                                ? `Cooldown (${cdLeft}d)`
                                : !canAfford
                                ? `Need $${tpl.dispatchCost.toLocaleString()}`
                                : 'Auto-Deploy'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
