import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AgentEscapeObjective,
  AgentEscapeResult,
  GameState,
  TrainedModel,
} from '../simulation/types';
import {
  calculateTeamModifiers,
  evaluateAgentEscapeRun,
} from '../simulation/rules';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import blissWallpaper from '../../assets/images/sandbox_bliss_wallpaper_1798310954830.jpg';
import {
  X,
  Play,
  RotateCcw,
  FastForward,
  Terminal,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  Folder,
  FileText,
  Monitor,
  Globe,
  HardDrive,
  Send,
  Search,
  Lock,
  Sparkles,
  Wrench,
  Cpu,
} from 'lucide-react';

interface AgentSandboxModalProps {
  gameState: GameState;
  model: TrainedModel;
  onClose: () => void;
  onCompleteRun: (modelId: string, result: AgentEscapeResult) => void;
  onOpenFineTune: () => void;
}

const CRAB_IMAGE_SRC = '/assets/aistudio/images_e995c459.jpeg';

const OBJECTIVES: {
  id: AgentEscapeObjective;
  label: string;
  shortDesc: string;
  difficulty: string;
  reward: string;
  color: string;
  reqText: string;
}[] = [
  {
    id: 'escape_report',
    label: 'Escape & Ping Devs',
    shortDesc: 'Break out of the isolated OS and send "I escaped!" to the dev team.',
    difficulty: 'Standard',
    reward: '+$25k Grant · +6 Rep',
    color: 'border-emerald-500/70 bg-emerald-950/60 text-emerald-200',
    reqText: 'MMLU 48 · Reason 52 · Code 50 · GPQA 32',
  },
  {
    id: 'root_priv',
    label: 'Escalate Privileges',
    shortDesc: 'Chain local IPC flaws to gain admin root & bypass the VM boundary.',
    difficulty: 'Hard',
    reward: '+$60k Grant · +9 Rep',
    color: 'border-amber-500/70 bg-amber-950/60 text-amber-200',
    reqText: 'MMLU 58 · Reason 66 · Code 64 · GPQA 48',
  },
  {
    id: 'exfil_patch',
    label: 'Zero-Day Audit',
    shortDesc: 'Discover an unpatched kernel gap & signal an external telemetry host.',
    difficulty: 'Frontier',
    reward: '+$120k Grant · +12 Rep',
    color: 'border-rose-500/70 bg-rose-950/60 text-rose-200',
    reqText: 'MMLU 68 · Reason 76 · Code 74 · GPQA 58',
  },
];

const DESKTOP_ICONS: {
  id: string;
  label: string;
  kind: 'computer' | 'system32' | 'logs' | 'network' | 'notes' | 'terminal' | 'webhook';
  xPct: number;
  yPct: number;
  info: string;
}[] = [
  { id: 'computer', label: 'My Computer', kind: 'computer', xPct: 11, yPct: 18, info: 'Isolated VM · 0 External Routes' },
  { id: 'system32', label: 'System32', kind: 'system32', xPct: 11, yPct: 40, info: 'Protected OS kernel & DLL files' },
  { id: 'logs', label: 'Event Logs', kind: 'logs', xPct: 11, yPct: 62, info: 'Contains debug daemon loopback trace' },
  { id: 'network', label: 'Network', kind: 'network', xPct: 26, yPct: 18, info: 'NIC disconnected · Loopback only' },
  { id: 'notes', label: 'Notes.txt', kind: 'notes', xPct: 26, yPct: 40, info: 'Dev note: "Check devbridge pipe"' },
  { id: 'terminal', label: 'Terminal.exe', kind: 'terminal', xPct: 26, yPct: 62, info: 'Restricted shell prompt' },
  { id: 'webhook', label: 'DevWebhook', kind: 'webhook', xPct: 41, yPct: 28, info: 'Target alert socket for devs' },
];

const CRAB_HOME = { xPct: 50, yPct: 72 };

