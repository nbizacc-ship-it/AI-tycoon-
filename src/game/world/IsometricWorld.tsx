import React, { useState, useEffect, useRef } from 'react';
import { GameState } from '../simulation/types';
import { ENVIRONMENT_ASSETS, RoomViewMode } from './assets';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import { AvatarGenerator } from '../ui/AvatarGenerator';
import { EMPLOYEE_ROLE_META } from '../simulation/rules';
import {
  Laptop,
  Smartphone,
  Server,
  FlaskConical,
  Briefcase,
  Users,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Cpu,
  Building,
  Sparkles,
  Coffee,
  Terminal,
} from 'lucide-react';

interface IsometricWorldProps {
  gameState: GameState;
  onOpenSmartphone: () => void;
  onOpenResearch: () => void;
  onOpenModelEditor: () => void;
  onOpenInfrastructure: () => void;
  onOpenProducts: () => void;
  onOpenEmployees: () => void;
  onOrderCoffeeBoost?: () => void;
  onOpenSandbox?: () => void;
}

const SPEECH_BUBBLES = [
  'Loss converged to 1.08!',
  'Running HumanEval test cases...',
  'Gradient norm looks stable.',
  'Benchmarking MMLU 5-shot...',
  'Refactoring CUDA kernel...',
  'Adding RoPE embeddings...',
  'Brewing another espresso ☕',
  'Analyzing KV-cache usage...',
  'Shipping v2 checkpoint tonight!',
  'Zero NaN explosions so far!',
];

