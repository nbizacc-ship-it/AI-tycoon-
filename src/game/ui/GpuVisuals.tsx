import React from 'react';
import { GpuSupplier } from '../simulation/types';
import { ENVIRONMENT_ASSETS } from '../world/assets';

interface GpuCardVisualProps {
  cardId: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  supplier?: GpuSupplier;
  customChipName?: string;
}

export const GpuCardVisual: React.FC<GpuCardVisualProps> = ({
  cardId,
  className = '',
  size = 'md',
  supplier = 'nvidia',
  customChipName = 'APEX-NPU',
}) => {
  const dimensions = {
    sm: 'w-14 h-9',
    md: 'w-24 h-15',
    lg: 'w-36 h-24',
  }[size];

  // Resolve photorealistic studio asset from generated nano banana models
  let imageSrc: string = ENVIRONMENT_ASSETS.gpus.gpu_v100;
  let cardTitle = 'V100 PCIe';
  let badgeColor = 'bg-emerald-600/90 text-emerald-200 border-emerald-500/50';

  if (cardId === 'gpu_v100') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_v100;
    cardTitle = 'Tesla V100';
    badgeColor = 'bg-emerald-600/90 text-white border-emerald-400/60';
  } else if (cardId === 'gpu_a100') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_a100;
    cardTitle = 'A100 SXM4';
    badgeColor = 'bg-emerald-600/90 text-white border-emerald-400/60';
  } else if (cardId === 'gpu_h100') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_h100;
    cardTitle = 'H100 SXM5';
    badgeColor = 'bg-emerald-500 text-black font-extrabold border-emerald-300';
  } else if (cardId === 'gpu_b200') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_b200;
    cardTitle = 'B200 Blackwell';
    badgeColor = 'bg-amber-500 text-black font-extrabold border-amber-300';
  } else if (cardId === 'gpu_mi300x') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_mi300x;
    cardTitle = 'MI300X';
    badgeColor = 'bg-rose-600/90 text-white border-rose-400/60';
  } else if (cardId === 'gpu_tpu_v5p') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_tpu_v5p;
    cardTitle = 'TPU v5p';
    badgeColor = 'bg-blue-600/90 text-white border-blue-400/60';
  } else if (cardId === 'gpu_gaudi_3' || cardId === 'gpu_gaudi3') {
    imageSrc = ENVIRONMENT_ASSETS.gpus.gpu_gaudi_3;
    cardTitle = 'Gaudi 3';
    badgeColor = 'bg-sky-600/90 text-white border-sky-400/60';
  } else if (cardId === 'custom_asic' || cardId.startsWith('asic_')) {
    imageSrc = ENVIRONMENT_ASSETS.gpus.custom_asic;
    cardTitle = customChipName || 'Custom ASIC';
    badgeColor = 'bg-purple-600/90 text-white border-purple-400/60';
  }

  return (
    <div
      className={`relative rounded-xl overflow-hidden shadow-lg border border-slate-700/80 bg-slate-950 shrink-0 group ${dimensions} ${className}`}
    >
      <img
        src={imageSrc}
        alt={cardTitle}
        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
      />
      {/* Subtle bottom gradient overlay & label badge */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
      <span
        className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-tight border backdrop-blur-md shadow-sm ${badgeColor}`}
      >
        {cardTitle}
      </span>
    </div>
  );
};
