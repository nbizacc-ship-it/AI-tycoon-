import React from 'react';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import {
  Building2,
  GraduationCap,
  Plus,
  Server,
  Briefcase,
  Megaphone,
  Users,
  LineChart,
  Trophy,
  Newspaper,
  Smartphone,
  Terminal,
  Cpu,
  Store,
  CandlestickChart,
} from 'lucide-react';

export type ActiveNavTab =
  | 'none'
  | 'headquarters'
  | 'research'
  | 'models'
  | 'infrastructure'
  | 'products'
  | 'device_studio'
  | 'retail'
  | 'exchange'
  | 'marketing'
  | 'employees'
  | 'finance'
  | 'market'
  | 'news'
  | 'smartphone';

interface BottomNavProps {
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  onOpenCrabMissions?: () => void;
  onOpenSandbox?: () => void;
  showSandboxShortcut?: boolean;
  crabBadgeCount?: number;
  unreadChatCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenCrabMissions,
  onOpenSandbox,
  showSandboxShortcut = false,
  crabBadgeCount = 0,
  unreadChatCount = 0,
}) => {
  const leftItems: { id: ActiveNavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'research', label: 'Research', icon: <GraduationCap className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'employees', label: 'Talent', icon: <Users className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'headquarters', label: 'Office', icon: <Building2 className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'infrastructure', label: 'Hardware', icon: <Server className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'device_studio', label: 'Device Studio', icon: <Cpu className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'products', label: 'Products', icon: <Briefcase className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'retail', label: 'Global Retail', icon: <Store className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
  ];

  const rightItems: { id: ActiveNavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'marketing', label: 'Marketing', icon: <Megaphone className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'finance', label: 'Finance', icon: <LineChart className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'exchange', label: 'Exchange', icon: <CandlestickChart className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'market', label: 'Competitors', icon: <Trophy className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
    { id: 'news', label: 'Tech Feed', icon: <Newspaper className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" /> },
  ];

  const iconBtnCls = (isActive: boolean) =>
    `hud-dock-btn relative group w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
      isActive
        ? 'bg-[#2b90ff]/25 text-cyan-200 ring-1 ring-sky-400/50 shadow-[0_0_16px_rgba(43,144,255,0.35)]'
        : 'text-white/75 hover:text-white hover:bg-white/10'
    }`;

  return (
    <nav className="hud-dock-wrap absolute bottom-1.5 sm:bottom-2.5 left-0 right-0 z-30 pointer-events-none select-none pb-safe px-2">
      <div className="max-w-5xl mx-auto flex items-center justify-center">
        <div className="hud-dock-bar pointer-events-auto flex items-center gap-0.5 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full bg-[#041421]/45 backdrop-blur-md border border-white/10 shadow-[0_10px_32px_rgba(0,0,0,0.42)] overflow-x-auto no-scrollbar max-w-full">
          {/* Left Wing Minimalist Icons */}
          {leftItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  soundManager.playClick();
                  onSelectTab(isActive ? 'none' : item.id);
                }}
                title={item.label}
                aria-label={item.label}
                className={iconBtnCls(isActive)}
              >
                {item.icon}
                {isActive && (
                  <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-cyan-300" />
                )}
              </button>
            );
          })}

          {/* Center Hero Action Button (+ Model Lab) */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              soundManager.playClick();
              onSelectTab(activeTab === 'models' ? 'none' : 'models');
            }}
            title="Model Lab — Train AI Model"
            aria-label="Model Lab"
            className={`hud-dock-plus mx-1 sm:mx-2.5 w-10 h-10 sm:w-11 sm:h-11 -my-1.5 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer shrink-0 ${
              activeTab === 'models'
                ? 'bg-gradient-to-b from-amber-300 to-orange-500 scale-105 ring-3 ring-orange-400/35 shadow-[0_0_24px_rgba(249,115,22,0.7)]'
                : 'bg-gradient-to-b from-amber-400 to-orange-500 hover:scale-105 active:scale-95 ring-3 ring-orange-500/20 shadow-[0_0_20px_rgba(249,115,22,0.5),0_6px_14px_rgba(0,0,0,0.45)]'
            }`}
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>

          {/* Right Wing Minimalist Icons */}
          {rightItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  soundManager.playClick();
                  onSelectTab(isActive ? 'none' : item.id);
                }}
                title={item.label}
                aria-label={item.label}
                className={iconBtnCls(isActive)}
              >
                {item.icon}
                {isActive && (
                  <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-cyan-300" />
                )}
              </button>
            );
          })}

          {/* Smartphone Messenger */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              soundManager.playClick();
              onSelectTab(activeTab === 'smartphone' ? 'none' : 'smartphone');
            }}
            title="Smartphone"
            aria-label="Open smartphone"
            className={iconBtnCls(activeTab === 'smartphone')}
          >
            <Smartphone className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            {unreadChatCount > 0 && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 ring-1 ring-[#041421]" />
            )}
          </button>

          {/* Crab Hub */}
          {onOpenCrabMissions && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                soundManager.playClick();
                onOpenCrabMissions();
              }}
              title="Crab Hub — Field Ops, Autopilot, Crab HQ & CrabCam"
              aria-label="Crab Hub"
              className="hud-dock-btn relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-all cursor-pointer shrink-0"
            >
              <img
                src="/assets/aistudio/images_e995c459.jpeg"
                alt="Crab Hub"
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover ring-1 ring-white/25"
              />
              {crabBadgeCount > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 ring-1 ring-[#041421]" />
              )}
            </button>
          )}

          {/* Agent Sandbox Escape (when unlocked) */}
          {showSandboxShortcut && onOpenSandbox && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                soundManager.playClick();
                onOpenSandbox();
              }}
              title="Agent Sandbox Escape"
              aria-label="Agent Sandbox"
              className="hud-dock-btn relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-amber-300 hover:text-amber-200 hover:bg-amber-500/15 transition-all cursor-pointer shrink-0"
            >
              <Terminal className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};
