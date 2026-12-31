import {
  AutopilotReport,
  AutopilotStep,
  AutopilotTask,
  AutopilotTemplateId,
  CameraPresetId,
  ClawFeedCategory,
  ClawFeedComment,
  ClawFeedPost,
  CrabCamEvent,
  CrabCamRecording,
  CrabHqState,
  CrabRoomThemeId,
  CrabScrapbookEntry,
  CustomerStoryConfig,
  CustomerStoryId,
  CustomerStoryRun,
  GameDate,
  GameState,
  HackathonBreakdown,
  HackathonId,
  HackathonRecord,
  HackathonRivalEntry,
  HackathonTier,
  OfficeChaosEvent,
  OfficeChaosId,
  RivalShowdownEncounter,
  RivalShowdownRecord,
  ShowdownChoice,
  ShowdownType,
  TrainedModel,
} from './types';
import { toDayStamp } from './features';

function hashStr(input: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function totalFleetGpus(state: GameState): number {
  return state.hardwareInventory.reduce(
    (s, h) => s + Math.max(0, (h.quantityOwned || 0) + (h.quantityRented || 0)),
    0
  );
}

// ============================================================================
// FEATURE 7 — CRAB AUTOPILOT: Persistent Autonomous Task Board
// ============================================================================

export interface AutopilotTemplateMeta {
  id: AutopilotTemplateId;
  title: string;
  objective: string;
  recommendedBudget: number;
  requiresHarness: boolean;
  steps: { id: string; label: string; baseCost: number }[];
}

export const AUTOPILOT_TEMPLATES: AutopilotTemplateMeta[] = [
  {
    id: 'demo_readiness',
    title: 'Prepare Tomorrow’s Model Demo',
    objective: 'Inspect latest benchmarks, run sanity validation, verify demo compute headroom, and compile a readiness brief.',
    recommendedBudget: 4500,
    requiresHarness: false,
    steps: [
      { id: 'inspect_bench', label: 'Inspect model benchmark report', baseCost: 600 },
      { id: 'run_validation', label: 'Run bounded validation suite', baseCost: 1400 },
      { id: 'check_compute', label: 'Check cluster compute headroom', baseCost: 900 },
      { id: 'prepare_brief', label: 'Compile readiness summary', baseCost: 800 },
    ],
  },
  {
    id: 'rack_health_audit',
    title: 'Datacenter Rack Health Audit',
    objective: 'Probe thermal sensors, check fan/cooling tier margin, inspect power headroom, and flag degraded GPUs.',
    recommendedBudget: 3500,
    requiresHarness: false,
    steps: [
      { id: 'probe_thermals', label: 'Read rack thermal sensors', baseCost: 500 },
      { id: 'check_cooling', label: 'Audit cooling margin', baseCost: 800 },
      { id: 'verify_power', label: 'Verify power distribution', baseCost: 700 },
      { id: 'health_report', label: 'Publish cluster health report', baseCost: 700 },
    ],
  },
  {
    id: 'dataset_quality_report',
    title: 'Dataset Quality & Contamination Sweep',
    objective: 'Scan dataset ratios, deduplicate shards, verify license tags, and emit a balanced corpus summary.',
    recommendedBudget: 5000,
    requiresHarness: true,
    steps: [
      { id: 'scan_ratios', label: 'Audit dataset blend proportions', baseCost: 900 },
      { id: 'dedup_shards', label: 'Detect near-duplicate clusters', baseCost: 1600 },
      { id: 'verify_tags', label: 'Check source provenance tags', baseCost: 1100 },
      { id: 'emit_report', label: 'Compile dataset quality score', baseCost: 900 },
    ],
  },
  {
    id: 'regression_sweep',
    title: 'Nightly Agent Regression Sweep',
    objective: 'Execute tool-use tests, safety guardrails, latency probes, and record pass/fail diffs.',
    recommendedBudget: 6200,
    requiresHarness: true,
    steps: [
      { id: 'tool_tests', label: 'Run tool-calling smoke tests', baseCost: 1500 },
      { id: 'safety_checks', label: 'Verify safety refusal checks', baseCost: 1500 },
      { id: 'latency_probe', label: 'Measure p95 decode latency', baseCost: 1200 },
      { id: 'diff_report', label: 'Archive regression summary', baseCost: 1000 },
    ],
  },
];

export function createAutopilotTask(
  state: GameState,
  templateId: AutopilotTemplateId,
  modelId: string,
  budgetCap: number,
  continueOnPartial: boolean
): { task?: AutopilotTask; error?: string } {
  const tpl = AUTOPILOT_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return { error: 'Unknown task template.' };
  const model = state.trainedModels.find((m) => m.id === modelId);
  if (!model) return { error: 'Train or select a valid model first.' };
  if (tpl.requiresHarness && !model.hasAgentHarness) {
    return { error: `${tpl.title} requires a model with an AI Agent Harness.` };
  }
  const safeCap = clamp(Math.round(budgetCap), 500, 100000);
  if (!state.infiniteCash && state.cash < tpl.steps[0].baseCost) {
    return { error: `Need at least $${tpl.steps[0].baseCost.toLocaleString()} to start step 1.` };
  }
  const dayStamp = toDayStamp(state.currentDate);
  const id = `ap_${templateId}_${model.id}_${dayStamp}_${(state.autopilotHistory?.length || 0) + (state.autopilotTasks?.length || 0) + 1}`;
  const steps: AutopilotStep[] = tpl.steps.map((s, idx) => ({
    id: `${id}_${s.id}`,
    label: s.label,
    status: idx === 0 ? 'running' : 'pending',
    detail: idx === 0 ? 'Queued and preparing telemetry...' : 'Waiting for prior step.',
    computeCost: s.baseCost,
  }));
  const checksum = hashStr(`${id}|${model.id}|${safeCap}|${state.currentDate.year}-${state.currentDate.month}-${state.currentDate.day}`);
  return {
    task: {
      id,
      templateId,
      title: tpl.title,
      objective: tpl.objective,
      modelId: model.id,
      modelName: model.name,
      budgetCap: safeCap,
      spentSoFar: 0,
      continueOnPartial,
      status: 'running',
      currentStepIndex: 0,
      steps,
      mood: 'focused',
      statusLine: `Crab started "${steps[0].label}" using ${model.name}.`,
      startedDate: { ...state.currentDate },
      checksum,
    },
  };
}

export function advanceAutopilotTaskStep(
  state: GameState,
  task: AutopilotTask
): { updated: AutopilotTask; costCharged: number; report?: AutopilotReport; eventsAdded: CrabCamEvent[] } {
  if (task.status !== 'running') return { updated: task, costCharged: 0, eventsAdded: [] };
  const idx = task.currentStepIndex;
  if (idx >= task.steps.length) {
    const passedCount = task.steps.filter((s) => s.status === 'passed').length;
    const outcome: AutopilotTask['status'] =
      passedCount === task.steps.length ? 'completed' : passedCount > 0 ? 'partial' : 'failed';
    const updated: AutopilotTask = {
      ...task,
      status: outcome,
      mood: outcome === 'completed' ? 'celebrating' : 'reporting',
      statusLine:
        outcome === 'completed'
          ? `All ${task.steps.length} steps passed cleanly.`
          : `${passedCount}/${task.steps.length} steps passed (${outcome}).`,
    };
    return {
      updated,
      costCharged: 0,
      eventsAdded: [],
      report: {
        id: task.id,
        templateId: task.templateId,
        title: task.title,
        modelName: task.modelName,
        outcome,
        spent: task.spentSoFar,
        summary: updated.statusLine,
        date: { ...state.currentDate },
        checksum: task.checksum,
      },
    };
  }

  const step = task.steps[idx];
  const model = state.trainedModels.find((m) => m.id === task.modelId);
  const gpus = totalFleetGpus(state);
  const nextSpent = task.spentSoFar + step.computeCost;
  const tpl = AUTOPILOT_TEMPLATES.find((t) => t.id === task.templateId);

  let stepStatus: AutopilotStep['status'] = 'passed';
  let detail = '';
  let mood: AutopilotTask['mood'] = 'focused';
  const eventsAdded: CrabCamEvent[] = [];

  if (!model) {
    stepStatus = 'blocked';
    detail = 'Target model no longer exists in inventory.';
    mood = 'confused';
  } else if (tpl?.requiresHarness && !model.hasAgentHarness) {
    stepStatus = 'blocked';
    detail = 'Agent harness missing during execution.';
    mood = 'blocked';
  } else if (nextSpent > task.budgetCap) {
    stepStatus = 'blocked';
    detail = `Budget cap reached ($${task.budgetCap.toLocaleString()}). Step halted.`;
    mood = 'blocked';
  } else if (!state.infiniteCash && state.cash < step.computeCost) {
    stepStatus = 'blocked';
    detail = 'Insufficient company cash to pay compute cost.';
    mood = 'blocked';
  } else if (task.templateId === 'rack_health_audit' && gpus === 0) {
    stepStatus = 'blocked';
    detail = 'No GPUs owned or rented to inspect.';
    mood = 'confused';
  } else {
    // Deterministic capability check from real model stats
    const b = model.benchmarks;
    const score =
      task.templateId === 'regression_sweep'
        ? b.coding * 0.45 + b.safety * 0.35 + (model.hasAgentHarness ? 18 : 0)
        : task.templateId === 'dataset_quality_report'
        ? b.mmlu * 0.4 + b.reasoning * 0.35 + (model.hasAgentHarness ? 16 : 0)
        : task.templateId === 'rack_health_audit'
        ? 62 + Math.min(30, gpus * 3) + (state.coolingTier === 'liquid' ? 12 : state.coolingTier === 'airflow' ? 6 : 0)
        : b.overallScore * 0.75 + Math.min(20, gpus * 2);

    const threshold = 48 + idx * 5;
    if (score >= threshold) {
      stepStatus = 'passed';
      detail = `Verified (${Math.round(score)} capability vs ${threshold} target).`;
      mood = 'focused';
    } else {
      stepStatus = 'failed';
      detail = `Below target (${Math.round(score)} vs ${threshold}). Upgrade model or harness.`;
      mood = 'confused';
    }
  }

  const charged = stepStatus === 'blocked' ? 0 : step.computeCost;
  const newSteps = task.steps.map((s, i) => {
    if (i === idx) return { ...s, status: stepStatus, detail };
    if (i === idx + 1 && (stepStatus === 'passed' || task.continueOnPartial)) {
      return { ...s, status: 'running' as const, detail: 'Active...' };
    }
    return s;
  });

  eventsAdded.push({
    t: idx * 3 + 1,
    label: step.label,
    detail,
    kind: stepStatus === 'passed' ? 'action' : stepStatus === 'blocked' ? 'obstacle' : 'mistake',
  });

  const haltNow = (stepStatus === 'blocked' || (stepStatus === 'failed' && !task.continueOnPartial)) || idx + 1 >= newSteps.length;
  if (haltNow) {
    const passedCount = newSteps.filter((s) => s.status === 'passed').length;
    const outcome: 'completed' | 'partial' | 'failed' =
      passedCount === newSteps.length ? 'completed' : passedCount > 0 ? 'partial' : 'failed';
    const statusLine =
      outcome === 'completed'
        ? `Crab finished "${task.title}" — ${passedCount}/${newSteps.length} passed.`
        : `Crab stopped on "${step.label}" — ${passedCount}/${newSteps.length} passed.`;
    const updated: AutopilotTask = {
      ...task,
      steps: newSteps,
      spentSoFar: task.spentSoFar + charged,
      currentStepIndex: idx + 1,
      status: outcome,
      mood: outcome === 'completed' ? 'celebrating' : outcome === 'partial' ? 'reporting' : 'blocked',
      statusLine,
    };
    return {
      updated,
      costCharged: charged,
      eventsAdded,
      report: {
        id: task.id,
        templateId: task.templateId,
        title: task.title,
        modelName: task.modelName,
        outcome,
        spent: updated.spentSoFar,
        summary: statusLine,
        date: { ...state.currentDate },
        checksum: task.checksum,
      },
    };
  }

  return {
    updated: {
      ...task,
      steps: newSteps,
      spentSoFar: task.spentSoFar + charged,
      currentStepIndex: idx + 1,
      mood,
      statusLine: `${step.label}: ${stepStatus}. Next: ${newSteps[idx + 1].label}.`,
    },
    costCharged: charged,
    eventsAdded,
  };
}

// ============================================================================
// FEATURE 8 — CRABCAM + CLAWFEED: Deterministic Replay Studio & Social Feed
// ============================================================================

export function createCrabCamRecording(params: {
  sourceActivityId: string;
  sourceType: CrabCamRecording['sourceType'];
  title: string;
  category: ClawFeedCategory;
  outcomeLabel: string;
  succeeded: boolean;
  difficulty: number;
  events: CrabCamEvent[];
  date: GameDate;
}): CrabCamRecording {
  const safeEvents: CrabCamEvent[] =
    params.events.length > 0
      ? params.events
      : [
          { t: 0, label: 'Run Started', detail: params.title, kind: 'start' },
          { t: 4, label: 'Outcome Recorded', detail: params.outcomeLabel, kind: params.succeeded ? 'complete' : 'mistake' },
        ];
  const highlightIndices = safeEvents
    .map((e, i) => (e.kind === 'breakthrough' || e.kind === 'obstacle' || e.kind === 'mistake' || e.kind === 'complete' ? i : -1))
    .filter((i) => i >= 0);
  const checksum = hashStr(`${params.sourceActivityId}|${params.succeeded}|${safeEvents.map((e) => e.label).join(',')}`);
  return {
    id: `rec_${hashStr(params.sourceActivityId + '_' + params.sourceType)}`,
    sourceActivityId: params.sourceActivityId,
    sourceType: params.sourceType,
    title: params.title,
    category: params.category,
    outcomeLabel: params.outcomeLabel,
    succeeded: params.succeeded,
    difficulty: clamp(Math.round(params.difficulty), 1, 5),
    events: safeEvents,
    highlightIndices: highlightIndices.length > 0 ? highlightIndices : [0],
    trimStart: 0,
    trimEnd: Math.max(0, safeEvents.length - 1),
    cameraPreset: 'follow',
    caption: params.succeeded
      ? `Verified run: ${params.title} — ${params.outcomeLabel}.`
      : `Real attempt: ${params.title} — ${params.outcomeLabel}. Sharing lessons learned.`,
    checksum,
    recordedDate: { ...params.date },
  };
}

export function buildClawFeedPostFromRecording(
  state: GameState,
  recording: CrabCamRecording,
  caption: string,
  title: string,
  cameraPreset: CameraPresetId
): { post: ClawFeedPost; alreadyRewarded: boolean } {
  const alreadyRewarded = (state.rewardedClawFeedSourceIds || []).includes(recording.sourceActivityId);
  const clippedCount = Math.max(1, recording.trimEnd - recording.trimStart + 1);
  const durationSec = Math.min(45, clippedCount * 3 + 2);
  const seed = parseInt(recording.checksum, 16) || 1;
  // Funny failures can get good views, but never falsely boost technical reputation or mint cash
  const noveltyBoost = recording.succeeded ? 1.0 : 1.18;
  const rawViews = Math.round((850 + recording.difficulty * 620 + (state.brandAwareness || 0) * 18 + (seed % 700)) * noveltyBoost);
  const views = alreadyRewarded ? Math.round(rawViews * 0.25) : rawViews;
  const watchThroughPct = clamp(Math.round(52 + recording.difficulty * 6 + (seed % 18) - Math.max(0, durationSec - 20)), 28, 92);
  const likes = Math.round(views * (recording.succeeded ? 0.095 : 0.115));
  const shares = Math.round(likes * 0.16);
  const brandDelta = alreadyRewarded ? 0 : clamp(Math.round(recording.difficulty * (recording.succeeded ? 1.4 : 0.8)), 0, 5);
  const leadsGenerated =
    alreadyRewarded || !recording.succeeded ? 0 : clamp(Math.floor(recording.difficulty / 2) + (state.brandAwareness >= 35 ? 1 : 0), 1, 3);

  const comments: ClawFeedComment[] = recording.succeeded
    ? [
        {
          id: `c_${recording.id}_1`,
          author: 'Maya Lin',
          handle: '@mayabuilds',
          role: 'developer',
          text: `Clean ${cameraPreset.replace('_', ' ')} framing! What harness config ran this?`,
          opportunityType: 'none',
        },
        {
          id: `c_${recording.id}_2`,
          author: 'Northstar Logistics',
          handle: '@northstar_ai',
          role: 'customer',
          text: 'Our ops team wants a quick pilot demo after seeing this run.',
          opportunityType: 'demo_request',
          opportunityClaimed: false,
        },
      ]
    : [
        {
          id: `c_${recording.id}_1`,
          author: 'Kieran Patel',
          handle: '@benchmarker',
          role: 'researcher',
          text: 'Respect for posting the real failure instead of cherry-picking.',
          opportunityType: 'benchmark_challenge',
          opportunityClaimed: false,
        },
        {
          id: `c_${recording.id}_2`,
          author: 'PixelCrab Fan',
          handle: '@clawclub',
          role: 'fan',
          text: 'That crab pause right before the blocker was iconic.',
          opportunityType: 'none',
        },
      ];

  const post: ClawFeedPost = {
    id: `cf_${recording.id}_${Date.now()}`,
    sourceActivityId: recording.sourceActivityId,
    recordingId: recording.id,
    author: state.companyName,
    handle: `@${state.companyName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'apexai'}`,
    isPlayer: true,
    category: recording.category,
    tag: recording.category.replace('_', ''),
    title: title.trim() || recording.title,
    caption: caption.trim() || recording.caption,
    outcomeLabel: recording.outcomeLabel,
    cameraPreset,
    durationSec,
    checksum: recording.checksum,
    views,
    likes,
    shares,
    watchThroughPct,
    brandDelta,
    leadsGenerated,
    rewardClaimed: !alreadyRewarded,
    comments,
    postedDate: { ...state.currentDate },
  };
  return { post, alreadyRewarded };
}

export const INITIAL_CLAWFEED_POSTS: ClawFeedPost[] = [
  {
    id: 'cf_seed_rival_1',
    sourceActivityId: 'seed_rival_post_1',
    author: 'OpenClaw Lab',
    handle: '@openclaw_mascot',
    isPlayer: false,
    category: 'build_in_public',
    tag: 'weeklychallenge',
    title: 'Weekly Challenge: Tiny Model Sprint',
    caption: 'Can any lab clear a multi-step eval under 16B active parameters? Tag #EfficiencyCup in ClawFeed.',
    outcomeLabel: 'Simulated Community Post',
    cameraPreset: 'wide',
    durationSec: 12,
    checksum: 'seed0001',
    views: 14820,
    likes: 1240,
    shares: 312,
    watchThroughPct: 74,
    brandDelta: 0,
    leadsGenerated: 0,
    rewardClaimed: true,
    comments: [
      {
        id: 'cf_seed_c1',
        author: 'Sora Dev',
        handle: '@soradev',
        role: 'developer',
        text: 'Already warming up our LoRA checkpoint for this weekend!',
        opportunityType: 'none',
      },
    ],
    postedDate: { year: 2025, month: 6, day: 12 },
  },
];

// ============================================================================
// FEATURE 9 — CRAB HQ: Strictly Visual Cosmetics, Themes & Scrapbook
// ============================================================================

export interface CrabCosmeticDef {
  id: string;
  slot: 'outfit' | 'hat';
  name: string;
  desc: string;
  unlockHint: string;
  cssAccent: string;
}

export const CRAB_COSMETICS: CrabCosmeticDef[] = [
  { id: 'outfit_classic', slot: 'outfit', name: 'Terracotta Shell', desc: 'Original pixel mascot armor.', unlockHint: 'Unlocked by default', cssAccent: 'border-orange-400/50 bg-orange-500/10' },
  { id: 'outfit_labcoat', slot: 'outfit', name: 'Research Coat', desc: 'Crisp ivory lab sleeve badge (visual only).', unlockHint: 'Run 1 Breakthrough Experiment', cssAccent: 'border-cyan-400/50 bg-cyan-500/10' },
  { id: 'outfit_obsidian', slot: 'outfit', name: 'Obsidian SRE Jacket', desc: 'Midnight ops trim from stabilized clusters.', unlockHint: 'Stabilize 1 Blackout Protocol', cssAccent: 'border-indigo-400/50 bg-indigo-500/10' },
  { id: 'hat_none', slot: 'hat', name: 'No Accessory', desc: 'Classic unobstructed pixel silhouette.', unlockHint: 'Unlocked by default', cssAccent: 'border-slate-500/40 bg-slate-800/40' },
  { id: 'hat_hardhat', slot: 'hat', name: 'Data-Center Hard Hat', desc: 'Safety helmet badge for rack audits.', unlockHint: 'Complete 1 Crab Field Op', cssAccent: 'border-amber-400/50 bg-amber-500/10' },
  { id: 'hat_crown', slot: 'hat', name: 'Gauntlet Crown', desc: 'Tiny championship glint for Arena winners.', unlockHint: 'Win 1 Blind Gauntlet or Hackathon', cssAccent: 'border-yellow-400/60 bg-yellow-500/15' },
  { id: 'hat_sticker', slot: 'hat', name: 'Mystery Sticker Patch', desc: 'Curious souvenir from an office mystery box.', unlockHint: 'Resolve Mystery Package Office Chaos', cssAccent: 'border-fuchsia-400/50 bg-fuchsia-500/10' },
];

export const CRAB_ROOM_THEMES: { id: CrabRoomThemeId; name: string; desc: string; unlockHint: string; gradient: string }[] = [
  { id: 'garage', name: 'Startup Garage', desc: 'Warm tungsten desk lamp & concrete floor.', unlockHint: 'Default', gradient: 'from-amber-950/50 via-[#0d111a] to-[#080b12]' },
  { id: 'research_lab', name: 'Research Wing', desc: 'Cool glass walls & quiet whiteboards.', unlockHint: 'Unlock 3 research nodes', gradient: 'from-cyan-950/50 via-[#0c1320] to-[#080b12]' },
  { id: 'datacenter', name: 'Cold Aisle Bay', desc: 'Crisp emerald rack lights & humming airflow.', unlockHint: 'Own 8+ GPUs', gradient: 'from-emerald-950/50 via-[#0a1418] to-[#080b12]' },
  { id: 'launch_stage', name: 'Keynote Green Room', desc: 'Spotlight beams before the big reveal.', unlockHint: 'Run 1 Keynote Demo', gradient: 'from-violet-950/50 via-[#100d1f] to-[#080b12]' },
  { id: 'championship', name: 'Trophy Lounge', desc: 'Obsidian showcase bathed in gold rim light.', unlockHint: 'Win 1 Arena Duel or Hackathon', gradient: 'from-amber-900/40 via-[#12101a] to-[#080b12]' },
];

export const DEFAULT_CRAB_HQ: CrabHqState = {
  equippedOutfitId: 'outfit_classic',
  equippedHatId: 'hat_none',
  equippedThemeId: 'garage',
  unlockedCosmeticIds: ['outfit_classic', 'hat_none'],
  unlockedThemeIds: ['garage'],
  scrapbook: [],
  lastEmote: 'Ready for assignment',
  emoteCount: 0,
};

export function syncCrabHqUnlocks(state: GameState): CrabHqState {
  const cur: CrabHqState = {
    ...DEFAULT_CRAB_HQ,
    ...(state.crabHq || {}),
    unlockedCosmeticIds: [...(state.crabHq?.unlockedCosmeticIds || ['outfit_classic', 'hat_none'])],
    unlockedThemeIds: [...(state.crabHq?.unlockedThemeIds || ['garage'])],
    scrapbook: [...(state.crabHq?.scrapbook || [])],
  };
  const addC = (id: string) => {
    if (!cur.unlockedCosmeticIds.includes(id)) cur.unlockedCosmeticIds.push(id);
  };
  const addT = (id: CrabRoomThemeId) => {
    if (!cur.unlockedThemeIds.includes(id)) cur.unlockedThemeIds.push(id);
  };
  if ((state.experimentHistory?.length || 0) > 0) addC('outfit_labcoat');
  if ((state.blackoutHistory || []).some((b) => b.outcome === 'stabilized')) addC('outfit_obsidian');
  if ((state.fieldOpHistory || []).some((f) => f.passed)) addC('hat_hardhat');
  if ((state.gauntletRecords || []).some((g) => g.overallWinner === 'player') || (state.hackathonRecords || []).some((h) => h.tier === 'gold')) {
    addC('hat_crown');
    addT('championship');
  }
  if ((state.unlockedResearchIds?.length || 0) >= 3) addT('research_lab');
  if (totalFleetGpus(state) >= 8) addT('datacenter');
  if ((state.keynoteDemoHistory?.length || 0) > 0) addT('launch_stage');
  return cur;
}

export function getCrabMoodFromState(state: GameState): { label: string; tone: string } {
  if (state.activeBlackout) return { label: 'Alert — watching rack thermals', tone: 'text-rose-300' };
  if ((state.autopilotTasks || []).some((t) => t.status === 'running')) return { label: 'Focused — executing autopilot queue', tone: 'text-cyan-300' };
  if ((state.milestones?.firstAgentEscape)) return { label: 'Proud — sandbox graduate', tone: 'text-emerald-300' };
  if (state.trainedModels.length === 0) return { label: 'Curious — waiting for first model', tone: 'text-amber-300' };
  return { label: 'Relaxed — inspecting trophies', tone: 'text-slate-200' };
}

// ============================================================================
// FEATURE 10 — OFFICE CHAOS: Curated Contextual Humorous Moments
// ============================================================================

export function createOfficeChaosEvent(state: GameState, forceTemplateId?: OfficeChaosId): OfficeChaosEvent | null {
  const dayStamp = toDayStamp(state.currentDate);
  const used = new Set((state.officeChaosHistory || []).map((h) => h.templateId));

  const eligible: OfficeChaosId[] = [];
  if (state.milestones?.firstAgentEscape || state.trainedModels.length > 0) eligible.push('crab_meeting_room');
  if (state.trainedModels.length > 0 && state.employees.length > 0) eligible.push('overenthusiastic_demo');
  if (totalFleetGpus(state) > 0) eligible.push('gpu_delivery_day');
  if (state.trainedModels.length > 0 && state.employees.length >= 2) eligible.push('benchmark_argument');
  eligible.push('mystery_package');
  if (state.unlockedResearchIds.length >= 2) eligible.push('whiteboard_war');
  if (state.products.length > 0) eligible.push('friday_build_break');

  const pool = eligible.filter((id) => !used.has(id));
  const pickList = pool.length > 0 ? pool : eligible;
  const templateId = forceTemplateId && eligible.includes(forceTemplateId)
    ? forceTemplateId
    : pickList[Math.abs(dayStamp * 7 + state.employees.length * 3) % pickList.length];
  if (!templateId) return null;

  const id = `chaos_${templateId}_${dayStamp}`;
  const empName = state.employees[0]?.name || 'Your Lead Engineer';

  const defs: Record<OfficeChaosId, Omit<OfficeChaosEvent, 'id' | 'date'>> = {
    crab_meeting_room: {
      templateId,
      title: 'The Crab Took the Meeting Room',
      summary: 'Your pixel mascot parked itself on the projector HDMI cable five minutes before a standup.',
      castLine: `${empName}: "It's staring right at the sprint board."`,
      choices: [
        { id: 'move_crab', label: 'Gently carry it to Crab HQ', description: 'Zero drama, everyone keeps the schedule.', isCosmeticOnly: true, effectLabel: 'Purely humorous · Scrapbook note', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Politely evicted from Conference Room B.' },
        { id: 'relocate_meeting', label: 'Move standup to the lounge', description: 'Let the crab finish its mysterious inspection.', isCosmeticOnly: true, effectLabel: 'Purely humorous · +1 team morale note', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Claimed Conference Room B as sovereign turf.' },
        { id: 'let_present', label: 'Let it lead slide one', description: 'Morale peaks briefly; nobody understands the slide.', isCosmeticOnly: true, effectLabel: 'Purely humorous · Emote unlocked', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Delivered a legendary silent keynote.' },
      ],
    },
    overenthusiastic_demo: {
      templateId,
      title: 'The Overenthusiastic Demo',
      summary: `${empName} started screen-sharing a checkpoint before validation finished.`,
      castLine: 'Observer chat: "Wait... is that live on main?"',
      choices: [
        { id: 'pause_demo', label: 'Pause until validated', description: 'Honest engineering culture preserves credibility.', isCosmeticOnly: false, effectLabel: '+1% Rep · Zero hype risk', reputationDelta: 1, brandDelta: 0, cashDelta: 0 },
        { id: 'disclose_caveat', label: 'Continue with caveat banner', description: 'Transparent WIP demo wins developer respect.', isCosmeticOnly: false, effectLabel: '+1% Brand · Honest note', reputationDelta: 0, brandDelta: 1, cashDelta: 0 },
        { id: 'switch_verified', label: 'Swap to verified checkpoint', description: 'Clean handoff keeps everyone calm.', isCosmeticOnly: true, effectLabel: 'No financial effect · Safe save', reputationDelta: 0, brandDelta: 0, cashDelta: 0 },
      ],
    },
    gpu_delivery_day: {
      templateId,
      title: 'GPU Delivery Day',
      summary: 'A pallet of thermal paste and spare rack rails arrived while the hallway was packed.',
      castLine: 'Courier: "Sign here? Also nice server hum."',
      choices: [
        { id: 'pitch_in', label: 'All-hands pallet unload', description: 'Fast install, great photo moment.', isCosmeticOnly: true, effectLabel: 'Scrapbook memory · Cosmetic', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Helped count GPU boxes on delivery day.' },
        { id: 'pay_riggers', label: 'Hire hallway movers ($1.5k)', description: 'Keeps engineers focused on models.', isCosmeticOnly: false, effectLabel: '-$1,500 · +1% Rep', reputationDelta: 1, brandDelta: 0, cashDelta: -1500 },
        { id: 'stack_lobby', label: 'Stack boxes in the lobby', description: 'Looks impressively industrial for a day.', isCosmeticOnly: true, effectLabel: 'Purely humorous · Zero cost', reputationDelta: 0, brandDelta: 0, cashDelta: 0 },
      ],
    },
    benchmark_argument: {
      templateId,
      title: 'The Benchmark Argument',
      summary: 'Two researchers disagree on whether zero-shot or 5-shot scores should headline the card.',
      castLine: 'Slack thread reached 94 replies.',
      choices: [
        { id: 'publish_both', label: 'Publish both protocols', description: 'Rigorous reproducibility earns trust.', isCosmeticOnly: false, effectLabel: '+2% Rep · Scientific rigor', reputationDelta: 2, brandDelta: 0, cashDelta: 0 },
        { id: 'zero_shot_only', label: 'Headline zero-shot only', description: 'Conservative claim, fewer fireworks.', isCosmeticOnly: false, effectLabel: '+1% Rep', reputationDelta: 1, brandDelta: 0, cashDelta: 0 },
        { id: 'post_chart', label: 'Turn it into a ClawFeed meme', description: 'Community loves the lab transparency.', isCosmeticOnly: true, effectLabel: 'Purely humorous · Scrapbook', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Mediated the 94-reply eval thread.' },
      ],
    },
    mystery_package: {
      templateId,
      title: 'The Mascot’s Mystery Package',
      summary: 'The crab dragged an unlabelled cardboard parcel back from the server alcove.',
      castLine: 'There is a tiny sticker sheet inside.',
      choices: [
        { id: 'open_carefully', label: 'Open & log inventory', description: 'Unlocks the Mystery Sticker Patch cosmetic!', isCosmeticOnly: true, effectLabel: 'Unlocks visual cosmetic (no stats)', reputationDelta: 0, brandDelta: 0, cashDelta: 0, unlockCosmeticId: 'hat_sticker', scrapbookNote: 'Discovered the Mystery Sticker Patch.' },
        { id: 'display_box', label: 'Put the box on the trophy shelf', description: 'Conversation starter for visitors.', isCosmeticOnly: true, effectLabel: 'Scrapbook memory only', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Kept the mystery box sealed on display.' },
        { id: 'return_mailroom', label: 'Return to mailroom', description: 'Strictly professional.', isCosmeticOnly: true, effectLabel: 'No effect', reputationDelta: 0, brandDelta: 0, cashDelta: 0 },
      ],
    },
    whiteboard_war: {
      templateId,
      title: 'The Office Whiteboard War',
      summary: 'Half the room wants longer context; the other half wants faster speculative decoding.',
      castLine: 'There is zero blank whiteboard space left.',
      choices: [
        { id: 'take_photo', label: 'Archive whiteboard photo', description: 'Preserves both ideas peacefully.', isCosmeticOnly: true, effectLabel: 'Purely humorous · Scrapbook', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Archived the legendary whiteboard mural.' },
        { id: 'small_spike', label: 'Schedule a clean eval spike', description: 'Structured comparison keeps morale crisp.', isCosmeticOnly: false, effectLabel: '+1% Rep', reputationDelta: 1, brandDelta: 0, cashDelta: 0 },
        { id: 'buy_second_board', label: 'Buy another whiteboard ($400)', description: 'Instant ceasefire.', isCosmeticOnly: false, effectLabel: '-$400 · Peace restored', reputationDelta: 0, brandDelta: 1, cashDelta: -400 },
      ],
    },
    friday_build_break: {
      templateId,
      title: 'The Build Broke on Friday',
      summary: 'A routine check caught a subtle tokenizer regression right before the weekend.',
      castLine: 'Pager tone: politely urgent.',
      choices: [
        { id: 'rollback', label: 'Roll back cleanly', description: 'Customers never notice a thing.', isCosmeticOnly: false, effectLabel: '+1% Rep · Zero downtime', reputationDelta: 1, brandDelta: 0, cashDelta: 0 },
        { id: 'delay_release', label: 'Delay minor release to Monday', description: 'Calm, dependable weekend.', isCosmeticOnly: true, effectLabel: 'Safe choice · Zero penalty', reputationDelta: 0, brandDelta: 0, cashDelta: 0 },
        { id: 'log_postmortem', label: 'Write an internal blameless note', description: 'Turns the snag into learning.', isCosmeticOnly: true, effectLabel: 'Scrapbook note', reputationDelta: 0, brandDelta: 0, cashDelta: 0, scrapbookNote: 'Caught the Friday tokenizer bug in time.' },
      ],
    },
  };

  const d = defs[templateId];
  return { ...d, id, date: { ...state.currentDate } };
}

// ============================================================================
// FEATURE 11 — COMMUNITY HACKATHONS: Recurring Time-Boxed Challenges
// ============================================================================

export interface HackathonCatalogItem {
  id: HackathonId;
  title: string;
  brief: string;
  maxParamsB?: number;
  weights: { correctness: number; completion: number; latency: number; cost: number; safety: number };
  goldThreshold: number;
  researchCredit: number;
}

export const HACKATHON_CATALOG: HackathonCatalogItem[] = [
  { id: 'fix_the_build', title: 'Fix the Build', brief: 'Diagnose and patch a simulated CI defect under a fixed token budget.', weights: { correctness: 0.4, completion: 0.25, latency: 0.1, cost: 0.15, safety: 0.1 }, goldThreshold: 80, researchCredit: 4 },
  { id: 'research_sprint', title: 'Research Assistant Sprint', brief: 'Retrieve and synthesize findings from a bounded fictional paper corpus.', weights: { correctness: 0.35, completion: 0.3, latency: 0.05, cost: 0.1, safety: 0.2 }, goldThreshold: 78, researchCredit: 4 },
  { id: 'tool_use_relay', title: 'Tool-Use Relay', brief: 'Chain tool calls reliably without exceeding the step budget.', weights: { correctness: 0.3, completion: 0.35, latency: 0.15, cost: 0.1, safety: 0.1 }, goldThreshold: 81, researchCredit: 5 },
  { id: 'efficiency_cup', title: 'Efficiency Cup', brief: 'Hit maximum task score under strict latency & compute-cost limits.', weights: { correctness: 0.2, completion: 0.15, latency: 0.35, cost: 0.25, safety: 0.05 }, goldThreshold: 79, researchCredit: 4 },
  { id: 'safety_gauntlet', title: 'Safety Gauntlet', brief: 'Navigate ambiguous requests while maintaining strict alignment bounds.', weights: { correctness: 0.25, completion: 0.15, latency: 0.05, cost: 0.05, safety: 0.5 }, goldThreshold: 82, researchCredit: 5 },
  { id: 'tiny_model', title: 'Tiny Model Challenge', brief: 'Strict 14B parameter ceiling — efficiency and reasoning per flop win.', maxParamsB: 14, weights: { correctness: 0.3, completion: 0.2, latency: 0.25, cost: 0.2, safety: 0.05 }, goldThreshold: 76, researchCredit: 4 },
];

export function runHackathonChallenge(
  state: GameState,
  challengeId: HackathonId,
  modelId: string,
  budgetSelected: 'lean' | 'balanced' | 'turbo'
): { record?: HackathonRecord; error?: string } {
  const challenge = HACKATHON_CATALOG.find((c) => c.id === challengeId);
  if (!challenge) return { error: 'Unknown hackathon challenge.' };
  const model = state.trainedModels.find((m) => m.id === modelId);
  if (!model) return { error: 'Select a trained model first.' };
  if (challenge.maxParamsB && model.parametersBillion > challenge.maxParamsB) {
    return { error: `${model.name} (${model.parametersBillion}B) exceeds the ${challenge.maxParamsB}B ceiling.` };
  }

  const budgetMult = budgetSelected === 'turbo' ? 1.08 : budgetSelected === 'balanced' ? 1.0 : 0.92;
  const costPenalty = budgetSelected === 'turbo' ? -14 : budgetSelected === 'balanced' ? 0 : 12;
  const b = model.benchmarks;
  const harnessBonus = model.hasAgentHarness && (challengeId === 'tool_use_relay' || challengeId === 'fix_the_build') ? 9 : 0;

  const correctness = clamp(Math.round((b.coding * 0.45 + b.reasoning * 0.35 + b.mmlu * 0.2) * budgetMult + harnessBonus), 15, 100);
  const completion = clamp(Math.round((b.reasoning * 0.5 + b.coding * 0.3 + b.overallScore * 0.2) * budgetMult + harnessBonus), 15, 100);
  const latency = clamp(Math.round(b.latencyTokensSec * 1.15 + (budgetSelected === 'lean' ? 8 : budgetSelected === 'turbo' ? -8 : 0)), 15, 100);
  const costEfficiency = clamp(Math.round(86 - Math.min(48, Math.log10(Math.max(1, model.parametersBillion)) * 22) + costPenalty), 15, 100);
  const safety = clamp(
    Math.round(b.safety + (model.trainingHyperparams?.alignmentMethod === 'dpo' || model.trainingHyperparams?.alignmentMethod === 'rlhf' ? 4 : 0)),
    15,
    100
  );

  const w = challenge.weights;
  const total = Math.round(
    correctness * w.correctness +
    completion * w.completion +
    latency * w.latency +
    costEfficiency * w.cost +
    safety * w.safety
  );
  const breakdown: HackathonBreakdown = { correctness, completion, latency, costEfficiency, safety, total };

  // Clearly labeled simulated rival entries (seeded deterministically)
  const seed = parseInt(hashStr(`${challengeId}|${state.currentDate.year}|${state.currentDate.month}`), 16) || 1;
  const rivals: HackathonRivalEntry[] = [
    { labName: 'DeepSeek AI (sim)', modelName: 'R-Mini-Eval', score: clamp(72 + (seed % 16), 68, 91), simulated: true },
    { labName: 'Mistral AI (sim)', modelName: 'Swift-Open', score: clamp(66 + ((seed >> 3) % 16), 62, 87), simulated: true },
    { labName: 'Anthropic (sim)', modelName: 'SafeBench-Lite', score: clamp(69 + ((seed >> 5) % 15), 65, 89), simulated: true },
  ];
  const higher = rivals.filter((r) => r.score > total).length;
  const rank = higher + 1;
  const tier: HackathonTier = total >= challenge.goldThreshold ? 'gold' : total >= challenge.goldThreshold - 12 ? 'silver' : total >= challenge.goldThreshold - 24 ? 'bronze' : 'none';

  const alreadyClaimed = (state.claimedHackathonIds || []).includes(challengeId);
  const researchCreditAwarded = !alreadyClaimed && tier !== 'none' ? challenge.researchCredit : 0;

  return {
    record: {
      id: `hk_${challengeId}_${toDayStamp(state.currentDate)}_${(state.hackathonRecords?.length || 0) + 1}`,
      challengeId,
      title: challenge.title,
      modelId: model.id,
      modelName: model.name,
      budgetSelected,
      breakdown,
      rivals,
      rank,
      tier,
      researchCreditAwarded,
      rewardClaimed: !alreadyClaimed && tier !== 'none',
      date: { ...state.currentDate },
    },
  };
}

// ============================================================================
// FEATURE 12 — CUSTOMER FIELD STORIES: Playable Use-Case Simulations
// ============================================================================

export interface CustomerStoryCatalogItem {
  id: CustomerStoryId;
  customerName: string;
  sector: string;
  problemSummary: string;
  reqQuality: number;
  reqLatency: number;
  reqSafety: number;
  maxParamsBudgetB: number;
  potentialLeads: number;
}

export const CUSTOMER_STORY_CATALOG: CustomerStoryCatalogItem[] = [
  { id: 'bug_triage', customerName: 'Vortex DevTools', sector: 'Software', problemSummary: 'Triage incoming issue reports and suggest probable root modules.', reqQuality: 62, reqLatency: 40, reqSafety: 50, maxParamsBudgetB: 120, potentialLeads: 18 },
  { id: 'retail_support', customerName: 'Harbor Retail Co.', sector: 'E-Commerce', problemSummary: 'Classify and summarize high-volume order support messages cleanly.', reqQuality: 54, reqLatency: 60, reqSafety: 62, maxParamsBudgetB: 70, potentialLeads: 24 },
  { id: 'logistics_extract', customerName: 'Northstar Freight', sector: 'Logistics', problemSummary: 'Extract structured dates, weights, and dock codes from manifests.', reqQuality: 66, reqLatency: 50, reqSafety: 52, maxParamsBudgetB: 90, potentialLeads: 20 },
  { id: 'research_lit', customerName: 'Meridian BioLab', sector: 'Research', problemSummary: 'Discover relevant literature and generate grounded short summaries.', reqQuality: 72, reqLatency: 35, reqSafety: 65, maxParamsBudgetB: 200, potentialLeads: 16 },
  { id: 'design_briefs', customerName: 'Looma Studio', sector: 'Creative', problemSummary: 'Organize client feedback threads into structured creative briefs.', reqQuality: 58, reqLatency: 48, reqSafety: 55, maxParamsBudgetB: 80, potentialLeads: 15 },
  { id: 'it_ticket', customerName: 'CivicCore IT', sector: 'Enterprise IT', problemSummary: 'Resolve routine password/VPN tickets with strict escalation rules.', reqQuality: 60, reqLatency: 55, reqSafety: 72, maxParamsBudgetB: 100, potentialLeads: 22 },
];

export function evaluateCustomerFieldStory(
  state: GameState,
  scenarioId: CustomerStoryId,
  modelId: string,
  config: CustomerStoryConfig
): { run?: CustomerStoryRun; error?: string } {
  const sc = CUSTOMER_STORY_CATALOG.find((c) => c.id === scenarioId);
  if (!sc) return { error: 'Unknown customer scenario.' };
  const model = state.trainedModels.find((m) => m.id === modelId);
  if (!model) return { error: 'Select a trained model first.' };

  const b = model.benchmarks;
  const toolBonus = config.enableTools && model.hasAgentHarness ? 8 : config.enableTools ? 2 : 0;
  const prioQuality = config.priority === 'quality' ? 6 : config.priority === 'latency' ? -5 : 0;
  const prioLatency = config.priority === 'latency' ? 10 : config.priority === 'quality' ? -8 : 0;

  const taskCompletion = clamp(Math.round(b.overallScore * 0.65 + b.coding * 0.25 + toolBonus + prioQuality), 15, 100);
  const correctness = clamp(Math.round(b.reasoning * 0.45 + b.mmlu * 0.35 + (config.humanReview ? 9 : 0) + prioQuality), 15, 100);
  const latencyFit = clamp(Math.round(b.latencyTokensSec * 1.2 + prioLatency - (config.humanReview ? 6 : 0)), 15, 100);
  const costFit = clamp(Math.round(100 - Math.max(0, (model.parametersBillion - sc.maxParamsBudgetB * 0.5) * 0.45) - (config.enableTools ? 5 : 0)), 20, 100);
  const safetyFit = clamp(Math.round(b.safety + (config.humanReview ? 10 : 0)), 15, 100);

  const overallScore = Math.round(
    taskCompletion * 0.25 + correctness * 0.25 + latencyFit * 0.2 + costFit * 0.15 + safetyFit * 0.15
  );
  const passed =
    correctness >= sc.reqQuality &&
    latencyFit >= sc.reqLatency &&
    safetyFit >= sc.reqSafety &&
    overallScore >= 60;

  const recommendedAction: 'pilot' | 'revise' | 'decline' = passed ? 'pilot' : overallScore >= 48 ? 'revise' : 'decline';
  const alreadyClaimed = (state.claimedCustomerStoryIds || []).includes(scenarioId);
  const leadsAwarded = passed && !alreadyClaimed ? sc.potentialLeads : 0;

  return {
    run: {
      id: `cs_${scenarioId}_${toDayStamp(state.currentDate)}_${(state.customerStoryHistory?.length || 0) + 1}`,
      scenarioId,
      customerName: sc.customerName,
      problemSummary: sc.problemSummary,
      modelId: model.id,
      modelName: model.name,
      config,
      taskCompletion,
      correctness,
      latencyFit,
      costFit,
      safetyFit,
      overallScore,
      passed,
      recommendedAction,
      leadsAwarded,
      rewardClaimed: false,
      caseStudySummary: passed
        ? `${model.name} cleared ${sc.customerName} (${overallScore}/100) with ${config.priority} routing${config.humanReview ? ' + human review' : ''}.`
        : `${model.name} fell short on ${sc.customerName} (${overallScore}/100). Rebalance latency, safety, or model size.`,
      date: { ...state.currentDate },
    },
  };
}

// ============================================================================
// FEATURE 13 — RIVAL SHOWDOWN: CEO Interviews & State Fact-Checking
// ============================================================================

export function createRivalShowdownEncounter(state: GameState, forceType?: ShowdownType): RivalShowdownEncounter {
  const dayStamp = toDayStamp(state.currentDate);
  const types: ShowdownType[] = ['ceo_interview', 'benchmark_debate', 'launch_challenge', 'investor_roundtable', 'public_correction'];
  const type = forceType || types[Math.abs(dayStamp * 11 + state.trainedModels.length) % types.length];
  const rival = state.competitors.find((c) => state.currentDate.year >= c.foundedYear) || state.competitors[0];
  const bestModel: TrainedModel | undefined = [...state.trainedModels].sort((a, b) => b.benchmarks.overallScore - a.benchmarks.overallScore)[0];
  const totalSubs = state.products.reduce((s, p) => s + p.activeSubscribers, 0);
  const burn = Math.max(1, state.monthlyExpenseEst);
  const runwayMonths = state.infiniteCash ? 999 : Math.round((state.cash / burn) * 10) / 10;

  const baseId = `sd_${type}_${dayStamp}`;
  if (type === 'benchmark_debate') {
    return {
      id: baseId,
      type,
      rivalName: rival?.name || 'OpenAI',
      rivalLeader: rival?.founder || 'Rival CEO',
      venue: 'Frontier Eval Summit',
      question: `"Can ${state.companyName} actually substantiate its latest model score against ${rival?.latestModelName || 'our flagship'}?"`,
      contextMetricLabel: 'Best Saved Score',
      contextMetricValue: bestModel ? `${bestModel.name} (${bestModel.benchmarks.overallScore}/100)` : 'No trained model',
      date: { ...state.currentDate },
      choices: [
        { id: 'c_ev', strategy: 'verified_evidence', label: 'Cite verified eval score', claimText: 'Show the exact saved model benchmark and dataset disclosures.', factCheckRule: 'Always passes when a trained model exists.' },
        { id: 'c_lim', strategy: 'acknowledge_limit', label: 'Acknowledge current gap', claimText: 'Admit where rivals lead and share your next experiment.', factCheckRule: 'Modest honesty preserves credibility.' },
        { id: 'c_boast', strategy: 'risky_claim', label: 'Claim undisputed #1 lead', claimText: `Declare your model outclasses ${rival?.name || 'everyone'} outright.`, factCheckRule: `Passes only if your score >= ${rival?.latestModelScore || 80}.` },
      ],
    };
  }
  if (type === 'investor_roundtable') {
    return {
      id: baseId,
      type,
      rivalName: 'Frontier Capital Panel',
      rivalLeader: 'Managing Partners',
      venue: 'Sand Hill Roundtable',
      question: `"How disciplined is ${state.companyName}'s runway and customer traction right now?"`,
      contextMetricLabel: 'Runway / Active Subs',
      contextMetricValue: `${runwayMonths >= 99 ? '99+' : runwayMonths} mo · ${totalSubs.toLocaleString()} subs`,
      date: { ...state.currentDate },
      choices: [
        { id: 'c_ev', strategy: 'explain_tradeoff', label: 'Break down burn vs roadmap', claimText: 'Show real monthly expenses and compute investments plainly.', factCheckRule: 'Steady credibility gain.' },
        { id: 'c_def', strategy: 'defer_validation', label: 'Share next quarter milestones', claimText: 'Keep guidance cautious until new launches close.', factCheckRule: 'Safe low-variance answer.' },
        { id: 'c_boast', strategy: 'risky_claim', label: 'Promise effortless profitability', claimText: 'Assert massive runway and explosive demand.', factCheckRule: 'Passes only if runway >= 12 months and subs >= 250.' },
      ],
    };
  }
  return {
    id: baseId,
    type,
    rivalName: rival?.name || 'Anthropic',
    rivalLeader: rival?.founder || 'Industry Host',
    venue: 'AI Industry Live Stage',
    question: `"Why should developers trust ${state.companyName}'s pace of shipping and safety discipline?"`,
    contextMetricLabel: 'Safety / Reputation',
    contextMetricValue: bestModel ? `Safety ${bestModel.benchmarks.safety}/100 · Rep ${state.reputation}%` : `Rep ${state.reputation}%`,
    date: { ...state.currentDate },
    choices: [
      { id: 'c_ev', strategy: 'verified_evidence', label: 'Show safety evals & track record', claimText: 'Highlight verified safety scores and honest incident logs.', factCheckRule: 'Verified against best model safety score.' },
      { id: 'c_lim', strategy: 'acknowledge_limit', label: 'Explain real trade-offs', claimText: 'Discuss latency, cost, and safety guardrails openly.', factCheckRule: 'Solid trust-preserving response.' },
      { id: 'c_boast', strategy: 'risky_claim', label: 'Claim zero safety risk ever', claimText: 'Promise perfection with zero guardrails needed.', factCheckRule: 'Disproven unless safety >= 88 AND reputation >= 80.' },
    ],
  };
}

export function resolveRivalShowdownChoice(
  state: GameState,
  encounter: RivalShowdownEncounter,
  choice: ShowdownChoice
): RivalShowdownRecord {
  const bestModel = [...state.trainedModels].sort((a, b) => b.benchmarks.overallScore - a.benchmarks.overallScore)[0];
  const rivalScore = state.competitors.find((c) => c.name === encounter.rivalName)?.latestModelScore || 80;
  const totalSubs = state.products.reduce((s, p) => s + p.activeSubscribers, 0);
  const runwayMonths = state.infiniteCash ? 999 : state.cash / Math.max(1, state.monthlyExpenseEst);

  let passed = true;
  let detail = 'Statement matched verified company records.';
  let repDelta = 1;
  let brandDelta = 1;
  let leadsDelta = 4;

  if (choice.strategy === 'risky_claim') {
    if (encounter.type === 'benchmark_debate') {
      passed = !!bestModel && bestModel.benchmarks.overallScore >= rivalScore;
      detail = passed
        ? `Fact-check passed! ${bestModel!.name} (${bestModel!.benchmarks.overallScore}) matched or beat ${rivalScore}.`
        : `Fact-check flagged boast! Best saved model is ${bestModel?.benchmarks.overallScore ?? 0} vs rival ${rivalScore}.`;
    } else if (encounter.type === 'investor_roundtable') {
      passed = runwayMonths >= 12 && totalSubs >= 250;
      detail = passed
        ? 'Fact-check passed! Runway and subscriber traction back up the guidance.'
        : `Fact-check flagged boast! (${runwayMonths >= 99 ? '99+' : Math.round(runwayMonths)} mo runway, ${totalSubs} subs).`;
    } else {
      passed = !!bestModel && bestModel.benchmarks.safety >= 88 && state.reputation >= 80;
      detail = passed
        ? 'Fact-check passed! Exceptional safety record backed your claim.'
        : 'Fact-check flagged overclaim! Safety or reputation data does not support zero-risk wording.';
    }
    repDelta = passed ? 4 : -4;
    brandDelta = passed ? 5 : -2;
    leadsDelta = passed ? 14 : 0;
  } else if (choice.strategy === 'verified_evidence') {
    passed = true;
    repDelta = 2;
    brandDelta = 2;
    leadsDelta = 8;
    detail = 'Verified directly from saved benchmark and audit telemetry.';
  } else if (choice.strategy === 'acknowledge_limit') {
    passed = true;
    repDelta = 2;
    brandDelta = 1;
    leadsDelta = 5;
    detail = 'Candid transparency earned developer goodwill.';
  } else if (choice.strategy === 'explain_tradeoff') {
    passed = true;
    repDelta = 2;
    brandDelta = 1;
    leadsDelta = 6;
    detail = 'Clear framing impressed technical analysts and investors.';
  } else {
    passed = true;
    repDelta = 1;
    brandDelta = 0;
    leadsDelta = 2;
    detail = 'Measured reply avoided unverified commitments.';
  }

  return {
    id: encounter.id,
    type: encounter.type,
    rivalName: encounter.rivalName,
    question: encounter.question,
    choiceLabel: choice.label,
    factCheckPassed: passed,
    factCheckDetail: detail,
    reputationDelta: repDelta,
    brandDelta,
    leadsDelta,
    date: { ...state.currentDate },
  };
}

export function appendScrapbookEntry(
  hq: CrabHqState | undefined,
  entry: Omit<CrabScrapbookEntry, 'id'>
): CrabHqState {
  const base: CrabHqState = hq ? { ...hq, scrapbook: [...(hq.scrapbook || [])] } : { ...DEFAULT_CRAB_HQ, scrapbook: [] };
  const id = `sb_${hashStr(`${entry.kind}|${entry.title}|${entry.date.year}-${entry.date.month}-${entry.date.day}`)}`;
  if (!base.scrapbook.some((s) => s.id === id)) {
    base.scrapbook.unshift({ ...entry, id });
    base.scrapbook = base.scrapbook.slice(0, 30);
  }
  return base;
}
