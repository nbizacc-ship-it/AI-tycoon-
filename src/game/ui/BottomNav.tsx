import React from 'react';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import {
  Building2,
  FlaskConical,
  Cpu,
  Server,
  Briefcase,
  Megaphone,
  Users,
  LineChart,
  Globe2,
  Newspaper,
  Smartphone,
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
  showSmartphoneShortcut?: boolean;
  unreadChatCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadChatCount = 0,
}) => {
  const navItems: { id: ActiveNavTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'headquarters', label: 'Office', shortLabel: 'Office', icon: <Building2 className="w-4 h-4" /> },
    { id: 'research', label: 'Research', shortLabel: 'R&D', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'models', label: 'Model Lab', shortLabel: 'Models', icon: <Cpu className="w-4 h-4" /> },
    { id: 'infrastructure', label: 'Hardware', shortLabel: 'GPUs', icon: <Server className="w-4 h-4" /> },
    { id: 'products', label: 'Products', shortLabel: 'Apps', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'marketing', label: 'Marketing', shortLabel: 'Growth', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'employees', label: 'Talent', shortLabel: 'Team', icon: <Users className="w-4 h-4" /> },
    { id: 'finance', label: 'Finance', shortLabel: 'Money', icon: <LineChart className="w-4 h-4" /> },
    { id: 'market', label: 'Competitors', shortLabel: 'Rivals', icon: <Globe2 className="w-4 h-4" /> },
    { id: 'news', label: 'Tech Feed', shortLabel: 'Wire', icon: <Newspaper className="w-4 h-4" /> },
  ];

  return (
    <nav className="absolute bottom-0 left-0 right-0 z-30 bg-slate-950/95 border-t border-slate-800/90 shadow-2xl select-none pb-safe">
      <div className="h-16 px-2 sm:px-3 flex items-center gap-1.5 sm:justify-center">
        {/* Smartphone Quick Trigger Button (pinned on left) */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            soundManager.playClick();
            onSelectTab(activeTab === 'smartphone' ? 'none' : 'smartphone');
          }}
          aria-label="Open smartphone"
          className={`relative px-2.5 sm:px-3 py-1.5 rounded-xl border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 font-semibold transition-all cursor-pointer shrink-0 min-w-[52px] min-h-[46px] sm:min-h-0 ${
            activeTab === 'smartphone'
              ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-500/20'
              : 'bg-emerald-950/80 text-emerald-300 border-emerald-600/50 hover:bg-emerald-900/80'
          }`}
        >
          <Smartphone className="w-4 h-4 text-emerald-300" />
          <span className="text-[10px] sm:text-xs leading-none">Phone</span>
          {unreadChatCount > 0 && (
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-slate-950" />
          )}
        </button>

        {/* Horizontally scrollable 10 management tabs with crisp micro-labels on mobile */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 flex-1 sm:flex-initial">
          {navItems.map((item) => {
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
                aria-label={item.label}
                className={`px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 min-w-[50px] min-h-[46px] sm:min-h-0 ${
                  isActive
                    ? 'bg-slate-800 text-white border border-slate-600 shadow-md ring-1 ring-slate-400/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-cyan-400' : 'text-slate-400'}>{item.icon}</span>
                <span className="text-[9px] sm:text-xs leading-none sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline text-xs">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
