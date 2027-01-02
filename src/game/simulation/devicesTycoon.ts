import type {
  AnalystRating,
  AntitrustState,
  CompetitorCompany,
  DeviceComplaintTicket,
  DeviceInternalSpecs,
  DeviceMaterial,
  DeviceOsAccent,
  DeviceVisualConfig,
  ExchangeStockHistoryPoint,
  GameDate,
  GameState,
  HardwareCategory,
  HardwareDevice,
  MarketRegime,
  MediaOutletReview,
  RetailRegionId,
  RetailRegionState,
  ReviewDeltaItem,
  RivalAcquisitionTier,
  RivalEquityHolding,
  ShareholderLawsuit,
  StockExchangeState,
  StockPosition,
  TrainedModel,
} from './types';

// ============================================================================
// CATALOGS & PRESETS
// ============================================================================

export const HARDWARE_CATEGORIES: Record<
  HardwareCategory,
  {
    id: HardwareCategory;
    label: string;
    shortLabel: string;
    tagline: string;
    baseBom: number;
    fairRetailMultiplier: number;
    baseDemandUnits: number;
    weightThermal: number;
    defaultPrice: number;
  }
> = {
  smartphone: {
    id: 'smartphone',
    label: 'AI Smartphone',
    shortLabel: 'Smartphone',
    tagline: 'Pocket neural flagship with on-device LLM inference',
    baseBom: 220,
    fairRetailMultiplier: 2.35,
    baseDemandUnits: 1650,
    weightThermal: 1.15,
    defaultPrice: 899,
  },
  home_hub: {
    id: 'home_hub',
    label: 'Home AI Hub & Speaker',
    shortLabel: 'AI Hub',
    tagline: 'Ambient voice-first home intelligence node',
    baseBom: 75,
    fairRetailMultiplier: 2.15,
    baseDemandUnits: 2100,
    weightThermal: 0.75,
    defaultPrice: 249,
  },
  edge_pc: {
    id: 'edge_pc',
    label: 'Edge Compute Box & AI PC',
    shortLabel: 'Edge PC',
    tagline: 'Local workstation running quantized frontier models',
    baseBom: 580,
    fairRetailMultiplier: 2.1,
    baseDemandUnits: 620,
    weightThermal: 1.35,
    defaultPrice: 1899,
  },
  ai_robot: {
    id: 'ai_robot',
    label: 'Humanoid / Desk AI Robot',
    shortLabel: 'AI Robot',
    tagline: 'Embodied domestic and studio robotic companion',
    baseBom: 1250,
    fairRetailMultiplier: 2.25,
    baseDemandUnits: 290,
    weightThermal: 1.25,
    defaultPrice: 3999,
  },
};

export const HARDWARE_FINISH_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Space Black', hex: '#1e2430' },
  { name: 'Titanium Natural', hex: '#737982' },
  { name: 'Starlight Silver', hex: '#9aa4b2' },
  { name: 'Slate Blue', hex: '#2e4a6e' },
  { name: 'Terracotta Copper', hex: '#8b4e3c' },
  { name: 'Forest Sage', hex: '#3a574c' },
  { name: 'Pearl Ceramic', hex: '#c8d0dc' },
];

export const HARDWARE_MATERIALS: { id: DeviceMaterial; label: string; costDelta: number; designBonus: number }[] = [
  { id: 'anodized_aluminum', label: 'Aluminum', costDelta: 22, designBonus: 6 },
  { id: 'matte_glass', label: 'Matte Glass', costDelta: 34, designBonus: 10 },
  { id: 'titanium', label: 'Titanium', costDelta: 78, designBonus: 18 },
  { id: 'ceramic', label: 'Ceramic', costDelta: 65, designBonus: 16 },
  { id: 'carbon', label: 'Carbon Fiber', costDelta: 52, designBonus: 14 },
];

export const INTERNAL_PART_META: Record<
  keyof DeviceInternalSpecs,
  { label: string; short: string; tierCosts: number[]; tierLabels: string[] }
> = {
  npuTier: {
    label: 'Neural Engine (NPU)',
    short: 'NPU',
    tierCosts: [45, 95, 165, 255, 380],
    tierLabels: ['15 TOPS', '38 TOPS', '75 TOPS', '140 TOPS', '260 TOPS'],
  },
  ramTier: {
    label: 'Unified Memory (RAM)',
    short: 'RAM',
    tierCosts: [20, 48, 86, 138, 215],
    tierLabels: ['8 GB', '16 GB', '24 GB', '48 GB', '96 GB'],
  },
  batteryTier: {
    label: 'Battery & Power',
    short: 'Power',
    tierCosts: [22, 42, 72, 112, 165],
    tierLabels: ['Base', 'Extended', 'Si-Carbon', 'Solid-State', 'Ultra Cell'],
  },
  coolingTier: {
    label: 'Thermal Cooling',
    short: 'Cooling',
    tierCosts: [12, 28, 54, 92, 148],
    tierLabels: ['Passive', 'Graphite', 'Vapor Ch.', 'Active Fan', 'Micro-Liquid'],
  },
  displayTier: {
    label: 'Display & Optics',
    short: 'Display',
    tierCosts: [25, 58, 98, 152, 225],
    tierLabels: ['HD LED', 'FHD OLED', 'LTPO 120Hz', 'Micro-OLED', 'Tandem Pro'],
  },
  storageTier: {
    label: 'NVMe Storage',
    short: 'Storage',
    tierCosts: [16, 32, 58, 95, 145],
    tierLabels: ['128 GB', '256 GB', '512 GB', '1 TB', '2 TB'],
  },
};

