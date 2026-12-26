import React from 'react';
import { CheckCircle2, AlertTriangle, Info, Trophy, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'warning' | 'info' | 'milestone';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const toneStyles =
    toast.tone === 'success'
      ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
      : toast.tone === 'warning'
      ? 'bg-amber-950/95 border-amber-500/60 text-amber-100'
      : toast.tone === 'milestone'
      ? 'bg-indigo-950/95 border-cyan-400/70 text-cyan-100'
      : 'bg-slate-900/95 border-slate-600 text-slate-100';

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning'
      ? AlertTriangle
      : toast.tone === 'milestone'
      ? Trophy
      : Info;

  const iconColor =
    toast.tone === 'success'
      ? 'text-emerald-400'
      : toast.tone === 'warning'
      ? 'text-amber-400'
      : toast.tone === 'milestone'
      ? 'text-cyan-300'
      : 'text-sky-400';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-1.5rem)] max-w-md pointer-events-none"
      style={{ top: 'calc(4.5rem + env(safe-area-inset-top, 0px))' }}
    >
      <div
        className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-2xl text-xs font-medium ${toneStyles}`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
        <span className="flex-1 leading-snug">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
