import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDevicePatch,
  buyRivalEquity,
  calculateHardwareStats,
  closeStockPosition,
  computeAntitrustState,
  createDefaultAntitrustState,
  createDefaultDeviceVisual,
  createDefaultInternalSpecs,
  createDefaultRetailRegions,
  createDefaultRivalHoldings,
  createDefaultStockExchange,
  createHardwareDevice,
  evaluateHardwareReviews,
  launchCompanyIpo,
  openStockPosition,
  processMonthlyExchangeTick,
  processMonthlyRetailAndLogistics,
  upgradeRetailRegion,
} from './devicesTycoon';
import { INITIAL_COMPETITORS } from './constants';
import { createInitialState } from './engine';
import { normalizeGameState } from './storage';

const DATE = { year: 2024, month: 3, day: 1 };

test('6-part hardware BOM & thermal balance warn when NPU outpaces cooling', () => {
  const visual = createDefaultDeviceVisual();
  const hotSpecs = { ...createDefaultInternalSpecs(), npuTier: 5 as const, coolingTier: 1 as const, batteryTier: 1 as const };
  const balancedSpecs = { ...createDefaultInternalSpecs(), npuTier: 3 as const, coolingTier: 4 as const, batteryTier: 4 as const };

  const hot = calculateHardwareStats('smartphone', visual, hotSpecs);
  const balanced = calculateHardwareStats('smartphone', visual, balancedSpecs);

  assert.ok(hot.thermalScore < 65, `Expected hot thermal warning, got ${hot.thermalScore}`);
  assert.ok(hot.warnings.length >= 2);
  assert.ok(balanced.thermalScore >= 85);
  assert.ok(hot.bomUnitCost > balanced.bomUnitCost * 0.8);
});

test('4 media outlets return deterministic reviews and patchable complaints improve score', () => {
  const visual = createDefaultDeviceVisual();
  const hotSpecs = { ...createDefaultInternalSpecs(), npuTier: 5 as const, coolingTier: 1 as const, batteryTier: 2 as const };
  const device = createHardwareDevice({
    name: 'Apex Phone X',
    category: 'smartphone',
    visual,
    internals: hotSpecs,
    retailPrice: 1200,
    monthlyBatchTarget: 1000,
    date: DATE,
  });

  assert.equal(device.outletReviews.length, 4);
  const patchable = device.complaints.find((c) => c.patchable);
  assert.ok(patchable, 'Expected at least one patchable complaint on hot hardware');

  const beforeScore = device.reviewScore;
  const res = applyDevicePatch(device, patchable.id);
  assert.equal(res.applied, true);
  assert.ok(res.cost > 0);
  assert.ok(res.updated.reviewScore > beforeScore);
  assert.equal(res.updated.complaints.find((c) => c.id === patchable.id)?.patched, true);

  const reEval = evaluateHardwareReviews({
    id: device.id,
    name: device.name,
    category: 'smartphone',
    visual,
    internals: hotSpecs,
    retailPrice: 1200,
  });
  assert.equal(reEval.outletReviews.length, 4);
});

test('6-region retail upgrades boost demand and overproduction triggers escalating holding fees', () => {
  const regions = createDefaultRetailRegions();
  assert.equal(regions.length, 6);

  const naUp = upgradeRetailRegion(regions[0]);
  assert.equal(naUp.ok, true);
  assert.equal(naUp.updated.storeLevel, 1);
  assert.ok(naUp.updated.conversionBoostPct > 0);

  const dev = createHardwareDevice({
    name: 'Apex Hub',
    category: 'home_hub',
    visual: createDefaultDeviceVisual(),
    internals: createDefaultInternalSpecs(),
    retailPrice: 249,
    monthlyBatchTarget: 18000,
    date: DATE,
  });

  const sim = processMonthlyRetailAndLogistics([dev], [naUp.updated, ...regions.slice(1)], 40, 'expansion');
  assert.ok(sim.totalHardwareRevenue > 0);
  assert.ok(sim.totalRetailLeases > 0);
  assert.ok(sim.totalHoldingFees > 0, 'Overproduction must trigger warehouse holding fees');
  assert.ok(sim.totalManufacturingCost > 0);
});