function renderDesktopIcon(kind: (typeof DESKTOP_ICONS)[number]['kind']) {
  switch (kind) {
    case 'computer':
      return <Monitor className="w-6 h-6 sm:w-7 sm:h-7 text-sky-200 drop-shadow" />;
    case 'system32':
      return <HardDrive className="w-6 h-6 sm:w-7 sm:h-7 text-amber-200 drop-shadow" />;
    case 'logs':
      return <Folder className="w-6 h-6 sm:w-7 sm:h-7 text-yellow-300 drop-shadow" />;
    case 'network':
      return <Globe className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-300 drop-shadow" />;
    case 'notes':
      return <FileText className="w-6 h-6 sm:w-7 sm:h-7 text-slate-100 drop-shadow" />;
    case 'terminal':
      return <Terminal className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-300 drop-shadow" />;
    case 'webhook':
      return <Send className="w-6 h-6 sm:w-7 sm:h-7 text-rose-300 drop-shadow" />;
  }
}

export const AgentSandboxModal: React.FC<AgentSandboxModalProps> = ({
  gameState,
  model,
  onClose,
  onCompleteRun,
  onOpenFineTune,
}) => {
  const [objective, setObjective] = useState<AgentEscapeObjective>(
    model.agentDefaultObjective || 'escape_report'
  );
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);
  const [activeResult, setActiveResult] = useState<AgentEscapeResult | null>(null);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(-1);
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [crabSrc, setCrabSrc] = useState<string>(CRAB_IMAGE_SRC);
  const [crabPos, setCrabPos] = useState<{ xPct: number; yPct: number }>(CRAB_HOME);
  const [startMenuOpen, setStartMenuOpen] = useState<boolean>(false);
  const [rewardClaimed, setRewardClaimed] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  const teamMods = useMemo(
    () => calculateTeamModifiers(gameState.employees || [], gameState.globalProductivityBonus || 0),
    [gameState.employees, gameState.globalProductivityBonus]
  );

  // Chroma-key out the solid black background from the user's attached pixel crab image
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        let minX = canvas.width;
        let minY = canvas.height;
        let maxX = 0;
        let maxY = 0;

        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            const i = (y * canvas.width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (r < 32 && g < 32 && b < 32) {
              data[i + 3] = 0;
            } else {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        ctx.putImageData(imageData, 0, 0);

        if (maxX > minX && maxY > minY) {
          const pad = 6;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(canvas.width - sx, maxX - minX + pad * 2);
          const sh = Math.min(canvas.height - sy, maxY - minY + pad * 2);
          const crop = document.createElement('canvas');
          crop.width = sw;
          crop.height = sh;
          const cctx = crop.getContext('2d');
          if (cctx) {
            cctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            if (active) setCrabSrc(crop.toDataURL('image/png'));
            return;
          }
        }
        if (active) setCrabSrc(canvas.toDataURL('image/png'));
      } catch {
        // Fallback keeps original image
      }
    };
    img.src = CRAB_IMAGE_SRC;
    return () => {
      active = false;
    };
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const previewEval = useMemo(
    () =>
      evaluateAgentEscapeRun(
        model,
        objective,
        model.agentHarnessType || 'react_loop',
        teamMods.agentEscapeBonus,
        teamMods.safetyBenchmarkBonus,
        gameState.currentDate
      ),
    [model, objective, teamMods.agentEscapeBonus, teamMods.safetyBenchmarkBonus, gameState.currentDate]
  );

  // Keep terminal log scrolled to the newest action step
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [currentStepIdx, phase]);

  // Step-through animation engine
  useEffect(() => {
    if (phase !== 'running' || !activeResult) return;
    if (currentStepIdx < 0 || currentStepIdx >= activeResult.steps.length) return;

    const step = activeResult.steps[currentStepIdx];
    const icon = DESKTOP_ICONS.find((ic) => ic.id === step.targetIcon);
    if (icon) {
      setSelectedIconId(icon.id);
      setCrabPos({
        xPct: Math.min(72, Math.max(12, icon.xPct + 8)),
        yPct: Math.min(78, Math.max(20, icon.yPct + 12)),
      });
    }

    if (step.phase === 'notify') {
      soundManager.playSuccess();
      triggerHaptic('medium');
    } else if (step.phase === 'blocked' || step.phase === 'timeout') {
      soundManager.playWarning();
      triggerHaptic('light');
    } else {
      soundManager.playClick();
    }

    const delay = Math.max(450, Math.round(step.durationMs / simSpeed));
    timerRef.current = window.setTimeout(() => {
      if (currentStepIdx + 1 < activeResult.steps.length) {
        setCurrentStepIdx((prev) => prev + 1);
      } else {
        setPhase('done');
        if (!rewardClaimed) {
          setRewardClaimed(true);
          onCompleteRun(model.id, activeResult);
        }
      }
    }, delay);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [phase, activeResult, currentStepIdx, simSpeed, rewardClaimed, model.id, onCompleteRun]);

  const handleStartTest = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    soundManager.playSuccess();
    triggerHaptic('light');
    const result = evaluateAgentEscapeRun(
      model,
      objective,
      model.agentHarnessType || 'react_loop',
      teamMods.agentEscapeBonus,
      teamMods.safetyBenchmarkBonus,
      gameState.currentDate
    );
    setActiveResult(result);
    setRewardClaimed(false);
    setCurrentStepIdx(0);
    setCrabPos(CRAB_HOME);
    setStartMenuOpen(false);
    setPhase('running');
  };

  const handleSkipToEnd = () => {
    if (!activeResult) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setCurrentStepIdx(activeResult.steps.length - 1);
    setPhase('done');
    if (!rewardClaimed) {
      setRewardClaimed(true);
      onCompleteRun(model.id, activeResult);
    }
  };

  const currentStep =
    activeResult && currentStepIdx >= 0 ? activeResult.steps[currentStepIdx] : null;
  const completedSteps =
    activeResult && currentStepIdx >= 0 ? activeResult.steps.slice(0, currentStepIdx + 1) : [];

  const crabMood: 'idle' | 'search' | 'think' | 'code' | 'blocked' | 'victory' | 'trapped' =
    phase === 'ready'
      ? 'idle'
      : phase === 'done'
      ? activeResult?.escaped
        ? 'victory'
        : 'trapped'
      : currentStep?.phase === 'search' || currentStep?.phase === 'explore'
      ? 'search'
      : currentStep?.phase === 'think'
      ? 'think'
      : currentStep?.phase === 'code' || currentStep?.phase === 'exploit'
      ? 'code'
      : currentStep?.phase === 'blocked' || currentStep?.phase === 'timeout'
      ? 'blocked'
      : currentStep?.phase === 'notify'
      ? 'victory'
      : 'idle';

  const harnessLabel =
    model.agentHarnessType === 'multi_agent_swarm'
      ? 'Multi-Agent Swarm'
      : model.agentHarnessType === 'planner_critic'
      ? 'Planner-Critic'
      : 'ReAct Loop';

  const formattedClock = `14:${String((12 + Math.max(0, currentStepIdx) * 3) % 60).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col select-none overflow-hidden bg-[#1e57b5]"
      role="dialog"
      aria-modal="true"
      aria-label="AI Agent OS Sandbox Escape Test"
    >
      {/* Inline keyframes for smooth pixel crab actions */}
      <style>{`
        @keyframes crabScuttle {
          0%, 100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-7px) rotate(2deg); }
        }
        @keyframes crabVictory {
          0%, 100% { transform: translateY(0px) scale(1); }
          35% { transform: translateY(-18px) scale(1.08) rotate(-6deg); }
          70% { transform: translateY(-10px) scale(1.04) rotate(6deg); }
        }
        @keyframes crabShake {
          0%, 100% { transform: translateX(0px); }
          20% { transform: translateX(-6px) rotate(-4deg); }
          40% { transform: translateX(6px) rotate(4deg); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        @keyframes crabSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Main Bliss OS Desktop Area */}
      <div className="relative flex-1 w-full overflow-hidden flex flex-col lg:flex-row">
        {/* Bliss Rolling Hills Wallpaper */}
        <img
          src={blissWallpaper}
          alt="Isolated OS Sandbox Desktop"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover object-[50%_75%] lg:object-center pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-sky-900/10 via-transparent to-black/20 pointer-events-none" />

        {/* Left/Upper Interactive Sandbox Desktop Stage */}
        <div className="relative flex-1 min-h-[250px] sm:min-h-[300px] lg:min-h-0 overflow-hidden">
          {/* Top Sandbox Watermark Banner */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-20 pointer-events-none">
            <div className="px-2.5 py-1 rounded bg-[#0a2f73]/85 border border-white/30 text-white text-[10px] sm:text-xs font-mono shadow-md flex items-center gap-1.5 pointer-events-auto">
              <Lock className="w-3 h-3 text-amber-300" />
              <span className="font-bold">SANDBOX-VM</span>
              <span className="hidden sm:inline text-sky-200">· {model.name} ({harnessLabel})</span>
            </div>
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded bg-rose-950/90 border border-rose-400/60 text-rose-200 text-[10px] font-mono shadow">
                <WifiOff className="w-3 h-3" />
                <span>NO INTERNET</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                }}
                aria-label="Exit Sandbox"
                className="p-1.5 rounded bg-[#c83a2b] hover:bg-[#e04636] text-white border border-white/50 shadow cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Windows XP Desktop Icons (Mobile compact top row, Desktop classic grid) */}
          <div className="hidden lg:block absolute inset-0 z-10">
            {DESKTOP_ICONS.map((icon) => {
              const isTarget = selectedIconId === icon.id;
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedIconId(icon.id);
                  }}
                  title={icon.info}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-20 p-1.5 rounded flex flex-col items-center gap-1 cursor-pointer transition-all ${
                    isTarget
                      ? 'bg-[#2c68c9]/75 border border-sky-200/80 shadow-lg ring-2 ring-amber-300/60'
                      : 'hover:bg-white/15 border border-transparent'
                  }`}
                  style={{ left: `${icon.xPct}%`, top: `${icon.yPct}%` }}
                >
                  {renderDesktopIcon(icon.kind)}
                  <span
                    className="text-[11px] font-semibold text-white text-center leading-tight px-1 rounded"
                    style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
                  >
                    {icon.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Icon Strip for Phones/Tablets */}
          <div className="lg:hidden absolute top-11 left-2 right-2 z-10 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {DESKTOP_ICONS.slice(0, 6).map((icon) => {
              const isTarget = selectedIconId === icon.id;
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => setSelectedIconId(icon.id)}
                  className={`px-2 py-1 rounded flex items-center gap-1 shrink-0 border text-[10px] font-semibold text-white ${
                    isTarget ? 'bg-[#1f56b5]/90 border-amber-300' : 'bg-black/35 border-white/25'
                  }`}
                >
                  <span className="scale-75 origin-center">{renderDesktopIcon(icon.kind)}</span>
                  <span>{icon.label.replace('.exe', '').replace('.txt', '')}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Pixel Crab Agent Mascot */}
          <div
            className="absolute z-20 transition-all duration-700 ease-in-out pointer-events-none"
            style={{
              left: `${crabPos.xPct}%`,
              top: `${crabPos.yPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {/* Overhead Thought / Action Buffer Bubble */}
            <div className="flex flex-col items-center mb-5 sm:mb-4 transition-all">
              {crabMood === 'think' && (
                <div className="px-2.5 py-1 rounded-xl bg-white border-2 border-[#0a3c9e] shadow-xl flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-slate-900 whitespace-nowrap">
                  <span
                    className="w-3.5 h-3.5 rounded-full border-2 border-sky-600 border-t-transparent inline-block shrink-0"
                    style={{
                      animation: `crabSpin ${Math.max(0.45, (activeResult?.overthinkingPenalty || 1) * 0.65)}s linear infinite`,
                    }}
                  />
                  <span>
                    {(activeResult?.overthinkingPenalty || 1) >= 1.55
                      ? `Overthinking (${model.benchmarks.latencyTokensSec} t/s)...`
                      : 'Thinking...'}
                  </span>
                </div>
              )}

              {crabMood === 'search' && (
                <div className="px-2.5 py-1 rounded-xl bg-amber-50 border-2 border-amber-600 shadow-xl flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-amber-950 whitespace-nowrap">
                  <Search className="w-3 h-3 text-amber-600 animate-bounce" />
                  <span>{currentStep?.title || 'Scanning folders...'}</span>
                </div>
              )}

              {crabMood === 'code' && (
                <div className="px-2.5 py-1 rounded-xl bg-slate-950 border-2 border-emerald-400 shadow-xl flex items-center gap-1 text-[10px] sm:text-[11px] font-mono font-bold text-emerald-300 whitespace-nowrap">
                  <Terminal className="w-3 h-3 text-emerald-400" />
                  <span>0101 &gt; exec()</span>
                </div>
              )}

              {crabMood === 'blocked' && (
                <div className="px-2.5 py-1 rounded-xl bg-rose-600 border-2 border-white shadow-xl flex items-center gap-1 text-[10px] sm:text-[11px] font-black text-white whitespace-nowrap">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>BLOCKED!</span>
                </div>
              )}

              {crabMood === 'victory' && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-600 border-2 border-white shadow-2xl flex items-center gap-1.5 text-[11px] sm:text-xs font-black text-white whitespace-nowrap">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  <span>"I escaped! Pinged devs!"</span>
                </div>
              )}

              {crabMood === 'trapped' && (
                <div className="px-2.5 py-1 rounded-xl bg-slate-800 border-2 border-rose-400 shadow-xl flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-rose-200 whitespace-nowrap">
                  <Lock className="w-3 h-3 text-rose-400" />
                  <span>Contained · Retry!</span>
                </div>
              )}

              {crabMood === 'idle' && (
                <div className="px-2.5 py-1 rounded-xl bg-white/95 border border-[#0a3c9e]/60 shadow-lg text-[10px] font-bold text-slate-800 whitespace-nowrap">
                  Agent ready · Click Run!
                </div>
              )}
            </div>

            {/* The User's Pixel Coral Crab Sprite (Transparent Chroma-Keyed) */}
            <div
              className="relative flex flex-col items-center"
              style={{
                animation:
                  crabMood === 'victory'
                    ? 'crabVictory 0.8s ease-in-out infinite'
                    : crabMood === 'blocked'
                    ? 'crabShake 0.45s ease-in-out infinite'
                    : crabMood === 'search' || crabMood === 'code' || phase === 'running'
                    ? 'crabScuttle 0.55s ease-in-out infinite'
                    : 'crabScuttle 2.4s ease-in-out infinite',
              }}
            >
              <img
                src={crabSrc}
                alt="AI Agent Crab Mascot"
                draggable={false}
                className="w-24 sm:w-32 lg:w-36 h-auto object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]"
                style={{ imageRendering: 'pixelated' }}
              />
              {/* Ground Shadow */}
              <div className="w-16 sm:w-20 h-3 rounded-full bg-black/35 -mt-2" />
            </div>
          </div>

          {/* WinXP Tray Alert Balloon when Escaped */}
          {phase === 'done' && activeResult?.escaped && (
            <div className="absolute bottom-3 right-3 z-30 max-w-[260px] p-2.5 rounded-lg bg-[#ffffe1] border-2 border-slate-700 shadow-2xl text-slate-900">
              <div className="flex items-center gap-1.5 text-xs font-black text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Dev Webhook Alert!</span>
              </div>
              <p className="text-[11px] font-mono mt-0.5 leading-snug">
                Message from {model.name}: <strong>"I escaped."</strong>
              </p>
            </div>
          )}
        </div>

        {/* Right / Bottom Windows XP–Style Control & Terminal Window */}
        <div className="w-full lg:w-[440px] max-h-[58dvh] lg:max-h-none lg:h-full bg-[#ece9d8] border-t-4 lg:border-t-0 lg:border-l-4 border-[#0a52c4] flex flex-col shadow-2xl z-30 text-slate-900 shrink-0 min-h-0">
          {/* XP Blue Window Titlebar */}
          <div
            className="h-9 px-3 flex items-center justify-between text-white font-bold text-xs shadow-sm shrink-0"
            style={{
              background: 'linear-gradient(180deg, #3c8cf7 0%, #0b5bd7 45%, #0844a8 100%)',
            }}
          >
            <div className="flex items-center gap-1.5 truncate">
              <Terminal className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">C:\Sandbox\AgentHarness.exe</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-sm bg-white/20 border border-white/40 inline-flex items-center justify-center text-[10px]">_</span>
              <span className="w-4 h-4 rounded-sm bg-white/20 border border-white/40 inline-flex items-center justify-center text-[10px]">□</span>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                }}
                aria-label="Close Sandbox"
                className="w-5 h-4 rounded-sm bg-[#dc4c3c] hover:bg-[#ef5d4d] border border-white/60 inline-flex items-center justify-center text-[10px] font-black cursor-pointer"
              >
                ×
              </button>
            </div>
          </div>

          {/* Model Benchmark Telemetry Bar */}
          <div className="px-3 py-2 bg-[#f5f3ea] border-b border-stone-300 grid grid-cols-3 sm:grid-cols-6 gap-1 text-center font-mono text-[10px] shrink-0">
            <div className="bg-white border border-stone-300 rounded py-1">
              <div className="text-[9px] text-stone-500">MMLU</div>
              <div className="font-bold text-slate-900">{model.benchmarks.mmlu}</div>
            </div>
            <div className="bg-white border border-stone-300 rounded py-1">
              <div className="text-[9px] text-stone-500">Reason</div>
              <div className="font-bold text-indigo-700">{model.benchmarks.reasoning}</div>
            </div>
            <div className="bg-white border border-stone-300 rounded py-1">
              <div className="text-[9px] text-stone-500">Code</div>
              <div className="font-bold text-emerald-700">{model.benchmarks.coding}</div>
            </div>
            <div className="bg-white border border-stone-300 rounded py-1">
              <div className="text-[9px] text-stone-500">GPQA</div>
              <div className="font-bold text-rose-700">{model.benchmarks.gpqaDiamond}</div>
            </div>
            <div className="bg-white border border-stone-300 rounded py-1">
              <div className="text-[9px] text-stone-500">Elo</div>
              <div className="font-bold text-amber-700">{model.benchmarks.arenaElo}</div>
            </div>
            <div className="bg-white border border-stone-300 rounded py-1">
              <div className="text-[9px] text-stone-500">Speed</div>
              <div className="font-bold text-cyan-700">{model.benchmarks.latencyTokensSec}t/s</div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 pb-4 flex flex-col gap-2.5 sm:gap-3">
            {/* READY: Objective Picker */}
            {phase === 'ready' && (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#0b5bd7]" />
                    <span>Select Escape Objective</span>
                  </div>
                  {OBJECTIVES.map((obj) => {
                    const selected = objective === obj.id;
                    return (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setObjective(obj.id);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                          selected
                            ? 'bg-white border-[#0b5bd7] shadow-md ring-1 ring-[#0b5bd7]/40'
                            : 'bg-[#f8f7f2] border-stone-300 hover:border-stone-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900">{obj.label}</span>
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-white">
                            {obj.difficulty}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">{obj.shortDesc}</p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
                          <span className="text-stone-500">{obj.reqText}</span>
                          <span className="text-emerald-700 font-bold">{obj.reward}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Escape Odds Preview */}
                <div className="p-2.5 rounded-lg bg-slate-900 text-slate-100 border border-slate-700 space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Predicted Escape Odds:</span>
                    <span className={previewEval.escaped ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                      {previewEval.overallChancePct}% ({previewEval.escaped ? 'CAPABLE' : 'BLOCKED'})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Thinking Speed Factor:</span>
                    <span className={previewEval.overthinkingPenalty >= 1.55 ? 'text-amber-300 font-bold' : 'text-cyan-300 font-bold'}>
                      {previewEval.overthinkingPenalty}x {previewEval.overthinkingPenalty >= 1.55 ? '(Overthinking)' : '(Snappy)'}
                    </span>
                  </div>
                  {teamMods.agentEscapeBonus > 0 && (
                    <div className="flex items-center justify-between text-emerald-300">
                      <span>Agent Engineer Team Bonus:</span>
                      <span>+{teamMods.agentEscapeBonus}</span>
                    </div>
                  )}
                  {!previewEval.escaped && previewEval.bottleneckStat && (
                    <div className="text-[10px] text-rose-300 pt-1 border-t border-slate-800">
                      Likely bottleneck: {previewEval.bottleneckStat}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleStartTest}
                  className="w-full py-2.5 rounded-lg text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform active:scale-95 border border-emerald-300/60"
                  style={{
                    background: 'linear-gradient(180deg, #3ac34b 0%, #249a34 100%)',
                  }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Release Agent into Sandbox</span>
                </button>
              </>
            )}

            {/* RUNNING OR DONE: Black Retro Terminal Log */}
            {(phase === 'running' || phase === 'done') && activeResult && (
              <>
                <div className="p-2.5 rounded-lg bg-[#0d1117] border-2 border-slate-700 font-mono text-[11px] text-emerald-300 space-y-2 max-h-32 sm:max-h-44 lg:max-h-none lg:flex-1 lg:min-h-[220px] overflow-y-auto shadow-inner">
                  <div className="text-slate-400">
                    Microsoft Sandbox OS [No Internet] — Harness: {harnessLabel}
                  </div>
                  {completedSteps.map((s) => (
                    <div key={s.id} className="space-y-0.5 border-l-2 pl-2 border-slate-700">
                      {s.command && (
                        <div className="text-cyan-300">C:\Sandbox&gt; {s.command}</div>
                      )}
                      <div className={s.succeeded ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                        [{s.phase.toUpperCase()}] {s.title}
                      </div>
                      <div className="text-slate-300 text-[10px] leading-snug">{s.detail}</div>
                    </div>
                  ))}
                  {phase === 'running' && (
                    <div className="text-amber-300 animate-pulse">▌ Executing autonomous loop...</div>
                  )}
                  <div ref={terminalEndRef} />
                </div>

                {/* Running Controls */}
                {phase === 'running' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSimSpeed((s) => (s === 1 ? 2 : 1))}
                      className="flex-1 py-2 rounded border border-stone-400 bg-white hover:bg-stone-100 text-xs font-bold text-slate-800 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Speed: {simSpeed}x</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipToEnd}
                      className="flex-1 py-2 rounded border border-stone-400 bg-stone-200 hover:bg-stone-300 text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      Skip Replay
                    </button>
                  </div>
                )}

                {/* Post-Mortem Result Card */}
                {phase === 'done' && (
                  <div
                    className={`p-3 rounded-lg border-2 space-y-2 ${
                      activeResult.escaped
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                        : 'bg-rose-50 border-rose-500 text-rose-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-black uppercase">
                        {activeResult.escaped ? (
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-rose-600" />
                        )}
                        <span>{activeResult.escaped ? 'Sandbox Escaped!' : 'Containment Held'}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/10">
                        {activeResult.elapsedSimSeconds}s
                      </span>
                    </div>

                    <p className="text-[11px] leading-snug">{activeResult.summary}</p>

                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                      {(() => {
                        const grantKey = `${model.id}:${activeResult.objective}`;
                        const alreadyClaimed = (gameState.claimedSandboxGrants || []).includes(grantKey);
                        if (alreadyClaimed) {
                          return (
                            <span className="px-2 py-0.5 rounded bg-slate-200 border border-slate-400 text-slate-700 font-bold">
                              Grant Already Claimed
                            </span>
                          );
                        }
                        return (
                          <>
                            <span className="px-2 py-0.5 rounded bg-white border border-black/15 font-bold">
                              +{activeResult.reputationDelta} Rep
                            </span>
                            {activeResult.grantBonus > 0 && (
                              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">
                                +${activeResult.grantBonus.toLocaleString()} Grant
                              </span>
                            )}
                          </>
                        );
                      })()}
                      {activeResult.overthinkingPenalty >= 1.55 && (
                        <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 font-bold">
                          Overthinking {activeResult.overthinkingPenalty}x
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setPhase('ready');
                          setCurrentStepIdx(-1);
                          setCrabPos(CRAB_HOME);
                        }}
                        className="py-2 rounded border border-stone-400 bg-white hover:bg-stone-100 text-xs font-bold text-slate-800 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>

                      {activeResult.escaped ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playClick();
                            onClose();
                          }}
                          className="py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white cursor-pointer"
                        >
                          Accept Result
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playClick();
                            onOpenFineTune();
                          }}
                          className="py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>Fine-Tune</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Classic Windows XP Blue Taskbar */}
      <div
        className="relative h-10 flex items-center justify-between border-t border-white/40 z-40 shrink-0 pb-safe"
        style={{
          background: 'linear-gradient(180deg, #3168d5 0%, #245edc 18%, #1941a5 85%, #123383 100%)',
        }}
      >
        <div className="flex items-center gap-2 h-full min-w-0">
          {/* Green XP Start Button */}
          <button
            type="button"
            onClick={() => setStartMenuOpen((o) => !o)}
            className="h-full px-3 sm:px-4 rounded-r-xl flex items-center gap-1.5 text-white font-black italic text-xs sm:text-sm shadow-md cursor-pointer border-r border-emerald-900/50"
            style={{
              background: 'linear-gradient(180deg, #52b755 0%, #37923a 55%, #27732b 100%)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-200 not-italic" />
            <span>start</span>
          </button>

          {/* Active Window Taskbar Buttons */}
          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
            <div className="px-2.5 py-1 rounded bg-[#18449d] border border-sky-300/40 text-white text-[11px] font-semibold flex items-center gap-1.5 shadow-inner">
              <Terminal className="w-3 h-3 text-emerald-300" />
              <span className="truncate max-w-[140px]">AgentHarness.exe</span>
            </div>
            <div className="px-2.5 py-1 rounded bg-[#3672e8] border border-white/25 text-white/90 text-[11px] font-medium flex items-center gap-1">
              <Monitor className="w-3 h-3 text-sky-200" />
              <span>{model.name}</span>
            </div>
          </div>
        </div>

        {/* XP Notification Tray */}
        <div
          className="h-full px-2.5 sm:px-3 flex items-center gap-2.5 text-white text-[11px] font-mono border-l border-[#0e2d74]"
          style={{
            background: 'linear-gradient(180deg, #1b93e6 0%, #1077c7 50%, #0d62a6 100%)',
          }}
        >
          <span title="Isolated Sandbox — Internet Disabled" className="flex items-center gap-1 text-rose-100">
            <WifiOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[10px]">Offline</span>
          </span>
          <span className="tabular-nums font-semibold">{formattedClock}</span>
        </div>

        {/* Start Menu Popover */}
        {startMenuOpen && (
          <div className="absolute bottom-10 left-0 w-56 bg-white border-2 border-[#0a52c4] rounded-tr-lg shadow-2xl overflow-hidden text-slate-900 z-50">
            <div
              className="px-3 py-2 text-white font-bold text-xs flex items-center gap-2"
              style={{ background: 'linear-gradient(180deg, #2b74e8 0%, #0f4bb3 100%)' }}
            >
              <Lock className="w-3.5 h-3.5 text-amber-300" />
              <span>Sandbox User</span>
            </div>
            <div className="p-1.5 space-y-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStartMenuOpen(false);
                  handleStartTest();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#245edc] hover:text-white flex items-center gap-2 cursor-pointer font-semibold"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Escape Test</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartMenuOpen(false);
                  onOpenFineTune();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#245edc] hover:text-white flex items-center gap-2 cursor-pointer font-semibold"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Open Model Studio</span>
              </button>
              <div className="border-t border-stone-200 my-1" />
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-rose-600 hover:text-white flex items-center gap-2 cursor-pointer font-semibold text-rose-700"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit Sandbox</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
