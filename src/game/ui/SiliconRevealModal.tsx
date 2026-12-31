import React, { useEffect, useState } from 'react';
import { CustomAsicDesign } from '../simulation/types';
import { soundManager } from '../sound/audio';
import { triggerHaptic } from '../../utils/haptics';
import customAsicArt from '../../assets/images/gpu_custom_asic_1794483435554.jpg';

interface SiliconRevealModalProps {
  asic: CustomAsicDesign;
  onClose: () => void;
}

export const SiliconRevealModal: React.FC<SiliconRevealModalProps> = ({ asic, onClose }) => {
  const [yieldPct, setYieldPct] = useState<number>(0);
  const [tflops, setTflops] = useState<number>(0);
  const [activeBlock, setActiveBlock] = useState<number>(0);

  const isLeadingNode = asic.fabPartner.includes('3nm') || asic.fabPartner.includes('18A');
  const targetYield = isLeadingNode ? 86 : 92;
  const targetTflops = asic.targetTFlops || asic.tflopsPerChip || 1200;
  const hbmChannels = asic.hbmChannels || (targetTflops > 1500 ? 8 : 4);
  const dieArea = asic.dieAreaMm2 || Math.round(400 + targetTflops / 10);

  useEffect(() => {
    soundManager.playSuccess();
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      const eased = 1 - Math.pow(1 - p, 3);
      setYieldPct(Math.round(targetYield * eased));
      setTflops(Math.round(targetTflops * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const blockTimer = window.setInterval(() => {
      setActiveBlock((prev) => (prev + 1) % 3);
    }, 1800);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(blockTimer);
    };
  }, [targetYield, targetTflops]);

  const dieBlocks = [
    {
      label: 'Tensor Matrix Array',
      sub: `${asic.fabPartner} systolic cores · ${dieArea} mm²`,
      color: 'text-indigo-300',
      dot: 'bg-indigo-400',
    },
    {
      label: 'Unified SRAM Fabric',
      sub: `${asic.sramMb} MB ultra-low-latency cache`,
      color: 'text-emerald-300',
      dot: 'bg-emerald-400',
    },
    {
      label: 'HBM Memory Channels',
      sub: `${hbmChannels} stacks · FP8 ${(asic.fp8TFlops || targetTflops * 2).toLocaleString()} TFLOPs`,
      color: 'text-cyan-300',
      dot: 'bg-cyan-400',
    },
  ];

  const cells = Array.from({ length: 49 }, (_, idx) => {
    const row = Math.floor(idx / 7);
    const col = idx % 7;
    const dist = Math.hypot(col - 3, row - 3);
    const visible = dist <= 3.1;
    const isCenter = row >= 2 && row <= 4 && col >= 2 && col <= 4;
    return { idx, visible, isCenter };
  });

  const activeCellBg =
    activeBlock === 0
      ? 'bg-indigo-500/50 border-indigo-200/50'
      : activeBlock === 1
      ? 'bg-emerald-500/45 border-emerald-200/50'
      : 'bg-cyan-500/45 border-cyan-200/50';

  return (
    <div
      className="fixed inset-0 z-[116] bg-[#06070b]/98 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Custom Silicon Reveal: ${asic.name}`}
    >
      <div
        className="relative w-full max-w-3xl obsidian-shell rounded-2xl overflow-hidden my-auto"
        style={{ animation: 'cardRevealUp 380ms cubic-bezier(0.16,1,0.3,1) both' }}
      >
        <div className="relative h-28 sm:h-36 overflow-hidden border-b border-emerald-400/20">
          <img
            src={customAsicArt}
            alt="Custom AI accelerator silicon die under studio lighting"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/60 to-[#080b12]/20" />
        </div>
        <div className="obsidian-sheen p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-emerald-300 mb-1.5">
                <span>Tape-Out Complete · {asic.fabPartner}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {asic.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {dieArea} mm² Die · {asic.producedChipsCount || 16} Accelerator Chips Online
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Silicon Reveal"
              className="w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer text-base font-bold"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Pure CSS Silicon Wafer & Die Matrix (Zero SVG) */}
            <div className="md:col-span-6 flex items-center justify-center">
              <div
                className="relative w-52 h-52 sm:w-64 sm:h-64 rounded-full overflow-hidden border border-white/[0.16] shadow-[0_0_60px_-15px_rgba(99,102,241,0.45)] flex items-center justify-center p-5"
                style={{
                  background:
                    'radial-gradient(circle at 48% 42%, #243046 0%, #0f172a 62%, #06080d 100%)',
                }}
              >
                <div className="grid grid-cols-7 gap-1 w-full h-full relative z-10">
                  {cells.map((cell) => (
                    <div
                      key={cell.idx}
                      className={`rounded-[3px] transition-colors duration-500 ${
                        !cell.visible
                          ? 'opacity-0'
                          : cell.isCenter
                          ? `${activeCellBg} border`
                          : 'bg-slate-400/15 border border-white/10'
                      }`}
                    />
                  ))}
                </div>
                <div
                  className="motion-safe-anim absolute inset-y-0 w-24 pointer-events-none z-20"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(165,180,252,0.34) 50%, transparent 100%)',
                    animation: 'waferSweep 3.4s ease-in-out infinite',
                  }}
                />
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-1.5 bg-[#06070b] rounded-t-sm z-20" />
              </div>
            </div>

            <div className="md:col-span-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Peak FP16
                  </span>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-white tabular-nums mt-0.5">
                    {tflops.toLocaleString()}
                    <span className="text-xs text-slate-500 font-normal ml-1">TFLOPs</span>
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Wafer Yield
                  </span>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-300 tabular-nums mt-0.5">
                    {yieldPct}%
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {dieBlocks.map((b, i) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setActiveBlock(i)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      activeBlock === i
                        ? 'bg-white/[0.07] border border-white/[0.16]'
                        : 'border border-transparent hover:bg-white/[0.03]'
                    }`}
                  >
                    <div>
                      <div
                        className={`text-xs font-semibold ${
                          activeBlock === i ? b.color : 'text-slate-200'
                        }`}
                      >
                        {b.label}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">{b.sub}</div>
                    </div>
                    <span
                      className={`w-2.5 h-2.5 rounded-sm shrink-0 ${
                        activeBlock === i ? b.dot : 'bg-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs font-mono text-slate-400">
                  {asic.powerWatts}W TDP · {hbmChannels} HBM Channels
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    soundManager.playClick();
                    onClose();
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-[#08090d] text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  Mount to Cluster
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