test('stock exchange handles IPO, collateralized short selling, profit/loss on cover, crashes, and lawsuits', () => {
  const ex = createDefaultStockExchange('Apex AI');
  const blocked = launchCompanyIpo(ex, 400_000, 20, DATE);
  assert.equal(blocked.ok, false);

  const ipo = launchCompanyIpo(ex, 20_000_000, 25, DATE);
  assert.equal(ipo.ok, true);
  assert.equal(ipo.updated.isPublic, true);
  assert.ok(ipo.proceeds > 3_500_000);

  const rivals = createDefaultRivalHoldings(INITIAL_COMPETITORS);
  const firstRival = Object.values(rivals)[0];

  const opened = openStockPosition({
    exchange: ipo.updated,
    rivalHoldings: rivals,
    cash: 1_000_000,
    targetType: 'rival',
    targetId: firstRival.rivalId,
    targetName: INITIAL_COMPETITORS[0].name,
    symbol: firstRival.ticker,
    side: 'short',
    shares: 100,
    date: DATE,
  });
  assert.equal(opened.ok, true);
  assert.equal(opened.updatedExchange.positions.length, 1);

  // Drop rival price and confirm positive short P&L
  const droppedRivals = {
    ...rivals,
    [firstRival.rivalId]: { ...firstRival, sharePrice: firstRival.sharePrice * 0.7 },
  };
  const closed = closeStockPosition(opened.updatedExchange, droppedRivals, opened.updatedExchange.positions[0].id);
  assert.equal(closed.ok, true);
  assert.ok(closed.realizedPnl > 0);

  // Force earnings miss lawsuit
  const missState = {
    ...ipo.updated,
    monthsInQuarter: 2,
    quarterlyGuidanceRev: 500_000,
    quarterlyActualRev: 100_000,
  };
  const tick = processMonthlyExchangeTick({
    exchange: missState,
    rivalHoldings: rivals,
    monthlyRevenue: 50_000,
    netProfit: -20_000,
    valuation: 20_000_000,
    date: DATE,
    seedRoll: 0.4,
  });
  assert.ok(tick.updatedExchange.lawsuits.length >= 1);
  assert.ok(tick.dividendOutflow >= 0);
});

test('staged M&A crosses minority, 51% control, 100% buyout choice, and raises antitrust scrutiny', () => {
  const holdings = createDefaultRivalHoldings(INITIAL_COMPETITORS);
  const top = INITIAL_COMPETITORS[0];
  let h = holdings[top.id];

  const s1 = buyRivalEquity(h, 25);
  assert.equal(s1.ok, true);
  assert.equal(s1.updated.tier, 'minority');
  h = s1.updated;

  const s2 = buyRivalEquity(h, 26);
  assert.equal(s2.updated.tier, 'controlling');
  assert.ok(s2.cost > 0);
  h = s2.updated;

  const s3 = buyRivalEquity(h, 49);
  assert.equal(s3.updated.tier, 'acquired');
  assert.equal(s3.updated.awaitingBuyoutChoice, true);

  const anti = computeAntitrustState(
    createDefaultAntitrustState(),
    INITIAL_COMPETITORS,
    { ...holdings, [top.id]: s3.updated },
    4,
    3
  );
  assert.ok(anti.combinedMarketSharePct > 25);
  assert.ok(anti.scrutinyScore > 0);
});

test('save/load normalizeGameState preserves custom hardware device visuals and exchange state', () => {
  const base = createInitialState('sandbox', { sandboxConfig: { startingCash: 2_000_000 } });
  const dev = createHardwareDevice({
    name: 'Titan Robot S1',
    category: 'ai_robot',
    visual: { ...createDefaultDeviceVisual(), colorHex: '#8b4e3c', colorName: 'Terracotta Copper', bezelMm: 1.4 },
    internals: createDefaultInternalSpecs(),
    retailPrice: 4199,
    monthlyBatchTarget: 450,
    date: DATE,
  });
  const saved = {
    ...base,
    hardwareDevices: [dev],
    stockExchange: { ...createDefaultStockExchange(base.companyName), isPublic: true, sharePrice: 42.5 },
  };
  const restored = normalizeGameState(JSON.parse(JSON.stringify(saved)));
  assert.ok(restored);
  assert.equal(restored.hardwareDevices?.length, 1);
  assert.equal(restored.hardwareDevices?.[0].visual.colorHex, '#8b4e3c');
  assert.equal(restored.hardwareDevices?.[0].visual.bezelMm, 1.4);
  assert.equal(restored.stockExchange?.isPublic, true);
  assert.equal(restored.stockExchange?.sharePrice, 42.5);
});
