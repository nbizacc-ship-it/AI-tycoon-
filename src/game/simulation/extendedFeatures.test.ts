import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from './engine';
import {
  advanceAutopilotTaskStep,
  buildClawFeedPostFromRecording,
  createAutopilotTask,
  createCrabCamRecording,
  createOfficeChaosEvent,
  createRivalShowdownEncounter,
  evaluateCustomerFieldStory,
  resolveRivalShowdownChoice,
  runHackathonChallenge,
  syncCrabHqUnlocks,
} from './extendedFeatures';
import { TrainedModel } from './types';

function makeModel(overrides: Partial<TrainedModel> = {}): TrainedModel {
  return {
    id: 'm_test_1',
    name: 'Apex-1',
    architecture: 'transformer_dense',
    parametersBillion: 7,
    contextLengthTokens: 8192,
    trainedTokensBillion: 200,
    layers: 32,
    hiddenDim: 4096,
    heads: 32,
    kvHeads: 8,
    precision: 'BF16',
    datasetBlend: { webPct: 45, codePct: 25, mathPct: 15, arxivPct: 10, syntheticPct: 5 },
    trainingHyperparams: {
      learningRate: 0.0003,
      warmupSteps: 500,
      weightDecay: 0.01,
      optimizer: 'AdamW',
      lrSchedule: 'cosine',
      gradClipNorm: 1.0,
      globalBatchTokens: 2000000,
      tensorParallelism: 1,
      pipelineParallelism: 1,
      precision: 'BF16',
      activation: 'SwiGLU',
      alignmentMethod: 'dpo',
    },
    trainingCost: 25000,
    hasAgentHarness: true,
    createdDate: { year: 2025, month: 1, day: 1 },
    isProprietary: true,
    isOpenWeights: false,
    version: '1.0',
    benchmarks: {
      mmlu: 76,
      coding: 78,
      reasoning: 75,
      writing: 72,
      gpqaDiamond: 61,
      safety: 74,
      arenaElo: 1220,
      latencyTokensSec: 65,
      overallScore: 76,
    },
    ...overrides,
  };
}

function makeTestState() {
  return createInitialState('sandbox', {
    sandboxConfig: {
      startingYear: 2025,
      startingCash: 500000,
      startingTier: 2,
      infiniteCash: false,
      difficulty: 'standard',
    },
  });
}

test('Feature 7: Crab Autopilot enforces harness, budget cap, and advances deterministically', () => {
  const state = makeTestState();
  const noHarness = makeModel({ id: 'm_no', hasAgentHarness: false });
  const withHarness = makeModel({ id: 'm_yes', hasAgentHarness: true });
  state.trainedModels = [noHarness, withHarness];

  const blocked = createAutopilotTask(state, 'regression_sweep', noHarness.id, 10000, false);
  assert.ok(blocked.error, 'Harness-required task must reject model without harness');

  const ok = createAutopilotTask(state, 'demo_readiness', withHarness.id, 1500, true);
  assert.ok(ok.task, 'Valid autopilot task should be created');
  const s1 = advanceAutopilotTaskStep(state, ok.task!);
  assert.equal(s1.updated.steps[0].status, 'passed');
  const s2 = advanceAutopilotTaskStep(state, s1.updated);
  assert.equal(s2.updated.steps[1].status, 'blocked', 'Step exceeding budget cap must block cleanly');
  assert.equal(s2.costCharged, 0, 'Blocked step must not charge compute cost');
});

test('Feature 8: CrabCam recording links to source activity and ClawFeed blocks repeat reward farming', () => {
  const state = makeTestState();
  const rec = createCrabCamRecording({
    sourceActivityId: 'act_unique_42',
    sourceType: 'field_op',
    title: 'Bug Bounty Sweep',
    category: 'mission_accomplished',
    outcomeLabel: 'Verified Patch',
    succeeded: true,
    difficulty: 3,
    events: [
      { t: 0, label: 'Start', detail: 'Opened repo', kind: 'start' },
      { t: 3, label: 'Fix', detail: 'Patched parser', kind: 'breakthrough' },
    ],
    date: state.currentDate,
  });
  assert.ok(rec.checksum.length >= 6);
  const first = buildClawFeedPostFromRecording(state, rec, 'First post', 'Run 1', 'follow');
  assert.equal(first.alreadyRewarded, false);
  assert.ok(first.post.rewardClaimed);
  assert.ok(first.post.brandDelta > 0);

  // Repost same sourceActivityId -> NO duplicate reward
  state.rewardedClawFeedSourceIds = [rec.sourceActivityId];
  const second = buildClawFeedPostFromRecording(state, rec, 'Repost', 'Run 1 edited', 'wide');
  assert.equal(second.alreadyRewarded, true);
  assert.equal(second.post.brandDelta, 0);
  assert.equal(second.post.leadsGenerated, 0);
});

