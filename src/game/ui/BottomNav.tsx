import React from 'react';
import { soundManager } from '../sound/audio';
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
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  showSmartphoneShortcut = false,
}) => {
  const navItems: { id: ActiveNavTab; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'headquarters', label: 'Office', icon: <Building2 className="w-4 h-4" />, color: 'cyan' },
    { id: 'research', label: 'Research', icon: <FlaskConical className="w-4 h-4" />, color: 'purple' },
    { id: 'models', label: 'Model Lab', icon: <Cpu className="w-4 h-4" />, color: 'indigo' },
    { id: 'infrastructure', label: 'Hardware', icon: <Server className="w-4 h-4" />, color: 'emerald' },
    { id: 'products', label: 'Products', icon: <Briefcase className="w-4 h-4" />, color: 'amber' },
    { id: 'marketing', label: 'Marketing', icon: <Megaphone className="w-4 h-4" />, color: 'pink' },
    { id: 'employees', label: 'Talent', icon: <Users className="w-4 h-4" />, color: 'blue' },
    { id: 'finance', label: 'Finance', icon: <LineChart className="w-4 h-4" />, color: 'emerald' },
    { id: 'market', label: 'Competitors', icon: <Globe2 className="w-4 h-4" />, color: 'sky' },
    { id: 'news', label: 'Tech Feed', icon: <Newspaper className="w-4 h-4" />, color: 'teal' },
  ];

  return (
    <nav className="absolute bottom-0 left-0 right-0 z-30 h-16 bg-slate-950/95 border-t border-slate-800/90 px-3 flex items-center justify-center gap-1.5 shadow-2xl select-none">
      {/* Smartphone Quick Trigger Button */}
      <button
        onClick={() => {
          soundManager.playClick();
          onSelectTab(activeTab === 'smartphone' ? 'none' : 'smartphone');
        }}
        className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-all mr-2 cursor-pointer ${
          activeTab === 'smartphone'
            ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-500/20'
            : 'bg-emerald-950/80 text-emerald-300 border-emerald-600/50 hover:bg-emerald-900/80'
        }`}
      >
        <Smartphone className="w-4 h-4 text-emerald-400" />
        <span className="hidden xs:inline">Phone</span>
      </button>

      {/* Main 10 Navigation Panels */}
      <div className="flex items-center gap-1 overflow-x-auto py-1 max-w-full">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                soundManager.playClick();
                onSelectTab(isActive ? 'none' : item.id);
              }}
              className={`px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-slate-800 text-white border border-slate-600 shadow-md ring-1 ring-slate-400/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 border border-transparent'
              }`}
            >
              <span className={isActive ? 'text-cyan-400' : 'text-slate-400'}>{item.icon}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
