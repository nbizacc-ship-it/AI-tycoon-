import React, { useState } from 'react';
import { GameState } from '../simulation/types';
import {
  HARDWARE_CATEGORIES,
  createDefaultRetailRegions,
  estimateDeviceMonthlyDemand,
  getMarketRegimeMeta,
  getRegionMonthlyLease,
} from '../simulation/devicesTycoon';
import { soundManager } from '../sound/audio';
import flagshipIsoArt from '../../assets/images/dt_retail_flagship_iso_1798859022571.jpg';
import {
  X,
  Store,
  Package,
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Building2,
  TrendingUp,
} from 'lucide-react';

interface GlobalRetailModalProps {
  gameState: GameState;
  onClose: () => void;
  onUpgradeRegion: (regionId: string) => void;
  onUpdateBatchTarget: (deviceId: string, batch: number) => void;
  onOpenDeviceStudio: () => void;
}

const STORE_TIER_LABELS = ['Unopened', 'Boutique', 'Regional Hub', 'Iconic Flagship'] as const;

export const GlobalRetailModal: React.FC<GlobalRetailModalProps> = ({
  gameState,
  onClose,
  onUpgradeRegion,
  onUpdateBatchTarget,
  onOpenDeviceStudio,
}) => {
  const regions =
    gameState.retailRegions && gameState.retailRegions.length === 6
      ? gameState.retailRegions
      : createDefaultRetailRegions();
  const devices = gameState.hardwareDevices || [];
  const regime = gameState.stockExchange?.marketRegime || 'expansion';
  const regimeMeta = getMarketRegimeMeta(regime);

  const [selectedRegionId, setSelectedRegionId] = useState<string>(regions[0]?.id || 'na');
  const [viewTab, setViewTab] = useState<'stores' | 'logistics'>('stores');

  const selectedIndex = Math.max(
    0,
    regions.findIndex((r) => r.id === selectedRegionId)
  );
  const selectedRegion = regions[selectedIndex] || regions[0];
  const selectedLease = getRegionMonthlyLease(selectedRegion);
  const canAffordSelected = !!gameState.infiniteCash || gameState.cash >= selectedRegion.upgradeCostNext;

  const totalLeases = regions.reduce((s, r) => s + getRegionMonthlyLease(r), 0);
  const totalWarehouseCap = regions.reduce((s, r) => s + r.warehouseCap, 0);
  const totalHoldingFees = devices.reduce((s, d) => s + d.holdingFeeLastMonth, 0);
  const totalStockouts = devices.reduce((s, d) => s + d.stockoutsLastMonth, 0);
  const totalHwRev = devices.reduce((s, d) => s + d.revenueLastMonth, 0);
  const totalStock = devices.reduce((s, d) => s + d.inventoryUnits, 0);
  const openStoresCount = regions.filter((r) => r.storeLevel > 0).length;

  const stepRegion = (delta: number) => {
    soundManager.playClick();
    const nextIdx = (selectedIndex + delta + regions.length) % regions.length;
    setSelectedRegionId(regions[nextIdx].id);
  };

  return (
    <div className="modal-backdrop-fit fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-1.5 sm:p-3">
      <div className="dt-bg-retail modal-shell-fit relative w-full max-w-6xl h-[95dvh] sm:h-[90vh] rounded-2xl border border-white/15 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Sleek Top Studio Bar */}
        <div className="modal-header-fit h-12 sm:h-14 px-3 sm:px-5 border-b border-white/10 bg-[#080a22]/75 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/30">
                <Store className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 leading-none">
                <h2 className="dt-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-white truncate">
                  Global Retail
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-white/8 p-0.5 rounded-lg border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setViewTab('stores');
                }}
                className={`px-2.5 sm:px-3.5 py-1 rounded-md text-[11px] sm:text-xs font-bold uppercase tracking-wide border transition-all cursor-pointer ${
                  viewTab === 'stores' ? 'dt-tab-active' : 'border-transparent text-white/75 hover:text-white'
                }`}
              >
                Flagship Stores
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setViewTab('logistics');
                }}
                className={`px-2.5 sm:px-3.5 py-1 rounded-md text-[11px] sm:text-xs font-bold uppercase tracking-wide border transition-all cursor-pointer flex items-center gap-1 ${
                  viewTab === 'logistics' ? 'dt-tab-active' : 'border-transparent text-white/75 hover:text-white'
                }`}
              >
                <Package className="w-3 h-3" />
                <span>Batch Plan</span>
                {devices.length > 0 && (
                  <span className="font-mono text-[10px] opacity-85">({devices.length})</span>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-4 text-[11px] font-mono">
              <div className="text-right">
                <div className="text-[9px] uppercase text-white/45">Market</div>
                <div className="font-bold text-cyan-300">
                  {regimeMeta.label} {Math.round(regimeMeta.demandMult * 100)}%
                </div>
              </div>
              <div className="h-6 w-px bg-white/12" />
              <div className="text-right">
                <div className="text-[9px] uppercase text-white/45">HW Rev/mo</div>
                <div className="font-bold text-emerald-300">${totalHwRev.toLocaleString()}</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] uppercase text-white/45">Leases</div>
                <div className="font-bold text-rose-300">${totalLeases.toLocaleString()}</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] uppercase text-white/45">Stores</div>
                <div className="font-bold text-white">{openStoresCount}/6</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Global Retail"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        {viewTab === 'stores' ? (
          <div className="modal-body-fit flex-1 min-h-0 overflow-y-auto flex flex-col justify-between p-3 sm:p-5 gap-3">
            {/* Hero Showcase: 3D Isometric Flagship Diorama + Selected Region Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center flex-1 min-h-0">
              {/* Floating Isometric Store Diorama */}
              <div className="lg:col-span-7 xl:col-span-8 relative flex flex-col items-center justify-center min-h-[190px] sm:min-h-[290px]">
                <div className="relative w-full max-w-[700px] aspect-[16/9] flex items-center justify-center">
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(ellipse 56% 50% at 50% 56%, rgba(56, 189, 248, 0.24) 0%, rgba(79, 70, 229, 0.14) 45%, transparent 78%)',
                    }}
                  />
                  <img
                    src={flagshipIsoArt}
                    alt="3D isometric flagship retail store"
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-contain select-none transition-all duration-500"
                    style={{
                      WebkitMaskImage:
                        'radial-gradient(ellipse 84% 78% at 50% 50%, #000 58%, rgba(0,0,0,0.45) 78%, transparent 97%)',
                      maskImage:
                        'radial-gradient(ellipse 84% 78% at 50% 50%, #000 58%, rgba(0,0,0,0.45) 78%, transparent 97%)',
                      filter:
                        selectedRegion.storeLevel === 0
                          ? 'saturate(0.72) brightness(0.88)'
                          : selectedRegion.storeLevel === 1
                          ? 'saturate(0.98) brightness(0.98)'
                          : selectedRegion.storeLevel === 2
                          ? 'saturate(1.08) brightness(1.04)'
                          : 'saturate(1.18) brightness(1.08) drop-shadow(0 20px 38px rgba(56,189,248,0.25))',
                    }}
                  />

                  {/* Subtle floating corner caption */}
                  <div className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2.5 py-1 rounded-lg bg-[#090d28]/70 backdrop-blur-md border border-white/15 flex items-center gap-2">
                    <span className="dt-display text-sm sm:text-base font-bold uppercase tracking-wider text-amber-300">
                      {selectedRegion.shortCode}
                    </span>
                    <span className="text-[11px] font-semibold text-white/90">
                      {STORE_TIER_LABELS[selectedRegion.storeLevel]}
                    </span>
                  </div>

                  {/* Quick Prev / Next Arrows flanking diorama */}
                  <button
                    type="button"
                    onClick={() => stepRegion(-1)}
                    aria-label="Previous region"
                    className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#090d28]/65 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white cursor-pointer backdrop-blur-md"
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepRegion(1)}
                    aria-label="Next region"
                    className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#090d28]/65 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white cursor-pointer backdrop-blur-md"
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>

              {/* Right Column: Clean Devices Tycoon Store Controls */}
              <div className="lg:col-span-5 xl:col-span-4 space-y-3 bg-[#090c24]/55 backdrop-blur-md border border-white/12 rounded-2xl p-3.5 sm:p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                      Region {selectedIndex + 1} of 6 · {selectedRegion.shortCode}
                    </div>
                    <h3 className="dt-display text-2xl sm:text-3xl font-bold uppercase leading-none mt-0.5 text-white">
                      {selectedRegion.name}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] font-mono uppercase text-white/45">Tier</div>
                    <div className="dt-display text-xl font-bold text-emerald-300 leading-none">
                      LVL {selectedRegion.storeLevel}/3
                    </div>
                  </div>
                </div>

                {/* Tier Progress Segments */}
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-2 rounded-full transition-all ${
                        selectedRegion.storeLevel >= lvl
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-sm shadow-orange-500/40'
                          : 'bg-white/12'
                      }`}
                    />
                  ))}
                </div>

                {/* Slim Horizontal Stat Bars */}
                <div className="space-y-2 pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="uppercase tracking-wider text-white/65 font-semibold">Demand Index</span>
                      <span className="font-mono font-bold text-white">
                        {Math.round(selectedRegion.demandIndex * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300"
                        style={{ width: `${Math.min(100, Math.round(selectedRegion.demandIndex * 80))}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="uppercase tracking-wider text-white/65 font-semibold">Purchasing Power</span>
                      <span className="font-mono font-bold text-white">
                        {Math.round(selectedRegion.purchasingPower * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                        style={{ width: `${Math.min(100, Math.round(selectedRegion.purchasingPower * 85))}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Numbers Strip */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl bg-white/6 border border-white/10 px-2.5 py-2">
                    <div className="text-[9px] font-mono uppercase text-white/50">Conv. Boost</div>
                    <div className="dt-display text-lg font-bold text-amber-300 leading-tight">
                      +{selectedRegion.conversionBoostPct}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/6 border border-white/10 px-2.5 py-2">
                    <div className="text-[9px] font-mono uppercase text-white/50">Monthly Lease</div>
                    <div className="dt-display text-lg font-bold text-rose-300 leading-tight">
                      ${selectedLease.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/6 border border-white/10 px-2.5 py-2">
                    <div className="text-[9px] font-mono uppercase text-white/50">Warehouse Cap</div>
                    <div className="dt-display text-lg font-bold text-sky-300 leading-tight">
                      {selectedRegion.warehouseCap.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Last Month Performance */}
                <div className="flex items-center justify-between text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/8 text-white/75">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Last mo revenue</span>
                  </span>
                  <span className="font-bold text-white">
                    ${selectedRegion.lastMonthRevenue.toLocaleString()} ({selectedRegion.lastMonthUnits.toLocaleString()} u)
                  </span>
                </div>

                {/* Primary Store Action */}
                <button
                  type="button"
                  disabled={selectedRegion.storeLevel >= 3 || !canAffordSelected}
                  onClick={() => {
                    soundManager.playSuccess();
                    onUpgradeRegion(selectedRegion.id);
                  }}
                  className={`w-full py-2.5 rounded-xl dt-display text-lg uppercase tracking-wider font-bold border flex items-center justify-center gap-2 transition-all ${
                    selectedRegion.storeLevel >= 3
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 cursor-default'
                      : canAffordSelected
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 border-emerald-200/70 text-slate-950 shadow-lg shadow-emerald-500/30 cursor-pointer'
                      : 'bg-white/6 border-white/10 text-white/40 cursor-not-allowed'
                  }`}
                >
                  {selectedRegion.storeLevel >= 3 ? (
                    <>
                      <Building2 className="w-4 h-4" />
                      <span>Max Flagship Opened</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {selectedRegion.storeLevel === 0
                          ? 'Open Flagship Store'
                          : `Upgrade to Level ${selectedRegion.storeLevel + 1}`}
                      </span>
                      <span className="font-mono text-sm">
                        · ${selectedRegion.upgradeCostNext.toLocaleString()}
                      </span>
                      <ArrowUpRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Bottom 6-Region Selector Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 shrink-0">
              {regions.map((r) => {
                const isSelected = r.id === selectedRegion.id;
                const lease = getRegionMonthlyLease(r);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedRegionId(r.id);
                    }}
                    className={`rounded-xl px-2.5 py-2 text-left border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-b from-orange-500/35 to-orange-700/25 border-orange-400/80 shadow-lg shadow-orange-500/20'
                        : 'bg-white/6 hover:bg-white/12 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="dt-display text-sm font-bold uppercase tracking-wider text-white">
                        {r.shortCode}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          r.storeLevel > 0 ? 'text-emerald-300' : 'text-white/45'
                        }`}
                      >
                        L{r.storeLevel}/3
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-white/85 truncate">{r.name}</div>
                    <div className="mt-1 flex gap-0.5">
                      {[1, 2, 3].map((lvl) => (
                        <span
                          key={lvl}
                          className={`h-1 flex-1 rounded-full ${
                            r.storeLevel >= lvl ? 'bg-amber-400' : 'bg-white/15'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="mt-1 text-[9px] font-mono text-white/55 truncate">
                      Lease ${Math.round(lease / 1000)}k · +{r.conversionBoostPct}%
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Manufacturing Batch & Warehouse Logistics View */
          <div className="modal-body-fit flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-4">
            {/* Compact KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { label: 'HW Revenue/mo', val: `$${totalHwRev.toLocaleString()}`, cls: 'text-emerald-300' },
                { label: 'Store Leases', val: `$${totalLeases.toLocaleString()}/m`, cls: 'text-rose-300' },
                {
                  label: 'Holding Fees',
                  val: `$${totalHoldingFees.toLocaleString()}`,
                  cls: totalHoldingFees > 0 ? 'text-amber-300' : 'text-white/75',
                },
                {
                  label: 'Stock / Whse Cap',
                  val: `${totalStock.toLocaleString()} / ${totalWarehouseCap.toLocaleString()}`,
                  cls: 'text-sky-300',
                },
                {
                  label: 'Stockouts',
                  val: totalStockouts.toLocaleString(),
                  cls: totalStockouts > 0 ? 'text-rose-300' : 'text-emerald-300',
                },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-xl bg-white/7 border border-white/12 px-3 py-2 backdrop-blur-sm">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-white/50">{kpi.label}</div>
                  <div className={`dt-display text-xl font-bold leading-tight ${kpi.cls}`}>{kpi.val}</div>
                </div>
              ))}
            </div>

            {devices.length === 0 ? (
              <div className="rounded-2xl bg-white/6 border border-white/12 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="dt-display text-2xl font-bold uppercase text-white">No Hardware Lineup Yet</h3>
                  <p className="text-xs sm:text-sm text-white/70 max-w-lg">
                    Design and launch your first AI smartphone, home hub, edge PC, or robot in Device Studio to activate monthly batch targets and global fulfillment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenDeviceStudio}
                  className="px-5 py-2.5 rounded-xl dt-tab-active border dt-display text-lg uppercase font-bold tracking-wider shrink-0 cursor-pointer"
                >
                  Open Device Studio
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {devices.map((d) => {
                  const forecast = estimateDeviceMonthlyDemand(d, regions, gameState.brandAwareness, regime);
                  const excessCap = Math.max(300, Math.round(totalWarehouseCap / Math.max(1, devices.length)));
                  const overRisk = d.inventoryUnits + d.monthlyBatchTarget - forecast > excessCap;
                  const stockoutRisk = d.inventoryUnits + d.monthlyBatchTarget < forecast;
                  return (
                    <div
                      key={d.id}
                      className="rounded-2xl bg-white/7 border border-white/12 p-3.5 sm:p-4 space-y-2.5 backdrop-blur-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="dt-display text-xl font-bold uppercase text-white">{d.name}</span>
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-200">
                              {HARDWARE_CATEGORIES[d.category].shortLabel}
                            </span>
                            <span className="text-[11px] font-mono text-white/60">BOM ${d.bomUnitCost}</span>
                          </div>
                          <div className="text-[11px] font-mono text-white/65">
                            Stock {d.inventoryUnits.toLocaleString()} · Forecast {forecast.toLocaleString()}/mo · Sold last mo{' '}
                            {d.unitsSoldLastMonth.toLocaleString()}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateBatchTarget(d.id, Math.max(50, forecast - Math.round(d.inventoryUnits * 0.4)))
                          }
                          className="px-3 py-1.5 rounded-lg dt-tab-idle border text-[11px] font-bold uppercase tracking-wide cursor-pointer"
                        >
                          Match Forecast
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={Math.max(4000, forecast * 2)}
                          step={50}
                          value={d.monthlyBatchTarget}
                          onChange={(e) => onUpdateBatchTarget(d.id, parseInt(e.target.value, 10))}
                          className="flex-1 accent-orange-400 cursor-pointer"
                        />
                        <span className="dt-display text-xl font-bold text-amber-300 w-28 text-right tabular-nums">
                          {d.monthlyBatchTarget.toLocaleString()} u/mo
                        </span>
                      </div>

                      {(overRisk || stockoutRisk || d.holdingFeeLastMonth > 0) && (
                        <div className="flex items-center gap-1.5 text-[11px] font-mono">
                          <AlertTriangle
                            className={`w-3.5 h-3.5 shrink-0 ${stockoutRisk ? 'text-rose-400' : 'text-amber-300'}`}
                          />
                          <span className={stockoutRisk ? 'text-rose-200' : 'text-amber-200'}>
                            {stockoutRisk
                              ? 'Risk of stockout next month — raise batch target to capture demand.'
                              : `Overproduction warning — warehouse holding fees apply (last fee: $${d.holdingFeeLastMonth.toLocaleString()}).`}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
