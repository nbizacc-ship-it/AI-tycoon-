import React from 'react';
import { GameState, GameSpeed } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import { PWAInstallButton } from './PWAControls';
import {
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Award,
  Bell,
  Play,
  Pause,
  FastForward,
  Flame,
  Volume2,
  VolumeX,
  Menu,
  Coffee,
} from 'lucide-react';

interface TopHUDProps {
  gameState: GameState;
  onSetSpeed: (speed: GameSpeed) => void;
  onToggleAudio: () => void;
  audioEnabled: boolean;
  onOpenNotifications: () => void;
  onOpenFinance: () => void;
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
  onOpenPause,
  unreadNotifsCount,
}) => {
  const { year, month, day } = gameState.currentDate;
  const dateStr = `${MONTH_NAMES[Math.max(0, Math.min(11, month - 1))]} ${day}, ${year}`;
  const shortDate = `${MONTH_NAMES[Math.max(0, Math.min(11, month - 1))]} '${String(year).slice(-2)}`;

  const totalSubscribers = (gameState.products || []).reduce((acc, p) => acc + (p.activeSubscribers || 0), 0);
  const coffeeDays = gameState.coffeeBoostDaysRemaining || 0;

  const formatMoney = (val: number) => {
    if (!Number.isFinite(val)) return '$0';
    if (Math.abs(val) >= 1000000000) return `$${(val / 1000000000).toFixed(2)}B`;
    if (Math.abs(val) >= 1000000) return `$${(val / 1000000).toFixed(2)}M`;
    if (Math.abs(val) >= 1000) return `$${(val / 1000).toFixed(1)}k`;
    return `$${Math.round(val).toLocaleString()}`;
  };

  return (
    <header className="absolute top-0 left-0 right-0 z-30 bg-slate-950/95 border-b border-slate-800/90 text-slate-100 select-none shadow-xl pt-safe">
      <div className="h-14 sm:h-16 px-2 sm:px-4 flex items-center justify-between gap-1 sm:gap-3">
        {/* Left: Company Identity, Date & Speed */}
        <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0">
          {/* Company Crest (hidden on xs so date + speed + cash never overlap) */}
          <div className="hidden sm:flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md border border-cyan-400/40 text-xs sm:text-sm tracking-wider shrink-0">
              {gameState.companyName.substring(0, 2).toUpperCase()}
            </div>
            <div className="hidden md:block min-w-0">
              <div className="text-sm font-bold text-slate-100 tracking-tight flex items-center gap-1.5">
                <span className="truncate max-w-[140px]">{gameState.companyName}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/50 uppercase font-mono">
                  {gameState.mode}
                </span>
                {coffeeDays > 0 && (
                  <span
                    title={`Espresso boost active (+12% team output for ${coffeeDays}d)`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-600/50 text-[9px] font-mono"
                  >
                    <Coffee className="w-2.5 h-2.5" />
                    {coffeeDays}d
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                <span className="truncate">{gameState.founderName}</span>
                <span>·</span>
                <span className="text-slate-300 font-medium">Rep {gameState.reputation}%</span>
              </div>
            </div>
          </div>

          <div className="hidden md:block h-8 w-px bg-slate-800 shrink-0" />

          {/* Date & Calendar */}
          <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg bg-slate-900 border border-slate-800 whitespace-nowrap shrink-0">
            <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0 hidden sm:block" />
            <span className="hidden sm:inline text-xs font-mono font-semibold text-slate-200">{dateStr}</span>
            <span className="sm:hidden text-[11px] font-mono font-semibold text-slate-200">{shortDate}</span>
          </div>

          {/* Time Speed Controls */}
          <div className="flex items-center gap-0 sm:gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
            {(
              [
                { s: 0 as GameSpeed, label: 'Pause simulation', title: 'Pause (P / Space)', active: 'bg-amber-600 text-white', Icon: Pause },
                { s: 1 as GameSpeed, label: 'Normal speed', title: 'Normal Speed (1x)', active: 'bg-cyan-600 text-white', Icon: Play },
                { s: 2 as GameSpeed, label: 'Fast speed', title: 'Fast Speed (2x)', active: 'bg-indigo-600 text-white', Icon: FastForward },
                { s: 5 as GameSpeed, label: 'Ultra speed', title: 'Ultra Speed (5x)', active: 'bg-purple-600 text-white', Icon: Flame },
              ] as const
            ).map(({ s, label, title, active, Icon }) => (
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
                className={`p-1.5 rounded-md transition-colors cursor-pointer min-w-[26px] min-h-[28px] sm:min-w-[28px] flex items-center justify-center ${
                  gameState.speed === s ? active : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>

        {/* Center: Live Economic Indicators */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onOpenFinance();
            }}
            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-emerald-500/50 transition-all cursor-pointer shadow-sm whitespace-nowrap shrink-0"
          >
            <div className="hidden sm:flex w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-500/40 items-center justify-center text-emerald-400 shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="hidden sm:block text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-tight">Cash</div>
              <div
                className={`text-[11px] sm:text-sm font-mono font-bold leading-tight whitespace-nowrap tabular-nums ${
                  !gameState.infiniteCash && gameState.cash < 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
                }`}
              >
                {gameState.infiniteCash ? '$∞' : formatMoney(gameState.cash)}
              </div>
            </div>
          </button>

          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 whitespace-nowrap shrink-0">
            <div className="w-7 h-7 rounded-lg bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-tight">Rev /mo</div>
              <div className="text-sm font-mono font-bold text-cyan-300 leading-tight whitespace-nowrap">
                {formatMoney(gameState.monthlyRevenueEst)}
              </div>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 whitespace-nowrap shrink-0">
            <div className="w-7 h-7 rounded-lg bg-rose-950/80 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-tight">Burn /mo</div>
              <div className="text-sm font-mono font-bold text-rose-300 leading-tight whitespace-nowrap">
                {formatMoney(gameState.monthlyExpenseEst)}
              </div>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 whitespace-nowrap shrink-0">
            <div className="w-7 h-7 rounded-lg bg-purple-950/80 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-tight">Subscribers</div>
              <div className="text-sm font-mono font-bold text-purple-300 leading-tight whitespace-nowrap">
                {totalSubscribers.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 whitespace-nowrap shrink-0">
            <div className="w-7 h-7 rounded-lg bg-amber-950/80 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-tight">Team</div>
              <div className="text-sm font-mono font-bold text-amber-300 leading-tight whitespace-nowrap">
                {gameState.employees.length} staff
              </div>
            </div>
          </div>
        </div>

        {/* Right: Install, Audio, Notifications & Menu/Save */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton variant="compact" />
          </div>

          <button
            type="button"
            onClick={() => {
              onToggleAudio();
              soundManager.playClick();
            }}
            title={audioEnabled ? 'Mute Audio' : 'Unmute Audio'}
            aria-label={audioEnabled ? 'Mute Audio' : 'Unmute Audio'}
            className="hidden sm:flex p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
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
            className="relative p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold flex items-center justify-center border-2 border-slate-950">
                {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
              </span>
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
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
