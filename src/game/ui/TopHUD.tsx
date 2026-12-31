import React from 'react';
import { GameState, GameSpeed } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import {
  Calendar,
  DollarSign,
  GraduationCap,
  Users,
  Building2,
  Bell,
  Play,
  Pause,
  FastForward,
  Flame,
  Volume2,
  VolumeX,
  Menu,
} from 'lucide-react';

interface TopHUDProps {
  gameState: GameState;
  onSetSpeed: (speed: GameSpeed) => void;
  onToggleAudio: () => void;
  audioEnabled: boolean;
  onOpenNotifications: () => void;
  onOpenFinance: () => void;
  onOpenHeadquarters: () => void;
  onOpenResearch: () => void;
  onOpenProducts: () => void;
  onOpenPause: () => void;
  unreadNotifsCount: number;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const TopHUD: React.FC<TopHUDProps> = ({
  gameState,
  onSetSpeed,
  onToggleAudio,
  audioEnabled,
  onOpenNotifications,
  onOpenFinance,
  onOpenHeadquarters,
  onOpenResearch,
  onOpenProducts,
  onOpenPause,
  unreadNotifsCount,
}) => {
  const { year, month, day } = gameState.currentDate;
  const paddedDay = String(day).padStart(2, '0');
  const paddedMonth = String(month).padStart(2, '0');
  const numericDate = `${paddedDay}.${paddedMonth}.${year}`;
  const fullDateTitle = `${MONTH_NAMES[Math.max(0, Math.min(11, month - 1))]} ${day}, ${year}`;

  const totalSubscribers = (gameState.products || []).reduce((acc, p) => acc + (p.activeSubscribers || 0), 0);
  const effectivePaused = gameState.isPaused || gameState.speed === 0;

  const formatMoneyCompact = (val: number) => {
    if (!Number.isFinite(val)) return '$0';
    if (Math.abs(val) >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(val) >= 100_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
    const rounded = Math.round(val);
    const sign = rounded < 0 ? '-' : '';
    const spaced = Math.abs(rounded)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${sign}$${spaced}`;
  };

  const pillCls =
    'hud-pill-fit pointer-events-auto h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-[#041421]/60 hover:bg-[#061d2f]/75 backdrop-blur-md border border-white/15 shadow-[0_6px_22px_rgba(0,0,0,0.3)] flex items-center gap-1.5 sm:gap-2 text-slate-100 transition-colors whitespace-nowrap shrink-0';

  return (
    <header className="hud-top-wrap absolute top-1.5 sm:top-2.5 left-0 right-0 z-30 pointer-events-none select-none pt-safe px-2 sm:px-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2.5">
        {/* 1. Treasury / Cash Capsule */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            soundManager.playClick();
            onOpenFinance();
          }}
          title={`Cash: ${gameState.infiniteCash ? 'Unlimited' : formatMoneyCompact(gameState.cash)} · Rev ${formatMoneyCompact(gameState.monthlyRevenueEst)}/mo · Burn ${formatMoneyCompact(gameState.monthlyExpenseEst)}/mo`}
          aria-label={`Cash ${gameState.infiniteCash ? '$∞' : formatMoneyCompact(gameState.cash)}`}
          className={`${pillCls} cursor-pointer`}
        >
          <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white/15 flex items-center justify-center text-white shrink-0">
            <DollarSign className="w-3 h-3" />
          </span>
          <span
            className={`text-[11px] sm:text-xs font-mono font-semibold tabular-nums ${
              !gameState.infiniteCash && gameState.cash < 0 ? 'text-rose-300' : 'text-white'
            }`}
          >
            {gameState.infiniteCash ? '$∞' : formatMoneyCompact(gameState.cash)}
          </span>
        </button>

        {/* 2. Research & Reputation Capsule */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            soundManager.playClick();
            onOpenResearch();
          }}
          title={`Unlocked Research: ${gameState.unlockedResearchIds.length} · Reputation ${gameState.reputation}%`}
          aria-label={`Research ${gameState.unlockedResearchIds.length} unlocked, Reputation ${gameState.reputation}%`}
          className={`${pillCls} cursor-pointer hidden md:flex`}
        >
          <GraduationCap className="w-3.5 h-3.5 text-slate-200/90 shrink-0" />
          <span className="text-[11px] sm:text-xs font-mono font-semibold tabular-nums">
            {gameState.unlockedResearchIds.length}
          </span>
          <span className="text-[10px] font-mono text-cyan-200/80 border-l border-white/15 pl-1.5">
            {gameState.reputation}%
          </span>
        </button>

        {/* 3. Subscribers / Reach Capsule */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            soundManager.playClick();
            onOpenProducts();
          }}
          title={`Active Subscribers: ${totalSubscribers.toLocaleString()} · Staff: ${gameState.employees.length}`}
          aria-label={`Subscribers ${totalSubscribers.toLocaleString()}`}
          className={`${pillCls} cursor-pointer hidden sm:flex`}
        >
          <Users className="w-3.5 h-3.5 text-slate-200/90 shrink-0" />
          <span className="text-[11px] sm:text-xs font-mono font-semibold tabular-nums">
            {totalSubscribers.toLocaleString().replace(/,/g, ' ')}
          </span>
        </button>

        {/* 4. Live Date & Speed Capsule */}
        <div
          className={`${pillCls} gap-1.5 sm:gap-2`}
          title={`Simulation Date: ${fullDateTitle}`}
        >
          <Calendar className="w-3 h-3 text-cyan-300/90 shrink-0" />
          <span className="text-[11px] sm:text-xs font-mono font-semibold tabular-nums text-white">
            {numericDate}
          </span>
          <div className="h-3.5 w-px bg-white/15" />
          <div className="flex items-center gap-0.5">
            {(
              [
                { s: 0 as GameSpeed, label: 'Pause simulation', title: 'Pause (P / Space)', activeCls: 'bg-amber-500 text-slate-950', Icon: Pause },
                { s: 1 as GameSpeed, label: 'Normal speed', title: 'Normal Speed (1x)', activeCls: 'bg-cyan-400 text-slate-950', Icon: Play },
                { s: 2 as GameSpeed, label: 'Fast speed', title: 'Fast Speed (2x)', activeCls: 'bg-sky-400 text-slate-950', Icon: FastForward },
                { s: 5 as GameSpeed, label: 'Ultra speed', title: 'Ultra Speed (5x)', activeCls: 'bg-indigo-400 text-slate-950', Icon: Flame },
              ] as const
            ).map(({ s, label, title, activeCls, Icon }) => {
              const isSelected = s === 0 ? effectivePaused : !effectivePaused && gameState.speed === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    soundManager.playClick();
                    onSetSpeed(s);
                  }}
                  title={title}
                  aria-label={label}
                  className={`hud-speed-btn w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isSelected ? activeCls : 'text-slate-300/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Company & Utility Controls Capsule */}
        <div className={`${pillCls} pr-1 sm:pr-1.5 gap-1 sm:gap-1.5`}>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onOpenHeadquarters();
            }}
            title={`${gameState.companyName} · ${gameState.founderName}`}
            className="flex items-center gap-1.5 text-left cursor-pointer hover:text-cyan-200 transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-200/90 shrink-0" />
            <span className="text-[11px] sm:text-xs font-semibold tracking-tight max-w-[74px] sm:max-w-[110px] truncate">
              {gameState.companyName}
            </span>
          </button>

          <div className="h-3.5 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => {
              onToggleAudio();
              soundManager.playClick();
            }}
            title={audioEnabled ? 'Mute Audio' : 'Unmute Audio'}
            aria-label={audioEnabled ? 'Mute Audio' : 'Unmute Audio'}
            className="hud-util-btn hidden sm:flex w-6 h-6 rounded-full items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {audioEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onOpenNotifications();
            }}
            title="Notifications"
            aria-label="Notifications"
            className="hud-util-btn relative w-6 h-6 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Bell className="w-3 h-3" />
            {unreadNotifsCount > 0 && (
              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-rose-500 ring-1 ring-[#041421]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onOpenPause();
            }}
            title="Menu / Save (Esc)"
            aria-label="Open menu and save options"
            className="hud-util-btn w-6 h-6 rounded-full flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Menu className="w-3 h-3" />
          </button>
        </div>
      </div>
    </header>
  );
};
