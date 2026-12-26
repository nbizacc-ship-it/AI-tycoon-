export function triggerHaptic(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  if (typeof window === 'undefined') return;
  try {
    const cap = (window as unknown as {
      Capacitor?: {
        Plugins?: {
          Haptics?: { impact?: (opts: { style: string }) => Promise<void> };
        };
      };
    }).Capacitor;

    if (cap?.Plugins?.Haptics?.impact) {
      const capStyle = style === 'heavy' ? 'HEAVY' : style === 'medium' ? 'MEDIUM' : 'LIGHT';
      cap.Plugins.Haptics.impact({ style: capStyle }).catch(() => {});
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ms = style === 'heavy' ? 28 : style === 'medium' ? 16 : 8;
      navigator.vibrate(ms);
    }
  } catch {
    // Gracefully ignore in unsupported browsers
  }
}
