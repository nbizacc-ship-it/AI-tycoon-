import React, { useState, useEffect } from 'react';
import { GameState } from '../simulation/types';
import { ENVIRONMENT_ASSETS, RoomViewMode } from './assets';
import { soundManager } from '../sound/audio';
import { AvatarGenerator } from '../ui/AvatarGenerator';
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
} from 'lucide-react';

interface IsometricWorldProps {
  gameState: GameState;
  onOpenSmartphone: () => void;
  onOpenResearch: () => void;
  onOpenModelEditor: () => void;
  onOpenInfrastructure: () => void;
  onOpenProducts: () => void;
  onOpenEmployees: () => void;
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
];

export const IsometricWorld: React.FC<IsometricWorldProps> = ({
  gameState,
  onOpenSmartphone,
  onOpenResearch,
  onOpenModelEditor,
  onOpenInfrastructure,
  onOpenProducts,
  onOpenEmployees,
}) => {
  const [zoom, setZoom] = useState<number>(1.0);
  const [activeRoomView, setActiveRoomView] = useState<RoomViewMode>('primary');
  const [currentBubble, setCurrentBubble] = useState<{ text: string; x: number; y: number } | null>(null);

  // Random speech bubbles from working employees
  useEffect(() => {
    if (gameState.isPaused || gameState.speed === 0) return;
    const interval = setInterval(() => {
      if (Math.random() < 0.65) {
        const text = SPEECH_BUBBLES[Math.floor(Math.random() * SPEECH_BUBBLES.length)];
        const rx = 35 + Math.random() * 30;
        const ry = 40 + Math.random() * 25;
        setCurrentBubble({ text, x: rx, y: ry });
        setTimeout(() => setCurrentBubble(null), 3800);
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [gameState.isPaused, gameState.speed]);

  // Determine which background asset to show based on office tier and selected room view
  let currentBg = ENVIRONMENT_ASSETS.founderRoom;
  let roomTitle = "2019 Solo Founder's Rented Room";

  if (gameState.officeTier === 1) {
    currentBg = ENVIRONMENT_ASSETS.founderRoom;
    roomTitle = "2019 Solo Founder's Studio";
  } else if (gameState.officeTier === 2) {
    currentBg = ENVIRONMENT_ASSETS.startupOffice;
    roomTitle = 'Downtown Tech Startup Office';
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
      roomTitle = 'Orbital AI Supercluster Datacenter';
    } else if (activeRoomView === 'lab') {
      currentBg = ENVIRONMENT_ASSETS.researchLab;
      roomTitle = 'Frontier Intelligence Research Wing';
    } else {
      currentBg = ENVIRONMENT_ASSETS.offices[5];
      roomTitle = 'Global AI Frontier Tower HQ';
    }
  }

  const handleZoom = (delta: number) => {
    soundManager.playClick();
    setZoom((z) => Math.max(0.8, Math.min(1.4, +(z + delta).toFixed(1))));
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 flex items-center justify-center select-none">
      {/* 2.5D Isometric World Viewport */}
      <div
        className="relative transition-transform duration-300 ease-out flex items-center justify-center"
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: 'center center',
          width: '100%',
          maxWidth: '1440px',
          height: '100%',
          maxHeight: '900px',
        }}
      >
        {/* Rendered 3D Isometric Environment Background Image */}
        <img
          src={currentBg}
          alt={roomTitle}
          className="w-full h-full object-contain pointer-events-none"
          style={{ imageRendering: 'auto' }}
        />

        {/* Ambient atmospheric lighting overlay */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/20" />

        {/* Dynamic Holographic Model Training Monitor HUD over the environment */}
        {gameState.activeTrainingJob && (
          <div
            className="absolute z-20 flex flex-col items-center animate-bounce"
            style={{ top: '26%', left: '48%', transform: 'translate(-50%, -50%)' }}
          >
            <div className="px-3 py-1.5 rounded-lg bg-indigo-950/90 border border-indigo-400/60 shadow-lg shadow-indigo-500/20 text-xs font-mono backdrop-blur-none flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-indigo-200 font-semibold">Training: {gameState.activeTrainingJob.modelName}</span>
              <span className="text-amber-300">Loss: {gameState.activeTrainingJob.currentLoss}</span>
              <span className="text-slate-400">
                ({gameState.activeTrainingJob.daysCompleted}/{gameState.activeTrainingJob.totalDays}d)
              </span>
            </div>
            <div className="w-0.5 h-6 bg-gradient-to-b from-indigo-400 to-transparent" />
          </div>
        )}

        {/* Floating Speech Bubbles from Team */}
        {currentBubble && (
          <div
            className="absolute z-20 transition-all duration-300 pointer-events-none"
            style={{
              top: `${currentBubble.y}%`,
              left: `${currentBubble.x}%`,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="px-3 py-1.5 rounded-xl bg-slate-900/95 border border-slate-700 shadow-xl text-xs font-medium text-slate-100 flex items-center gap-1.5 animate-pulse">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{currentBubble.text}</span>
            </div>
            <div className="w-2 h-2 bg-slate-900 border-r border-b border-slate-700 rotate-45 mx-auto -mt-1" />
          </div>
        )}

        {/* ======================================================== */}
        {/* INTERACTIVE HOTSPOTS NATIVE TO ISOMETRIC ROOM OBJECTS   */}
        {/* ======================================================== */}

        {/* Tier 1 Hotspots (Founder Room) */}
        {gameState.officeTier === 1 && (
          <>
            {/* Founder Smartphone on Desk */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenSmartphone();
              }}
              title="Founder Smartphone (Freelance, News, Banking)"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '48%', left: '68%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="relative p-2.5 rounded-full bg-emerald-600/90 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 border border-emerald-300/60 ring-4 ring-emerald-500/20 animate-pulse">
                <Smartphone className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-900" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-[11px] font-semibold text-emerald-300 border border-emerald-500/40 shadow">
                Smartphone
              </span>
            </button>

            {/* Founder Laptop & Code Workstation */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenModelEditor();
              }}
              title="Dev Laptop: Train AI Model"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '44%', left: '62%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 rounded-full bg-indigo-600/90 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 border border-indigo-300/60 ring-2 ring-indigo-500/20">
                <Laptop className="w-4 h-4" />
              </div>
              <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-900/90 text-[10px] font-medium text-indigo-300 border border-indigo-500/30 shadow">
                Model Lab
              </span>
            </button>

            {/* Bookshelf / Research Notes */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenResearch();
              }}
              title="Textbooks & Papers: ML Research"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '24%', left: '72%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2 rounded-full bg-purple-600/90 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/30 border border-purple-300/60">
                <FlaskConical className="w-4 h-4" />
              </div>
              <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-900/90 text-[10px] font-medium text-purple-300 border border-purple-500/30 shadow">
                Research Tree
              </span>
            </button>
          </>
        )}

        {/* Tier 2+ Multi-Desk Office Hotspots */}
        {gameState.officeTier > 1 && (
          <>
            {/* Research Lab Hotspot */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenResearch();
              }}
              title="Research Lab & Tech Tree"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '28%', left: '68%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2.5 rounded-full bg-purple-600/90 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/30 border border-purple-300/60 ring-2 ring-purple-500/20">
                <FlaskConical className="w-5 h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-[11px] font-semibold text-purple-300 border border-purple-500/40 shadow">
                Research
              </span>
            </button>

            {/* SEATED EMPLOYEES AT WORKSTATIONS IN OFFICE */}
            {gameState.employees.map((emp, idx) => {
              const DESK_SLOTS = [
                { left: '34%', top: '54%' },
                { left: '46%', top: '64%' },
                { left: '56%', top: '54%' },
                { left: '38%', top: '72%' },
                { left: '50%', top: '78%' },
                { left: '64%', top: '68%' },
                { left: '26%', top: '62%' },
                { left: '60%', top: '78%' },
                { left: '44%', top: '48%' },
                { left: '52%', top: '50%' },
                { left: '30%', top: '70%' },
                { left: '68%', top: '60%' },
              ];
              const slot = DESK_SLOTS[idx % DESK_SLOTS.length];
              return (
                <div
                  key={emp.id}
                  onClick={() => {
                    soundManager.playClick();
                    onOpenEmployees();
                  }}
                  title={`${emp.name} (${emp.role}) - Productivity: ${emp.productivity}%\nClick to view resume`}
                  className="absolute z-10 flex flex-col items-center cursor-pointer group hover:scale-105 transition-transform"
                  style={{
                    left: slot.left,
                    top: slot.top,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {/* Seated Employee & Workstation Desk */}
                  <div className="relative flex flex-col items-center">
                    {/* Floating Employee Name Badge */}
                    <div className="mb-1 px-2 py-0.5 rounded-md bg-slate-950/95 border border-slate-700/80 shadow-md text-[9px] font-semibold text-slate-100 flex items-center gap-1 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>{emp.name.split(' ')[0]}</span>
                      <span className="text-[8px] text-cyan-400 uppercase font-mono">{emp.role.substring(0, 3)}</span>
                    </div>

                    {/* Ergonomic Office Chair & Sitting Avatar */}
                    <div className="relative">
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-9 rounded-t-lg bg-slate-800 border border-slate-600/70 -z-10 shadow" />
                      <AvatarGenerator seed={emp.avatarSeed || (idx + 1) * 313} size={36} />
                    </div>

                    {/* Desk Surface & Dual Monitors with Code Glow */}
                    <div className="w-14 h-4 rounded bg-gradient-to-r from-slate-700 via-slate-600 to-slate-700 border-t border-slate-500 shadow-md flex items-center justify-center -mt-1">
                      <div className="w-7 h-3 rounded-t-sm bg-slate-950 border border-cyan-400/80 shadow-sm shadow-cyan-400/40 flex items-center justify-center -mt-2">
                        <span className="text-[6px] text-cyan-300 font-mono font-bold">&gt;_</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Workstations / Employee Roster */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenEmployees();
              }}
              title="Team Workstations"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '62%', left: '46%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2.5 rounded-full bg-cyan-600/90 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/30 border border-cyan-300/60 ring-2 ring-cyan-500/20">
                <Users className="w-5 h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-[11px] font-semibold text-cyan-300 border border-cyan-500/40 shadow">
                Employees ({gameState.employees.length})
              </span>
            </button>

            {/* Model Studio Terminal */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenModelEditor();
              }}
              title="Model Studio & Training"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '48%', left: '26%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2.5 rounded-full bg-indigo-600/90 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 border border-indigo-300/60 ring-2 ring-indigo-500/20">
                <Cpu className="w-5 h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-[11px] font-semibold text-indigo-300 border border-indigo-500/40 shadow">
                Model Studio
              </span>
            </button>

            {/* Server / Cloud Compute */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenInfrastructure();
              }}
              title="GPU Infrastructure & Compute"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '40%', left: '16%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2.5 rounded-full bg-emerald-600/90 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 border border-emerald-300/60 ring-2 ring-emerald-500/20">
                <Server className="w-5 h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-[11px] font-semibold text-emerald-300 border border-emerald-500/40 shadow">
                GPU Racks
              </span>
            </button>

            {/* Products & Monetization Desk */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenProducts();
              }}
              title="Commercial Products"
              className="group absolute z-10 flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
              style={{ top: '65%', left: '76%', transform: 'translate(-50%, -50%)' }}
            >
              <div className="p-2.5 rounded-full bg-amber-600/90 hover:bg-amber-500 text-white shadow-lg shadow-amber-500/30 border border-amber-300/60 ring-2 ring-amber-500/20">
                <Briefcase className="w-5 h-5" />
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-[11px] font-semibold text-amber-300 border border-amber-500/40 shadow">
                Products ({gameState.products.length})
              </span>
            </button>
          </>
        )}
      </div>

      {/* Room Badge in Top Left of World */}
      <div className="absolute top-20 left-6 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 shadow-md">
        <Building className="w-4 h-4 text-cyan-400" />
        <span className="text-xs font-semibold text-slate-200">{roomTitle}</span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
          Tier {gameState.officeTier}
        </span>
      </div>

      {/* Multi-Room Switcher for Tier 3, Tier 4, and Tier 5 */}
      {gameState.officeTier >= 3 && (
        <div className="absolute top-20 right-20 z-20 flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-lg">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveRoomView('primary');
            }}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeRoomView === 'primary' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {gameState.officeTier >= 5
              ? 'Frontier Tower HQ'
              : gameState.officeTier === 4
              ? 'Executive Suite'
              : 'Main Office'}
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveRoomView('lab');
            }}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeRoomView === 'lab' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Research Lab
          </button>
          {gameState.officeTier >= 4 && (
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveRoomView('datacenter');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeRoomView === 'datacenter' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              GPU Data Center
            </button>
          )}
        </div>
      )}

      {/* Camera Zoom & Controls Floating Bar (Bottom Right of Canvas) */}
      <div className="absolute bottom-20 right-6 z-20 flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-lg">
        <button
          onClick={() => handleZoom(0.1)}
          title="Zoom In"
          aria-label="Zoom In"
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <span className="text-[11px] font-mono px-1.5 text-slate-400">{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => handleZoom(-0.1)}
          title="Zoom Out"
          aria-label="Zoom Out"
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            soundManager.playClick();
            setZoom(1.0);
          }}
          title="Reset Zoom"
          aria-label="Reset Zoom"
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