export const OS_ACCENT_OPTIONS: { id: DeviceOsAccent; label: string; hex: string }[] = [
  { id: 'tech_blue', label: 'Tech Blue', hex: '#2b90ff' },
  { id: 'cyan', label: 'Cyan', hex: '#22d3ee' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e' },
];

export const RETAIL_REGION_IDS: RetailRegionId[] = [
  'north_america',
  'europe',
  'east_asia',
  'south_asia',
  'latin_america',
  'mena',
];

const MARKET_REGIME_LABELS: Record<MarketRegime, { label: string; demandMult: number; stockDrift: number }> = {
  expansion: { label: 'Expansion', demandMult: 1.08, stockDrift: 0.025 },
  bubble: { label: 'Overheated Bubble', demandMult: 1.24, stockDrift: 0.065 },
  correction: { label: 'Market Correction', demandMult: 0.9, stockDrift: -0.05 },
  crash: { label: 'Market Crash', demandMult: 0.72, stockDrift: -0.14 },
  recession: { label: 'Global Recession', demandMult: 0.68, stockDrift: -0.04 },
};

export function getMarketRegimeMeta(regime: MarketRegime) {
  return MARKET_REGIME_LABELS[regime] || MARKET_REGIME_LABELS.expansion;
}

export function createDefaultDeviceVisual(): DeviceVisualConfig {
  return {
    bodyStyle: 'rounded',
    material: 'titanium',
    colorHex: '#2e4a6e',
    colorName: 'Slate Blue',
    bezelMm: 1.8,
    cameraLayout: 'triple_island',
    speakerStyle: 'acoustic_mesh',
    ledAccent: true,
    osTheme: {
      accent: 'tech_blue',
      surface: 'dark',
      iconStyle: 'squircle',
      bootStyle: 'gradient',
      controlLayout: 'compact',
    },
    boxStyle: 'matte_black',
  };
}

export function createDefaultInternalSpecs(): DeviceInternalSpecs {
  return {
    npuTier: 3,
    ramTier: 3,
    batteryTier: 3,
    coolingTier: 3,
    displayTier: 3,
    storageTier: 2,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function formatMonthTag(date: GameDate): string {
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${m[Math.max(0, Math.min(11, date.month - 1))]} '${String(date.year).slice(-2)}`;
}

// ============================================================================
// 1. HARDWARE ENGINEERING, BOM COSTING, THERMALS & MULTI-OUTLET REVIEWS
// ============================================================================

export function calculateHardwareStats(
  category: HardwareCategory,
  visual: DeviceVisualConfig,
  internals: DeviceInternalSpecs,
  model?: TrainedModel
): {
  bomUnitCost: number;
  fairRetailPrice: number;
  thermalScore: number;
  batteryScore: number;
  performanceScore: number;
  designScore: number;
  osPolishScore: number;
  warnings: string[];
} {
  const cat = HARDWARE_CATEGORIES[category];
  const mat = HARDWARE_MATERIALS.find((m) => m.id === visual.material) || HARDWARE_MATERIALS[0];
  const partCost =
    INTERNAL_PART_META.npuTier.tierCosts[internals.npuTier - 1] +
    INTERNAL_PART_META.ramTier.tierCosts[internals.ramTier - 1] +
    INTERNAL_PART_META.batteryTier.tierCosts[internals.batteryTier - 1] +
    INTERNAL_PART_META.coolingTier.tierCosts[internals.coolingTier - 1] +
    INTERNAL_PART_META.displayTier.tierCosts[internals.displayTier - 1] +
    INTERNAL_PART_META.storageTier.tierCosts[internals.storageTier - 1];

  const bezelBonusCost = visual.bezelMm <= 1.6 ? 24 : visual.bezelMm <= 2.4 ? 10 : 0;
  const cameraCost =
    visual.cameraLayout === 'quad_matrix'
      ? 48
      : visual.cameraLayout === 'triple_island'
      ? 34
      : visual.cameraLayout === 'visor_bar'
      ? 28
      : visual.cameraLayout === 'dual_vertical'
      ? 18
      : 8;
  const boxCost = visual.boxStyle === 'titanium_edition' ? 18 : visual.boxStyle === 'cyber_blue' ? 12 : 6;
  const bomUnitCost = Math.round(cat.baseBom + partCost + mat.costDelta + bezelBonusCost + cameraCost + boxCost);

  const modelScore = model ? model.benchmarks.overallScore : 42;
  const performanceScore = clamp(
    Math.round(
      internals.npuTier * 11 +
        internals.ramTier * 7 +
        internals.storageTier * 3.5 +
        internals.displayTier * 3 +
        modelScore * 0.25
    ),
    20,
    99
  );

  const heatLoad = (internals.npuTier * 18 + internals.ramTier * 6 + internals.displayTier * 3) * cat.weightThermal;
  const coolCap = internals.coolingTier * 27 + (visual.speakerStyle === 'finned_vent' ? 10 : 0);
  const thermalScore = clamp(Math.round(100 - Math.max(0, heatLoad - coolCap) * 1.15), 18, 100);

  const powerDraw = internals.npuTier * 14 + internals.displayTier * 7 + (visual.ledAccent ? 4 : 0);
  const batteryCap = internals.batteryTier * 25;
  const batteryScore = clamp(Math.round(100 - Math.max(0, powerDraw - batteryCap) * 1.1), 22, 100);

  const bezelScore = visual.bezelMm <= 1.8 ? 20 : visual.bezelMm <= 2.8 ? 14 : visual.bezelMm <= 4.0 ? 8 : 3;
  const camDesign =
    visual.cameraLayout === 'triple_island' || visual.cameraLayout === 'visor_bar'
      ? 14
      : visual.cameraLayout === 'quad_matrix'
      ? 15
      : visual.cameraLayout === 'dual_vertical'
      ? 10
      : 6;
  const designScore = clamp(
    Math.round(44 + mat.designBonus + bezelScore + camDesign + (visual.ledAccent ? 5 : 0) + (visual.bodyStyle === 'sculpted' ? 4 : 0)),
    30,
    99
  );

  const osPolishScore = clamp(
    Math.round(
      52 +
        modelScore * 0.28 +
        (visual.osTheme.bootStyle === 'gradient' ? 8 : 5) +
        (visual.osTheme.iconStyle === 'squircle' ? 6 : 4) +
        (visual.osTheme.controlLayout === 'sidebar' ? 5 : 4)
    ),
    35,
    99
  );

  const fairRetailPrice = Math.round(bomUnitCost * cat.fairRetailMultiplier);
  const warnings: string[] = [];
  if (thermalScore < 65) warnings.push(`Cooling undersized for NPU tier (Thermal ${thermalScore}/100).`);
  if (batteryScore < 68) warnings.push(`Battery capacity stretched by NPU/display draw (Power ${batteryScore}/100).`);
  if (internals.ramTier + 1 < internals.npuTier) warnings.push('RAM may bottleneck the selected NPU on local LLM context.');

  return {
    bomUnitCost,
    fairRetailPrice,
    thermalScore,
    batteryScore,
    performanceScore,
    designScore,
    osPolishScore,
    warnings,
  };
}

export function evaluateHardwareReviews(params: {
  id: string;
  name: string;
  category: HardwareCategory;
  visual: DeviceVisualConfig;
  internals: DeviceInternalSpecs;
  retailPrice: number;
  model?: TrainedModel;
  initialBatch?: number;
  stockouts?: number;
  patchBonus?: number;
}): {
  pillarScores: HardwareDevice['pillarScores'];
  reviewScore: number;
  outletReviews: MediaOutletReview[];
  complaints: DeviceComplaintTicket[];
} {
  const stats = calculateHardwareStats(params.category, params.visual, params.internals, params.model);
  const priceRatio = Math.max(0.35, params.retailPrice / Math.max(1, stats.fairRetailPrice));
  const patchLift = clamp(params.patchBonus ?? 0, 0, 2.2);

  const specsPillar = clamp(
    +(stats.performanceScore / 10 - (stats.thermalScore < 60 ? 1.1 : 0) - (stats.batteryScore < 65 ? 0.8 : 0) + patchLift * 0.25).toFixed(1),
    1.5,
    10
  );
  const designPillar = clamp(+(stats.designScore / 10).toFixed(1), 2.0, 10);
  const osPillar = clamp(+(stats.osPolishScore / 10 + patchLift * 0.55).toFixed(1), 2.0, 10);
  const valuePillar = clamp(
    +(
      priceRatio <= 0.82
        ? 9.4
        : priceRatio <= 1.05
        ? 8.2
        : priceRatio <= 1.25
        ? 6.6
        : priceRatio <= 1.5
        ? 4.6
        : 2.8
    ).toFixed(1),
    1.5,
    10
  );
  const supplyPenalty = (params.stockouts || 0) > 0 ? Math.min(2.8, (params.stockouts || 0) / 350) : 0;
  const supplyPillar = clamp(+(8.8 - supplyPenalty + ((params.initialBatch || 0) >= 400 ? 0.4 : 0)).toFixed(1), 2.0, 10);

  const deltas: ReviewDeltaItem[] = [];
  if (stats.performanceScore >= 78) {
    deltas.push({ pillar: 'specs', label: 'Strong on-device NPU & memory bandwidth', delta: +0.9 });
  }
  if (stats.thermalScore < 65) {
    deltas.push({
      pillar: 'specs',
      label: `Thermal headroom tight (${stats.thermalScore}/100)`,
      delta: -1.1,
      hint: 'Upgrade Thermal Cooling or ship a power-tuning firmware patch.',
    });
  }
  if (stats.batteryScore < 68) {
    deltas.push({
      pillar: 'specs',
      label: `Battery endurance below segment target (${stats.batteryScore}/100)`,
      delta: -0.8,
      hint: 'Raise Battery tier in v2 or patch OS background limits.',
    });
  }
  if (stats.designScore >= 82) {
    deltas.push({
      pillar: 'design',
      label: `Premium ${params.visual.material.replace('_', ' ')} finish & slim bezels`,
      delta: +0.8,
    });
  } else if (params.visual.bezelMm > 3.5) {
    deltas.push({
      pillar: 'design',
      label: 'Thick bezels look dated vs. rivals',
      delta: -0.7,
      hint: 'Slim bezels under 2.2mm in the v2 Device Studio.',
    });
  }
  if (priceRatio <= 0.9) {
    deltas.push({ pillar: 'value', label: 'Aggressive price-to-spec value', delta: +1.1 });
  } else if (priceRatio > 1.25) {
    deltas.push({
      pillar: 'value',
      label: `Overpriced vs. fair market target ($${stats.fairRetailPrice})`,
      delta: -1.3,
      hint: 'Lower retail price closer to fair value or upgrade internals in v2.',
    });
  }
  if ((params.stockouts || 0) > 0) {
    deltas.push({
      pillar: 'supply',
      label: `${params.stockouts} units lost to launch stockouts`,
      delta: -0.9,
      hint: 'Increase monthly batch target in Global Retail.',
    });
  }

  const outletSpecs: {
    id: string;
    name: string;
    monogram: string;
    focus: string;
    w: [number, number, number, number, number];
  }[] = [
    { id: 'silicon_lab', name: 'Silicon Lab', monogram: 'SL', focus: 'NPU & Thermals', w: [0.46, 0.14, 0.16, 0.14, 0.1] },
    { id: 'design_weekly', name: 'Design Weekly', monogram: 'DW', focus: 'Industrial Craft', w: [0.16, 0.44, 0.2, 0.1, 0.1] },
    { id: 'value_watch', name: 'Value Watch', monogram: 'VW', focus: 'Price-to-Value', w: [0.22, 0.12, 0.12, 0.4, 0.14] },
    { id: 'ai_frontier', name: 'AI Frontier Press', monogram: 'AF', focus: 'OS & AI Polish', w: [0.26, 0.14, 0.36, 0.12, 0.12] },
  ];

  const outletReviews: MediaOutletReview[] = outletSpecs.map((o) => {
    const raw =
      specsPillar * o.w[0] +
      designPillar * o.w[1] +
      osPillar * o.w[2] +
      valuePillar * o.w[3] +
      supplyPillar * o.w[4];
    const score = clamp(+raw.toFixed(1), 1.0, 10.0);
    const verdict =
      score >= 8.5
        ? `Standout ${HARDWARE_CATEGORIES[params.category].shortLabel} setting the pace on ${o.focus.toLowerCase()}.`
        : score >= 7.0
        ? `Strong launch with minor polish opportunities around ${o.focus.toLowerCase()}.`
        : score >= 5.5
        ? `Mixed reception—clear hardware potential held back by balance trade-offs.`
        : `Disappointing debut. Needs urgent firmware patching or a disciplined v2 redesign.`;
    return {
      outletId: o.id,
      outletName: o.name,
      monogram: o.monogram,
      focusLabel: o.focus,
      score,
      verdict,
      deltas: deltas.slice(0, 4),
    };
  });

  const reviewScore = clamp(
    +(outletReviews.reduce((s, r) => s + r.score, 0) / outletReviews.length).toFixed(1),
    1.0,
    10.0
  );

  // Actionable user complaints tied strictly to measurable flaws
  const complaints: DeviceComplaintTicket[] = [];
  if (stats.thermalScore < 68) {
    complaints.push({
      id: `cmp_therm_${params.id}`,
      category: 'thermal',
      severity: stats.thermalScore < 50 ? 'critical' : 'major',
      title: 'Thermal throttling under local AI inference',
      detail: `Sustained NPU sessions warm the chassis quickly (Thermal ${stats.thermalScore}/100).`,
      ratingDrag: 0.6,
      patchable: true,
      patchCost: Math.round(stats.bomUnitCost * 18),
      patched: false,
    });
  }
  if (stats.batteryScore < 72) {
    complaints.push({
      id: `cmp_batt_${params.id}`,
      category: 'battery',
      severity: stats.batteryScore < 55 ? 'major' : 'minor',
      title: 'Elevated standby battery drain',
      detail: `Background AI wake-word polling trims uptime (Battery ${stats.batteryScore}/100).`,
      ratingDrag: 0.4,
      patchable: true,
      patchCost: Math.round(stats.bomUnitCost * 14),
      patched: false,
    });
  }
  if (osPillar < 7.6) {
    complaints.push({
      id: `cmp_os_${params.id}`,
      category: 'os_ux',
      severity: 'minor',
      title: 'OS animations stutter during model switching',
      detail: 'Users report occasional frame drops when toggling assistant views.',
      ratingDrag: 0.35,
      patchable: true,
      patchCost: Math.round(stats.bomUnitCost * 12),
      patched: false,
    });
  }
  if (priceRatio > 1.25) {
    complaints.push({
      id: `cmp_price_${params.id}`,
      category: 'pricing',
      severity: priceRatio > 1.45 ? 'critical' : 'major',
      title: 'Retail price exceeds comparable specs',
      detail: `Buyers expect closer to $${stats.fairRetailPrice} for these internals.`,
      ratingDrag: 0.5,
      patchable: false,
      patchCost: 0,
      patched: false,
    });
  }
  if (params.visual.bezelMm > 3.5) {
    complaints.push({
      id: `cmp_design_${params.id}`,
      category: 'design',
      severity: 'minor',
      title: 'Noticeable display bezels',
      detail: 'Reviewers want a cleaner edge-to-edge screen in the v2 revision.',
      ratingDrag: 0.25,
      patchable: false,
      patchCost: 0,
      patched: false,
    });
  }

  return {
    pillarScores: {
      specs: specsPillar,
      design: designPillar,
      os: osPillar,
      value: valuePillar,
      supply: supplyPillar,
    },
    reviewScore,
    outletReviews,
    complaints,
  };
}

export function createHardwareDevice(params: {
  name: string;
  category: HardwareCategory;
  visual: DeviceVisualConfig;
  internals: DeviceInternalSpecs;
  retailPrice: number;
  monthlyBatchTarget: number;
  model?: TrainedModel;
  date: GameDate;
  version?: number;
  parentDeviceId?: string;
}): HardwareDevice {
  const id = `dev_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  const stats = calculateHardwareStats(params.category, params.visual, params.internals, params.model);
  const batch = Math.max(50, Math.round(params.monthlyBatchTarget));
  const evalRes = evaluateHardwareReviews({
    id,
    name: params.name.trim() || HARDWARE_CATEGORIES[params.category].label,
    category: params.category,
    visual: params.visual,
    internals: params.internals,
    retailPrice: params.retailPrice,
    model: params.model,
    initialBatch: batch,
  });

  const perRegion = Math.floor(batch / RETAIL_REGION_IDS.length);
  const regionalInventory: Record<RetailRegionId, number> = {
    north_america: perRegion + (batch - perRegion * RETAIL_REGION_IDS.length),
    europe: perRegion,
    east_asia: perRegion,
    south_asia: perRegion,
    latin_america: perRegion,
    mena: perRegion,
  };

  return {
    id,
    name: params.name.trim() || HARDWARE_CATEGORIES[params.category].label,
    version: params.version ?? 1,
    parentDeviceId: params.parentDeviceId,
    category: params.category,
    modelId: params.model?.id || '',
    modelName: params.model?.name || 'Base On-Device AI',
    visual: params.visual,
    internals: params.internals,
    bomUnitCost: stats.bomUnitCost,
    retailPrice: Math.max(49, Math.round(params.retailPrice)),
    thermalScore: stats.thermalScore,
    batteryScore: stats.batteryScore,
    performanceScore: stats.performanceScore,
    designScore: stats.designScore,
    releaseDate: params.date,
    monthlyBatchTarget: batch,
    inventoryUnits: batch,
    regionalInventory,
    unitsSoldLastMonth: 0,
    unitsSoldTotal: 0,
    stockoutsLastMonth: 0,
    excessUnitsLastMonth: 0,
    holdingFeeLastMonth: 0,
    revenueLastMonth: 0,
    monthsOnMarket: 0,
    hypeScore: Math.min(100, Math.round(62 + evalRes.reviewScore * 3.8)),
    reviewScore: evalRes.reviewScore,
    pillarScores: evalRes.pillarScores,
    outletReviews: evalRes.outletReviews,
    complaints: evalRes.complaints,
    patchCount: 0,
    activeStatus: 'selling',
  };
}

export function applyDevicePatch(
  device: HardwareDevice,
  complaintId: string
): { updated: HardwareDevice; cost: number; applied: boolean } {
  const target = device.complaints.find((c) => c.id === complaintId);
  if (!target || !target.patchable || target.patched) {
    return { updated: device, cost: 0, applied: false };
  }

  const nextComplaints = device.complaints.map((c) =>
    c.id === complaintId ? { ...c, patched: true } : c
  );
  const scoreLift = +clamp(target.ratingDrag * 1.15, 0.25, 0.85).toFixed(1);
  const nextScore = clamp(+(device.reviewScore + scoreLift).toFixed(1), 1.0, 10.0);
  const nextOutlets = device.outletReviews.map((o) => ({
    ...o,
    score: clamp(+(o.score + scoreLift).toFixed(1), 1.0, 10.0),
  }));

  return {
    cost: target.patchCost,
    applied: true,
    updated: {
      ...device,
      complaints: nextComplaints,
      outletReviews: nextOutlets,
      reviewScore: nextScore,
      pillarScores: {
        ...device.pillarScores,
        os: clamp(+(device.pillarScores.os + 0.5).toFixed(1), 1, 10),
      },
      hypeScore: clamp(device.hypeScore + 10, 0, 100),
      patchCount: device.patchCount + 1,
    },
  };
}

// ============================================================================
// 2. GLOBAL RETAIL STORES & BATCH LOGISTICS (6 REGIONS)
// ============================================================================

export function createDefaultRetailRegions(): RetailRegionState[] {
  return [
    {
      id: 'north_america',
      name: 'North America',
      shortCode: 'NA',
      storeLevel: 0,
      demandIndex: 1.25,
      purchasingPower: 1.35,
      baseLeaseMonthly: 18500,
      upgradeCostNext: 65000,
      conversionBoostPct: 0,
      warehouseCap: 1600,
      lastMonthRevenue: 0,
      lastMonthUnits: 0,
      lastMonthFootTraffic: 0,
    },
    {
      id: 'europe',
      name: 'Europe',
      shortCode: 'EU',
      storeLevel: 0,
      demandIndex: 1.1,
      purchasingPower: 1.2,
      baseLeaseMonthly: 16000,
      upgradeCostNext: 58000,
      conversionBoostPct: 0,
      warehouseCap: 1400,
      lastMonthRevenue: 0,
      lastMonthUnits: 0,
      lastMonthFootTraffic: 0,
    },
    {
      id: 'east_asia',
      name: 'East Asia',
      shortCode: 'EA',
      storeLevel: 0,
      demandIndex: 1.35,
      purchasingPower: 1.12,
      baseLeaseMonthly: 17000,
      upgradeCostNext: 62000,
      conversionBoostPct: 0,
      warehouseCap: 1800,
      lastMonthRevenue: 0,
      lastMonthUnits: 0,
      lastMonthFootTraffic: 0,
    },
    {
      id: 'south_asia',
      name: 'South Asia',
      shortCode: 'SA',
      storeLevel: 0,
      demandIndex: 1.18,
      purchasingPower: 0.78,
      baseLeaseMonthly: 8500,
      upgradeCostNext: 34000,
      conversionBoostPct: 0,
      warehouseCap: 1400,
      lastMonthRevenue: 0,
      lastMonthUnits: 0,
      lastMonthFootTraffic: 0,
    },
    {
      id: 'latin_america',
      name: 'Latin America',
      shortCode: 'LA',
      storeLevel: 0,
      demandIndex: 0.92,
      purchasingPower: 0.85,
      baseLeaseMonthly: 9200,
      upgradeCostNext: 38000,
      conversionBoostPct: 0,
      warehouseCap: 1100,
      lastMonthRevenue: 0,
      lastMonthUnits: 0,
      lastMonthFootTraffic: 0,
    },
    {
      id: 'mena',
      name: 'MENA',
      shortCode: 'MN',
      storeLevel: 0,
      demandIndex: 0.88,
      purchasingPower: 1.18,
      baseLeaseMonthly: 12500,
      upgradeCostNext: 48000,
      conversionBoostPct: 0,
      warehouseCap: 1000,
      lastMonthRevenue: 0,
      lastMonthUnits: 0,
      lastMonthFootTraffic: 0,
    },
  ];
}

export function getRegionMonthlyLease(region: RetailRegionState): number {
  if (region.storeLevel <= 0) return 0;
  return Math.round(region.baseLeaseMonthly * Math.pow(1.65, region.storeLevel - 1));
}

export function upgradeRetailRegion(region: RetailRegionState): { updated: RetailRegionState; cost: number; ok: boolean } {
  if (region.storeLevel >= 3) return { updated: region, cost: 0, ok: false };
  const nextLevel = (region.storeLevel + 1) as 0 | 1 | 2 | 3;
  const cost = region.upgradeCostNext;
  return {
    ok: true,
    cost,
    updated: {
      ...region,
      storeLevel: nextLevel,
      conversionBoostPct: nextLevel === 1 ? 24 : nextLevel === 2 ? 52 : 85,
      warehouseCap: Math.round(region.warehouseCap * 1.45),
      upgradeCostNext: Math.round(cost * 2.1),
    },
  };
}

export function estimateDeviceMonthlyDemand(
  device: HardwareDevice,
  regions: RetailRegionState[],
  brandAwareness: number,
  marketRegime: MarketRegime
): number {
  const cat = HARDWARE_CATEGORIES[device.category];
  const regimeMult = getMarketRegimeMeta(marketRegime).demandMult;
  const brandFactor = 0.45 + (clamp(brandAwareness, 0, 100) / 100) * 1.1;
  const reviewFactor = Math.max(0.25, device.reviewScore / 7.2);
  const saturationDecay = Math.max(0.32, 1 - device.monthsOnMarket * 0.045);
  const hypeFactor = 0.6 + (device.hypeScore / 100) * 0.7;

  let total = 0;
  for (const r of regions) {
    const storeBoost = 1 + r.conversionBoostPct / 100;
    const regionBase = (cat.baseDemandUnits / regions.length) * r.demandIndex * storeBoost;
    total += regionBase * brandFactor * reviewFactor * saturationDecay * hypeFactor * regimeMult;
  }
  return Math.max(40, Math.round(total));
}

export function processMonthlyRetailAndLogistics(
  devices: HardwareDevice[],
  regions: RetailRegionState[],
  brandAwareness: number,
  marketRegime: MarketRegime
): {
  devices: HardwareDevice[];
  regions: RetailRegionState[];
  totalHardwareRevenue: number;
  totalManufacturingCost: number;
  totalRetailLeases: number;
  totalHoldingFees: number;
  totalStockouts: number;
} {
  const totalRetailLeases = regions.reduce((sum, r) => sum + getRegionMonthlyLease(r), 0);
  const totalWarehouseCap = regions.reduce((sum, r) => sum + r.warehouseCap, 0);
  const nextRegions = regions.map((r) => ({ ...r, lastMonthRevenue: 0, lastMonthUnits: 0, lastMonthFootTraffic: 0 }));

  let totalHardwareRevenue = 0;
  let totalManufacturingCost = 0;
  let totalHoldingFees = 0;
  let totalStockouts = 0;

  const nextDevices = devices.map((dev) => {
    if (dev.activeStatus !== 'selling') return dev;
    const batch = Math.max(0, Math.round(dev.monthlyBatchTarget));
    const mfgCost = batch * dev.bomUnitCost;
    totalManufacturingCost += mfgCost;

    const forecast = estimateDeviceMonthlyDemand(dev, nextRegions, brandAwareness, marketRegime);
    const available = Math.max(0, dev.inventoryUnits) + batch;
    const sold = Math.min(available, forecast);
    const stockouts = Math.max(0, forecast - available);
    const endingStock = Math.max(0, available - sold);

    // Escalating holding fee for excess inventory beyond safe warehouse threshold
    const excessCap = Math.max(300, Math.round(totalWarehouseCap / Math.max(1, devices.length)));
    const excessUnits = Math.max(0, endingStock - excessCap);
    const overageRatio = excessUnits / Math.max(1, excessCap);
    const holdingFeePerUnit = Math.round(dev.bomUnitCost * (0.045 + Math.min(0.18, overageRatio * 0.08)));
    const holdingFee = excessUnits * holdingFeePerUnit;

    const revenue = sold * dev.retailPrice;
    totalHardwareRevenue += revenue;
    totalHoldingFees += holdingFee;
    totalStockouts += stockouts;

    // Distribute sales across 6 regions proportionally by demandIndex + store boost
    const weights = nextRegions.map((r) => r.demandIndex * (1 + r.conversionBoostPct / 100));
    const wSum = weights.reduce((a, b) => a + b, 0) || 1;
    const regionalInventory = { ...dev.regionalInventory };
    let remainingUnits = endingStock;
    nextRegions.forEach((r, idx) => {
      const share = weights[idx] / wSum;
      const rSold = Math.round(sold * share);
      r.lastMonthUnits += rSold;
      r.lastMonthRevenue += rSold * dev.retailPrice;
      r.lastMonthFootTraffic += Math.round(rSold * (2.4 + r.storeLevel * 0.8));
      const rStock = idx === nextRegions.length - 1 ? remainingUnits : Math.round(endingStock * share);
      remainingUnits = Math.max(0, remainingUnits - rStock);
      regionalInventory[r.id] = rStock;
    });

    const nextHype = clamp(dev.hypeScore - (3.5 + dev.monthsOnMarket * 0.25), 10, 100);
    const supplyScore = stockouts > 0 ? clamp(+(8.8 - Math.min(3.5, stockouts / 250)).toFixed(1), 2.0, 10) : 9.0;

    return {
      ...dev,
      inventoryUnits: endingStock,
      regionalInventory,
      unitsSoldLastMonth: sold,
      unitsSoldTotal: dev.unitsSoldTotal + sold,
      stockoutsLastMonth: stockouts,
      excessUnitsLastMonth: excessUnits,
      holdingFeeLastMonth: holdingFee,
      revenueLastMonth: revenue,
      monthsOnMarket: dev.monthsOnMarket + 1,
      hypeScore: +nextHype.toFixed(1),
      pillarScores: {
        ...dev.pillarScores,
        supply: supplyScore,
      },
    };
  });

  return {
    devices: nextDevices,
    regions: nextRegions,
    totalHardwareRevenue,
    totalManufacturingCost,
    totalRetailLeases,
    totalHoldingFees,
    totalStockouts,
  };
}

// ============================================================================
// 3. FULL STOCK EXCHANGE (IPO, CRASHES, SHORTS, ANALYSTS, LAWSUITS)
// ============================================================================

export function createDefaultStockExchange(companyName: string = 'Apex AI'): StockExchangeState {
  const ticker =
    companyName
      .replace(/[^A-Za-z]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'APEX';
  return {
    isPublic: false,
    ticker,
    sharePrice: 12.5,
    previousClose: 12.5,
    totalShares: 1_000_000,
    publicFloatPct: 0,
    founderOwnershipPct: 100,
    dividendRatePct: 0,
    shareholderSentiment: 68,
    analystRating: 'buy',
    analystTargetPrice: 16.0,
    quarterlyGuidanceRev: 150000,
    quarterlyActualRev: 0,
    monthsInQuarter: 0,
    consecutiveMisses: 0,
    marketRegime: 'expansion',
    regimeMonthsLeft: 8,
    macroIndex: 1000,
    priceHistory: [{ label: 'Init', price: 12.5 }],
    macroHistory: [{ label: 'Init', price: 1000 }],
    positions: [],
    lawsuits: [],
    cumulativeDividendsPaid: 0,
    cumulativeShortPnl: 0,
  };
}

export function launchCompanyIpo(
  exchange: StockExchangeState,
  valuation: number,
  floatPct: number,
  date: GameDate
): { updated: StockExchangeState; proceeds: number; ok: boolean; reason?: string } {
  if (exchange.isPublic) return { updated: exchange, proceeds: 0, ok: false, reason: 'Company is already publicly listed.' };
  if (valuation < 1_000_000) {
    return { updated: exchange, proceeds: 0, ok: false, reason: 'Reach at least $1.0M valuation before IPO.' };
  }
  const safeFloat = clamp(Math.round(floatPct), 10, 45);
  const ipoPrice = +(Math.max(5, valuation / exchange.totalShares)).toFixed(2);
  const proceeds = Math.round(valuation * (safeFloat / 100) * 0.94); // 6% underwriting fee

  return {
    ok: true,
    proceeds,
    updated: {
      ...exchange,
      isPublic: true,
      sharePrice: ipoPrice,
      previousClose: ipoPrice,
      publicFloatPct: safeFloat,
      founderOwnershipPct: Math.max(5, 100 - safeFloat),
      shareholderSentiment: 76,
      analystTargetPrice: +(ipoPrice * 1.18).toFixed(2),
      priceHistory: [
        ...exchange.priceHistory.slice(-23),
        { label: formatMonthTag(date), price: ipoPrice, eventTag: 'ipo' },
      ],
      lastIpoDate: date,
    },
  };
}

export function openStockPosition(params: {
  exchange: StockExchangeState;
  rivalHoldings: Record<string, RivalEquityHolding>;
  cash: number;
  infiniteCash?: boolean;
  targetType: 'player' | 'rival';
  targetId: string;
  targetName: string;
  symbol: string;
  side: 'long' | 'short';
  shares: number;
  date: GameDate;
}): {
  updatedExchange: StockExchangeState;
  cashDelta: number;
  ok: boolean;
  reason?: string;
} {
  const safeShares = Math.max(1, Math.floor(params.shares));
  const price =
    params.targetType === 'player'
      ? params.exchange.sharePrice
      : params.rivalHoldings[params.targetId]?.sharePrice ?? 0;

  if (price <= 0) return { updatedExchange: params.exchange, cashDelta: 0, ok: false, reason: 'Invalid ticker price.' };

  const notional = price * safeShares;
  const requiredCash = params.side === 'short' ? Math.round(notional * 0.5) : Math.round(notional); // 50% margin collateral on shorts
  if (!params.infiniteCash && params.cash < requiredCash) {
    return {
      updatedExchange: params.exchange,
      cashDelta: 0,
      ok: false,
      reason: `Need $${requiredCash.toLocaleString()} ${params.side === 'short' ? 'margin collateral' : 'cash'}.`,
    };
  }

  const pos: StockPosition = {
    id: `pos_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    symbol: params.symbol,
    name: params.targetName,
    targetType: params.targetType,
    targetId: params.targetId,
    side: params.side,
    shares: safeShares,
    entryPrice: price,
    collateralLocked: params.side === 'short' ? requiredCash : 0,
    accruedBorrowFees: 0,
    openedDate: params.date,
  };

  return {
    ok: true,
    cashDelta: -requiredCash,
    updatedExchange: {
      ...params.exchange,
      positions: [pos, ...params.exchange.positions],
    },
  };
}

export function closeStockPosition(
  exchange: StockExchangeState,
  rivalHoldings: Record<string, RivalEquityHolding>,
  positionId: string
): {
  updatedExchange: StockExchangeState;
  cashReturned: number;
  realizedPnl: number;
  ok: boolean;
} {
  const pos = exchange.positions.find((p) => p.id === positionId);
  if (!pos) return { updatedExchange: exchange, cashReturned: 0, realizedPnl: 0, ok: false };

  const currentPrice =
    pos.targetType === 'player'
      ? exchange.sharePrice
      : rivalHoldings[pos.targetId]?.sharePrice ?? pos.entryPrice;

  let cashReturned = 0;
  let realizedPnl = 0;
  if (pos.side === 'long') {
    cashReturned = Math.round(currentPrice * pos.shares);
    realizedPnl = Math.round((currentPrice - pos.entryPrice) * pos.shares);
  } else {
    realizedPnl = Math.round((pos.entryPrice - currentPrice) * pos.shares - pos.accruedBorrowFees);
    cashReturned = Math.max(0, Math.round(pos.collateralLocked + realizedPnl));
  }

  return {
    ok: true,
    cashReturned,
    realizedPnl,
    updatedExchange: {
      ...exchange,
      positions: exchange.positions.filter((p) => p.id !== positionId),
      cumulativeShortPnl: pos.side === 'short' ? exchange.cumulativeShortPnl + realizedPnl : exchange.cumulativeShortPnl,
    },
  };
}

export function getAnalystRatingFromMetrics(
  sharePrice: number,
  targetPrice: number,
  sentiment: number
): AnalystRating {
  const upside = (targetPrice - sharePrice) / Math.max(0.01, sharePrice);
  const composite = upside * 100 + (sentiment - 55) * 0.6;
  if (composite >= 22) return 'strong_buy';
  if (composite >= 8) return 'buy';
  if (composite >= -10) return 'hold';
  if (composite >= -24) return 'sell';
  return 'strong_sell';
}

export function processMonthlyExchangeTick(params: {
  exchange: StockExchangeState;
  rivalHoldings: Record<string, RivalEquityHolding>;
  monthlyRevenue: number;
  netProfit: number;
  valuation: number;
  date: GameDate;
  seedRoll?: number;
}): {
  updatedExchange: StockExchangeState;
  updatedRivals: Record<string, RivalEquityHolding>;
  dividendOutflow: number;
  shortBorrowFees: number;
  marginCallLoss: number;
  eventNote?: string;
} {
  const roll = params.seedRoll ?? Math.random();
  let regime = params.exchange.marketRegime;
  let regimeMonthsLeft = params.exchange.regimeMonthsLeft - 1;
  let eventTag: ExchangeStockHistoryPoint['eventTag'] | undefined;
  let eventNote: string | undefined;

  if (regimeMonthsLeft <= 0) {
    if (regime === 'bubble' && roll < 0.55) {
      regime = 'crash';
      regimeMonthsLeft = 3;
      eventTag = 'crash';
      eventNote = 'Tech Market Crash triggered! Valuations compressing sharply across AI equities.';
    } else if (regime === 'crash') {
      regime = 'recession';
      regimeMonthsLeft = 5;
      eventTag = 'recession';
      eventNote = 'Global Recession underway — consumer hardware spending softened.';
    } else if (regime === 'recession') {
      regime = 'expansion';
      regimeMonthsLeft = 9;
      eventNote = 'Macro recovery underway: Global markets shifting back to Expansion.';
    } else if (regime === 'expansion' && roll < 0.28) {
      regime = 'bubble';
      regimeMonthsLeft = 5;
      eventNote = 'AI Mania Bubble! Multiples and consumer hype surging rapidly.';
    } else if (regime === 'expansion' && roll > 0.78) {
      regime = 'correction';
      regimeMonthsLeft = 3;
      eventTag = 'crash';
      eventNote = 'Equity market entered a broad correction.';
    } else {
      regime = 'expansion';
      regimeMonthsLeft = 7;
    }
  }

  const regimeMeta = getMarketRegimeMeta(regime);
  const macroIndex = Math.max(420, Math.round(params.exchange.macroIndex * (1 + regimeMeta.stockDrift + (roll - 0.5) * 0.04)));

  // Reprice player stock
  const fundamentalPrice = Math.max(2, params.valuation / Math.max(1, params.exchange.totalShares));
  const profitBoost = params.netProfit > 0 ? 0.018 : -0.02;
  const dividendBoost = params.exchange.dividendRatePct * 0.004;
  const prevPrice = params.exchange.sharePrice;
  const blendedTarget = prevPrice * 0.65 + fundamentalPrice * 0.35;
  const nextPrice = params.exchange.isPublic
    ? +Math.max(1.5, blendedTarget * (1 + regimeMeta.stockDrift + profitBoost + dividendBoost)).toFixed(2)
    : +Math.max(2.0, fundamentalPrice).toFixed(2);

  // Quarterly earnings & shareholder lawsuit checks
  let monthsInQuarter = params.exchange.monthsInQuarter + 1;
  let quarterlyActualRev = params.exchange.quarterlyActualRev + params.monthlyRevenue;
  let quarterlyGuidanceRev = params.exchange.quarterlyGuidanceRev;
  let consecutiveMisses = params.exchange.consecutiveMisses;
  let sentiment = clamp(params.exchange.shareholderSentiment + (params.netProfit >= 0 ? 2 : -4), 10, 100);
  const lawsuits = [...params.exchange.lawsuits];

  if (params.exchange.isPublic && monthsInQuarter >= 3) {
    const missRatio = (quarterlyGuidanceRev - quarterlyActualRev) / Math.max(1, quarterlyGuidanceRev);
    if (missRatio >= 0.18) {
      consecutiveMisses += 1;
      sentiment = clamp(sentiment - 14, 5, 100);
      eventTag = 'lawsuit';
      const settle = Math.round(Math.max(45000, params.valuation * 0.006));
      lawsuits.push({
        id: `law_${Date.now()}`,
        title: `Shareholder Class Action (${formatMonthTag(params.date)})`,
        reason: `Q revenue missed guidance by ${Math.round(missRatio * 100)}% ($${Math.round(quarterlyActualRev).toLocaleString()} vs $${Math.round(quarterlyGuidanceRev).toLocaleString()}).`,
        settlementAmount: settle,
        defenseCost: Math.round(settle * 0.35),
        monthsRemaining: 3,
        severity: missRatio >= 0.32 ? 'major' : 'minor',
        filedDate: params.date,
      });
      eventNote = `Earnings miss triggered a shareholder lawsuit ($${settle.toLocaleString()} exposure).`;
    } else {
      consecutiveMisses = 0;
      sentiment = clamp(sentiment + 5, 10, 100);
      if (!eventTag) eventTag = 'earnings';
    }
    quarterlyGuidanceRev = Math.max(90000, Math.round(quarterlyActualRev * 1.08));
    quarterlyActualRev = 0;
    monthsInQuarter = 0;
  }

  // Reprice rival stocks
  const updatedRivals: Record<string, RivalEquityHolding> = {};
  Object.entries(params.rivalHoldings).forEach(([id, h], idx) => {
    const jitter = (((roll * 13 + idx * 0.37) % 1) - 0.5) * 0.07;
    const rPrice = +Math.max(2, h.sharePrice * (1 + regimeMeta.stockDrift + jitter)).toFixed(2);
    updatedRivals[id] = {
      ...h,
      sharePrice: rPrice,
      priceHistory: [...h.priceHistory.slice(-17), rPrice],
    };
  });

  // Short borrow fees & short-squeeze margin calls
  let shortBorrowFees = 0;
  let marginCallLoss = 0;
  const remainingPositions: StockPosition[] = [];
  for (const pos of params.exchange.positions) {
    if (pos.side === 'short') {
      const livePrice = pos.targetType === 'player' ? nextPrice : updatedRivals[pos.targetId]?.sharePrice ?? pos.entryPrice;
      const borrowFee = Math.round(pos.shares * livePrice * 0.012);
      shortBorrowFees += borrowFee;
      const unrealized = (pos.entryPrice - livePrice) * pos.shares - (pos.accruedBorrowFees + borrowFee);
      if (unrealized < -pos.collateralLocked * 0.9) {
        // Forced short squeeze liquidation
        marginCallLoss += pos.collateralLocked;
        eventNote = `Short squeeze! ${pos.symbol} position liquidated after breaching margin.`;
        continue;
      }
      remainingPositions.push({ ...pos, accruedBorrowFees: pos.accruedBorrowFees + borrowFee });
    } else {
      remainingPositions.push(pos);
    }
  }

  const dividendOutflow = params.exchange.isPublic
    ? Math.round(
        (params.exchange.totalShares * (params.exchange.publicFloatPct / 100)) *
          nextPrice *
          (params.exchange.dividendRatePct / 100 / 12)
      )
    : 0;

  const analystTargetPrice = +(nextPrice * (0.94 + (sentiment / 100) * 0.28 + (regime === 'bubble' ? 0.14 : regime === 'crash' ? -0.18 : 0))).toFixed(2);
  const analystRating = getAnalystRatingFromMetrics(nextPrice, analystTargetPrice, sentiment);
  const monthLabel = formatMonthTag(params.date);

  return {
    dividendOutflow,
    shortBorrowFees,
    marginCallLoss,
    eventNote,
    updatedRivals,
    updatedExchange: {
      ...params.exchange,
      sharePrice: nextPrice,
      previousClose: prevPrice,
      shareholderSentiment: sentiment,
      analystTargetPrice,
      analystRating,
      quarterlyGuidanceRev,
      quarterlyActualRev,
      monthsInQuarter,
      consecutiveMisses,
      marketRegime: regime,
      regimeMonthsLeft,
      macroIndex,
      positions: remainingPositions,
      lawsuits: lawsuits.map((l) => ({ ...l, monthsRemaining: Math.max(0, l.monthsRemaining - 1) })),
      cumulativeDividendsPaid: params.exchange.cumulativeDividendsPaid + dividendOutflow,
      priceHistory: [...params.exchange.priceHistory.slice(-23), { label: monthLabel, price: nextPrice, eventTag }],
      macroHistory: [...params.exchange.macroHistory.slice(-23), { label: monthLabel, price: macroIndex, eventTag }],
    },
  };
}

// ============================================================================
// 4. STAGED RIVAL M&A, SUBSIDIARY VS. MERGE, AND ANTITRUST
// ============================================================================

export function getAcquisitionTier(pct: number): RivalAcquisitionTier {
  if (pct >= 100) return 'acquired';
  if (pct >= 51) return 'controlling';
  if (pct >= 25) return 'minority';
  if (pct > 0) return 'stake';
  return 'none';
}

export function createDefaultRivalHoldings(competitors: CompetitorCompany[]): Record<string, RivalEquityHolding> {
  const holdings: Record<string, RivalEquityHolding> = {};
  for (const c of competitors) {
    const ticker = c.name.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'AI';
    const basePrice = +clamp(18 + c.latestModelScore * 1.45, 22, 180).toFixed(2);
    const valM = Math.max(40, Math.round(c.cashMillions * 1.6 + c.marketSharePercent * 22));
    holdings[c.id] = {
      rivalId: c.id,
      ticker,
      sharePrice: basePrice,
      priceHistory: [basePrice * 0.94, basePrice * 0.98, basePrice],
      playerOwnershipPct: 0,
      tier: 'none',
      postBuyoutMode: 'none',
      awaitingBuyoutChoice: false,
      subsidiaryMonthlyProfit: Math.round(valM * 220),
      dividendYieldMonthlyPct: 0.35,
      perksUnlocked: [],
      lastValuationM: valM,
    };
  }
  return holdings;
}

export function createDefaultAntitrustState(): AntitrustState {
  return {
    combinedMarketSharePct: 4,
    scrutinyScore: 0,
    finesPaidTotal: 0,
    lastFineAmount: 0,
    breakupWarningActive: false,
    breakupMonthsLeft: 0,
    complianceMonthlyCost: 0,
  };
}

export function calculateRivalEquityCost(holding: RivalEquityHolding, deltaPct: number): number {
  const nextPct = Math.min(100, holding.playerOwnershipPct + deltaPct);
  const effectiveDelta = Math.max(0, nextPct - holding.playerOwnershipPct);
  // Strategic tender premium past 49% control gate
  const controlPremium = holding.playerOwnershipPct < 49 && nextPct >= 51 ? 1.28 : nextPct === 100 ? 1.35 : 1.0;
  const impliedValDollars = Math.max(500_000, holding.lastValuationM * 2500);
  return Math.round((impliedValDollars * (effectiveDelta / 100)) * controlPremium);
}

export function buyRivalEquity(
  holding: RivalEquityHolding,
  deltaPct: number
): { updated: RivalEquityHolding; cost: number; crossedMilestone?: RivalAcquisitionTier; ok: boolean } {
  if (holding.playerOwnershipPct >= 100 || deltaPct <= 0) {
    return { updated: holding, cost: 0, ok: false };
  }
  const cost = calculateRivalEquityCost(holding, deltaPct);
  const nextPct = Math.min(100, holding.playerOwnershipPct + deltaPct);
  const prevTier = holding.tier;
  const nextTier = getAcquisitionTier(nextPct);
  const perks: string[] = [];
  if (nextPct >= 25) perks.push('Board Observer · Talent Insight');
  if (nextPct >= 51) perks.push('Controlling Stake · 55% Profit Share');
  if (nextPct >= 100) perks.push('Full Buyout Complete');

  return {
    ok: true,
    cost,
    crossedMilestone: nextTier !== prevTier ? nextTier : undefined,
    updated: {
      ...holding,
      playerOwnershipPct: nextPct,
      tier: nextTier,
      perksUnlocked: perks,
      awaitingBuyoutChoice: nextPct >= 100 && holding.postBuyoutMode === 'none',
    },
  };
}

export function sellRivalEquity(
  holding: RivalEquityHolding,
  deltaPct: number
): { updated: RivalEquityHolding; proceeds: number; ok: boolean } {
  if (holding.playerOwnershipPct <= 0 || holding.postBuyoutMode !== 'none') {
    return { updated: holding, proceeds: 0, ok: false };
  }
  const sellAmt = Math.min(holding.playerOwnershipPct, Math.max(1, deltaPct));
  const nextPct = Math.max(0, holding.playerOwnershipPct - sellAmt);
  const impliedValDollars = Math.max(500_000, holding.lastValuationM * 2500);
  const proceeds = Math.round(impliedValDollars * (sellAmt / 100) * 0.96);

  return {
    ok: true,
    proceeds,
    updated: {
      ...holding,
      playerOwnershipPct: nextPct,
      tier: getAcquisitionTier(nextPct),
      perksUnlocked: nextPct >= 51 ? ['Board Observer · Talent Insight', 'Controlling Stake · 55% Profit Share'] : nextPct >= 25 ? ['Board Observer · Talent Insight'] : [],
      awaitingBuyoutChoice: false,
    },
  };
}

export function computeAntitrustState(
  prev: AntitrustState,
  competitors: CompetitorCompany[],
  holdings: Record<string, RivalEquityHolding>,
  productsCount: number,
  devicesCount: number
): AntitrustState {
  const controlledShare = competitors.reduce((sum, c) => {
    const h = holdings[c.id];
    if (!h) return sum;
    if (h.playerOwnershipPct >= 100) return sum + c.marketSharePercent;
    if (h.playerOwnershipPct >= 51) return sum + c.marketSharePercent * 0.65;
    return sum;
  }, 0);
  const organicShare = Math.min(35, productsCount * 3.5 + devicesCount * 4.5);
  const combined = +(clamp(controlledShare + organicShare, 2, 95)).toFixed(1);
  const scrutiny = clamp(Math.round(Math.max(0, combined - 26) * 1.95), 0, 100);
  const complianceMonthlyCost = scrutiny >= 20 ? Math.round((scrutiny - 15) * 480) : 0;
  const breakupWarningActive = scrutiny >= 78;

  return {
    ...prev,
    combinedMarketSharePct: combined,
    scrutinyScore: scrutiny,
    complianceMonthlyCost,
    breakupWarningActive,
    breakupMonthsLeft: breakupWarningActive ? Math.max(1, prev.breakupMonthsLeft || 6) : 0,
  };
}

// ============================================================================
// 5. CONSOLIDATED EMPIRE FINANCE BRIDGE
// ============================================================================

export function calculateEmpireMonthlyFinances(state: GameState): {
  hardwareSales: number;
  subsidiaryProfit: number;
  stockDividendsIn: number;
  retailLeases: number;
  manufacturingCost: number;
  warehouseHoldingFee: number;
  shareholderDividendsOut: number;
  shortBorrowFees: number;
  antitrustCompliance: number;
} {
  const devices = state.hardwareDevices || [];
  const regions = state.retailRegions || [];
  const holdings = state.rivalHoldings || {};
  const exchange = state.stockExchange;
  const antitrust = state.antitrustState;
  const regime = exchange?.marketRegime || 'expansion';

  let hardwareSales = 0;
  let manufacturingCost = 0;
  let warehouseHoldingFee = 0;
  for (const d of devices) {
    if (d.activeStatus !== 'selling') continue;
    const estUnits = Math.min(
      Math.max(0, d.inventoryUnits) + d.monthlyBatchTarget,
      estimateDeviceMonthlyDemand(d, regions.length > 0 ? regions : createDefaultRetailRegions(), state.brandAwareness, regime)
    );
    hardwareSales += d.unitsSoldLastMonth > 0 ? d.revenueLastMonth : estUnits * d.retailPrice;
    manufacturingCost += d.monthlyBatchTarget * d.bomUnitCost;
    warehouseHoldingFee += d.holdingFeeLastMonth;
  }

  const retailLeases = regions.reduce((s, r) => s + getRegionMonthlyLease(r), 0);

  let subsidiaryProfit = 0;
  let stockDividendsIn = 0;
  for (const h of Object.values(holdings)) {
    if (h.postBuyoutMode === 'subsidiary') {
      subsidiaryProfit += h.subsidiaryMonthlyProfit;
    } else if (h.playerOwnershipPct >= 51) {
      subsidiaryProfit += Math.round(h.subsidiaryMonthlyProfit * 0.55);
    } else if (h.playerOwnershipPct > 0) {
      stockDividendsIn += Math.round(h.subsidiaryMonthlyProfit * (h.playerOwnershipPct / 100) * 0.18);
    }
  }

  const shareholderDividendsOut = exchange?.isPublic
    ? Math.round(
        exchange.totalShares *
          (exchange.publicFloatPct / 100) *
          exchange.sharePrice *
          (exchange.dividendRatePct / 100 / 12)
      )
    : 0;

  const shortBorrowFees = (exchange?.positions || [])
    .filter((p) => p.side === 'short')
    .reduce((s, p) => {
      const liveP = p.targetType === 'player' ? exchange?.sharePrice ?? p.entryPrice : holdings[p.targetId]?.sharePrice ?? p.entryPrice;
      return s + Math.round(p.shares * liveP * 0.012);
    }, 0);

  const antitrustCompliance = antitrust?.complianceMonthlyCost || 0;

  return {
    hardwareSales,
    subsidiaryProfit,
    stockDividendsIn,
    retailLeases,
    manufacturingCost,
    warehouseHoldingFee,
    shareholderDividendsOut,
    shortBorrowFees,
    antitrustCompliance,
  };
}