export const IsometricWorld: React.FC<IsometricWorldProps> = ({
  gameState,
  onOpenSmartphone,
  onOpenResearch,
  onOpenModelEditor,
  onOpenInfrastructure,
  onOpenProducts,
  onOpenEmployees,
  onOrderCoffeeBoost,
  onOpenSandbox,
}) => {
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeRoomView, setActiveRoomView] = useState<RoomViewMode>('primary');
  const [currentBubble, setCurrentBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const pinchDistRef = useRef<number | null>(null);

  // Random speech bubbles from working team
  useEffect(() => {
    if (gameState.isPaused || gameState.speed === 0) return;
    const interval = setInterval(() => {
      if (Math.random() < 0.65) {
        const text = SPEECH_BUBBLES[Math.floor(Math.random() * SPEECH_BUBBLES.length)];
        const rx = 32 + Math.random() * 36;
        const ry = 38 + Math.random() * 24;
        setCurrentBubble({ text, x: rx, y: ry });
        if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
        bubbleTimerRef.current = window.setTimeout(() => setCurrentBubble(null), 3800);
      }
    }, 6000);
    return () => {
      clearInterval(interval);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, [gameState.isPaused, gameState.speed]);

  let currentBg = ENVIRONMENT_ASSETS.founderRoom;
  let roomTitle = "2019 Solo Founder's Rented Room";

  if (gameState.officeTier === 1) {
    currentBg = ENVIRONMENT_ASSETS.founderRoom;
    roomTitle = "Solo Founder's Studio";
  } else if (gameState.officeTier === 2) {
    currentBg = ENVIRONMENT_ASSETS.startupOffice;
    roomTitle = 'Downtown Startup Office';
  } else if (gameState.officeTier === 3) {
    if (activeRoomView === 'lab') {
      currentBg = ENVIRONMENT_ASSETS.researchLab;
      roomTitle = 'AI Research Laboratory';
    } else {
      currentBg = ENVIRONMENT_ASSETS.startupOffice;
      roomTitle = 'Engineering & Dev Suite';
    }
  } else if (gameState.officeTier === 4) {
    if (activeRoomView === 'datacenter') {
      currentBg = ENVIRONMENT_ASSETS.datacenter;
      roomTitle = 'GPU Supercluster Data Center';
    } else if (activeRoomView === 'lab') {
      currentBg = ENVIRONMENT_ASSETS.researchLab;
      roomTitle = 'Frontier Research Laboratory';
    } else {
      currentBg = ENVIRONMENT_ASSETS.executiveSuite;
      roomTitle = 'Executive Suite & Boardroom';
    }
  } else if (gameState.officeTier >= 5) {
    if (activeRoomView === 'datacenter') {
      currentBg = ENVIRONMENT_ASSETS.datacenter;
      roomTitle = 'Orbital AI Supercluster';
    } else if (activeRoomView === 'lab') {
      currentBg = ENVIRONMENT_ASSETS.researchLab;
      roomTitle = 'Frontier Intelligence Wing';
    } else {
      currentBg = ENVIRONMENT_ASSETS.offices[5];
      roomTitle = 'Global AI Frontier Tower';
    }
  }

  const clampPan = (x: number, y: number, z: number) => {
    const limitX = z <= 1 ? 60 : Math.min(320, (z - 1) * 420 + 80);
    const limitY = z <= 1 ? 40 : Math.min(240, (z - 1) * 280 + 60);
    return {
      x: Math.max(-limitX, Math.min(limitX, x)),
      y: Math.max(-limitY, Math.min(limitY, y)),
    };
  };

  const handleZoom = (delta: number) => {
    triggerHaptic('light');
    soundManager.playClick();
    setZoom((prev) => {
      const next = Math.max(0.9, Math.min(2.0, +(prev + delta).toFixed(1)));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleResetView = () => {
    triggerHaptic('light');
    soundManager.playClick();
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  // Drag-to-pan (mouse & single-touch)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // Two-finger pinch zoom for phones/tablets
  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchDistRef.current != null) {
        const diff = (dist - pinchDistRef.current) / 180;
        if (Math.abs(diff) > 0.04) {
          setZoom((prev) => Math.max(0.9, Math.min(2.0, +(prev + diff).toFixed(2))));
          pinchDistRef.current = dist;
        }
      } else {
        pinchDistRef.current = dist;
      }
    }
  };

  const onTouchEnd = () => {
    pinchDistRef.current = null;
  };

  const coffeeDays = gameState.coffeeBoostDaysRemaining || 0;
  const canAffordCoffee = gameState.infiniteCash || gameState.cash >= 150;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-slate-950 flex items-center justify-center select-none touch-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Aspect-locked 2.5D Isometric Stage so hotspots ALWAYS sit over the right desk/object */}
      <div
        className="relative w-full max-w-[1440px] aspect-[16/10] sm:aspect-[16/10] transition-transform duration-150 ease-out flex items-center justify-center"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <img
          src={currentBg}
          alt={roomTitle}
          draggable={false}
          className="w-full h-full object-cover rounded-none sm:rounded-xl pointer-events-none"
        />

        {/* Ambient atmospheric vignette */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/20" />

        {/* Dynamic Training Status Pill (calm, readable on mobile & desktop) */}
        {gameState.activeTrainingJob && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onOpenModelEditor();
            }}
            className="absolute z-20 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-indigo-950/95 border border-indigo-400/70 shadow-lg text-[10px] sm:text-xs font-mono cursor-pointer hover:bg-indigo-900/95 transition-colors whitespace-nowrap"
            style={{ top: '20%', left: '50%', transform: 'translate(-50%, -50%)' }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span className="text-indigo-100 font-semibold max-w-[120px] sm:max-w-none truncate">
              {gameState.activeTrainingJob.modelName}
            </span>
            <span className="text-amber-300 font-bold">L:{gameState.activeTrainingJob.currentLoss}</span>
            <span className="text-slate-300 hidden sm:inline">
              ({gameState.activeTrainingJob.daysCompleted}/{gameState.activeTrainingJob.totalDays}d)
            </span>
          </button>
        )}

        {/* Floating Speech Bubbles from Team */}
        {currentBubble && (
          <div
            className="absolute z-20 transition-all duration-300 pointer-events-none max-w-[180px] sm:max-w-none"
            style={{
              top: `${currentBubble.y}%`,
              left: `${currentBubble.x}%`,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="px-2.5 py-1 rounded-xl bg-slate-900/95 border border-slate-700 shadow-xl text-[10px] sm:text-xs font-medium text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate sm:whitespace-normal">{currentBubble.text}</span>
            </div>
            <div className="w-2 h-2 bg-slate-900 border-r border-b border-slate-700 rotate-45 mx-auto -mt-1" />
          </div>
        )}

        {/* Tier 1 Hotspots (spaced cleanly with zero overlap on phone & desktop!) */}
        {gameState.officeTier === 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenModelEditor();
              }}
              title="Dev Laptop: Train AI Model"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '46%', left: '42%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-indigo-600/95 hover:bg-indigo-500 text-white shadow-lg border border-indigo-300/70 ring-2 ring-indigo-500/25">
                <Laptop className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-indigo-200 border border-indigo-500/40 shadow whitespace-nowrap">
                Model Lab
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenSmartphone();
              }}
              title="Founder Smartphone (Freelance, News, Banking)"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '62%', left: '70%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="relative p-2 sm:p-2.5 rounded-full bg-emerald-600/95 hover:bg-emerald-500 text-white shadow-lg border border-emerald-300/70 ring-4 ring-emerald-500/20">
                <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-slate-900" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-emerald-200 border border-emerald-500/40 shadow whitespace-nowrap">
                Phone
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenResearch();
              }}
              title="Textbooks & Papers: ML Research"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '26%', left: '72%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-purple-600/95 hover:bg-purple-500 text-white shadow-lg border border-purple-300/70">
                <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-purple-200 border border-purple-500/40 shadow whitespace-nowrap">
                Research
              </span>
            </button>
          </>
        )}

        {/* Tier 2+ Multi-Desk Office Hotspots */}
        {gameState.officeTier > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenResearch();
              }}
              title="Research Lab & Tech Tree"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '28%', left: '72%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-purple-600/95 hover:bg-purple-500 text-white shadow-lg border border-purple-300/70">
                <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-purple-200 border border-purple-500/40 shadow whitespace-nowrap">
                Research
              </span>
            </button>

            {/* Seated employees (hidden on tiny portrait widths if > 4 to avoid clutter) */}
            {gameState.employees.slice(0, 8).map((emp, idx) => {
              const DESK_SLOTS = [
                { left: '34%', top: '56%' },
                { left: '56%', top: '56%' },
                { left: '38%', top: '74%' },
                { left: '60%', top: '74%' },
                { left: '24%', top: '66%' },
                { left: '48%', top: '46%' },
                { left: '66%', top: '64%' },
                { left: '48%', top: '78%' },
              ];
              const slot = DESK_SLOTS[idx % DESK_SLOTS.length];
              const meta = EMPLOYEE_ROLE_META[emp.role];
              return (
                <div
                  key={emp.id}
                  onClick={() => {
                    triggerHaptic('light');
                    soundManager.playClick();
                    onOpenEmployees();
                  }}
                  title={`${emp.name} (${meta?.title || emp.role}) — ${emp.currentTaskLabel || meta?.autoAction || 'Working'} · Prod ${emp.productivity}%`}
                  className={`absolute z-10 flex-col items-center cursor-pointer hover:scale-105 transition-transform ${idx >= 4 ? 'hidden sm:flex' : 'flex'}`}
                  style={{
                    left: slot.left,
                    top: slot.top,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <div className="mb-0.5 px-1.5 py-0.5 rounded bg-slate-950/95 border border-slate-700/80 text-[8px] sm:text-[9px] font-semibold text-slate-100 flex items-center gap-1 whitespace-nowrap shadow">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta?.dotColor || 'bg-emerald-400'}`} />
                    <span>{emp.name.split(' ')[0]}</span>
                    <span className="hidden md:inline text-[8px] font-mono text-slate-400">
                      · {meta?.shortLabel || emp.role}
                    </span>
                  </div>
                  <div className="relative">
                    <AvatarGenerator seed={emp.avatarSeed || (idx + 1) * 313} size={30} />
                    <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-slate-950 ${meta?.dotColor || 'bg-emerald-400'}`} />
                  </div>
                  <span className="mt-0.5 px-1 py-px rounded bg-slate-950/90 border border-slate-800 text-[7px] sm:text-[8px] font-mono text-amber-300/95 whitespace-nowrap shadow max-w-[92px] truncate">
                    {emp.currentTaskLabel || meta?.autoAction}
                  </span>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenEmployees();
              }}
              title="Team Workstations"
              className="group absolute z-20 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '84%', left: '50%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-cyan-600/95 hover:bg-cyan-500 text-white shadow-lg border border-cyan-300/70">
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-cyan-200 border border-cyan-500/40 shadow whitespace-nowrap">
                Team ({gameState.employees.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenModelEditor();
              }}
              title="Model Studio & Training"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '42%', left: '26%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-indigo-600/95 hover:bg-indigo-500 text-white shadow-lg border border-indigo-300/70">
                <Cpu className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-indigo-200 border border-indigo-500/40 shadow whitespace-nowrap">
                Model Lab
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenInfrastructure();
              }}
              title="GPU Infrastructure & Compute"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '34%', left: '14%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-emerald-600/95 hover:bg-emerald-500 text-white shadow-lg border border-emerald-300/70">
                <Server className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-emerald-200 border border-emerald-500/40 shadow whitespace-nowrap">
                GPUs
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenProducts();
              }}
              title="Commercial Products"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
              style={{ top: '62%', left: '80%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 sm:p-2.5 rounded-full bg-amber-600/95 hover:bg-amber-500 text-white shadow-lg border border-amber-300/70">
                <Briefcase className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/95 text-[10px] sm:text-[11px] font-semibold text-amber-200 border border-amber-500/40 shadow whitespace-nowrap">
                Apps ({gameState.products.length})
              </span>
            </button>
          </>
        )}
      </div>

      {/* Room Badge (top-left of canvas, safely below TopHUD) */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-md max-w-[60vw]">
        <Building className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span className="text-[11px] sm:text-xs font-semibold text-slate-200 truncate">{roomTitle}</span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
          T{gameState.officeTier}
        </span>
      </div>

      {/* Multi-Room Switcher for Tier 3+ */}
      {gameState.officeTier >= 3 && (
        <div className="absolute top-12 left-3 sm:top-4 sm:left-auto sm:right-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-lg">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveRoomView('primary');
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-medium transition-colors cursor-pointer ${
              activeRoomView === 'primary' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            HQ
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveRoomView('lab');
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-medium transition-colors cursor-pointer ${
              activeRoomView === 'lab' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Lab
          </button>
          {gameState.officeTier >= 4 && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setActiveRoomView('datacenter');
              }}
              className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-medium transition-colors cursor-pointer ${
                activeRoomView === 'datacenter' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              GPUs
            </button>
          )}
        </div>
      )}

      {/* Quick Actions Bottom-Left: Espresso + AI Agent Sandbox (when unlocked) */}
      <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 flex items-center gap-2">
        {onOrderCoffeeBoost && (
          <button
            type="button"
            disabled={!canAffordCoffee || coffeeDays > 0}
            onClick={() => {
              triggerHaptic('medium');
              onOrderCoffeeBoost();
              setCurrentBubble({ text: 'Fresh espresso arrived! +12% team focus ☕', x: 50, y: 42 });
              if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
              bubbleTimerRef.current = window.setTimeout(() => setCurrentBubble(null), 3500);
            }}
            title={coffeeDays > 0 ? `Team energized for ${coffeeDays} more days` : 'Order artisan espresso for +12% output (10 days) · $150'}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-[11px] font-semibold shadow-lg transition-all ${
              coffeeDays > 0
                ? 'bg-amber-950/90 border-amber-500/60 text-amber-300 cursor-default'
                : canAffordCoffee
                ? 'bg-slate-900/95 hover:bg-amber-950/90 border-slate-700 hover:border-amber-500/60 text-amber-200 cursor-pointer'
                : 'bg-slate-900/70 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Coffee className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{coffeeDays > 0 ? `Energized (${coffeeDays}d)` : 'Espresso ($150)'}</span>
          </button>
        )}

        {onOpenSandbox && gameState.trainedModels.some((m) => m.hasAgentHarness) && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              soundManager.playClick();
              onOpenSandbox();
            }}
            title="Test your AI Agent inside the isolated OS Sandbox!"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-orange-400/70 bg-gradient-to-r from-orange-600/90 to-amber-600/90 hover:from-orange-500 hover:to-amber-500 text-white text-[11px] font-bold shadow-lg cursor-pointer transition-all"
          >
            <Terminal className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Agent Sandbox</span>
            <span className="sm:hidden">Sandbox</span>
          </button>
        )}
      </div>

      {/* Camera Zoom & Reset Floating Bar */}
      <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-lg">
        <button
          type="button"
          onClick={() => handleZoom(0.2)}
          title="Zoom In"
          aria-label="Zoom In"
          className="p-2 sm:p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <span className="text-[11px] font-mono px-1 text-slate-400 min-w-[36px] text-center">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => handleZoom(-0.2)}
          title="Zoom Out"
          aria-label="Zoom Out"
          className="p-2 sm:p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          title="Reset View"
          aria-label="Reset View"
          className="p-2 sm:p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
