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
  Sparkles,
  Coffee,
} from 'lucide-react';

export interface FloatingWorldPopup {
  id: string;
  label: string;
  color: 'emerald' | 'indigo' | 'amber' | 'cyan';
  x: number;
  y: number;
}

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
  onOpenCrabMissions?: () => void;
  confettiTrigger?: number;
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
  confettiTrigger = 0,
}) => {
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeRoomView, setActiveRoomView] = useState<RoomViewMode>('primary');
  const [currentBubble, setCurrentBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const [floatingPopups, setFloatingPopups] = useState<FloatingWorldPopup[]>([]);
  const [confettiPieces, setConfettiPieces] = useState<Array<{ id: string; left: number; color: string; dx: number; delay: number }>>([]);
  const prevMetricsRef = useRef<{
    cash: number;
    researchCount: number;
    modelCount: number;
    subs: number;
  }>({
    cash: gameState.cash,
    researchCount: gameState.unlockedResearchIds.length,
    modelCount: gameState.trainedModels.length,
    subs: gameState.products.reduce((s, p) => s + (p.activeSubscribers || 0), 0),
  });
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
        const rx = 34 + Math.random() * 32;
        const ry = 36 + Math.random() * 22;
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

  // Spawn rising feedback popups when meaningful simulation milestones tick
  const pushPopup = (label: string, color: FloatingWorldPopup['color']) => {
    const id = `pop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const x = 32 + Math.random() * 36;
    const y = 36 + Math.random() * 18;
    setFloatingPopups((prev) => [...prev.slice(-4), { id, label, color, x, y }]);
    window.setTimeout(() => {
      setFloatingPopups((prev) => prev.filter((p) => p.id !== id));
    }, 2400);
  };

  useEffect(() => {
    const prev = prevMetricsRef.current;
    const subs = gameState.products.reduce((s, p) => s + (p.activeSubscribers || 0), 0);
    const cashDiff = gameState.cash - prev.cash;

    if (gameState.unlockedResearchIds.length > prev.researchCount) {
      pushPopup('Paper Published', 'cyan');
    } else if (gameState.trainedModels.length > prev.modelCount) {
      pushPopup('Model Trained', 'indigo');
    } else if (!gameState.infiniteCash && cashDiff >= 5000) {
      const kLabel = cashDiff >= 1_000_000 ? `+$${(cashDiff / 1_000_000).toFixed(1)}M` : `+$${Math.round(cashDiff / 1000)}k`;
      pushPopup(kLabel, 'emerald');
    } else if (subs - prev.subs >= 100) {
      pushPopup(`+${(subs - prev.subs).toLocaleString()} subs`, 'amber');
    }

    prevMetricsRef.current = {
      cash: gameState.cash,
      researchCount: gameState.unlockedResearchIds.length,
      modelCount: gameState.trainedModels.length,
      subs,
    };
  }, [gameState.cash, gameState.unlockedResearchIds.length, gameState.trainedModels.length, gameState.products, gameState.infiniteCash]);

  // Confetti burst on launch / major win
  useEffect(() => {
    if (!confettiTrigger) return;
    const palette = ['#6366f1', '#10b981', '#f59e0b', '#38bdf8', '#f472b6', '#f8fafc'];
    const batch = Array.from({ length: 24 }, (_, idx) => ({
      id: `cf_${confettiTrigger}_${idx}`,
      left: 18 + Math.random() * 64,
      color: palette[idx % palette.length],
      dx: Math.round((Math.random() - 0.5) * 140),
      delay: +(Math.random() * 0.25).toFixed(2),
    }));
    setConfettiPieces(batch);
    const timer = window.setTimeout(() => setConfettiPieces([]), 2500);
    return () => window.clearTimeout(timer);
  }, [confettiTrigger]);

  // Determine active backdrop based on room view + office tier
  let currentBg = ENVIRONMENT_ASSETS.offices[1];
  let roomTitle = "Founder's Bedroom";

  if (activeRoomView === 'lab') {
    currentBg = ENVIRONMENT_ASSETS.researchLab;
    roomTitle = 'AI Research & Training Lab';
  } else if (activeRoomView === 'datacenter') {
    currentBg = ENVIRONMENT_ASSETS.datacenter;
    roomTitle = 'GPU Supercomputing Cluster';
  } else {
    if (gameState.officeTier === 1) {
      currentBg = ENVIRONMENT_ASSETS.offices[1];
      roomTitle = "Solo Founder's Room";
    } else if (gameState.officeTier === 2) {
      currentBg = ENVIRONMENT_ASSETS.offices[2];
      roomTitle = 'Incubator Garage Studio';
    } else if (gameState.officeTier === 3) {
      currentBg = ENVIRONMENT_ASSETS.offices[3];
      roomTitle = 'Silicon Valley AI Loft';
    } else if (gameState.officeTier === 4) {
      currentBg = ENVIRONMENT_ASSETS.offices[4];
      roomTitle = 'High-Rise AI Headquarters';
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

  // Minimalist glass hotspot dot class
  const hotspotDotCls =
    'stage-hotspot-fit w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#041421]/65 hover:bg-[#08253a]/90 backdrop-blur-md border border-white/25 hover:border-cyan-300/70 text-white shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center justify-center transition-all group-hover:scale-110';
  const hotspotLabelCls =
    'mt-1 px-2 py-0.5 rounded-full bg-[#041421]/75 backdrop-blur-md text-[9px] sm:text-[10px] font-medium text-slate-200 border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none';

  return (
    <div
      className="stage-outer-fit relative w-full h-full overflow-hidden stage-ocean-bg flex items-center justify-center select-none touch-none px-3 sm:px-6 py-10 sm:py-12"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onDoubleClick={handleResetView}
    >
      {/* Subtle studio ambient floor halo behind floating isometric diorama */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(52% 46% at 50% 50%, rgba(56, 189, 248, 0.14) 0%, rgba(14, 116, 144, 0.06) 52%, transparent 78%)',
        }}
      />

      {/* Floating Minimalist 2.5D Isometric Diorama */}
      <div
        className="stage-diorama-fit relative w-full max-w-[min(92vw,960px)] max-h-[calc(100dvh-96px)] aspect-[16/10] transition-transform duration-150 ease-out flex items-center justify-center rounded-2xl overflow-hidden shadow-[0_32px_72px_rgba(2,10,18,0.8)] ring-1 ring-white/15"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <img
          src={currentBg}
          alt={roomTitle}
          draggable={false}
          className="w-full h-full object-cover pointer-events-none"
        />

        {/* Whisper-subtle depth vignette around stage frame */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#041421]/35 via-transparent to-[#041421]/15" />

        {/* Subtle compute glow wash while model training is active */}
        {gameState.activeTrainingJob && (
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-700"
            style={{
              background:
                'radial-gradient(48% 40% at 44% 46%, rgba(99, 102, 241, 0.18) 0%, rgba(56, 189, 248, 0.06) 48%, transparent 78%)',
            }}
          />
        )}

        {/* Rising Espresso Steam Wisps while Coffee Boost is active */}
        {coffeeDays > 0 && (
          <div className="absolute pointer-events-none z-10" style={{ top: '54%', left: '54%' }}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="motion-safe-anim absolute w-2 h-2 rounded-full bg-amber-100/45 blur-[1px]"
                style={{
                  left: `${i * 7}px`,
                  animation: `steamRise 2.4s ease-out ${i * 0.7}s infinite`,
                }}
              />
            ))}
          </div>
        )}

        {/* Rising Floating Feedback Popups */}
        {floatingPopups.map((pop) => {
          const colorCls =
            pop.color === 'emerald'
              ? 'text-emerald-300'
              : pop.color === 'indigo'
              ? 'text-indigo-200'
              : pop.color === 'amber'
              ? 'text-amber-300'
              : 'text-cyan-300';
          return (
            <div
              key={pop.id}
              className={`absolute z-30 pointer-events-none font-mono text-[11px] sm:text-xs font-bold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] motion-safe-anim ${colorCls}`}
              style={{
                left: `${pop.x}%`,
                top: `${pop.y}%`,
                animation: 'floatPopupRise 2.35s cubic-bezier(0.16,1,0.3,1) forwards',
              }}
            >
              {pop.label}
            </div>
          );
        })}

        {/* Celebratory Confetti Burst */}
        {confettiPieces.length > 0 && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
            {confettiPieces.map((c) => (
              <span
                key={c.id}
                className="motion-safe-anim absolute top-0 w-2 h-2.5 rounded-[1px]"
                style={
                  {
                    left: `${c.left}%`,
                    backgroundColor: c.color,
                    '--cf-dx': `${c.dx}px`,
                    animation: `confettiFall 2.1s cubic-bezier(0.22,1,0.36,1) ${c.delay}s forwards`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* Sleek Active Training Glass Pill */}
        {gameState.activeTrainingJob && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onOpenModelEditor();
            }}
            className="absolute z-20 flex items-center gap-2 px-3 py-1 rounded-full bg-[#041421]/75 backdrop-blur-md border border-white/20 shadow-lg text-[10px] sm:text-xs font-mono cursor-pointer hover:bg-[#062238]/90 transition-colors whitespace-nowrap"
            style={{ top: '10%', left: '50%', transform: 'translate(-50%, -50%)' }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
            {gameState.activeTrainingJob.pipeline && (
              <span className={`font-semibold ${gameState.activeTrainingJob.pipeline.activeSpike ? 'text-rose-300' : 'text-cyan-300'}`}>
                {gameState.activeTrainingJob.pipeline.activeSpike
                  ? 'SPIKE'
                  : gameState.activeTrainingJob.pipeline.currentPhase === 'data_tokenization'
                  ? 'DATA'
                  : gameState.activeTrainingJob.pipeline.currentPhase === 'pretraining'
                  ? 'PRETRAIN'
                  : gameState.activeTrainingJob.pipeline.currentPhase === 'sft'
                  ? 'SFT'
                  : gameState.activeTrainingJob.pipeline.currentPhase === 'alignment'
                  ? gameState.activeTrainingJob.pipeline.config.alignment.method.toUpperCase()
                  : 'EVAL'}
              </span>
            )}
            <span className="text-white font-semibold max-w-[120px] sm:max-w-none truncate">
              {gameState.activeTrainingJob.modelName}
            </span>
            <span className="text-amber-300 font-bold">L:{gameState.activeTrainingJob.currentLoss}</span>
            <span className="text-slate-300 hidden sm:inline">
              ({Math.min(gameState.activeTrainingJob.totalDays, Math.round(gameState.activeTrainingJob.daysCompleted))}/{gameState.activeTrainingJob.totalDays}d)
            </span>
          </button>
        )}

        {/* Minimal Floating Speech Bubble */}
        {currentBubble && (
          <div
            className="absolute z-20 transition-all duration-300 pointer-events-none max-w-[180px] sm:max-w-none"
            style={{
              top: `${currentBubble.y}%`,
              left: `${currentBubble.x}%`,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="px-2.5 py-1 rounded-full bg-[#041421]/80 backdrop-blur-md border border-white/15 shadow-xl text-[10px] sm:text-xs font-medium text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate sm:whitespace-normal">{currentBubble.text}</span>
            </div>
          </div>
        )}

        {/* Tier 1 Minimal Hotspots */}
        {gameState.officeTier === 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenModelEditor();
              }}
              title="Model Lab"
              aria-label="Model Lab"
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '46%', left: '42%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <Laptop className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>Model Lab</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenSmartphone();
              }}
              title="Phone"
              aria-label="Phone"
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '62%', left: '70%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={`${hotspotDotCls} relative`}>
                <Smartphone className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full ring-2 ring-[#041421]" />
              </div>
              <span className={hotspotLabelCls}>Phone</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenResearch();
              }}
              title="Research"
              aria-label="Research"
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '28%', left: '72%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <FlaskConical className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>Research</span>
            </button>
          </>
        )}

        {/* Tier 2+ Clean Seated Employees & Minimal Glass Hotspots */}
        {gameState.officeTier > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenResearch();
              }}
              title="Research"
              aria-label="Research"
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '28%', left: '72%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <FlaskConical className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>Research</span>
            </button>

            {/* Seated employees — clean minimal portrait disc + quiet micro name tag */}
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
                  className={`group absolute z-10 flex-col items-center cursor-pointer hover:scale-105 transition-transform ${idx >= 4 ? 'hidden sm:flex' : 'flex'}`}
                  style={{
                    left: slot.left,
                    top: slot.top,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <div className="relative rounded-full ring-1 ring-white/25 shadow-lg">
                    <AvatarGenerator seed={emp.avatarSeed || (idx + 1) * 313} size={22} />
                    <span className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#041421] ${meta?.dotColor || 'bg-emerald-400'}`} />
                  </div>
                  <span className="mt-0.5 px-1.5 py-px rounded-full bg-[#041421]/70 backdrop-blur-sm border border-white/10 text-[8px] font-medium text-slate-200 whitespace-nowrap">
                    {emp.name.split(' ')[0]}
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
              title={`Team (${gameState.employees.length})`}
              aria-label={`Team (${gameState.employees.length})`}
              className="group absolute z-20 flex flex-col items-center cursor-pointer"
              style={{ top: '86%', left: '50%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <Users className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>Team ({gameState.employees.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenModelEditor();
              }}
              title="Model Lab"
              aria-label="Model Lab"
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '42%', left: '26%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <Cpu className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>Model Lab</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenInfrastructure();
              }}
              title="GPUs"
              aria-label="GPUs"
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '34%', left: '14%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <Server className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>GPUs</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onOpenProducts();
              }}
              title={`Apps (${gameState.products.length})`}
              aria-label={`Apps (${gameState.products.length})`}
              className="group absolute z-10 flex flex-col items-center cursor-pointer"
              style={{ top: '62%', left: '80%', transform: 'translate(-50%, -50%)' }}
            >
              <div className={hotspotDotCls}>
                <Briefcase className="w-4 h-4" />
              </div>
              <span className={hotspotLabelCls}>Apps ({gameState.products.length})</span>
            </button>
          </>
        )}
      </div>

      {/* Discreet Multi-Room Switcher for Tier 3+ (Top-Right Edge, translucent) */}
      {gameState.officeTier >= 3 && (
        <div className="stage-room-fit absolute top-11 sm:top-12 right-3 sm:right-4 z-20 flex items-center gap-0.5 p-0.5 rounded-full bg-[#041421]/50 backdrop-blur-md border border-white/15 shadow-lg">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveRoomView('primary');
            }}
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
              activeRoomView === 'primary' ? 'bg-white/20 text-white' : 'text-slate-300/75 hover:text-white'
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
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
              activeRoomView === 'lab' ? 'bg-white/20 text-white' : 'text-slate-300/75 hover:text-white'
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
              className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                activeRoomView === 'datacenter' ? 'bg-white/20 text-white' : 'text-slate-300/75 hover:text-white'
              }`}
            >
              GPUs
            </button>
          )}
        </div>
      )}

      {/* Discreet Espresso Boost + Camera Controls tucked cleanly in bottom-right */}
      <div className="stage-controls-fit hidden min-[740px]:flex absolute bottom-12 sm:bottom-14 right-3 sm:right-4 z-20 items-center gap-1 opacity-65 hover:opacity-100 transition-opacity">
        {onOrderCoffeeBoost && (
          <button
            type="button"
            disabled={!canAffordCoffee || coffeeDays > 0}
            onClick={() => {
              triggerHaptic('medium');
              onOrderCoffeeBoost();
              setCurrentBubble({ text: 'Fresh espresso arrived! +12% focus ☕', x: 50, y: 40 });
              if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
              bubbleTimerRef.current = window.setTimeout(() => setCurrentBubble(null), 3500);
            }}
            title={coffeeDays > 0 ? `Energized (${coffeeDays}d)` : 'Order Espresso ($150) for +12% team focus'}
            aria-label={coffeeDays > 0 ? `Energized (${coffeeDays}d)` : 'Espresso ($150)'}
            className={`w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors ${
              coffeeDays > 0
                ? 'bg-amber-500/25 border-amber-300/50 text-amber-200 cursor-default'
                : canAffordCoffee
                ? 'bg-[#041421]/60 border-white/15 text-amber-200 hover:bg-[#062238]/80 cursor-pointer'
                : 'bg-[#041421]/40 border-white/10 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
          </button>
        )}
        <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#041421]/60 backdrop-blur-md border border-white/15">
          <button
            type="button"
            onClick={() => handleZoom(0.2)}
            title="Zoom In"
            aria-label="Zoom In"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-0.2)}
            title="Zoom Out"
            aria-label="Zoom Out"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            title="Reset View"
            aria-label="Reset View"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
