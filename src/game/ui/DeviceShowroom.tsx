import React, { useState } from 'react';
import type {
  DeviceOsAccent,
  DeviceVisualConfig,
  HardwareCategory,
} from '../simulation/types';
import smartphoneRender from '../../assets/images/dt_smartphone_studio_1798859023104.jpg';
import edgePcRender from '../../assets/images/dt_edge_pc_studio_1798859022606.jpg';
import aiRobotRender from '../../assets/images/dt_ai_robot_studio_1798859023801.jpg';
import homeHubRender from '../../assets/images/dt_home_hub_studio_1798859024994.jpg';

export type ShowroomViewMode = 'front' | 'back' | 'tilt' | 'thermal' | 'os' | 'box';

export const DEVICE_STUDIO_RENDERS: Record<HardwareCategory, string> = {
  smartphone: smartphoneRender,
  home_hub: homeHubRender,
  edge_pc: edgePcRender,
  ai_robot: aiRobotRender,
};

interface DeviceShowroomProps {
  deviceName: string;
  companyName: string;
  category: HardwareCategory;
  visual: DeviceVisualConfig;
  thermalScore?: number;
  version?: number;
  compact?: boolean;
  viewMode?: ShowroomViewMode;
  onViewModeChange?: (mode: ShowroomViewMode) => void;
}

const ACCENT_HEX: Record<DeviceOsAccent, { main: string; glow: string; soft: string }> = {
  tech_blue: { main: '#38bdf8', glow: 'rgba(56,189,248,0.55)', soft: 'rgba(56,189,248,0.2)' },
  cyan: { main: '#22d3ee', glow: 'rgba(34,211,238,0.55)', soft: 'rgba(34,211,238,0.2)' },
  emerald: { main: '#10b981', glow: 'rgba(16,185,129,0.55)', soft: 'rgba(16,185,129,0.2)' },
  amber: { main: '#f59e0b', glow: 'rgba(245,158,11,0.55)', soft: 'rgba(245,158,11,0.2)' },
  violet: { main: '#a78bfa', glow: 'rgba(167,139,250,0.55)', soft: 'rgba(167,139,250,0.2)' },
  rose: { main: '#fb7185', glow: 'rgba(251,113,133,0.55)', soft: 'rgba(251,113,133,0.2)' },
};

const BOX_THEMES: Record<DeviceVisualConfig['boxStyle'], { bg: string; fg: string; border: string; sub: string }> = {
  matte_black: { bg: 'linear-gradient(155deg,#181c24 0%,#0b0d12 100%)', fg: '#f8fafc', border: 'rgba(255,255,255,0.22)', sub: '#94a3b8' },
  pearl_white: { bg: 'linear-gradient(155deg,#f8fafc 0%,#e2e8f0 100%)', fg: '#0f172a', border: 'rgba(15,23,42,0.16)', sub: '#475569' },
  titanium_edition: { bg: 'linear-gradient(155deg,#475569 0%,#1e293b 100%)', fg: '#f8fafc', border: 'rgba(226,232,240,0.38)', sub: '#cbd5e1' },
  cyber_blue: { bg: 'linear-gradient(155deg,#0284c7 0%,#1e1b4b 100%)', fg: '#f0f9ff', border: 'rgba(125,211,252,0.45)', sub: '#bae6fd' },
};

