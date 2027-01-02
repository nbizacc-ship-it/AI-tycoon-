import React, { useMemo, useState } from 'react';
import {
  DeviceBodyStyle,
  DeviceBoxStyle,
  DeviceCameraLayout,
  DeviceIconStyle,
  DeviceInternalSpecs,
  DeviceMaterial,
  DeviceSpeakerStyle,
  DeviceVisualConfig,
  GameState,
  HardwareCategory,
  HardwareDevice,
} from '../simulation/types';
import {
  HARDWARE_CATEGORIES,
  HARDWARE_FINISH_SWATCHES,
  HARDWARE_MATERIALS,
  INTERNAL_PART_META,
  OS_ACCENT_OPTIONS,
  calculateHardwareStats,
  createDefaultDeviceVisual,
  createDefaultInternalSpecs,
  createHardwareDevice,
} from '../simulation/devicesTycoon';
import { DeviceShowroom, DEVICE_STUDIO_RENDERS, ShowroomViewMode } from './DeviceShowroom';
import { soundManager } from '../sound/audio';
import {
  X,
  Palette,
  Cpu,
  Thermometer,
  MonitorSmartphone,
  Tag,
  Layers,
  ChevronLeft,
  ChevronRight,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Star,
} from 'lucide-react';

type StudioTab = 'design' | 'internals' | 'thermal' | 'os' | 'launch' | 'lineup';

interface DeviceStudioModalProps {
  gameState: GameState;
  onClose: () => void;
  onLaunchDevice: (device: HardwareDevice, initialBatchCost: number) => boolean;
  onPatchDevice: (deviceId: string, complaintId: string) => void;
}

const BODY_STYLES: DeviceBodyStyle[] = ['rounded', 'squared', 'sculpted', 'monolith'];
const CAMERA_LAYOUTS: DeviceCameraLayout[] = ['single', 'dual_vertical', 'triple_island', 'quad_matrix', 'visor_bar'];
const SPEAKER_STYLES: DeviceSpeakerStyle[] = ['minimal_slit', 'acoustic_mesh', 'dual_grille', 'finned_vent'];
const BOX_STYLES: DeviceBoxStyle[] = ['matte_black', 'pearl_white', 'titanium_edition', 'cyber_blue'];
const ICON_STYLES: DeviceIconStyle[] = ['squircle', 'circle', 'rounded', 'minimal'];
const MATERIALS = Object.keys(HARDWARE_MATERIALS) as DeviceMaterial[];

const CYCLE = <T,>(arr: T[], cur: T, dir: -1 | 1): T => {
  const idx = arr.indexOf(cur);
  return arr[(idx + dir + arr.length) % arr.length];
};

const LABEL_MAP: Record<string, string> = {
  rounded: 'Rounded',
  squared: 'Squared',
  sculpted: 'Sculpted',
  monolith: 'Monolith',
  single: 'Single Lens',
  dual_vertical: 'Dual Vertical',
  triple_island: 'Triple Island',
  quad_matrix: 'Quad Matrix',
  visor_bar: 'Visor Bar',
  minimal_slit: 'Minimal Slit',
  acoustic_mesh: 'Acoustic Mesh',
  dual_grille: 'Dual Grille',
  finned_vent: 'Finned Vent',
  matte_black: 'Matte Black',
  pearl_white: 'Pearl White',
  titanium_edition: 'Titanium Ed.',
  cyber_blue: 'Cyber Blue',
  squircle: 'Squircle',
  circle: 'Circle',
  minimal: 'Minimal',
};

