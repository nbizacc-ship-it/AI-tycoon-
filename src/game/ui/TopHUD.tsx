import React from 'react';
import { GameState, GameSpeed } from '../simulation/types';
import { soundManager } from '../sound/audio';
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
} from 'lucide-react';

interface TopHUDProps {
  gameState: GameState;
  onSetSpeed: (speed: GameSpeed) => void;
  onToggleAudio: () => void;
  audioEnabled: boolean;
  onOpenNotifications: () => void;
  onOpenFinance: () => void;
  unreadNotifsCount: number;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const TopHUD: React.FC<TopHUDProps> = ({
  gameState,
  onSetSpeed,
  onToggleAudio,
  audioEnabled,
  onOpenNotifications,
  onOpenFinance,
  unreadNotifsCount,
}) => {
  const { year, month, day } = gameState.currentDate;
  const dateStr = `${MONTH_NAMES[month - 1]} ${day}, ${year}`;

  const totalSubscribers = gameState.products.reduce((acc, p) => acc + p.activeSubscribers, 0);

  const formatMoney = (val: number) => {
    if (Math.abs(val) >= 1000000000) {
      return `$${(val / 1000000000).toFixed(2)}B`;
    }
    if (Math.abs(val) >= 1000000) {
      return `$${(val / 1000000).toFixed(2)}M`;
    }
    if (Math.abs(val) >= 1000) {
      return `$${(val / 1000).toFixed(1)}k`;
    }
    return `$${val.toLocaleString()}`;
  };

  return (
    <header className="absolute top-0 left-0 right-0 z-30 h-16 bg-slate-950/95 border-b border-slate-800/90 px-4 flex items-center justify-between text-slate-100 select-none shadow-xl">
      {/* Left: Company Identity & Date */}
      <div className="flex items-center gap-4">
        {/* Company Crest */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md border border-cyan-400/40 text-sm tracking-wider">
            {gameState.companyName.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-100 tracking-tight flex items-center gap-1.5">
              <span>{gameState.companyName}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/50 uppercase font-mono">
                {gameState.mode}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <span>{gameState.founderName}</span>
              <span>·</span>
              <span className="text-slate-300 font-medium">Rep: {gameState.reputation}%</span>
            </div>
          </div>
        </div>

        {/* Vertical divider */}
        <div className="h-8 w-px bg-slate-800" />

        {/* Date & Calendar */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 whitespace-nowrap shrink-0">
          <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-mono font-semibold text-slate-200 whitespace-nowrap">{dateStr}</span>
        </div>

        {/* Time Speed Controls */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              onSetSpeed(0);
            }}
            title="Pause (P / Space)"
            aria-label="Pause simulation"
            className={`p-1.5 rounded-md transition-colors ${
              gameState.speed === 0 ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              onSetSpeed(1);
            }}
            title="Normal Speed (1x)"
            aria-label="Normal speed"
            className={`p-1.5 rounded-md transition-colors ${
              gameState.speed === 1 ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              onSetSpeed(2);
            }}
            title="Fast Speed (2x)"
            aria-label="Fast speed"
            className={`p-1.5 rounded-md transition-colors ${
              gameState.speed === 2 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              onSetSpeed(5);
            }}
            title="Ultra Speed (5x)"
            aria-label="Ultra speed"
            className={`p-1.5 rounded-md transition-colors ${
              gameState.speed === 5 ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center: Live Economic Indicators */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Cash Balance */}
        <button
          onClick={() => {
            soundManager.playClick();
            onOpenFinance();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-emerald-500/50 transition-all cursor-pointer shadow-sm group whitespace-nowrap shrink-0"
        >
          <div className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <DollarSign className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider leading-tight">Cash</div>
            <div
              className={`text-sm font-mono font-bold leading-tight whitespace-nowrap tabular-nums ${
                !gameState.infiniteCash && gameState.cash < 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
              }`}
            >
              {gameState.infiniteCash ? '$∞' : formatMoney(gameState.cash)}
            </div>
          </div>
        </button>

        {/* Monthly Revenue */}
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

        {/* Monthly Expenses */}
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

        {/* Active Subscribers */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 whitespace-nowrap shrink-0">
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

        {/* Team Headcount */}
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

      {/* Right: Install, Audio & Notifications */}
      <div className="flex items-center gap-2">
        <PWAInstallButton variant="compact" />
        {/* Audio Mute/Unmute */}
        <button
          onClick={() => {
            onToggleAudio();
            soundManager.playClick();
          }}
          title={audioEnabled ? 'Mute Audio' : 'Unmute Audio'}
          aria-label={audioEnabled ? 'Mute Audio' : 'Unmute Audio'}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
        >
          {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>

        {/* Notifications Tray */}
        <button
          onClick={() => {
            soundManager.playClick();
            onOpenNotifications();
          }}
          title="Notifications"
          aria-label="Notifications"
          className="relative p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
        >
          <Bell className="w-4 h-4" />
          {unreadNotifsCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold flex items-center justify-center border-2 border-slate-950">
              {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