test('Feature 9 & 10: Crab HQ unlocks are milestone-driven and Office Chaos respects context', () => {
  const state = makeTestState();
  state.unlockedResearchIds = ['r1', 'r2', 'r3'];
  state.fieldOpHistory = [{ id: 'f1', family: 'bug_bounty', title: 'T', modelName: 'M', passed: true, score: 80, cashReward: 1000, repReward: 1, date: state.currentDate }];
  const hq = syncCrabHqUnlocks(state);
  assert.ok(hq.unlockedCosmeticIds.includes('hat_hardhat'));
  assert.ok(hq.unlockedThemeIds.includes('research_lab'));

  const chaos = createOfficeChaosEvent(state, 'mystery_package');
  assert.ok(chaos && chaos.choices.length === 3);
  assert.equal(chaos.choices[0].isCosmeticOnly, true);
  assert.equal(chaos.choices[0].cashDelta, 0);
});

test('Feature 11: Community Hackathon enforces Tiny Model ceiling and labels simulated rivals', () => {
  const state = makeTestState();
  const big = makeModel({ id: 'm_big', parametersBillion: 70 });
  const tiny = makeModel({ id: 'm_tiny', parametersBillion: 7 });
  state.trainedModels = [big, tiny];

  const rejected = runHackathonChallenge(state, 'tiny_model', big.id, 'balanced');
  assert.ok(rejected.error, '70B model must be rejected from 14B ceiling challenge');

  const first = runHackathonChallenge(state, 'tiny_model', tiny.id, 'balanced');
  assert.ok(first.record);
  assert.ok(first.record!.rivals.every((r) => r.simulated === true));
  state.claimedHackathonIds = ['tiny_model'];
  const repeat = runHackathonChallenge(state, 'tiny_model', tiny.id, 'balanced');
  assert.equal(repeat.record?.researchCreditAwarded, 0, 'Repeat hackathon must not duplicate research credit');
});

test('Feature 12: Customer Field Stories evaluate real tradeoffs and prevent lead farming', () => {
  const state = makeTestState();
  const strong = makeModel({ id: 'm_s', parametersBillion: 14 });
  state.trainedModels = [strong];

  const run1 = evaluateCustomerFieldStory(state, 'bug_triage', strong.id, {
    priority: 'balanced',
    humanReview: true,
    enableTools: true,
  });
  assert.ok(run1.run?.passed);
  assert.ok((run1.run?.leadsAwarded || 0) > 0);

  state.claimedCustomerStoryIds = ['bug_triage'];
  const run2 = evaluateCustomerFieldStory(state, 'bug_triage', strong.id, {
    priority: 'balanced',
    humanReview: true,
    enableTools: true,
  });
  assert.equal(run2.run?.leadsAwarded, 0, 'Replaying claimed customer story must award 0 extra leads');
});

test('Feature 13: Rival Showdown fact-checks risky boasts against real saved stats', () => {
  const state = makeTestState();
  state.trainedModels = [makeModel({ benchmarks: { mmlu: 50, coding: 50, reasoning: 50, writing: 50, gpqaDiamond: 35, safety: 50, arenaElo: 1050, latencyTokensSec: 40, overallScore: 50 } })];
  const encounter = createRivalShowdownEncounter(state, 'benchmark_debate');
  const boast = encounter.choices.find((c) => c.strategy === 'risky_claim')!;
  const resBoast = resolveRivalShowdownChoice(state, encounter, boast);
  assert.equal(resBoast.factCheckPassed, false, 'Boasting #1 with score 50 must fail fact-check');
  assert.ok(resBoast.reputationDelta < 0);

  const honest = encounter.choices.find((c) => c.strategy === 'verified_evidence')!;
  const resHonest = resolveRivalShowdownChoice(state, encounter, honest);
  assert.equal(resHonest.factCheckPassed, true);
  assert.ok(resHonest.reputationDelta > 0);
});