const ArrowRow: React.FC<{
  label: string;
  value: string;
  onPrev: () => void;
  onNext: () => void;
}> = ({ label, value, onPrev, onNext }) => (
  <div className="space-y-1">
    <div className="dt-display text-[11px] font-semibold uppercase tracking-wider text-white/80">
      {label}
    </div>
    <div className="dt-stepper-bar rounded-lg h-9 flex items-center justify-between px-1">
      <button
        type="button"
        onClick={() => {
          soundManager.playClick();
          onPrev();
        }}
        className="w-7 h-7 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
        aria-label={`Previous ${label}`}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="dt-display text-sm font-semibold text-white truncate px-2">
        {value}
      </span>
      <button
        type="button"
        onClick={() => {
          soundManager.playClick();
          onNext();
        }}
        className="w-7 h-7 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
        aria-label={`Next ${label}`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ label, checked, onToggle }) => (
  <button
    type="button"
    onClick={() => {
      soundManager.playClick();
      onToggle();
    }}
    className="w-full flex items-center justify-between py-1.5 cursor-pointer group"
  >
    <span className="dt-display text-sm font-semibold uppercase tracking-wide text-white/90 group-hover:text-white">
      {label}
    </span>
    <span
      className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
        checked ? 'bg-white' : 'bg-white/25'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full shadow-md transition-transform ${
          checked ? 'translate-x-5 bg-orange-500' : 'translate-x-0 bg-white/90'
        }`}
      />
    </span>
  </button>
);

const StatBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between dt-display text-xs font-semibold uppercase tracking-wider">
      <span className="text-white/85">{label}</span>
      <span className="font-mono text-[11px] text-white tabular-nums">{Math.round(value)}</span>
    </div>
    <div className="h-1.5 rounded-full bg-black/35 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${Math.min(100, Math.max(4, value))}%`, background: color }}
      />
    </div>
  </div>
);