export const DeviceShowroom: React.FC<DeviceShowroomProps> = ({
  deviceName,
  companyName,
  category,
  visual,
  thermalScore = 82,
  version = 1,
  compact = false,
  viewMode: controlledView,
  onViewModeChange,
}) => {
  const [internalView, setInternalView] = useState<ShowroomViewMode>('tilt');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 4, ry: -10 });

  const viewMode = controlledView ?? internalView;
  const setView = (next: ShowroomViewMode) => {
    setInternalView(next);
    onViewModeChange?.(next);
    if (next === 'front' || next === 'os' || next === 'thermal') setTilt({ rx: 0, ry: 0 });
    else if (next === 'back') setTilt({ rx: 2, ry: 8 });
    else if (next === 'box') setTilt({ rx: 6, ry: -16 });
    else setTilt({ rx: 4, ry: -10 });
  };

  const accent = ACCENT_HEX[visual.osTheme.accent] || ACCENT_HEX.tech_blue;
  const isLightOs = visual.osTheme.surface === 'light';
  const renderUrl = DEVICE_STUDIO_RENDERS[category];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 18, ry: nx * 24 });
  };

  const renderCameraArray = () => {
    const lensCls = 'w-6 h-6 rounded-full border-2 border-white/40 bg-[#05070c] shadow-[inset_0_0_8px_rgba(56,189,248,0.45)] flex items-center justify-center';
    const pupil = <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-sky-400/80 via-indigo-500/40 to-cyan-200/70" />;

    if (visual.cameraLayout === 'visor_bar') {
      return (
        <div className="w-[82%] h-9 rounded-full bg-black/80 border border-white/25 flex items-center justify-around px-3 shadow-xl">
          <span className={lensCls}>{pupil}</span>
          <span className={lensCls}>{pupil}</span>
          <span className="w-2.5 h-2.5 rounded-full bg-amber-200/90" />
        </div>
      );
    }
    if (visual.cameraLayout === 'quad_matrix') {
      return (
        <div className="p-2 rounded-2xl bg-black/55 border border-white/20 grid grid-cols-2 gap-2 shadow-xl">
          <span className={lensCls}>{pupil}</span>
          <span className={lensCls}>{pupil}</span>
          <span className={lensCls}>{pupil}</span>
          <span className={lensCls}>{pupil}</span>
        </div>
      );
    }
    if (visual.cameraLayout === 'triple_island') {
      return (
        <div className="p-2 rounded-2xl bg-black/55 border border-white/20 flex items-center gap-2 shadow-xl">
          <div className="flex flex-col gap-2">
            <span className={lensCls}>{pupil}</span>
            <span className={lensCls}>{pupil}</span>
          </div>
          <span className={lensCls}>{pupil}</span>
        </div>
      );
    }
    if (visual.cameraLayout === 'dual_vertical') {
      return (
        <div className="p-2 rounded-full bg-black/55 border border-white/20 flex flex-col gap-2 shadow-xl">
          <span className={lensCls}>{pupil}</span>
          <span className={lensCls}>{pupil}</span>
        </div>
      );
    }
    return (
      <div className="p-2 rounded-full bg-black/55 border border-white/20 shadow-xl">
        <span className={lensCls}>{pupil}</span>
      </div>
    );
  };

  const renderThermalChip = () => {
    const heat = Math.max(0, Math.min(100, 100 - thermalScore)); // higher = hotter
    const tempC = Math.round(52 + heat * 0.44);
    const hotCore1 = heat > 40 ? '#ef4444' : heat > 24 ? '#f59e0b' : '#22c55e';
    const hotCore2 = heat > 52 ? '#f97316' : heat > 28 ? '#eab308' : '#06b6d4';

    return (
      <div className="flex flex-col items-center gap-3">
        <div className="relative p-3 rounded-xl bg-slate-900/90 border-2 border-cyan-300/60 shadow-[0_0_48px_rgba(34,211,238,0.4)]">
          {/* CPU/NPU gold contact pins */}
          <div className="absolute -inset-1.5 rounded-xl border border-dashed border-amber-300/45 pointer-events-none" />
          <div
            className={`${compact ? 'w-32 h-32' : 'w-44 h-44'} rounded-lg relative overflow-hidden border border-white/25`}
            style={{
              background: `radial-gradient(circle at 38% 36%, ${hotCore1} 0%, ${hotCore2} 34%, #22c55e 62%, #0284c7 88%, #1e3a8a 100%)`,
            }}
          >
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
                backgroundSize: '12px 12px',
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              <span className="dt-display text-3xl font-bold leading-none tabular-nums">{tempC}°C</span>
              <span className="text-[10px] font-semibold tracking-wider opacity-90 mt-1">
                NPU DIE PEAK
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 w-48">
          <div className="w-full h-1.5 rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 via-yellow-400 to-red-500" />
          <div className="w-full flex justify-between text-[10px] font-mono text-white/75 tabular-nums">
            <span>42°C Cool</span>
            <span>Peak {tempC}°C</span>
            <span>98°C Limit</span>
          </div>
        </div>
      </div>
    );
  };

  const renderBox = () => {
    const bt = BOX_THEMES[visual.boxStyle] || BOX_THEMES.matte_black;
    const isLightBox = visual.boxStyle === 'pearl_white';
    return (
      <div
        className={`${compact ? 'w-36 h-48' : 'w-48 h-64'} rounded-xl p-4 flex flex-col items-center justify-between border shadow-[0_32px_64px_rgba(0,0,0,0.75)] relative overflow-hidden`}
        style={{ background: bt.bg, borderColor: bt.border, color: bt.fg }}
      >
        <div className="w-full flex items-center justify-between text-[9px] font-mono tracking-wider opacity-75">
          <span>{companyName.toUpperCase()}</span>
          <span>v{version}.0</span>
        </div>
        <div
          className={`${compact ? 'w-20 h-24' : 'w-28 h-36'} rounded-lg overflow-hidden shadow-xl border ${
            isLightBox ? 'border-slate-900/15' : 'border-white/20'
          } bg-[#0b132b]`}
        >
          <img
            src={renderUrl}
            alt={deviceName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center space-y-0.5">
          <div className="dt-display text-lg font-bold leading-tight tracking-wide truncate max-w-[160px]">
            {deviceName || 'Device'}
          </div>
          <div className="text-[9px] tracking-[0.2em] uppercase" style={{ color: bt.sub }}>
            {category.replace('_', ' ')} · {visual.material}
          </div>
        </div>
      </div>
    );
  };

  const renderOsMockup = () => {
    const colors = [accent.main, '#38bdf8', '#34d399', '#818cf8', '#fbbf24', '#f472b6', '#2dd4bf', '#a78bfa'];
    const radius =
      visual.osTheme.iconStyle === 'circle'
        ? '9999px'
        : visual.osTheme.iconStyle === 'rounded'
        ? '12px'
        : visual.osTheme.iconStyle === 'minimal'
        ? '4px'
        : '8px';

    return (
      <div
        className={`${compact ? 'w-40 h-56' : 'w-56 h-[340px] [@media(max-height:540px)]:w-36 [@media(max-height:540px)]:h-52'} rounded-[30px] border-2 border-white/35 shadow-[0_32px_72px_rgba(0,0,0,0.72)] overflow-hidden flex flex-col justify-between p-4 [@media(max-height:540px)]:p-2.5 relative`}
        style={{
          background: isLightOs
            ? `linear-gradient(160deg, #f8fafc 0%, ${accent.soft} 100%)`
            : `linear-gradient(155deg, #0b1120 0%, ${accent.soft} 60%, #090d16 100%)`,
          color: isLightOs ? '#0f172a' : '#ffffff',
        }}
      >
        <div className="flex items-center justify-between text-[9px] font-mono opacity-80">
          <span>9:41</span>
          <span className="w-12 h-2.5 rounded-full bg-black/80" />
          <span>98%</span>
        </div>
        <div className="text-center space-y-1.5 my-auto">
          <div className="text-[9px] tracking-[0.22em] uppercase opacity-75 truncate">{companyName} OS</div>
          <div className="dt-display text-4xl [@media(max-height:540px)]:text-2xl font-bold leading-none whitespace-nowrap">
            AI Ready
          </div>
          <div
            className="mx-auto w-12 h-0.5 rounded-full"
            style={{ backgroundColor: accent.main, boxShadow: `0 0 14px ${accent.glow}` }}
          />
        </div>
        <div className={`grid ${visual.osTheme.controlLayout === 'tiles' ? 'grid-cols-3' : 'grid-cols-4'} gap-2`}>
          {colors.slice(0, visual.osTheme.controlLayout === 'tiles' ? 6 : 8).map((c, idx) => (
            <div
              key={idx}
              className="aspect-square shadow-md border border-white/25"
              style={{ borderRadius: radius, background: `linear-gradient(135deg, ${c} 0%, ${accent.main}99 100%)` }}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderBackView = () => (
    <div
      className={`${compact ? 'w-36 h-52' : 'w-48 h-68'} relative rounded-[26px] border-2 border-white/30 shadow-[0_32px_68px_rgba(0,0,0,0.75)] flex flex-col justify-between p-4`}
      style={{
        backgroundColor: visual.colorHex,
        backgroundImage: 'linear-gradient(145deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 45%, rgba(0,0,0,0.35) 100%)',
      }}
    >
      <div className="flex items-start justify-between">
        {renderCameraArray()}
      </div>
      <div className="text-center space-y-1 mt-auto">
        <div className="dt-display text-lg font-bold tracking-[0.2em] text-white/90 uppercase drop-shadow">
          {companyName.slice(0, 12)}
        </div>
        <div className="text-[9px] font-mono text-white/60 uppercase">
          {visual.material} · v{version}.0
        </div>
      </div>
    </div>
  );

  const renderHeroPhoto = () => {
    const sizeCls =
      category === 'edge_pc'
        ? compact
          ? 'w-56 h-44'
          : 'w-[410px] h-[308px] [@media(max-height:540px)]:w-[240px] [@media(max-height:540px)]:h-[180px]'
        : category === 'home_hub'
        ? compact
          ? 'w-48 h-48'
          : 'w-[350px] h-[350px] [@media(max-height:540px)]:w-[205px] [@media(max-height:540px)]:h-[205px]'
        : compact
        ? 'w-44 h-56'
        : 'w-[325px] h-[432px] [@media(max-height:540px)]:w-[170px] [@media(max-height:540px)]:h-[225px]';

    return (
      <div
        className={`relative ${sizeCls} flex items-center justify-center`}
        style={{
          filter: visual.ledAccent
            ? `drop-shadow(0 26px 48px rgba(0,0,0,0.55)) drop-shadow(0 0 36px ${accent.glow})`
            : 'drop-shadow(0 26px 48px rgba(0,0,0,0.55))',
        }}
      >
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 68% 74% at 50% 50%, #000 50%, rgba(0,0,0,0.55) 72%, transparent 98%)',
            maskImage:
              'radial-gradient(ellipse 68% 74% at 50% 50%, #000 50%, rgba(0,0,0,0.55) 72%, transparent 98%)',
          }}
        >
          <img
            src={renderUrl}
            alt={deviceName || category}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.08] select-none pointer-events-none"
          />
          {/* Subtle live color finish tint */}
          <div
            className="absolute inset-0 pointer-events-none mix-blend-color opacity-26 transition-colors duration-300"
            style={{ backgroundColor: visual.colorHex }}
          />
        </div>
      </div>
    );
  };

  const viewButtons: { id: ShowroomViewMode; label: string }[] = [
    { id: 'tilt', label: 'Studio' },
    { id: 'back', label: 'Rear' },
    { id: 'thermal', label: 'Thermal' },
    { id: 'os', label: 'OS' },
    { id: 'box', label: 'Box' },
  ];

  const transformStyle = `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;

  return (
    <div
      className="dt-showroom-stage relative flex flex-col items-center justify-between w-full h-full select-none"
      onPointerMove={handlePointerMove}
      data-testid="device-showroom-stage"
    >
      {/* Floating Hero Object */}
      <div className="flex-1 w-full flex flex-col items-center justify-center relative cursor-grab active:cursor-grabbing py-2 [@media(max-height:540px)]:py-0">
        <div
          className={`dt-3d-object relative z-10 ${compact ? '[@media(max-height:540px)]:scale-[0.72]' : ''}`}
          style={{ transform: transformStyle }}
        >
          {viewMode === 'box'
            ? renderBox()
            : viewMode === 'os'
            ? renderOsMockup()
            : viewMode === 'back'
            ? renderBackView()
            : viewMode === 'thermal'
            ? renderThermalChip()
            : renderHeroPhoto()}
        </div>
        <div className="dt-showroom-floor absolute bottom-2 w-64 h-10 rounded-full pointer-events-none" />
      </div>

      {/* Clean Angle Switcher */}
      <div className="flex items-center justify-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar z-10 shrink-0 pb-1">
        {viewButtons.map((btn) => {
          const active = viewMode === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setView(btn.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold tracking-wide dt-display uppercase whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                active ? 'dt-tab-active' : 'dt-tab-idle'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
