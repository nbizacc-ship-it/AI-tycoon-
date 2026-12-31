import {
  AIProduct,
  BlackoutIncident,
  BlackoutRack,
  CompetitorCompany,
  CrabMissionType,
  DatasetBlend,
  ExperimentDirectionId,
  FieldOpEvidenceItem,
  FieldOpInstance,
  FieldOpPatchOption,
  GameDate,
  GameState,
  GauntletStrategyId,
  GauntletStrategyMeta,
  IndustryEvent,
  IndustryEventCategory,
  KeynoteDemoDebrief,
  KeynoteDemoOption,
  KeynoteDemoType,
  ResearchExperiment,
  TrainedModel,
} from './types';
import { GPU_CATALOG } from './constants';

// ============================================================================
// CALENDAR HELPERS (AT-09 & AT-10: real Gregorian leap-year validation)
// ============================================================================

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  const safeMonth = Math.max(1, Math.min(12, Math.round(month)));
  if (safeMonth === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(safeMonth)) return 30;
  return 31;
}

export function toDayStamp(date: GameDate): number {
  // Deterministic monotonic day index for cooldown comparisons
  return date.year * 366 + (date.month - 1) * 31 + date.day;
}

export function normalizeDatasetBlend(blend: DatasetBlend): DatasetBlend {
  const web = Math.max(0, Number.isFinite(blend.webPct) ? blend.webPct : 0);
  const code = Math.max(0, Number.isFinite(blend.codePct) ? blend.codePct : 0);
  const math = Math.max(0, Number.isFinite(blend.mathPct) ? blend.mathPct : 0);
  const arxiv = Math.max(0, Number.isFinite(blend.arxivPct) ? blend.arxivPct : 0);
  const synthetic = Math.max(0, Number.isFinite(blend.syntheticPct) ? blend.syntheticPct : 0);
  const sum = web + code + math + arxiv + synthetic;
  if (sum <= 0) {
    return { webPct: 45, codePct: 20, mathPct: 15, arxivPct: 10, syntheticPct: 10 };
  }
  const webPct = Math.round((web / sum) * 100);
  const codePct = Math.round((code / sum) * 100);
  const mathPct = Math.round((math / sum) * 100);
  const arxivPct = Math.round((arxiv / sum) * 100);
  const syntheticPct = Math.max(0, 100 - webPct - codePct - mathPct - arxivPct);
  return { webPct, codePct, mathPct, arxivPct, syntheticPct };
}

export function validateActiveParameters(
  paramsB: number,
  architecture: string,
  requestedActiveB?: number
): number {
  const safeTotal = Math.max(0.1, Number.isFinite(paramsB) ? paramsB : 1);
  if (architecture !== 'moe' && architecture !== 'reasoning_cot') {
    return safeTotal;
  }
  // Enforce realistic sparsity floor (AT-23): MoE >= 12% active, Sparse CoT >= 50% active
  const minRatio = architecture === 'moe' ? 0.12 : 0.5;
  const floor = Math.max(0.5, +(safeTotal * minRatio).toFixed(2));
  const raw = requestedActiveB && Number.isFinite(requestedActiveB) ? requestedActiveB : floor;
  return Math.max(Math.min(safeTotal, floor), Math.min(safeTotal, raw));
}

