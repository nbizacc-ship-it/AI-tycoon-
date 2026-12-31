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
} from 'lucide-react';

export type ActiveNavTab =
  | 'none'
  | 'headquarters'
  | 'research'
  | 'models'
  | 'infrastructure'
  | 'products'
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
    { id: 'research', label: 'Research', icon: <GraduationCap className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'employees', label: 'Talent', icon: <Users className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'headquarters', label: 'Office', icon: <Building2 className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'infrastructure', label: 'Hardware', icon: <Server className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'products', label: 'Products', icon: <Briefcase className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'marketing', label: 'Marketing', icon: <Megaphone className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
  ];

  const rightItems: { id: ActiveNavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'finance', label: 'Finance', icon: <LineChart className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'market', label: 'Competitors', icon: <Trophy className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
    { id: 'news', label: 'Tech Feed', icon: <Newspaper className="w-[18px] h-[18px] sm:w-5 sm:h-5" /> },
  ];

  const iconBtnCls = (isActive: boolean) =>
    `relative group w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
      isActive
        ? 'bg-white/15 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.25)]'
        : 'text-white/75 hover:text-white hover:bg-white/10'
    }`;

  return (
    <nav className="absolute bottom-2 sm:bottom-3.5 left-0 right-0 z-30 pointer-events-none select-none pb-safe px-2">
      <div className="max-w-5xl mx-auto flex items-center justify-center">
        <div className="pointer-events-auto flex items-center gap-0.5 sm:gap-2 px-2.5 sm:px-4 py-1 rounded-full bg-[#041421]/45 backdrop-blur-md border border-white/10 shadow-[0_10px_32px_rgba(0,0,0,0.42)] overflow-x-auto no-scrollbar max-w-full">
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
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-cyan-300" />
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
            className={`mx-1.5 sm:mx-3 w-11 h-11 sm:w-12 sm:h-12 -my-1.5 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer shrink-0 ${
              activeTab === 'models'
                ? 'bg-gradient-to-b from-amber-300 to-orange-500 scale-105 ring-4 ring-orange-400/35 shadow-[0_0_26px_rgba(249,115,22,0.7)]'
                : 'bg-gradient-to-b from-amber-400 to-orange-500 hover:scale-105 active:scale-95 ring-4 ring-orange-500/20 shadow-[0_0_22px_rgba(249,115,22,0.5),0_6px_14px_rgba(0,0,0,0.45)]'
            }`}
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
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
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-cyan-300" />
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
            <Smartphone className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            {unreadChatCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#041421]" />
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
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition-all cursor-pointer shrink-0"
            >
              <img
                src="/assets/aistudio/images_e995c459.jpeg"
                alt="Crab Hub"
                className="w-5 h-5 rounded-full object-cover ring-1 ring-white/25"
              />
              {crabBadgeCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#041421]" />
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
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-amber-300 hover:text-amber-200 hover:bg-amber-500/15 transition-all cursor-pointer shrink-0"
            >
              <Terminal className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};
