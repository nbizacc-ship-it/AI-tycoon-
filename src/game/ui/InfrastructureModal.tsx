import React, { useState } from 'react';
import { GameState, GpuSupplier, CustomAsicDesign, CoolingTier, PowerMode } from '../simulation/types';
import { GPU_CATALOG } from '../simulation/constants';
import {
  calculateAvailableCompute,
  calculateBulkGpuCost,
  calculateHardwareResaleValue,
  calculateRefurbishCost,
} from '../simulation/rules';
import { getGpuCatalogPriceMultiplier } from '../simulation/features';
import { ENVIRONMENT_ASSETS } from '../world/assets';
import { soundManager } from '../sound/audio';
import { GpuCardVisual } from './GpuVisuals';
import { CompanyLogo } from './CompanyLogos';
import { GpuRackPanel } from './GpuRackPanel';
import {
  X,
  Server,
  Zap,
  Cpu,
  Plus,
  Minus,
  Activity,
  Layers,
  Wrench,
  DollarSign,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface InfrastructureModalProps {
  gameState: GameState;
  onClose: () => void;
  onBuyHardware: (hardwareId: string, qty?: number) => void;
  onRentHardware: (hardwareId: string, qty?: number) => void;
  onSellHardware: (hardwareId: string, qty?: number) => void;
  onReturnRentedHardware: (hardwareId: string, qty?: number) => void;
  onRefurbishHardware: (hardwareId: string) => void;
  onDesignCustomAsic: (design: CustomAsicDesign) => void;
  onSetPowerMode?: (mode: PowerMode) => void;
  onUpgradeCooling?: (tier: CoolingTier) => void;
  onInspectAsicWafer?: (asicId: string) => void;
  onTriggerBlackoutDrill?: () => void;
}

export const InfrastructureModal: React.FC<InfrastructureModalProps> = ({
  gameState,
  onClose,
  onBuyHardware,
  onRentHardware,
  onSellHardware,
  onReturnRentedHardware,
  onRefurbishHardware,
  onDesignCustomAsic,
  onSetPowerMode,
  onUpgradeCooling,
  onInspectAsicWafer,
  onTriggerBlackoutDrill,
}) => {
  const [selectedSupplier, setSelectedSupplier] = useState<GpuSupplier | 'all' | 'custom'>('all');
  const [bulkQty, setBulkQty] = useState<number>(1);

  // Custom ASIC form state
  const [asicName, setAsicName] = useState<string>('Apex-NPU-1');
  const [fabPartner, setFabPartner] = useState<'TSMC 3nm' | 'TSMC 5nm' | 'Samsung 4nm' | 'Intel 18A'>('TSMC 3nm');
  const [sramMb, setSramMb] = useState<number>(128);
  const [targetTFlops, setTargetTFlops] = useState<number>(1500);

  const { totalGpus, totalTFlops, monthlyHardwareCost, monthlyPowerCost } =
    calculateAvailableCompute(gameState.hardwareInventory, gameState.customAsics, GPU_CATALOG);

  const filteredCatalog = GPU_CATALOG.filter((hw) => {
    if (selectedSupplier === 'all') return true;
    return hw.supplier === selectedSupplier;
  });

  // Calculate Custom ASIC tapeout cost
  const baseFabCost = {
    'TSMC 3nm': 180000,
    'TSMC 5nm': 110000,
    'Samsung 4nm': 85000,
    'Intel 18A': 70000,
  }[fabPartner];
  const tapeoutCost = baseFabCost + Math.round((targetTFlops / 100) * 2000) + Math.round((sramMb / 32) * 5000);
  const canAffordAsic = (gameState.infiniteCash || gameState.cash >= tapeoutCost) && asicName.trim().length > 0;

  const handleLaunchTapeout = () => {
    if (!canAffordAsic) return;
    soundManager.playSuccess();
    const newAsic: CustomAsicDesign = {
      id: `asic_${Date.now()}`,
      name: asicName.trim(),
      fabPartner,
      dieAreaMm2: Math.round(400 + (targetTFlops / 10)),
      sramMb,
      hbmChannels: targetTFlops > 1500 ? 8 : 4,
      targetTFlops,
      fp8TFlops: targetTFlops * 2,
      powerWatts: Math.round(350 + (targetTFlops / 8)),
      tapeoutCost,
      tapeoutDaysTotal: 30,
      tapeoutDaysRemaining: 30,
      isTapedOut: false,
      producedChipsCount: 0,
      unitManufacturingCost: Math.round(tapeoutCost * 0.05),
    };
    onDesignCustomAsic(newAsic);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 sm:p-4">
      <div className="relative w-full max-w-6xl h-[94dvh] sm:h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="h-14 sm:h-16 px-4 sm:px-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-cyan-600 border border-emerald-400/40 flex items-center justify-center text-white shadow-lg shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                  Hardware & Accelerators
                </h2>
                <span className="hidden md:inline px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-emerald-950 text-emerald-300 border border-emerald-700">
                  Compute Layer
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block truncate">
                Procure physical GPU nodes, manage leases, service degraded cards, and tape-out custom AI silicon
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close Hardware"
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Studio Rendered Graphic Banner */}
        <div className="relative h-24 sm:h-36 w-full bg-slate-950 overflow-hidden border-b border-slate-800 shrink-0">
          <img
            src={ENVIRONMENT_ASSETS.gpuCardsLineup}
            alt="AI Accelerator Fleet Lineup"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
          <div className="absolute bottom-2 sm:bottom-3 left-3 sm:left-6 right-3 z-10 flex items-center gap-2 text-[10px] sm:text-xs font-mono overflow-x-auto no-scrollbar">
            <span className="hidden lg:inline text-[11px] text-slate-400 mr-1 uppercase tracking-wider font-sans font-semibold shrink-0">
              Supported:
            </span>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-emerald-300 flex items-center gap-1.5 whitespace-nowrap">
                <CompanyLogo name="nvidia" size={14} /> Nvidia
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-rose-300 flex items-center gap-1.5 whitespace-nowrap">
                <CompanyLogo name="amd" size={14} /> AMD
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-sky-300 flex items-center gap-1.5 whitespace-nowrap">
                <CompanyLogo name="google_tpu" size={14} /> TPU
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-blue-300 flex items-center gap-1.5 whitespace-nowrap">
                <CompanyLogo name="intel" size={14} /> Intel
              </span>
            </div>
          </div>
        </div>

        {/* Aggregate Cluster Status Bar */}
        <div className="px-6 py-3 bg-slate-950/90 border-b border-slate-800 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono shrink-0">
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400 mb-0.5">Total Active Fleet</div>
            <div className="text-base font-bold text-emerald-400">{totalGpus} Accelerators</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400 mb-0.5">Aggregate Compute</div>
            <div className="text-base font-bold text-cyan-400">{totalTFlops.toLocaleString()} TFLOPs</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400 mb-0.5">Monthly Lease Bill</div>
            <div className="text-base font-bold text-amber-300">${monthlyHardwareCost.toLocaleString()}/mo</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400 mb-0.5">Datacenter Power & Cooling</div>
            <div className="text-base font-bold text-rose-400">${monthlyPowerCost.toLocaleString()}/mo</div>
          </div>
        </div>

        {/* Supplier Category Tabs */}
        <div className="px-3 sm:px-6 py-2.5 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Nodes' },
              { id: 'nvidia', label: 'Nvidia' },
              { id: 'amd', label: 'AMD' },
              { id: 'google_tpu', label: 'Google TPU' },
              { id: 'intel', label: 'Intel' },
              { id: 'custom', label: 'ASIC Lab' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  soundManager.playClick();
                  setSelectedSupplier(tab.id as any);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedSupplier === tab.id
                    ? 'bg-emerald-600 text-white shadow ring-1 ring-emerald-400/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono text-slate-400 shrink-0">
            Cash: <span className="font-bold text-emerald-400">{gameState.infiniteCash ? '$∞' : `$${gameState.cash.toLocaleString()}`}</span>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4">
          {/* TAB: CUSTOM ASIC DESIGN STUDIO */}
          {selectedSupplier === 'custom' ? (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-slate-950 border border-amber-500/40 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    <h3 className="text-base font-bold text-white">Custom Silicon & TPU Tape-Out Studio</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950 text-amber-300 border border-amber-700">
                      Foundry Fabrication
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 max-w-xl">
                    Tape out proprietary neural processing units (NPUs) with world-class foundry partners. Custom ASICs feature 2x energy efficiency, zero cloud leasing costs, and high memory bandwidth.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-4">
                  <GpuCardVisual cardId="custom_asic" size="lg" customChipName={asicName || 'APEX-NPU'} />
                  <div className="text-xs font-mono space-y-1">
                    <div className="text-amber-300 font-bold">{asicName || 'APEX-NPU'}</div>
                    <div className="text-slate-400">{fabPartner} · {sramMb}MB SRAM</div>
                    <div className="text-emerald-400">{targetTFlops} TFLOPs (FP8: {targetTFlops * 2})</div>
                  </div>
                </div>
              </div>

              {/* Design Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Silicon Architecture Specs</h4>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">ASIC Chip Name</label>
                    <input
                      type="text"
                      value={asicName}
                      onChange={(e) => setAsicName(e.target.value)}
                      placeholder="e.g. Apex-NPU-v1"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-semibold text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Foundry Fabrication Partner</label>
                    <select
                      value={fabPartner}
                      onChange={(e) => setFabPartner(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
                    >
                      <option value="TSMC 3nm">TSMC 3nm FinFET (Extreme Density & Speed - $180k base)</option>
                      <option value="TSMC 5nm">TSMC 5nm EUV (Mature High-Yield - $110k base)</option>
                      <option value="Samsung 4nm">Samsung 4nm GAA (Cost Effective - $85k base)</option>
                      <option value="Intel 18A">Intel 18A RibbonFET (Emerging Node - $70k base)</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">On-Chip Ultra-Fast SRAM Cache:</span>
                      <span className="font-mono font-bold text-amber-300">{sramMb} MB SRAM</span>
                    </div>
                    <input
                      type="range"
                      min="32"
                      max="256"
                      step="32"
                      value={sramMb}
                      onChange={(e) => setSramMb(+e.target.value)}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Target Dense Compute:</span>
                      <span className="font-mono font-bold text-cyan-300">{targetTFlops} TFLOPs</span>
                    </div>
                    <input
                      type="range"
                      min="500"
                      max="3000"
                      step="100"
                      value={targetTFlops}
                      onChange={(e) => setTargetTFlops(+e.target.value)}
                      className="w-full accent-cyan-500 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Tape-Out Quotation</h4>
                    <div className="space-y-2 text-xs font-mono">
                      <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Mask Set & Wafer Shards:</span>
                        <span className="font-bold text-amber-300">${tapeoutCost.toLocaleString()}</span>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Fab Turnaround Time:</span>
                        <span className="font-bold text-cyan-300">30 calendar days</span>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                        <span className="text-slate-400">Initial Pilot Batch:</span>
                        <span className="font-bold text-emerald-400">16 Custom Chips</span>
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={!canAffordAsic}
                    onClick={handleLaunchTapeout}
                    className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      canAffordAsic
                        ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white shadow-xl shadow-amber-500/25 ring-1 ring-amber-400/40'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <Cpu className="w-4 h-4" />
                    <span>Launch Pilot Tape-Out Run (${tapeoutCost.toLocaleString()})</span>
                  </button>
                </div>
              </div>

              {/* Active & Completed Custom ASICs */}
              {gameState.customAsics.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Custom Silicon Portfolio</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {gameState.customAsics.map((asic) => (
                      <div key={asic.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-4">
                        <GpuCardVisual cardId="custom_asic" size="md" customChipName={asic.name} />
                        <div className="flex-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{asic.name}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                              asic.isTapedOut ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' : 'bg-amber-950 text-amber-300 border border-amber-700'
                            }`}>
                              {asic.isTapedOut ? 'Fabricated & Active' : `Fab in progress (${asic.tapeoutDaysRemaining}d)`}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-1">
                            {asic.fabPartner} · {asic.targetTFlops} TFLOPs · {asic.producedChipsCount} chips in cluster
                          </div>
                          {asic.isTapedOut && onInspectAsicWafer && (
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playClick();
                                onInspectAsicWafer(asic.id);
                              }}
                              className="mt-2 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-[11px] font-medium text-indigo-200 cursor-pointer transition-colors"
                            >
                              Inspect Wafer Die →
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STANDARD GPU CATALOG & FLEET MANAGEMENT */
            <div className="space-y-4">
              {/* Interactive Dual-Fan Thermal Rack & Overclock Controls */}
              {onSetPowerMode && onUpgradeCooling && (
                <GpuRackPanel
                  gameState={gameState}
                  onSetPowerMode={onSetPowerMode}
                  onUpgradeCooling={onUpgradeCooling}
                  onTriggerBlackoutDrill={onTriggerBlackoutDrill}
                />
              )}
              {getGpuCatalogPriceMultiplier(gameState) > 1.01 && (
                <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-xs font-mono text-amber-200">
                  Market Alert: Global foundry supply crunch is raising new GPU spot prices by +{Math.round((getGpuCatalogPriceMultiplier(gameState) - 1) * 100)}%.
                </div>
              )}

              {/* Bulk Order Quantity Selector Bar */}
              <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-950 border border-emerald-700/40 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Bulk Order Quantity</span>
                      {bulkQty >= 8 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-600/60 text-emerald-300 text-[10px] font-mono font-bold">
                          {bulkQty >= 32 ? '10% VOLUME OFF' : '5% VOLUME OFF'}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Discounts: 5% off x8+ · 10% off x32+ on purchases
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  {[1, 4, 8, 16, 32, 64].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setBulkQty(q);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer transition-all ${
                        bulkQty === q
                          ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      x{q}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={256}
                    value={bulkQty}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(256, Math.floor(Number(e.target.value) || 1)));
                      setBulkQty(val);
                    }}
                    aria-label="Custom GPU quantity"
                    className="w-16 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-center text-cyan-300 font-bold focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCatalog.map((hw) => {
                const ownedEntry = gameState.hardwareInventory.find((h) => h.hardwareId === hw.id);
                const ownedCount = ownedEntry?.quantityOwned || 0;
                const rentedCount = ownedEntry?.quantityRented || 0;
                const healthPercent = ownedEntry?.healthPercent ?? 100;
                const priceMult = getGpuCatalogPriceMultiplier(gameState);
                const unitBuyCost = Math.round(hw.buyCost * priceMult);
                const bulkBuy = calculateBulkGpuCost(unitBuyCost, bulkQty);
                const canAffordBuy = gameState.infiniteCash || gameState.cash >= bulkBuy.totalCost;
                const maxAffordable = gameState.infiniteCash
                  ? 64
                  : Math.max(0, Math.min(256, Math.floor(gameState.cash / Math.max(1, unitBuyCost))));
                const resaleValue = ownedEntry ? calculateHardwareResaleValue(hw, ownedEntry) : hw.resaleValue;
                const sellQty = Math.min(bulkQty, ownedCount);
                const returnQty = Math.min(bulkQty, rentedCount);
                const refurbishCost = ownedEntry ? calculateRefurbishCost(hw, ownedEntry) : 0;

                return (
                  <div
                    key={hw.id}
                    className="p-5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition-all space-y-4"
                  >
                    {/* Header with Physical Graphic Card Visual */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {/* PHYSICAL GRAPHIC CARD VISUAL IN FRONT OF NAME */}
                        <GpuCardVisual cardId={hw.id} size="md" supplier={hw.supplier} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-white">{hw.name}</h4>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/60 uppercase">
                              {hw.architectureName}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">
                            {hw.vramGb}GB HBM · {hw.memoryBandwidthTb} TB/s · {hw.interconnect}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                        Gen {hw.generationYear}
                      </span>
                    </div>

                    {/* Semiconductor Metrics Grid */}
                    <div className="grid grid-cols-3 gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
                      <div>
                        <div className="text-[10px] text-slate-500">Dense FLOPs</div>
                        <div className="font-bold text-cyan-300">{hw.teraFlops} TFLOPs</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">FP8 Sparsity</div>
                        <div className="font-bold text-purple-300">{hw.fp8Flops || hw.teraFlops} TFLOPs</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Thermal TDP</div>
                        <div className="font-bold text-slate-200">{hw.powerWatts}W</div>
                      </div>
                    </div>

                    {/* Fleet presence & Lifespan Degradation Bar */}
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-400">Cluster Status:</span>
                        <span className="font-bold text-emerald-300">
                          {ownedCount} Owned · {rentedCount} Rented ({ownedCount + rentedCount} total)
                        </span>
                      </div>
                      {ownedCount > 0 && (
                        <div className="pt-1 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono">
                          <span className="text-slate-400 flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Hardware Health:</span>
                          </span>
                          <span className={healthPercent >= 90 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                            {healthPercent}% (Gentle Lifespan)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Acquisition & Disposal Actions */}
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        {/* Buy Physical Node(s) */}
                        <button
                          disabled={!canAffordBuy}
                          onClick={() => {
                            soundManager.playCoin();
                            onBuyHardware(hw.id, bulkQty);
                          }}
                          className={`p-2.5 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                            canAffordBuy
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <Plus className="w-3.5 h-3.5" /> Buy x{bulkQty} {bulkBuy.discountPct > 0 ? `(-${bulkBuy.discountPct}%)` : ''}
                          </span>
                          <span className="text-[11px] font-mono opacity-90">${bulkBuy.totalCost.toLocaleString()}</span>
                        </button>

                        {/* Rent Cloud Node(s) */}
                        <button
                          onClick={() => {
                            soundManager.playClick();
                            onRentHardware(hw.id, bulkQty);
                          }}
                          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 hover:text-white text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer shadow"
                        >
                          <span>Rent x{bulkQty} Cloud</span>
                          <span className="text-[11px] font-mono text-cyan-300">
                            ${(hw.monthlyRent * bulkQty).toLocaleString()}/mo
                          </span>
                        </button>
                      </div>

                      {/* Quick Max Buy */}
                      {maxAffordable > 1 && maxAffordable !== bulkQty && (
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playCoin();
                            onBuyHardware(hw.id, maxAffordable);
                          }}
                          className="w-full py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-700/50 text-emerald-300 text-[11px] font-mono font-bold cursor-pointer transition-all"
                        >
                          Buy Max Affordable: x{maxAffordable} {hw.name} (${calculateBulkGpuCost(unitBuyCost, maxAffordable).totalCost.toLocaleString()})
                        </button>
                      )}

                      {/* Sell & Return Controls */}
                      {(ownedCount > 0 || rentedCount > 0) && (
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
                          {ownedCount > 0 ? (
                            <button
                              onClick={() => {
                                soundManager.playCoin();
                                onSellHardware(hw.id, sellQty);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-700/60 text-rose-300 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                              <span>Sell x{sellQty} (+${(resaleValue * sellQty).toLocaleString()})</span>
                            </button>
                          ) : (
                            <div />
                          )}

                          {rentedCount > 0 && (
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                onReturnRentedHardware(hw.id, returnQty);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-950/60 hover:bg-amber-900 border border-amber-700/60 text-amber-300 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                              <span>Return x{returnQty} (-${(hw.monthlyRent * returnQty).toLocaleString()}/mo)</span>
                            </button>
                          )}

                          {/* Refurbish degraded hardware */}
                          {ownedCount > 0 && healthPercent < 95 && (() => {
                            const canAffordRefurb = gameState.infiniteCash || gameState.cash >= refurbishCost;
                            return (
                              <button
                                disabled={!canAffordRefurb}
                                onClick={() => {
                                  if (!canAffordRefurb) return;
                                  soundManager.playClick();
                                  onRefurbishHardware(hw.id);
                                }}
                                className={`col-span-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 transition-all ${
                                  canAffordRefurb
                                    ? 'bg-indigo-950/60 hover:bg-indigo-900 border-indigo-700/60 text-indigo-300 cursor-pointer'
                                    : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <Wrench className="w-3.5 h-3.5" />
                                <span>Service &amp; Refurbish to 100% (${refurbishCost.toLocaleString()})</span>
                              </button>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