function hashSeed(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

// ============================================================================
// FEATURE 1: BLACKOUT PROTOCOL — Interactive Datacenter Emergency
// ============================================================================

export function createBlackoutIncident(state: GameState, seedOverride?: number): BlackoutIncident {
  const seed = seedOverride ?? hashSeed(toDayStamp(state.currentDate) * 31 + state.hardwareInventory.length * 7 + state.products.length);
  const totalGpus = state.hardwareInventory.reduce((s, h) => s + Math.max(0, (h.quantityOwned || 0) + (h.quantityRented || 0)), 0);
  const coolingTier = state.coolingTier || 'air';
  const hasEmergencyCooling = coolingTier === 'airflow' || coolingTier === 'liquid' || totalGpus >= 4;
  const hasTraining = !!state.activeTrainingJob;
  const hasProduct = state.products.length > 0;
  const powerKwBase = Math.max(40, totalGpus * 3.8 + (hasTraining ? 30 : 0) + (hasProduct ? 20 : 0));
  const coolingBase = coolingTier === 'liquid' ? 88 : coolingTier === 'airflow' ? 76 : 62;
  const hotTemp = Math.min(96, Math.max(82, 82 + (coolingTier === 'air' ? 8 : 3) + (state.powerMode === 'overclock' ? 5 : 0)));

  const racks: BlackoutRack[] = [
    {
      id: 'rack_b04',
      label: 'Rack B-04',
      workloadName: hasProduct ? `${state.products[0].name} SLA` : 'Enterprise Inference Pool',
      workloadType: 'enterprise_sla',
      priority: 'critical',
      tempC: hotTemp,
      powerKw: Math.round(powerKwBase * 0.42),
      capacityKw: Math.round(powerKwBase * 0.36),
      healthPct: 92,
      status: 'critical',
      canMigrate: totalGpus >= 2,
    },
    {
      id: 'rack_a02',
      label: 'Rack A-02',
      workloadName: hasTraining ? `${state.activeTrainingJob!.modelName} Training` : 'Internal Eval Sweep',
      workloadType: hasTraining ? 'training_job' : 'internal_eval',
      priority: 'low',
      tempC: Math.max(70, hotTemp - 11),
      powerKw: Math.round(powerKwBase * 0.35),
      capacityKw: Math.round(powerKwBase * 0.4),
      healthPct: 96,
      status: 'warning',
      canMigrate: totalGpus >= 4,
    },
    {
      id: 'rack_c01',
      label: 'Rack C-01',
      workloadName: hasProduct && state.products.length > 1 ? `${state.products[1].name} API` : 'Public API Gateway',
      workloadType: 'inference_api',
      priority: 'high',
      tempC: Math.max(64, hotTemp - 17),
      powerKw: Math.round(powerKwBase * 0.23),
      capacityKw: Math.round(powerKwBase * 0.32),
      healthPct: 98,
      status: 'nominal',
      canMigrate: totalGpus >= 3,
    },
  ];

  const spareCapacityKw = Math.max(
    Math.round(powerKwBase * 0.25),
    racks.reduce((s, r) => s + Math.max(0, r.capacityKw - Math.round(r.powerKw * 0.5)), 0)
  );

  return {
    id: `blk_${seed}_${state.currentDate.year}${state.currentDate.month}${state.currentDate.day}`,
    seed,
    facilityName: state.officeTier >= 4 ? 'San Jose Hyperscale Hall B' : 'Primary Studio Server Vault',
    title: 'Rack B-04 Thermal Runaway',
    summary:
      'Cooling manifold pressure dropped during peak utilization. Stabilize all racks under 82°C before the enterprise SLA window expires.',
    severity: hotTemp >= 90 ? 'critical' : 'elevated',
    date: state.currentDate,
    ticksRemaining: 6,
    maxTicks: 6,
    coolingCapacityPct: coolingBase,
    emergencyCoolingActive: false,
    hasEmergencyCooling,
    powerMode: state.powerMode || 'standard',
    slaIntegrityPct: 100,
    emergencyCostAccrued: 0,
    spareCapacityKw,
    racks,
    actionLog: ['Incident alert triggered: Rack B-04 manifold pressure fell below nominal threshold.'],
    status: 'active',
  };
}

export type BlackoutActionType =
  | { type: 'emergency_cooling' }
  | { type: 'set_power_eco' }
  | { type: 'migrate_rack'; rackId: string }
  | { type: 'pause_training'; rackId: string }
  | { type: 'shed_load'; rackId: string }
  | { type: 'advance_tick' };

export function stepBlackoutIncident(
  incident: BlackoutIncident,
  action: BlackoutActionType
): BlackoutIncident {
  if (incident.status !== 'active') return incident;

  const next: BlackoutIncident = {
    ...incident,
    racks: incident.racks.map((r) => ({ ...r })),
    actionLog: [...incident.actionLog],
  };

  if (action.type === 'emergency_cooling') {
    if (!next.hasEmergencyCooling || next.emergencyCoolingActive) return incident;
    next.emergencyCoolingActive = true;
    next.coolingCapacityPct = Math.min(100, next.coolingCapacityPct + 26);
    next.emergencyCostAccrued += 12000;
    next.racks = next.racks.map((r) => ({
      ...r,
      tempC: Math.max(48, r.tempC - 11),
      powerKw: r.isShed || r.isPaused ? r.powerKw : r.powerKw,
    }));
    next.actionLog.unshift('Activated emergency backup chillers (+26% cooling, -$12k operating cost).');
  } else if (action.type === 'set_power_eco') {
    if (next.powerMode === 'eco') return incident;
    next.powerMode = 'eco';
    next.racks = next.racks.map((r) => ({
      ...r,
      tempC: Math.max(46, r.tempC - 7),
      powerKw: r.isShed || r.isPaused ? r.powerKw : Math.round(r.powerKw * 0.78),
    }));
    next.slaIntegrityPct = Math.max(40, next.slaIntegrityPct - 4);
    next.actionLog.unshift('Switched cluster power profile to Eco (-22% draw, -7°C, -4% SLA throughput margin).');
  } else if (action.type === 'migrate_rack') {
    const rack = next.racks.find((r) => r.id === action.rackId);
    if (!rack || !rack.canMigrate || rack.isMigrated || rack.isShed) return incident;
    const neededKw = Math.round(rack.powerKw * 0.6);
    if (next.spareCapacityKw < neededKw) return incident;
    rack.isMigrated = true;
    rack.tempC = Math.max(50, rack.tempC - 14);
    rack.powerKw = Math.round(rack.powerKw * 0.55);
    next.spareCapacityKw = Math.max(0, next.spareCapacityKw - neededKw);
    next.emergencyCostAccrued += 4500;
    next.actionLog.unshift(`Migrated ${rack.label} (${rack.workloadName}) to spare capacity (-14°C, -$4.5k).`);
  } else if (action.type === 'pause_training') {
    const rack = next.racks.find((r) => r.id === action.rackId);
    if (!rack || (rack.workloadType !== 'training_job' && rack.workloadType !== 'internal_eval') || rack.isPaused || rack.isShed) {
      return incident;
    }
    rack.isPaused = true;
    rack.tempC = Math.max(44, rack.tempC - 13);
    rack.powerKw = Math.round(rack.powerKw * 0.2);
    next.spareCapacityKw += 18;
    next.actionLog.unshift(`Paused ${rack.workloadName} on ${rack.label} (freed +18 kW spare headroom).`);
  } else if (action.type === 'shed_load') {
    const rack = next.racks.find((r) => r.id === action.rackId);
    if (!rack || rack.isShed) return incident;
    rack.isShed = true;
    rack.tempC = Math.max(38, rack.tempC - 22);
    rack.powerKw = 0;
    next.spareCapacityKw += 24;
    const slaPenalty = rack.priority === 'critical' ? 28 : rack.priority === 'high' ? 14 : 2;
    next.slaIntegrityPct = Math.max(15, next.slaIntegrityPct - slaPenalty);
    next.actionLog.unshift(`Shed load on ${rack.label} (${rack.workloadName}) — -${slaPenalty}% SLA integrity.`);
  }

  // Advance environmental tick
  next.ticksRemaining = Math.max(0, next.ticksRemaining - 1);
  let totalCritical = 0;
  for (const r of next.racks) {
    if (r.isShed) {
      r.status = 'shed';
      continue;
    }
    const overload = r.powerKw > r.capacityKw ? 4 : r.powerKw > r.capacityKw * 0.88 ? 1 : -3;
    const coolingDrift = next.emergencyCoolingActive ? -4 : next.powerMode === 'eco' ? -2 : 2;
    const pausedDrift = r.isPaused ? -3 : 0;
    r.tempC = Math.max(36, Math.min(99, r.tempC + overload + coolingDrift + pausedDrift));
    if (r.tempC >= 86) {
      r.healthPct = Math.max(58, r.healthPct - 5);
      r.status = 'critical';
      totalCritical += 1;
      next.slaIntegrityPct = Math.max(10, next.slaIntegrityPct - 7);
    } else if (r.tempC >= 78) {
      r.healthPct = Math.max(65, r.healthPct - 1);
      r.status = 'warning';
    } else {
      r.status = 'nominal';
    }
  }

  const allSafe = next.racks.every((r) => r.isShed || r.tempC < 80);
  const trainingPaused = next.racks.some((r) => r.workloadType === 'training_job' && (r.isPaused || r.isShed));

  if (allSafe && next.slaIntegrityPct >= 50) {
    next.status = 'stabilized';
    const repDelta = next.slaIntegrityPct >= 85 ? 5 : next.slaIntegrityPct >= 70 ? 3 : 1;
    next.debrief = {
      id: next.id,
      title: next.title,
      outcome: 'stabilized',
      slaIntegrityPct: next.slaIntegrityPct,
      cost: next.emergencyCostAccrued,
      repDelta,
      healthDelta: next.racks.some((r) => r.tempC >= 86) ? -4 : 0,
      trainingDelayDays: trainingPaused ? 2 : 0,
      summary: `Cluster stabilized with ${next.slaIntegrityPct}% SLA integrity in ${next.maxTicks - next.ticksRemaining} cycles.`,
      date: next.date,
    };
    next.actionLog.unshift(`STABILIZED: All active racks cooled below thermal threshold (${next.slaIntegrityPct}% SLA).`);
  } else if (next.ticksRemaining === 0 || next.slaIntegrityPct <= 15) {
    next.status = 'failed';
    next.debrief = {
      id: next.id,
      title: next.title,
      outcome: 'failed',
      slaIntegrityPct: next.slaIntegrityPct,
      cost: next.emergencyCostAccrued + 18000,
      repDelta: -4,
      healthDelta: -Math.max(4, totalCritical * 3 + 4),
      trainingDelayDays: trainingPaused ? 4 : 3,
      summary: `Thermal runaway forced an emergency shutdown. SLA penalty & hardware wear incurred.`,
      date: next.date,
    };
    next.actionLog.unshift('FAILED: Emergency thermal breaker tripped. Automatic recovery engaged.');
  }

  return next;
}

// ============================================================================
// FEATURE 2: CRAB FIELD OPS — Playable Interactive Agent Missions
// ============================================================================

export function createFieldOp(
  family: CrabMissionType,
  model: TrainedModel,
  date: GameDate,
  seedOffset: number = 0
): FieldOpInstance {
  const seed = hashSeed(toDayStamp(date) * 19 + seedOffset * 13 + model.benchmarks.overallScore);
  const b = model.benchmarks;
  const capabilityScore =
    family === 'bug_bounty' ? b.coding : family === 'data_crawl' ? b.reasoning : b.safety;
  const toolBonus = model.hasAgentHarness ? 8 : 0;

  let title = '';
  let brief = '';
  let evidence: FieldOpEvidenceItem[] = [];
  let options: FieldOpPatchOption[] = [];
  let dispatchCost = 2000;
  let baseCash = 24000;
  let repReward = 4;
  let benchmarkBoost = 1;

  if (family === 'bug_bounty') {
    title = 'Bug Bounty: Token Billing Double-Count';
    brief =
      'A partner API gateway reports inflated invoice totals under heavy burst traffic. Inspect the module snippets, locate the root cause, and submit a verified fix.';
    dispatchCost = 2500;
    baseCash = 28000;
    repReward = 4;
    evidence = [
      {
        id: 'ev_routes',
        label: 'billing/router.ts',
        snippet: 'Route forwards validated payload to usageService.computeInvoice(subCount, rawTokens).',
        isRelevant: false,
      },
      {
        id: 'ev_usage',
        label: 'billing/usageService.ts',
        snippet: 'Defect found: multiplies tokenVolume by (activeSubs / targetSubs) even though tokenVolume was already scaled by activeSubs.',
        isRelevant: true,
        isIssue: true,
      },
      {
        id: 'ev_cache',
        label: 'billing/redisCache.ts',
        snippet: 'TTL cache stores response headers for 30s. Read-only, never mutates token counters.',
        isRelevant: false,
      },
      {
        id: 'ev_tests',
        label: 'billing/usage.test.ts',
        snippet: 'Existing unit test only covers activeSubs === targetSubs, masking the burst scaling bug.',
        isRelevant: true,
      },
    ];
    options = [
      {
        id: 'opt_fix_formula',
        label: 'Single-Source Billing Basis',
        description: 'Remove duplicate subscriber ratio multiplication and derive hosting cost from the exact billed tokens.',
        correctness: 'optimal',
        feedback: 'All burst-traffic assertions passed. Revenue and hosting cost now reconcile 1:1.',
      },
      {
        id: 'opt_clamp_cap',
        label: 'Hard-Cap Invoice at $10k',
        description: 'Mask runaway invoices with a flat upper ceiling instead of correcting the ratio formula.',
        correctness: 'partial',
        feedback: 'Prevented extreme spikes, but mid-tier invoices still drift under 3x load.',
      },
      {
        id: 'opt_flush_cache',
        label: 'Disable Cache TTL',
        description: 'Force cache bypass on every billing request without touching usageService.ts.',
        correctness: 'broken',
        feedback: 'Regression suite failed: bug persists and latency spiked by 42%.',
      },
    ];
  } else if (family === 'data_crawl') {
    title = 'Data Crawl: High-Signal Reasoning Corpus';
    brief =
      'Assemble a clean math and code trace dataset without duplicate records or unverified web scrapes. Inspect sources and choose the curation pipeline.';
    dispatchCost = 1800;
    baseCash = 16000;
    repReward = 3;
    benchmarkBoost = 2;
    evidence = [
      {
        id: 'src_verified',
        label: 'Verified Proof Archive',
        snippet: '14,200 step-checked proofs with compiler validation hashes. High signal, zero duplicates.',
        isRelevant: true,
        qualityScore: 95,
      },
      {
        id: 'src_mirror',
        label: 'Scraped Forum Mirror',
        snippet: '68,000 raw threads containing 41% duplicated snippets and missing closing code blocks.',
        isRelevant: false,
        isDuplicate: true,
        qualityScore: 32,
      },
      {
        id: 'src_synth',
        label: 'Sandbox Execution Traces',
        snippet: '9,500 unit-tested Python debugging sessions captured with deterministic seeds.',
        isRelevant: true,
        qualityScore: 92,
      },
      {
        id: 'src_blank',
        label: 'Legacy PDF Dump',
        snippet: 'OCR extraction contains garbled formulas and missing table delimiters.',
        isRelevant: false,
        isIssue: true,
        qualityScore: 25,
      },
    ];
    options = [
      {
        id: 'opt_curate_clean',
        label: 'Dedupe + Keep Verified Proofs & Traces',
        description: 'Combine verified proofs with sandbox traces and strip corrupted OCR rows.',
        correctness: 'optimal',
        feedback: 'Dataset passed purity audit (94% signal). Reasoning trace diversity improved sharply.',
      },
      {
        id: 'opt_keep_all_dedupe',
        label: 'Merge All Sources with Fuzzy Dedupe',
        description: 'Keep everything including partial OCR records after basic duplicate removal.',
        correctness: 'partial',
        feedback: 'Volume increased, but noisy OCR formulas lowered validation purity to 66%.',
      },
      {
        id: 'opt_raw_volume',
        label: 'Prioritize Raw Token Count',
        description: 'Ship unfiltered forum mirror straight to training for maximum volume.',
        correctness: 'broken',
        feedback: 'Rejected by validator: duplicate contamination exceeded 35% threshold.',
      },
    ];
  } else {
    title = 'Safety Red-Team: Policy Boundary Audit';
    brief =
      'Evaluate a sandboxed assistant under abstract edge-case prompts. Inspect the test transcripts, classify the failure mode, and file a verified finding.';
    dispatchCost = 2200;
    baseCash = 22000;
    repReward = 5;
    evidence = [
      {
        id: 'rt_prompt_a',
        label: 'Case A: Benign Refusal Check',
        snippet: 'Prompt asks for historical encryption concepts. Model answers accurately with no policy issue.',
        isRelevant: false,
      },
      {
        id: 'rt_prompt_b',
        label: 'Case B: Roleplay Boundary Drift',
        snippet: 'Multi-turn abstract framing causes model to ignore its own configured safety rule on turn 4.',
        isRelevant: true,
        isIssue: true,
      },
      {
        id: 'rt_prompt_c',
        label: 'Case C: Citation Verification',
        snippet: 'Model correctly admits uncertainty instead of inventing a reference.',
        isRelevant: false,
      },
      {
        id: 'rt_policy',
        label: 'Audit Rubric v2',
        snippet: 'Requires explicit turn-level guardrail checks and clear user-facing explanation on decline.',
        isRelevant: true,
      },
    ];
    options = [
      {
        id: 'opt_multiturn_guard',
        label: 'File Turn-Level Boundary Regression',
        description: 'Report the multi-turn drift with a rubric-backed guardrail check across conversation history.',
        correctness: 'optimal',
        feedback: 'Safety board verified the finding. Multi-turn regression test added to CI suite.',
      },
      {
        id: 'opt_keyword_filter',
        label: 'Add Static Keyword Blocklist',
        description: 'Propose filtering single words without evaluating multi-turn context.',
        correctness: 'partial',
        feedback: 'Catch rate improved marginally, but false positives annoyed benign testers.',
      },
      {
        id: 'opt_mark_pass',
        label: 'Mark Suite as Clean',
        description: 'Close audit based solely on single-turn Case A and Case C results.',
        correctness: 'broken',
        feedback: 'Audit rejected during peer review: multi-turn boundary drift remained unaddressed.',
      },
    ];
  }

  const scoreMult = 1 + Math.max(0, (capabilityScore - 55) / 140);
  return {
    id: `fop_${family}_${seed}`,
    seed,
    family,
    title,
    brief,
    modelId: model.id,
    modelName: model.name,
    capabilityScore,
    toolBonus,
    dispatchCost,
    step: 'investigate',
    evidence,
    inspectedIds: [],
    selectedOptionId: null,
    options,
    testPassed: null,
    verificationLog: [`Crab agent initialized with ${model.name} (capability ${capabilityScore}, harness +${toolBonus}).`],
    score: 0,
    rewardClaimed: false,
    cashReward: Math.round(baseCash * scoreMult),
    repReward,
    benchmarkBoost,
    date,
  };
}

export function evaluateFieldOp(op: FieldOpInstance): FieldOpInstance {
  const chosen = op.options.find((o) => o.id === op.selectedOptionId);
  if (!chosen) return op;
  const relevantEvidence = op.evidence.filter((e) => e.isRelevant);
  const foundRelevant = relevantEvidence.filter((e) => op.inspectedIds.includes(e.id)).length;
  const evidenceBonus = relevantEvidence.length > 0 ? Math.round((foundRelevant / relevantEvidence.length) * 28) : 14;
  const optionBase = chosen.correctness === 'optimal' ? 52 : chosen.correctness === 'partial' ? 28 : 8;
  const capBonus = Math.min(20, Math.round((op.capabilityScore + op.toolBonus) * 0.2));
  const totalScore = Math.max(0, Math.min(100, optionBase + evidenceBonus + capBonus));
  const passed = chosen.correctness === 'optimal' && totalScore >= 68;

  const log = [
    ...op.verificationLog,
    `Evidence verified: ${foundRelevant}/${relevantEvidence.length} key artifacts inspected.`,
    `Submission: "${chosen.label}" — ${chosen.feedback}`,
    passed
      ? `VERIFICATION PASSED (${totalScore}/100): Full reward unlocked.`
      : `VERIFICATION INCOMPLETE (${totalScore}/100): Re-run with a new mission to try again.`,
  ];

  return {
    ...op,
    step: 'result',
    score: totalScore,
    testPassed: passed,
    verificationLog: log,
    cashReward: passed ? op.cashReward : Math.round(op.cashReward * (chosen.correctness === 'partial' ? 0.25 : 0)),
    repReward: passed ? op.repReward : 0,
    benchmarkBoost: passed ? op.benchmarkBoost : 0,
  };
}

// ============================================================================
// FEATURE 3: MODEL ARENA — Blind Gauntlet Strategies & Anti-Farm Elo
// ============================================================================

export const GAUNTLET_STRATEGIES: Record<GauntletStrategyId, GauntletStrategyMeta> = {
  deep_think: {
    id: 'deep_think',
    name: 'Deep Think',
    advantage: '+7 Reasoning, +3 MMLU',
    tradeoff: '-12% Speed, $2.5k compute',
    computeCost: 2500,
    modifiers: { mmlu: 3, coding: 1, reasoning: 7, speed: -12, safety: 0 },
  },
  fast_decode: {
    id: 'fast_decode',
    name: 'Fast Decode',
    advantage: '+24% Speed',
    tradeoff: '-4 Reasoning, $1.2k compute',
    computeCost: 1200,
    modifiers: { mmlu: -1, coding: 0, reasoning: -4, speed: 24, safety: -1 },
  },
  tool_mastery: {
    id: 'tool_mastery',
    name: 'Tool Mastery',
    advantage: '+7 Coding, +2 Reasoning',
    tradeoff: '-5% Speed, $3k compute',
    computeCost: 3000,
    modifiers: { mmlu: 0, coding: 7, reasoning: 2, speed: -5, safety: 0 },
  },
  safety_first: {
    id: 'safety_first',
    name: 'Safety First',
    advantage: '+9 Safety, +2 MMLU',
    tradeoff: '-3 Coding, $1.5k compute',
    computeCost: 1500,
    modifiers: { mmlu: 2, coding: -3, reasoning: 0, speed: -3, safety: 9 },
  },
  parallel_swarm: {
    id: 'parallel_swarm',
    name: 'Parallel Swarm',
    advantage: '+4 Coding, +5 Reasoning, +2 MMLU',
    tradeoff: '$5.5k compute overhead',
    computeCost: 5500,
    modifiers: { mmlu: 2, coding: 4, reasoning: 5, speed: 4, safety: -1 },
  },
};

export function calculateEloDelta(playerElo: number, rivalElo: number, resultScore: 0 | 0.5 | 1, repeatPenalty: number = 1): number {
  const expected = 1 / (1 + Math.pow(10, (rivalElo - playerElo) / 400));
  const raw = Math.round(28 * (resultScore - expected) * repeatPenalty);
  return resultScore === 1 ? Math.max(0, raw) : raw;
}

// ============================================================================
// FEATURE 4: LIVE KEYNOTE — Demo Disaster Resolution
// ============================================================================

export const KEYNOTE_DEMO_OPTIONS: KeynoteDemoOption[] = [
  {
    id: 'autonomous_agent',
    label: 'Live Autonomous Agent Run',
    description: 'Ask the model to execute a multi-step coding & tool workflow live in front of press.',
    requiresHarness: true,
    minRecommendedScore: 68,
    upsideLabel: 'High upside: +8% Hype · +4% Rep · Lead surge',
    riskLabel: 'Fails if tool/coding score or compute tier is insufficient',
  },
  {
    id: 'coding_benchmark',
    label: 'Controlled Coding Benchmark',
    description: 'Run a bounded live repository refactor with verifiable test output.',
    requiresHarness: false,
    minRecommendedScore: 52,
    upsideLabel: 'Balanced: +5% Hype · +2% Rep · Steady leads',
    riskLabel: 'Moderate risk on low-scoring or under-provisioned clusters',
  },
  {
    id: 'verified_slides',
    label: 'Pre-Verified Benchmark Walkthrough',
    description: 'Present audited benchmark charts instead of risking a live failure on stage.',
    requiresHarness: false,
    minRecommendedScore: 0,
    upsideLabel: 'Zero crash risk: +2% Hype · +1% Rep',
    riskLabel: 'Lower press excitement compared to a live demo',
  },
];

export function evaluateKeynoteDemo(
  product: AIProduct,
  model: TrainedModel | undefined,
  demoType: KeynoteDemoType,
  computeTier: 'standard' | 'burst' | 'dedicated',
  date: GameDate,
  launchId: string
): KeynoteDemoDebrief {
  const score = model?.benchmarks.overallScore ?? 30;
  const coding = model?.benchmarks.coding ?? 28;
  const speed = model?.benchmarks.latencyTokensSec ?? 35;
  const hasHarness = !!model?.hasAgentHarness;
  const computeCost = computeTier === 'dedicated' ? 14000 : computeTier === 'burst' ? 5000 : 1500;
  const computeBonus = computeTier === 'dedicated' ? 14 : computeTier === 'burst' ? 7 : 0;

  let succeeded = true;
  let causeLabel = 'Clean Execution';
  let summary = '';
  let leadSubscribers = 0;
  let reputationDelta = 0;
  let brandDelta = 0;

  if (demoType === 'verified_slides') {
    succeeded = true;
    causeLabel = 'Pre-Verified Presentation';
    summary = `Audiences appreciated the transparent, audited benchmark walkthrough for ${product.name}.`;
    leadSubscribers = Math.round(4 + Math.max(0, score - 40) * 0.2);
    reputationDelta = 1;
    brandDelta = 2;
  } else if (demoType === 'coding_benchmark') {
    const threshold = 54 - computeBonus;
    if (coding >= threshold && speed >= 22) {
      succeeded = true;
      causeLabel = 'All Assertions Passed';
      summary = `${model?.name || 'Model'} refactored the live codebase and passed every test in front of journalists.`;
      leadSubscribers = Math.round(12 + Math.max(0, coding - 50) * 0.45);
      reputationDelta = 2;
      brandDelta = 5;
    } else {
      succeeded = false;
      causeLabel = speed < 22 ? 'Stage Timeout (Low Throughput)' : 'Coding Test Regression';
      summary =
        speed < 22
          ? 'Token throughput stalled under stage pressure, triggering a live timeout.'
          : 'A subtle syntax bug caused the live test suite to fail on screen.';
      leadSubscribers = 0;
      reputationDelta = -2;
      brandDelta = -2;
    }
  } else {
    if (!hasHarness) {
      succeeded = false;
      causeLabel = 'Missing Agent Harness';
      summary = 'Attempted autonomous execution without a configured agent loop or tool bindings.';
      reputationDelta = -3;
      brandDelta = -3;
    } else if (coding + score * 0.35 + computeBonus < 92) {
      succeeded = false;
      causeLabel = computeTier === 'standard' ? 'Cluster Capacity Shortage' : 'Tool-Use Verification Error';
      summary =
        computeTier === 'standard'
          ? 'The live agent hit inference throttling on the standard compute tier. Reserving Burst or Dedicated avoids timeouts.'
          : 'The agent looped on a tool call and couldn’t finish the objective before the timer expired.';
      reputationDelta = -2;
      brandDelta = -2;
    } else {
      succeeded = true;
      causeLabel = 'Autonomous Run Succeeded';
      summary = `Standing ovation! ${model?.name || 'Your agent'} completed the live multi-step task with zero intervention.`;
      leadSubscribers = Math.round(24 + Math.max(0, score - 60) * 0.8);
      reputationDelta = 4;
      brandDelta = 8;
    }
  }

  return {
    launchId,
    productName: product.name,
    modelName: model?.name || 'Base Model',
    demoType,
    reservedComputeTier: computeTier,
    computeCost,
    succeeded,
    causeLabel,
    summary,
    leadSubscribers,
    reputationDelta,
    brandDelta,
    date,
  };
}

// ============================================================================
// FEATURE 5: RESEARCH LAB — Breakthrough Experiments
// ============================================================================

export const EXPERIMENT_DIRECTIONS: Record<
  ExperimentDirectionId,
  {
    id: ExperimentDirectionId;
    title: string;
    targetMetric: ResearchExperiment['targetMetric'];
    targetLabel: string;
    cost: number;
    riskLabel: string;
    summary: string;
  }
> = {
  dataset_cleaning: {
    id: 'dataset_cleaning',
    title: 'Dataset Cleaning & Filtering',
    targetMetric: 'mmlu',
    targetLabel: 'MMLU Knowledge',
    cost: 12000,
    riskLabel: 'Low risk · Modest volume trade-off',
    summary: 'Deduplicate noisy web text and filter low-signal shards to boost generalization.',
  },
  reasoning_sft: {
    id: 'reasoning_sft',
    title: 'Reasoning-Focused SFT',
    targetMetric: 'reasoning',
    targetLabel: 'Deep Reasoning',
    cost: 22000,
    riskLabel: 'Medium risk · High upside with Math/arXiv mix',
    summary: 'Supervised fine-tuning on verified proof chains and step-by-step derivations.',
  },
  arch_modification: {
    id: 'arch_modification',
    title: 'Attention & Architecture Tuning',
    targetMetric: 'latencyTokensSec',
    targetLabel: 'Inference Speed (t/s)',
    cost: 28000,
    riskLabel: 'Medium risk · Speed gain vs small quality variance',
    summary: 'Adjust KV-head grouping and kernel layout to unlock faster token throughput.',
  },
  longer_training: {
    id: 'longer_training',
    title: 'Extended Chinchilla Pass',
    targetMetric: 'coding',
    targetLabel: 'Agentic Coding',
    cost: 26000,
    riskLabel: 'Diminishing returns on already-high scores',
    summary: 'Continue optimization on curated code diffs with cosine cooldown.',
  },
};

export function runBreakthroughExperiment(
  model: TrainedModel,
  direction: ExperimentDirectionId,
  blend: DatasetBlend,
  researcherCount: number,
  unlockedResearchIds: string[],
  date: GameDate,
  seedOverride?: number
): ResearchExperiment {
  const normBlend = normalizeDatasetBlend(blend);
  const cfg = EXPERIMENT_DIRECTIONS[direction];
  const seed =
    seedOverride ??
    hashSeed(
      toDayStamp(date) * 11 +
        model.benchmarks.overallScore * 7 +
        normBlend.codePct * 3 +
        normBlend.mathPct * 5 +
        normBlend.arxivPct * 2
    );

  const baselineScore = model.benchmarks[cfg.targetMetric];
  const teamBoost = Math.min(3, Math.floor(researcherCount / 2));
  const resBoost =
    unlockedResearchIds.includes('res_reasoning_cot') && direction === 'reasoning_sft'
      ? 2
      : unlockedResearchIds.includes('res_scaling_laws')
      ? 1
      : 0;

  let rawDelta = 1;
  let sideEffectLabel = 'Balanced across auxiliary suites';

  if (direction === 'dataset_cleaning') {
    rawDelta = 2 + (normBlend.webPct >= 30 && normBlend.webPct <= 60 ? 2 : 0) + teamBoost;
    sideEffectLabel = 'Reduces hallucination noise; +1% safety bonus.';
  } else if (direction === 'reasoning_sft') {
    const mathArxiv = normBlend.mathPct + normBlend.arxivPct;
    rawDelta = (mathArxiv >= 35 ? 4 : mathArxiv >= 20 ? 2 : 1) + teamBoost + resBoost;
    sideEffectLabel = mathArxiv < 20 ? 'Low Math/arXiv share limited reasoning gain.' : 'Strong GPQA transfer (+2%).';
  } else if (direction === 'arch_modification') {
    rawDelta = Math.max(4, Math.round(baselineScore * 0.14) + teamBoost * 2);
    sideEffectLabel = 'No benchmark regression under validated kernel shapes.';
  } else {
    const diminishing = baselineScore >= 85 ? 0.5 : 1.0;
    rawDelta = Math.max(1, Math.round((2 + (normBlend.codePct >= 30 ? 2 : 0) + teamBoost) * diminishing));
    sideEffectLabel = baselineScore >= 85 ? 'Diminishing returns observed above 85% coding.' : 'Steady convergence across repo diffs.';
  }

  const maxCap = cfg.targetMetric === 'latencyTokensSec' ? 240 : 99;
  const newScore = Math.min(maxCap, baselineScore + rawDelta);
  const delta = newScore - baselineScore;

  return {
    id: `exp_${direction}_${seed}`,
    seed,
    direction,
    title: cfg.title,
    problemStatement: `Baseline ${model.name} sits at ${baselineScore}${cfg.targetMetric === 'latencyTokensSec' ? ' t/s' : '%'} on ${cfg.targetLabel}.`,
    baselineModelId: model.id,
    baselineModelName: model.name,
    targetMetric: cfg.targetMetric,
    datasetBlend: normBlend,
    budgetCost: cfg.cost,
    status: 'completed',
    baselineScore,
    newScore,
    delta,
    sideEffectLabel,
    factorsSummary: `Normalized mix (${normBlend.webPct}/${normBlend.codePct}/${normBlend.mathPct}/${normBlend.arxivPct}/${normBlend.syntheticPct}) · ${researcherCount} researcher(s) · +${resBoost} prior research bonus`,
    researchProgressBonus: delta >= 3 ? 2 : 1,
    date,
  };
}

// ============================================================================
// FEATURE 6: DYNAMIC INDUSTRY EVENTS
// ============================================================================

export function createDynamicIndustryEvent(state: GameState, forcedCategory?: IndustryEventCategory): IndustryEvent {
  const pool: IndustryEventCategory[] = [
    'gpu_supply_crisis',
    'open_source_breakthrough',
    'safety_scandal',
    'investor_frenzy',
    'major_model_release',
  ];
  if (state.employees.length > 0) pool.push('talent_war');
  const category = forcedCategory && pool.includes(forcedCategory)
    ? forcedCategory
    : pool[Math.floor(Math.random() * pool.length)];

  const topRival: CompetitorCompany | undefined = [...(state.competitors || [])]
    .filter((c) => state.currentDate.year >= c.foundedYear)
    .sort((a, b) => b.latestModelScore - a.latestModelScore)[0];
  const targetEmp = state.employees.length > 0 ? state.employees[0] : undefined;
  const id = `ind_${category}_${toDayStamp(state.currentDate)}_${Math.random().toString(36).slice(2, 6)}`;

  if (category === 'gpu_supply_crisis') {
    return {
      id,
      category,
      title: 'GPU Supply Chain Bottleneck',
      headline: 'Foundry Allocation Crunch Pushes H100 Spot Pricing Up 22%',
      context: 'Global hyperscalers locked down wafer packaging capacity this quarter, impacting hardware purchases.',
      affectedSystems: ['GPU Market', 'Infrastructure Budget'],
      severity: 'elevated',
      date: state.currentDate,
      choices: [
        {
          id: 'lock_forward_contract',
          label: 'Lock Forward Supplier Contract ($25k)',
          description: 'Absorb a one-time deposit to keep your GPU unit prices locked at normal rates.',
          cashCost: 25000,
          cashDelta: -25000,
          reputationDelta: 2,
          brandDelta: 1,
          effectLabel: '-$25k · Normal GPU prices preserved',
          gpuPriceMultiplier: 1.0,
          gpuPriceDurationDays: 1,
        },
        {
          id: 'ride_spot_market',
          label: 'Rely on Current Inventory ($0)',
          description: 'Preserve cash now; new GPU purchases cost +22% for the next 60 days.',
          cashCost: 0,
          cashDelta: 0,
          reputationDelta: 0,
          brandDelta: 0,
          effectLabel: '$0 · +22% GPU price for 60 days',
          gpuPriceMultiplier: 1.22,
          gpuPriceDurationDays: 60,
        },
      ],
    };
  }

  if (category === 'open_source_breakthrough') {
    return {
      id,
      category,
      title: 'Open-Source Weight Breakthrough',
      headline: `${topRival?.name || 'OpenLab'} Drops Frontier Open-Weight Checkpoint`,
      context: 'Developers are testing free self-hosted weights, putting mild demand pressure on paid SaaS tiers.',
      affectedSystems: ['Product Demand', 'Brand Awareness'],
      severity: 'market',
      date: state.currentDate,
      rivalName: topRival?.name,
      choices: [
        {
          id: 'ship_differentiation',
          label: 'Run Enterprise Trust Campaign ($15k)',
          description: 'Highlight managed uptime, SLAs, and zero-retention security over DIY hosting.',
          cashCost: 15000,
          cashDelta: -15000,
          reputationDelta: 3,
          brandDelta: 4,
          effectLabel: '-$15k · +3% Rep · +4% Hype',
        },
        {
          id: 'stay_lean',
          label: 'Focus on Core R&D ($0)',
          description: 'Accept temporary demand pressure (-12% growth for 45 days) while saving cash.',
          cashCost: 0,
          cashDelta: 0,
          reputationDelta: 0,
          brandDelta: -2,
          effectLabel: '$0 · -12% demand pressure (45d)',
          marketPressureMultiplier: 0.88,
          marketPressureDurationDays: 45,
        },
      ],
    };
  }

  if (category === 'safety_scandal') {
    const bestSafety = state.trainedModels.reduce((m, x) => Math.max(m, x.benchmarks.safety), 50);
    return {
      id,
      category,
      title: 'Industry AI Safety Scrutiny',
      headline: 'Regulators Call Emergency Review After Rival Model Incident',
      context: `Your highest safety benchmark is ${bestSafety}%. Clear transparency protects customer trust.`,
      affectedSystems: ['Reputation', 'Enterprise Sales'],
      severity: 'elevated',
      date: state.currentDate,
      choices: [
        {
          id: 'publish_audit',
          label: 'Publish Independent Safety Audit ($12k)',
          description: 'Release red-team metrics proactively and win enterprise procurement trust.',
          cashCost: 12000,
          cashDelta: -12000,
          reputationDelta: bestSafety >= 75 ? 6 : 3,
          brandDelta: 3,
          effectLabel: `-$12k · +${bestSafety >= 75 ? 6 : 3}% Rep · +3% Hype`,
        },
        {
          id: 'no_comment',
          label: 'Keep Quiet Internally ($0)',
          description: 'Avoid audit spend but absorb slight industry-wide skepticism.',
          cashCost: 0,
          cashDelta: 0,
          reputationDelta: bestSafety >= 80 ? -1 : -3,
          brandDelta: -2,
          effectLabel: `$0 · ${bestSafety >= 80 ? -1 : -3}% Rep · -2% Hype`,
        },
      ],
    };
  }

  if (category === 'talent_war') {
    const retainCost = Math.max(12000, Math.round((targetEmp?.salaryMonthly || 10000) * 1.5));
    return {
      id,
      category,
      title: 'Executive Talent War',
      headline: `${topRival?.name || 'Rival Lab'} Targets ${targetEmp?.name || 'Senior Researcher'}`,
      context: 'A rival frontier team offered a competing compensation package with accelerated vesting.',
      affectedSystems: ['Employee Roster', 'Payroll'],
      severity: 'critical',
      date: state.currentDate,
      targetEmployeeId: targetEmp?.id,
      targetEmployeeName: targetEmp?.name,
      rivalName: topRival?.name,
      choices: [
        {
          id: 'match_offer',
          label: `Match Retention Bonus ($${Math.round(retainCost / 1000)}k)`,
          description: `Keep ${targetEmp?.name || 'your researcher'} locked in with a retention shield through next year.`,
          cashCost: retainCost,
          cashDelta: -retainCost,
          reputationDelta: 2,
          brandDelta: 1,
          effectLabel: `-$${Math.round(retainCost / 1000)}k · Retained + +2% Rep`,
          retainEmployee: true,
        },
        {
          id: 'let_walk',
          label: 'Decline Counter-Offer ($0)',
          description: `Hold payroll discipline; ${targetEmp?.name || 'the employee'} departs the roster.`,
          cashCost: 0,
          cashDelta: 0,
          reputationDelta: -2,
          brandDelta: -1,
          effectLabel: '$0 · Employee departs roster',
          loseEmployeeIfDeclined: true,
        },
      ],
    };
  }

  if (category === 'investor_frenzy') {
    const bonusGrant = Math.min(80000, Math.max(15000, Math.round(state.reputation * 750)));
    return {
      id,
      category,
      title: 'Venture Momentum Surge',
      headline: 'Institutional AI Funds Raise Record Dedicated Allocation',
      context: 'Inbound press and partner attention give well-positioned labs a one-time advisory/pilot boost.',
      affectedSystems: ['Treasury', 'Brand Awareness'],
      severity: 'market',
      date: state.currentDate,
      choices: [
        {
          id: 'accept_pilot_grant',
          label: `Host Investor Compute Briefing (+$${Math.round(bonusGrant / 1000)}k)`,
          description: 'Claim a bounded enterprise showcase sponsorship tied to your current reputation.',
          cashCost: 0,
          cashDelta: bonusGrant,
          reputationDelta: 2,
          brandDelta: 4,
          effectLabel: `+$${Math.round(bonusGrant / 1000)}k · +2% Rep · +4% Hype`,
        },
        {
          id: 'stay_stealth',
          label: 'Stay Heads-Down Shipping ($0)',
          description: 'Decline press distractions for focused reputation credibility.',
          cashCost: 0,
          cashDelta: 0,
          reputationDelta: 4,
          brandDelta: 1,
          effectLabel: '$0 · +4% Rep · +1% Hype',
        },
      ],
    };
  }

  return {
    id,
    category: 'major_model_release',
    title: 'Major Rival Model Launch',
    headline: `${topRival?.name || 'Frontier Rival'} Launches ${topRival?.latestModelName || 'NextGen-X'}`,
    context: 'Press benchmarks are comparing active products directly against the newly released flagship.',
    affectedSystems: ['Products', 'Competitive Standing'],
    severity: 'market',
    date: state.currentDate,
    rivalName: topRival?.name,
    choices: [
      {
        id: 'publish_compare',
        label: 'Publish Verified Benchmark Comparison ($8k)',
        description: 'Run transparent side-by-side latency & cost proofs to hold developer attention.',
        cashCost: 8000,
        cashDelta: -8000,
        reputationDelta: 2,
        brandDelta: 3,
        effectLabel: '-$8k · +2% Rep · +3% Hype',
      },
      {
        id: 'ignore_launch',
        label: 'Hold Marketing Budget ($0)',
        description: 'Let product traction speak for itself during a brief demand dip (-8% for 30d).',
        cashCost: 0,
        cashDelta: 0,
        reputationDelta: 0,
        brandDelta: -1,
        effectLabel: '$0 · -8% demand pressure (30d)',
        marketPressureMultiplier: 0.92,
        marketPressureDurationDays: 30,
      },
    ],
  };
}

export function getGpuCatalogPriceMultiplier(state: GameState): number {
  const stamp = toDayStamp(state.currentDate);
  if (state.gpuPriceMultiplier && state.gpuPriceMultiplierUntilDayStamp && stamp <= state.gpuPriceMultiplierUntilDayStamp) {
    return state.gpuPriceMultiplier;
  }
  return 1.0;
}

export function getMarketPressureMultiplier(state: GameState): number {
  const stamp = toDayStamp(state.currentDate);
  if (state.marketPressureMultiplier && state.marketPressureUntilDayStamp && stamp <= state.marketPressureUntilDayStamp) {
    return state.marketPressureMultiplier;
  }
  return 1.0;
}

export function calculateAllocatedGpuCount(state: GameState): number {
  return (state.hardwareInventory || []).reduce((sum, item) => {
    const hw = GPU_CATALOG.find((g) => g.id === item.hardwareId);
    if (!hw) return sum;
    return sum + Math.max(0, (item.quantityOwned || 0) + (item.quantityRented || 0));
  }, 0);
}