export const DeviceStudioModal: React.FC<DeviceStudioModalProps> = ({
  gameState,
  onClose,
  onLaunchDevice,
  onPatchDevice,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('design');
  const [viewMode, setViewMode] = useState<ShowroomViewMode>('tilt');

  const [category, setCategory] = useState<HardwareCategory>('smartphone');
  const [deviceName, setDeviceName] = useState<string>(`${gameState.companyName.split(' ')[0]} Phone One`);
  const [version, setVersion] = useState<number>(1);
  const [parentDeviceId, setParentDeviceId] = useState<string | undefined>(undefined);
  const [visual, setVisual] = useState<DeviceVisualConfig>(() => createDefaultDeviceVisual());
  const [internals, setInternals] = useState<DeviceInternalSpecs>(() => createDefaultInternalSpecs());
  const [selectedModelId, setSelectedModelId] = useState<string>(
    gameState.trainedModels[gameState.trainedModels.length - 1]?.id || ''
  );
  const [retailPrice, setRetailPrice] = useState<number>(899);
  const [batchTarget, setBatchTarget] = useState<number>(600);
  const [selectedReviewDeviceId, setSelectedReviewDeviceId] = useState<string>(
    (gameState.hardwareDevices || [])[(gameState.hardwareDevices || []).length - 1]?.id || ''
  );

  const shippedDevices = gameState.hardwareDevices || [];
  const linkedModel = useMemo(
    () => gameState.trainedModels.find((m) => m.id === selectedModelId),
    [gameState.trainedModels, selectedModelId]
  );

  const stats = useMemo(
    () => calculateHardwareStats(category, visual, internals, linkedModel),
    [category, visual, internals, linkedModel]
  );

  const initialProductionCost = stats.bomUnitCost * batchTarget;
  const unitMargin = retailPrice - stats.bomUnitCost;
  const marginPct = retailPrice > 0 ? Math.round((unitMargin / retailPrice) * 100) : 0;
  const canAfford = gameState.infiniteCash || gameState.cash >= initialProductionCost;

  const selectedReviewDevice =
    shippedDevices.find((d) => d.id === selectedReviewDeviceId) || shippedDevices[shippedDevices.length - 1];

  const handleSelectTab = (tab: StudioTab) => {
    soundManager.playClick();
    setActiveTab(tab);
    if (tab === 'thermal') setViewMode('thermal');
    else if (tab === 'os') setViewMode('os');
    else if (tab === 'design') setViewMode('tilt');
  };

  const handleSelectCategory = (nextCat: HardwareCategory) => {
    soundManager.playClick();
    setCategory(nextCat);
    const meta = HARDWARE_CATEGORIES[nextCat];
    const prefix = gameState.companyName.split(' ')[0] || 'Apex';
    setDeviceName(
      nextCat === 'smartphone'
        ? `${prefix} Phone One`
        : nextCat === 'home_hub'
        ? `${prefix} Home Hub`
        : nextCat === 'edge_pc'
        ? `${prefix} Edge Box`
        : `${prefix} Desk Bot`
    );
    setRetailPrice(meta.defaultPrice);
    setBatchTarget(Math.max(150, Math.round(meta.baseDemandUnits * 0.45)));
    setVersion(1);
    setParentDeviceId(undefined);
    if (viewMode === 'os' && nextCat === 'edge_pc') setViewMode('tilt');
  };

  const handleStartV2 = (dev: HardwareDevice) => {
    soundManager.playClick();
    setCategory(dev.category);
    setDeviceName(`${dev.name.replace(/\sv\d+$/i, '')} v${dev.version + 1}`);
    setVersion(dev.version + 1);
    setParentDeviceId(dev.id);
    setVisual({ ...dev.visual, osTheme: { ...dev.visual.osTheme } });
    setInternals({ ...dev.internals });
    setSelectedModelId(dev.modelId);
    setRetailPrice(dev.retailPrice);
    setBatchTarget(dev.monthlyBatchTarget);
    setActiveTab('design');
    setViewMode('tilt');
  };

  const handleLaunch = () => {
    const created = createHardwareDevice({
      name: deviceName,
      category,
      visual,
      internals,
      retailPrice,
      monthlyBatchTarget: batchTarget,
      model: linkedModel,
      date: gameState.currentDate,
      version,
      parentDeviceId,
    });
    const ok = onLaunchDevice(created, initialProductionCost);
    if (ok) {
      soundManager.playSuccess();
      setSelectedReviewDeviceId(created.id);
      setActiveTab('lineup');
      setVersion(1);
      setParentDeviceId(undefined);
    }
  };

  const bgClass =
    activeTab === 'internals'
      ? 'dt-bg-studio-internals'
      : activeTab === 'thermal'
      ? 'dt-bg-studio-thermal'
      : activeTab === 'launch' || activeTab === 'lineup'
      ? 'dt-bg-studio-blueprint'
      : 'dt-bg-studio-design';

  const navTabs: { id: StudioTab; label: string; icon: React.ReactNode }[] = [
    { id: 'design', label: 'Design', icon: <Palette className="w-4 h-4" /> },
    { id: 'internals', label: 'Internals', icon: <Cpu className="w-4 h-4" /> },
    { id: 'thermal', label: 'Thermal', icon: <Thermometer className="w-4 h-4" /> },
    { id: 'os', label: 'OS & Box', icon: <MonitorSmartphone className="w-4 h-4" /> },
    { id: 'launch', label: 'Price', icon: <Tag className="w-4 h-4" /> },
    { id: 'lineup', label: `Lineup (${shippedDevices.length})`, icon: <Layers className="w-4 h-4" /> },
  ];

  const categories: { id: HardwareCategory; label: string }[] = [
    { id: 'smartphone', label: 'Phone' },
    { id: 'home_hub', label: 'AI Hub' },
    { id: 'edge_pc', label: 'Edge PC' },
    { id: 'ai_robot', label: 'AI Robot' },
  ];

  return (
    <div className="modal-backdrop-fit fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-1 sm:p-3">
      <div className={`modal-shell-fit relative w-full max-w-6xl h-[94dvh] sm:h-[90vh] rounded-2xl overflow-hidden flex flex-col text-white border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.85)] transition-colors duration-300 ${bgClass}`}>
        {/* Top Authentic Devices Tycoon Strip */}
        <div className="modal-header-fit h-12 sm:h-14 px-3 sm:px-5 bg-black/30 backdrop-blur-md border-b border-white/12 flex items-center justify-between gap-3 shrink-0">
          {/* Icon Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {navTabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTab(t.id)}
                  title={t.label}
                  className={`h-9 px-2.5 sm:px-3 rounded-lg flex items-center gap-1.5 dt-display text-xs sm:text-sm font-semibold uppercase whitespace-nowrap shrink-0 cursor-pointer border transition-all ${
                    active ? 'dt-tab-active' : 'bg-transparent border-transparent text-white/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t.icon}
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Name + Price + CREATE + Close */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-white">
              <span className="dt-display text-base font-bold truncate max-w-[160px]">{deviceName}</span>
              <span className="text-white/40">|</span>
              <span className="dt-display text-base font-bold text-amber-300 tabular-nums">${stats.bomUnitCost}</span>
            </div>
            <button
              type="button"
              onClick={handleLaunch}
              disabled={!canAfford}
              className={`h-9 px-4 sm:px-6 rounded-lg dt-display text-sm sm:text-base font-bold uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
                canAfford
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200/60 cursor-pointer shadow-[0_4px_16px_rgba(16,185,129,0.45)]'
                  : 'bg-white/15 border-white/20 text-white/45 cursor-not-allowed'
              }`}
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Device Studio"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        {activeTab === 'lineup' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Left Lineup List */}
            <div className="md:col-span-4 space-y-2">
              <h3 className="dt-display text-sm font-bold uppercase tracking-wider text-white/75 mb-2">
                Shipped Lineup ({shippedDevices.length})
              </h3>
              {shippedDevices.length === 0 ? (
                <div className="dt-well rounded-xl p-5 text-sm text-white/70">
                  No hardware launched yet. Customize your flagship and press <strong>CREATE</strong> to ship it to all 6 regions and get press reviews.
                </div>
              ) : (
                shippedDevices.map((dev) => {
                  const active = selectedReviewDevice?.id === dev.id;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setSelectedReviewDeviceId(dev.id);
                      }}
                      className={`w-full rounded-xl p-2.5 flex items-center gap-3 text-left border cursor-pointer transition-colors ${
                        active ? 'bg-white/18 border-orange-300/70' : 'bg-white/8 border-white/12 hover:bg-white/14'
                      }`}
                    >
                      <img
                        src={DEVICE_STUDIO_RENDERS[dev.category]}
                        alt={dev.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover shrink-0 border border-white/15"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="dt-display text-base font-bold leading-tight truncate">
                          {dev.name} <span className="text-white/55 text-xs">v{dev.version}</span>
                        </div>
                        <div className="text-[11px] font-mono text-white/70">
                          ${dev.retailPrice} · {dev.unitsSoldLastMonth} sold/mo
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-mono text-sm font-bold text-amber-300 shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-300" />
                        {dev.reviewScore.toFixed(1)}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Review & Patch Inspector */}
            <div className="md:col-span-8 space-y-4">
              {selectedReviewDevice && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                    <div>
                      <div className="dt-display text-2xl font-bold text-white">
                        {selectedReviewDevice.name}
                      </div>
                      <div className="text-xs font-mono text-white/70">
                        Avg Review {selectedReviewDevice.reviewScore.toFixed(1)}/10 · Revenue ${selectedReviewDevice.revenueLastMonth.toLocaleString()}/mo · {selectedReviewDevice.complaints.filter((c) => !c.patched).length} open complaints
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStartV2(selectedReviewDevice)}
                      className="px-4 py-2 rounded-lg dt-tab-active dt-display text-sm font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Design v{selectedReviewDevice.version + 1} Revision
                    </button>
                  </div>

                  {/* 4 Media Outlets */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedReviewDevice.outletReviews.map((r) => (
                      <div key={r.outletId} className="dt-card rounded-xl p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="dt-display text-base font-bold">{r.outletName}</span>
                          <span className="dt-display text-xl font-bold text-amber-300 tabular-nums">
                            {r.score.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-xs text-white/75 leading-relaxed">{r.verdict}</p>
                        {r.deltas.slice(0, 2).map((d, i) => (
                          <div key={i} className="flex justify-between text-[11px] font-mono">
                            <span className="text-white/65 truncate pr-2">{d.label}</span>
                            <span className={d.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                              {d.delta >= 0 ? `+${d.delta.toFixed(1)}` : d.delta.toFixed(1)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* User Complaints & Patching */}
                  <div className="space-y-2">
                    <h4 className="dt-display text-sm font-bold uppercase tracking-wider text-white/80">
                      User Feedback &amp; Firmware Patches
                    </h4>
                    {selectedReviewDevice.complaints.length === 0 ? (
                      <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Zero reported flaws — clean launch!
                      </div>
                    ) : (
                      selectedReviewDevice.complaints.map((c) => (
                        <div
                          key={c.id}
                          className="dt-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold flex items-center gap-1.5">
                              {c.patched ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                              <span className={c.patched ? 'line-through text-white/50' : 'text-white'}>
                                {c.title}
                              </span>
                            </div>
                            <div className="text-[11px] text-white/65 mt-0.5">{c.detail}</div>
                          </div>
                          {c.patchable && !c.patched && (
                            <button
                              type="button"
                              onClick={() => onPatchDevice(selectedReviewDevice.id, c.id)}
                              className="px-3 py-1.5 rounded-lg bg-sky-500/85 hover:bg-sky-400 text-slate-950 dt-display text-xs font-bold uppercase flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Wrench className="w-3 h-3" />
                              Patch (${c.patchCost.toLocaleString()})
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* Authentic 3-Column Full-Bleed Devices Tycoon Studio Stage */
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            {/* LEFT: Clean Stat Bars + 4 Device Categories (No Card Boxes!) */}
            <div className="md:col-span-3 p-3 sm:p-5 [@media(max-height:540px)]:p-2.5 flex flex-col justify-between gap-2 overflow-y-auto bg-black/15">
              <div className="space-y-2.5 [@media(max-height:540px)]:space-y-1.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-1.5 [@media(max-height:540px)]:gap-1">
                  {categories.map((c) => {
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCategory(c.id)}
                        className={`py-1.5 [@media(max-height:540px)]:py-1 rounded-md dt-display text-xs font-bold uppercase border cursor-pointer transition-colors ${
                          active ? 'dt-tab-active' : 'dt-tab-idle'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5 [@media(max-height:540px)]:space-y-1.5 pt-1">
                  <StatBar label="Performance" value={stats.performanceScore} color="linear-gradient(90deg,#22d3ee,#3b82f6)" />
                  <StatBar label="Thermal" value={stats.thermalScore} color="linear-gradient(90deg,#10b981,#eab308)" />
                  <StatBar label="Battery" value={stats.batteryScore} color="linear-gradient(90deg,#34d399,#22d3ee)" />
                  <StatBar label="Design" value={stats.designScore} color="linear-gradient(90deg,#f472b6,#a78bfa)" />
                  <StatBar label="AI Power" value={linkedModel ? linkedModel.benchmarks.overallScore : 42} color="linear-gradient(90deg,#fb923c,#fbbf24)" />
                </div>
              </div>

              <div className="pt-2 [@media(max-height:540px)]:pt-1.5 border-t border-white/15 flex items-center justify-between font-mono text-xs tabular-nums shrink-0">
                <div>
                  <div className="text-[10px] text-white/60 uppercase leading-none">Unit BOM</div>
                  <div className="dt-display text-xl [@media(max-height:540px)]:text-lg font-bold text-white leading-tight">${stats.bomUnitCost}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-white/60 uppercase leading-none">Margin</div>
                  <div className={`dt-display text-xl [@media(max-height:540px)]:text-lg font-bold leading-tight ${unitMargin >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {marginPct}%
                  </div>
                </div>
              </div>
            </div>

            {/* CENTER: Photorealistic Floating Hardware Studio Render */}
            <div className="md:col-span-5 relative flex flex-col items-center justify-center p-2 sm:p-4 min-h-[210px] [@media(max-height:540px)]:min-h-[160px] overflow-hidden">
              <DeviceShowroom
                deviceName={deviceName}
                companyName={gameState.companyName}
                category={category}
                visual={visual}
                thermalScore={stats.thermalScore}
                version={version}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
              />
            </div>

            {/* RIGHT: Clean Arrow Steppers & Toggles (Matching Real Devices Tycoon Controls) */}
            <div className="md:col-span-4 p-3 sm:p-5 overflow-y-auto space-y-3 bg-black/22 backdrop-blur-sm border-t md:border-t-0 md:border-l border-white/12">
              {activeTab === 'design' && (
                <>
                  <h3 className="dt-display text-xl font-bold uppercase tracking-wider text-white">
                    External Design
                  </h3>
                  <div className="space-y-1">
                    <label className="dt-display text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      Device Name
                    </label>
                    <input
                      type="text"
                      value={deviceName}
                      onChange={(e) => setDeviceName(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-white/12 border border-white/20 text-white text-sm font-semibold focus:outline-none focus:border-sky-300"
                    />
                  </div>

                  {/* Finish Swatches */}
                  <div className="space-y-1.5">
                    <div className="dt-display text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      Color Finish · {visual.colorName}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {HARDWARE_FINISH_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() => {
                            soundManager.playClick();
                            setVisual((v) => ({ ...v, colorName: sw.name, colorHex: sw.hex }));
                          }}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                            visual.colorHex === sw.hex ? 'border-white scale-110 shadow-lg' : 'border-white/30'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <ArrowRow
                    label="Chassis Material"
                    value={(() => {
                      const mat = HARDWARE_MATERIALS.find((m) => m.id === visual.material) || HARDWARE_MATERIALS[0];
                      return `${mat.label} (+$${mat.costDelta})`;
                    })()}
                    onPrev={() => setVisual((v) => ({ ...v, material: CYCLE(MATERIALS, v.material, -1) }))}
                    onNext={() => setVisual((v) => ({ ...v, material: CYCLE(MATERIALS, v.material, 1) }))}
                  />
                  <ArrowRow
                    label="Body Silhouette"
                    value={LABEL_MAP[visual.bodyStyle]}
                    onPrev={() => setVisual((v) => ({ ...v, bodyStyle: CYCLE(BODY_STYLES, v.bodyStyle, -1) }))}
                    onNext={() => setVisual((v) => ({ ...v, bodyStyle: CYCLE(BODY_STYLES, v.bodyStyle, 1) }))}
                  />
                  <ArrowRow
                    label="Camera / Sensor Array"
                    value={LABEL_MAP[visual.cameraLayout]}
                    onPrev={() => {
                      setViewMode('back');
                      setVisual((v) => ({ ...v, cameraLayout: CYCLE(CAMERA_LAYOUTS, v.cameraLayout, -1) }));
                    }}
                    onNext={() => {
                      setViewMode('back');
                      setVisual((v) => ({ ...v, cameraLayout: CYCLE(CAMERA_LAYOUTS, v.cameraLayout, 1) }));
                    }}
                  />
                  <ArrowRow
                    label="Speaker & Vent Grille"
                    value={LABEL_MAP[visual.speakerStyle]}
                    onPrev={() => setVisual((v) => ({ ...v, speakerStyle: CYCLE(SPEAKER_STYLES, v.speakerStyle, -1) }))}
                    onNext={() => setVisual((v) => ({ ...v, speakerStyle: CYCLE(SPEAKER_STYLES, v.speakerStyle, 1) }))}
                  />
                  <ToggleRow
                    label="Ambient LED Ring"
                    checked={visual.ledAccent}
                    onToggle={() => setVisual((v) => ({ ...v, ledAccent: !v.ledAccent }))}
                  />
                </>
              )}

              {activeTab === 'internals' && (
                <>
                  <h3 className="dt-display text-xl font-bold uppercase tracking-wider text-white">
                    6-Part Engineering
                  </h3>
                  <div className="space-y-1">
                    <label className="dt-display text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      Linked AI Model
                    </label>
                    <select
                      value={selectedModelId}
                      onChange={(e) => setSelectedModelId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg bg-slate-900/75 border border-white/20 text-white text-xs"
                    >
                      <option value="">Base On-Device AI (42/100)</option>
                      {gameState.trainedModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.benchmarks.overallScore}/100)
                        </option>
                      ))}
                    </select>
                  </div>
                  {(Object.keys(INTERNAL_PART_META) as (keyof DeviceInternalSpecs)[]).map((key) => {
                    const meta = INTERNAL_PART_META[key];
                    const tier = internals[key];
                    return (
                      <ArrowRow
                        key={key}
                        label={meta.label}
                        value={`T${tier} · ${meta.tierLabels[tier - 1]} ($${meta.tierCosts[tier - 1]})`}
                        onPrev={() =>
                          setInternals((prev) => ({
                            ...prev,
                            [key]: Math.max(1, prev[key] - 1) as 1 | 2 | 3 | 4 | 5,
                          }))
                        }
                        onNext={() =>
                          setInternals((prev) => ({
                            ...prev,
                            [key]: Math.min(5, prev[key] + 1) as 1 | 2 | 3 | 4 | 5,
                          }))
                        }
                      />
                    );
                  })}
                </>
              )}

              {activeTab === 'thermal' && (
                <>
                  <h3 className="dt-display text-xl font-bold uppercase tracking-wider text-white">
                    Thermals &amp; Cooling
                  </h3>
                  <ArrowRow
                    label="Cooling System"
                    value={`T${internals.coolingTier} · ${INTERNAL_PART_META.coolingTier.tierLabels[internals.coolingTier - 1]}`}
                    onPrev={() =>
                      setInternals((p) => ({ ...p, coolingTier: Math.max(1, p.coolingTier - 1) as 1 | 2 | 3 | 4 | 5 }))
                    }
                    onNext={() =>
                      setInternals((p) => ({ ...p, coolingTier: Math.min(5, p.coolingTier + 1) as 1 | 2 | 3 | 4 | 5 }))
                    }
                  />
                  <ArrowRow
                    label="NPU Power Tier"
                    value={`T${internals.npuTier} · ${INTERNAL_PART_META.npuTier.tierLabels[internals.npuTier - 1]}`}
                    onPrev={() =>
                      setInternals((p) => ({ ...p, npuTier: Math.max(1, p.npuTier - 1) as 1 | 2 | 3 | 4 | 5 }))
                    }
                    onNext={() =>
                      setInternals((p) => ({ ...p, npuTier: Math.min(5, p.npuTier + 1) as 1 | 2 | 3 | 4 | 5 }))
                    }
                  />
                  <div className="space-y-1">
                    <div className="flex justify-between dt-display text-xs font-semibold uppercase">
                      <span>Bezel Frame Width</span>
                      <span className="font-mono">{visual.bezelMm.toFixed(1)} mm</span>
                    </div>
                    <input
                      type="range"
                      min="0.8"
                      max="5.0"
                      step="0.2"
                      value={visual.bezelMm}
                      onChange={(e) => setVisual((v) => ({ ...v, bezelMm: +e.target.value }))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <p className="text-xs text-white/75 leading-relaxed pt-1">
                    Watch the live NPU thermal die peak on the center stage. Pairing a high NPU tier with weak cooling triggers throttling complaints at launch.
                  </p>
                  {stats.warnings.length > 0 && (
                    <div className="space-y-1 pt-2 border-t border-white/15">
                      {stats.warnings.map((w, idx) => (
                        <div key={idx} className="text-xs text-amber-300 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'os' && (
                <>
                  <h3 className="dt-display text-xl font-bold uppercase tracking-wider text-white">
                    OS &amp; Packaging
                  </h3>
                  <div className="space-y-1.5">
                    <div className="dt-display text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      OS Accent Color
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {OS_ACCENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.label}
                          onClick={() => {
                            soundManager.playClick();
                            setViewMode('os');
                            setVisual((v) => ({ ...v, osTheme: { ...v.osTheme, accent: opt.id } }));
                          }}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            visual.osTheme.accent === opt.id ? 'border-white scale-110' : 'border-white/30'
                          }`}
                          style={{ backgroundColor: opt.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <ArrowRow
                    label="Surface Theme"
                    value={visual.osTheme.surface === 'dark' ? 'Dark Mode' : 'Light Mode'}
                    onPrev={() => {
                      setViewMode('os');
                      setVisual((v) => ({
                        ...v,
                        osTheme: { ...v.osTheme, surface: v.osTheme.surface === 'dark' ? 'light' : 'dark' },
                      }));
                    }}
                    onNext={() => {
                      setViewMode('os');
                      setVisual((v) => ({
                        ...v,
                        osTheme: { ...v.osTheme, surface: v.osTheme.surface === 'dark' ? 'light' : 'dark' },
                      }));
                    }}
                  />
                  <ArrowRow
                    label="Icon Geometry"
                    value={LABEL_MAP[visual.osTheme.iconStyle]}
                    onPrev={() => {
                      setViewMode('os');
                      setVisual((v) => ({ ...v, osTheme: { ...v.osTheme, iconStyle: CYCLE(ICON_STYLES, v.osTheme.iconStyle, -1) } }));
                    }}
                    onNext={() => {
                      setViewMode('os');
                      setVisual((v) => ({ ...v, osTheme: { ...v.osTheme, iconStyle: CYCLE(ICON_STYLES, v.osTheme.iconStyle, 1) } }));
                    }}
                  />
                  <ArrowRow
                    label="Retail Box Finish"
                    value={LABEL_MAP[visual.boxStyle]}
                    onPrev={() => {
                      setViewMode('box');
                      setVisual((v) => ({ ...v, boxStyle: CYCLE(BOX_STYLES, v.boxStyle, -1) }));
                    }}
                    onNext={() => {
                      setViewMode('box');
                      setVisual((v) => ({ ...v, boxStyle: CYCLE(BOX_STYLES, v.boxStyle, 1) }));
                    }}
                  />
                </>
              )}

              {activeTab === 'launch' && (
                <>
                  <h3 className="dt-display text-xl font-bold uppercase tracking-wider text-white">
                    Pricing &amp; Batch Target
                  </h3>
                  <div className="space-y-1.5">
                    <div className="flex justify-between dt-display text-sm font-bold">
                      <span>RETAIL PRICE</span>
                      <span className="text-emerald-300 font-mono">${retailPrice.toLocaleString()}</span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(199, Math.round(stats.bomUnitCost * 0.8))}
                      max={Math.round(stats.fairRetailPrice * 1.9)}
                      step={20}
                      value={retailPrice}
                      onChange={(e) => setRetailPrice(+e.target.value)}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                    <div className="text-[11px] font-mono text-white/70">
                      Fair Value: ${stats.fairRetailPrice.toLocaleString()} · Profit/Unit: ${unitMargin}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between dt-display text-sm font-bold">
                      <span>MONTHLY BATCH</span>
                      <span className="text-sky-300 font-mono">{batchTarget.toLocaleString()} units</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={4000}
                      step={50}
                      value={batchTarget}
                      onChange={(e) => setBatchTarget(+e.target.value)}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                    <div className="text-[11px] font-mono text-white/70">
                      Upfront Batch Cost: ${initialProductionCost.toLocaleString()}
                    </div>
                  </div>

                  {!canAfford && (
                    <div className="rounded-lg bg-rose-500/20 border border-rose-300/40 px-3 py-2 text-xs text-rose-100">
                      Need ${(initialProductionCost - gameState.cash).toLocaleString()} more cash to manufacture this batch. Lower batch size or raise capital.
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
