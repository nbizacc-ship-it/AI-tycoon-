import React, { useState } from 'react';
import { GameState, Employee } from '../simulation/types';
import { OFFICE_TIER_DATA } from '../simulation/constants';
import { EMPLOYEE_ROLE_META, calculateTeamModifiers } from '../simulation/rules';
import { soundManager } from '../sound/audio';
import { AvatarGenerator } from './AvatarGenerator';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Users,
  GraduationCap,
  Sparkles,
  Award,
  CheckCircle2,
  Code2,
} from 'lucide-react';

interface EmployeesModalProps {
  gameState: GameState;
  onClose: () => void;
  onHireCandidate: (candidate: Employee) => void;
  onFireEmployee: (employeeId: string) => void;
  onPromoteEmployee?: (employeeId: string) => void;
}

export const EmployeesModal: React.FC<EmployeesModalProps> = ({
  gameState,
  onClose,
  onHireCandidate,
  onFireEmployee,
  onPromoteEmployee,
}) => {
  const [candidateIndex, setCandidateIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'desk' | 'roster'>('desk');

  const currentTierData =
    OFFICE_TIER_DATA.find((o) => o.tier === gameState.officeTier) || OFFICE_TIER_DATA[0];
  const maxCapacity = currentTierData.capacity;
  const isFull = gameState.employees.length >= maxCapacity;

  const candidatePool = gameState.candidatePool || [];
  const safeIndex = candidatePool.length > 0 ? Math.min(candidateIndex, candidatePool.length - 1) : 0;
  const currentCandidate = candidatePool[safeIndex] || null;
  const teamMods = calculateTeamModifiers(gameState.employees || [], gameState.globalProductivityBonus || 0);

  const handlePrev = () => {
    if (candidatePool.length === 0) return;
    soundManager.playClick();
    setCandidateIndex((prev) => {
      const clamped = Math.min(prev, candidatePool.length - 1);
      return clamped > 0 ? clamped - 1 : candidatePool.length - 1;
    });
  };

  const handleNext = () => {
    if (candidatePool.length === 0) return;
    soundManager.playClick();
    setCandidateIndex((prev) => {
      const clamped = Math.min(prev, candidatePool.length - 1);
      return clamped < candidatePool.length - 1 ? clamped + 1 : 0;
    });
  };

  const handleHire = (candidate: Employee) => {
    if (isFull || (!gameState.infiniteCash && gameState.cash < candidate.salaryMonthly)) return;
    soundManager.playCoin();
    onHireCandidate(candidate);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-1.5 sm:p-4">
      <div className="relative w-full max-w-5xl h-[94dvh] sm:h-[92vh] sm:max-h-[820px] rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-900 border border-amber-900/40">
        {/* Top Control Bar over Desk */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-0 sm:h-14 bg-stone-950/95 border-b border-stone-800 text-slate-100 flex flex-wrap items-center justify-between gap-2 z-20 shrink-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-[11px] sm:text-xs uppercase font-mono tracking-wider font-bold text-amber-400 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-amber-500" />
              <span className="hidden sm:inline">Founder's Desk · Talent</span>
              <span className="sm:hidden">Hiring</span>
            </span>
            <div className="flex items-center gap-1 bg-stone-900 p-1 rounded-xl border border-stone-800 text-[11px] sm:text-xs">
              <button
                onClick={() => setViewMode('desk')}
                className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === 'desk'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Resumes ({candidatePool.length})
              </button>
              <button
                onClick={() => setViewMode('roster')}
                className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === 'roster'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Roster ({gameState.employees.length}/{maxCapacity})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs font-mono text-slate-300 hidden md:block">
              HQ Capacity: <strong className="text-amber-400">{gameState.employees.length}</strong> / {maxCapacity} staff
            </div>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Talent Hiring"
              className="p-1.5 rounded-lg hover:bg-stone-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Mode 1: Skeuomorphic Wooden Desk with Paper CV */}
        {viewMode === 'desk' ? (
          <div
            className="relative flex-1 flex flex-col sm:flex-row items-center justify-start sm:justify-center gap-3 p-3 sm:p-4 select-none overflow-y-auto overflow-x-hidden"
            style={{
              backgroundColor: '#3b2416',
              backgroundImage: `
                radial-gradient(ellipse at center, rgba(82, 47, 26, 0.9) 0%, rgba(38, 20, 10, 0.98) 100%),
                repeating-linear-gradient(0deg, transparent, transparent 38px, rgba(0, 0, 0, 0.15) 39px, rgba(0, 0, 0, 0.15) 40px),
                linear-gradient(90deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0.2) 100%)
              `,
              boxShadow: 'inset 0 0 100px rgba(0,0,0,0.85)',
            }}
          >
            {/* Top-Right Desk Plant (hidden on small phones to keep CV clear) */}
            <div className="hidden md:block absolute top-4 right-6 w-44 h-44 pointer-events-none drop-shadow-[0_15px_25px_rgba(0,0,0,0.7)] z-10">
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {/* Pot rim shadow */}
                <circle cx="100" cy="100" r="92" fill="#142617" opacity="0.6" />
                {/* Clay pot rim */}
                <circle cx="100" cy="100" r="88" fill="#4d5f47" stroke="#32402e" strokeWidth="6" />
                <circle cx="100" cy="100" r="82" fill="#202c1d" />
                {/* Lush succulent leaves layered in concentric rosette rings */}
                {[...Array(24)].map((_, i) => {
                  const angle = (i * 360) / 24;
                  return (
                    <ellipse
                      key={`l1_${i}`}
                      cx="100"
                      cy="44"
                      rx="14"
                      ry="26"
                      fill="#3a5a40"
                      stroke="#283e2c"
                      strokeWidth="1.5"
                      transform={`rotate(${angle} 100 100)`}
                    />
                  );
                })}
                {[...Array(18)].map((_, i) => {
                  const angle = (i * 360) / 18 + 10;
                  return (
                    <ellipse
                      key={`l2_${i}`}
                      cx="100"
                      cy="56"
                      rx="12"
                      ry="22"
                      fill="#588157"
                      stroke="#344e41"
                      strokeWidth="1.5"
                      transform={`rotate(${angle} 100 100)`}
                    />
                  );
                })}
                {[...Array(12)].map((_, i) => {
                  const angle = (i * 360) / 12 + 20;
                  return (
                    <ellipse
                      key={`l3_${i}`}
                      cx="100"
                      cy="72"
                      rx="10"
                      ry="18"
                      fill="#84a98c"
                      stroke="#4f772d"
                      strokeWidth="1.2"
                      transform={`rotate(${angle} 100 100)`}
                    />
                  );
                })}
                {/* Center bud rosette */}
                <circle cx="100" cy="100" r="16" fill="#a3b18a" />
                <circle cx="100" cy="100" r="8" fill="#dad7cd" />
              </svg>
            </div>

            {/* Middle-Right Porcelain Saucer with Fresh Hot Black Coffee & Crema */}
            <div className="hidden md:block absolute bottom-12 right-12 w-40 h-40 pointer-events-none drop-shadow-[0_20px_35px_rgba(0,0,0,0.85)] z-10">
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {/* Cast shadow under saucer */}
                <circle cx="104" cy="104" r="88" fill="#000000" opacity="0.45" filter="blur(4px)" />
                {/* Porcelain saucer */}
                <circle cx="100" cy="100" r="88" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="4" />
                <circle cx="100" cy="100" r="76" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="2" />
                {/* Porcelain cup handle */}
                <path
                  d="M 44 92 C 16 92, 16 122, 44 122"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 44 92 C 20 92, 20 122, 44 122"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Porcelain cup body */}
                <circle cx="104" cy="100" r="54" fill="#ffffff" stroke="#cbd5e1" strokeWidth="3" />
                <circle cx="104" cy="100" r="48" fill="#0f0c08" />
                {/* Rich black coffee with golden-brown crema swirl */}
                <circle cx="104" cy="100" r="46" fill="#1f1610" />
                <ellipse cx="102" cy="98" rx="42" ry="40" fill="#2b1810" />
                <ellipse cx="118" cy="90" rx="14" ry="10" fill="#78350f" opacity="0.45" />
                {/* Micro crema bubbles */}
                <circle cx="120" cy="85" r="3" fill="#b45309" opacity="0.8" />
                <circle cx="126" cy="88" r="2" fill="#d97706" opacity="0.7" />
                <circle cx="115" cy="89" r="1.5" fill="#f59e0b" opacity="0.9" />
                <circle cx="92" cy="115" r="2.5" fill="#b45309" opacity="0.75" />
                <circle cx="88" cy="110" r="1.5" fill="#d97706" opacity="0.85" />
                <circle cx="95" cy="118" r="1" fill="#f59e0b" opacity="0.9" />
                {/* Specular gloss reflection */}
                <path
                  d="M 124 74 A 40 40 0 0 1 142 98"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </svg>
            </div>

            {/* Desktop Left Navigation Arrow */}
            {candidatePool.length > 1 && (
              <button
                onClick={handlePrev}
                className="hidden sm:flex absolute left-4 z-30 p-3 rounded-full bg-stone-900/85 hover:bg-stone-900 text-stone-200 hover:text-white shadow-2xl border border-stone-700/80 cursor-pointer transition-all"
                title="Previous Resume"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {/* Desktop Right Navigation Arrow */}
            {candidatePool.length > 1 && (
              <button
                onClick={handleNext}
                className="hidden sm:flex absolute right-4 z-30 p-3 rounded-full bg-stone-900/85 hover:bg-stone-900 text-stone-200 hover:text-white shadow-2xl border border-stone-700/80 cursor-pointer transition-all"
                title="Next Resume"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            {/* Physical Paper Curriculum Vitae (SV) Document */}
            {currentCandidate ? (
              <div
                className="relative w-full max-w-lg bg-[#f8f9fa] rounded-sm p-4 sm:p-5 flex flex-col justify-between shadow-[0_25px_60px_rgba(0,0,0,0.85),0_5px_15px_rgba(0,0,0,0.5)] border-t border-l border-white/60 transition-all duration-200 z-10"
                style={{
                  backgroundImage: `
                    radial-gradient(circle at 15% 15%, rgba(0,0,0,0.015) 0%, transparent 60%),
                    linear-gradient(to bottom, #ffffff 0%, #f6f7f9 100%)
                  `,
                }}
              >
                {/* Silver Metallic Paperclip at Top Center */}
                <div className="absolute -top-4 left-24 sm:left-28 w-6 h-14 pointer-events-none drop-shadow-[2px_4px_4px_rgba(0,0,0,0.4)] z-30">
                  <svg viewBox="0 0 24 56" className="w-full h-full">
                    {/* Metal wire paperclip path */}
                    <path
                      d="M 6 18 L 6 44 A 6 6 0 0 0 18 44 L 18 10 A 10 10 0 0 0 2 10 L 2 40"
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 6 18 L 6 44 A 6 6 0 0 0 18 44 L 18 10 A 10 10 0 0 0 2 10 L 2 40"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Paper Header: "SV" + Candidate Photo in Upper Right */}
                <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-2">
                  <div>
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-stone-900 font-serif leading-none">
                      SV
                    </h1>
                    <div className="text-[10px] tracking-widest text-stone-400 font-sans uppercase mt-1 font-semibold">
                      Curriculum Vitae
                    </div>
                  </div>

                  {/* Candidate Photographic Portrait in Upper Right Frame */}
                  <div className="relative p-1 bg-white border border-stone-300 shadow-md rounded-md shrink-0">
                    <AvatarGenerator
                      seed={currentCandidate.avatarSeed || currentCandidate.name}
                      size={74}
                      className="rounded object-cover"
                    />
                    <div className="absolute -bottom-2 -right-2 px-1.5 py-0.5 rounded bg-stone-900 text-stone-100 text-[9px] font-mono font-bold uppercase tracking-wider shadow whitespace-nowrap">
                      {EMPLOYEE_ROLE_META[currentCandidate.role]?.shortLabel || currentCandidate.role}
                    </div>
                  </div>
                </div>

                {/* Form Attribute Rows on Silver/Grey Pills */}
                <div className="space-y-1.5 my-2">
                  {/* Name */}
                  <div>
                    <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-stone-500 mb-0.5">
                      Name
                    </div>
                    <div className="w-full px-3 py-1 bg-[#e2e8f0] rounded-md shadow-inner text-sm font-serif italic text-stone-900 font-semibold truncate">
                      {currentCandidate.name}
                    </div>
                  </div>

                  {/* Country */}
                  <div>
                    <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-stone-500 mb-0.5">
                      Country
                    </div>
                    <div className="w-full px-3 py-1 bg-[#e2e8f0] rounded-md shadow-inner text-xs sm:text-sm font-serif italic text-stone-900 flex items-center gap-2 font-medium">
                      <span className="text-base leading-none">
                        {currentCandidate.resume.countryFlag || '🇺🇸'}
                      </span>
                      <span>{currentCandidate.resume.country || 'United States'}</span>
                    </div>
                  </div>

                  {/* Age & Experience side by side */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-stone-500 mb-0.5">
                        Age
                      </div>
                      <div className="px-3 py-1 bg-[#e2e8f0] rounded-md shadow-inner text-xs sm:text-sm font-serif italic text-stone-900 font-medium text-center">
                        {currentCandidate.resume.age || 24} y.o.
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-stone-500 mb-0.5">
                        Experience
                      </div>
                      <div className="px-3 py-1 bg-[#e2e8f0] rounded-md shadow-inner text-xs sm:text-sm font-serif italic text-stone-900 font-medium text-center">
                        {currentCandidate.resume.yearsExperience} years
                      </div>
                    </div>
                  </div>

                  {/* Rating & Salary side by side */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-stone-500 mb-0.5">
                        Rating
                      </div>
                      <div className="px-3 py-1 bg-[#e2e8f0] rounded-md shadow-inner text-center font-mono">
                        <div className="text-xs sm:text-sm font-bold text-stone-900 font-serif">
                          {currentCandidate.resume.rating || 87} / 100
                        </div>
                        {/* Orange progress bar underneath rating as in image */}
                        <div className="w-full h-1 bg-stone-300 rounded-full mt-0.5 overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full"
                            style={{
                              width: `${currentCandidate.resume.rating || 87}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-stone-500 mb-0.5">
                        Salary
                      </div>
                      <div className="px-3 py-1.5 bg-[#e2e8f0] rounded-md shadow-inner text-xs sm:text-sm font-serif italic text-stone-900 font-bold text-center">
                        ${currentCandidate.salaryMonthly.toLocaleString()} / month
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detailed Bio Section (as explicitly requested by user) */}
                <div className="my-1.5 p-2.5 bg-stone-100 rounded-md border border-stone-200/80 text-[11px] text-stone-700 leading-snug font-sans">
                  <div className="font-bold text-stone-900 mb-0.5 flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-stone-600 shrink-0" />
                    <span className="truncate">
                      {currentCandidate.resume.degree} · {currentCandidate.resume.university}
                    </span>
                  </div>
                  <p className="italic text-stone-600 line-clamp-2">
                    "{currentCandidate.resume.bio}"
                  </p>
                  {EMPLOYEE_ROLE_META[currentCandidate.role] && (
                    <div className="mt-1.5 px-2 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10px] font-mono flex flex-wrap items-center justify-between gap-1">
                      <span className="font-bold">⚡ Auto: {EMPLOYEE_ROLE_META[currentCandidate.role].autoAction}</span>
                      <span className="text-emerald-700">{EMPLOYEE_ROLE_META[currentCandidate.role].benefit}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {currentCandidate.resume.techStack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="px-1.5 py-0.5 bg-stone-200/90 rounded text-[9px] font-mono text-stone-800"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer of the Paper: Cursive Signature on Left & Glossy Green HIRE on Right */}
                <div className="pt-1.5 border-t border-stone-200 flex items-center justify-between gap-4">
                  {/* Cursive Signature & Notary Seal Watermark */}
                  <div className="relative flex items-center">
                    {/* Subtle Circular Notary Stamp Watermark */}
                    <div className="absolute -left-2 -top-2 w-16 h-16 rounded-full border border-stone-300/60 flex items-center justify-center opacity-40 pointer-events-none">
                      <div className="w-12 h-12 rounded-full border border-dashed border-stone-400" />
                    </div>

                    {/* Handwritten Fluid Cursive Signature Script */}
                    <div className="relative z-10 pl-2">
                      <svg width="130" height="42" viewBox="0 0 150 50" className="opacity-90">
                        {/* Fluid calligraphy signature strokes */}
                        <path
                          d="M 12 34 C 20 12, 32 8, 38 28 C 42 42, 48 38, 56 22 C 62 10, 68 32, 78 28 C 88 24, 95 18, 102 32 C 108 44, 114 26, 128 30 C 138 34, 142 28, 146 32"
                          fill="none"
                          stroke="#1e293b"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 24 38 C 48 44, 82 46, 134 38"
                          fill="none"
                          stroke="#1e293b"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="text-[9px] font-serif italic text-stone-400 -mt-1 pl-1">
                        Candidate Signature
                      </div>
                    </div>
                  </div>

                  {/* Glossy Green HIRE Button (Exact look from reference image) */}
                  <button
                    disabled={isFull || (!gameState.infiniteCash && gameState.cash < currentCandidate.salaryMonthly)}
                    onClick={() => handleHire(currentCandidate)}
                    className={`px-8 py-2.5 rounded-lg text-sm font-black tracking-wider uppercase text-white shadow-lg transition-all transform active:scale-95 cursor-pointer ${
                      !isFull && (gameState.infiniteCash || gameState.cash >= currentCandidate.salaryMonthly)
                        ? 'bg-gradient-to-b from-[#2ecc71] via-[#27ae60] to-[#1e8449] hover:from-[#27ae60] hover:to-[#196f3d] shadow-[0_4px_12px_rgba(39,174,96,0.45)] border border-emerald-400/40 hover:scale-105'
                        : 'bg-stone-400 text-stone-200 border border-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {isFull ? 'HQ FULL' : !gameState.infiniteCash && gameState.cash < currentCandidate.salaryMonthly ? 'NO FUNDS' : 'HIRE'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-md mx-auto p-6 rounded-2xl bg-stone-950/90 border border-stone-700 text-center text-stone-200 space-y-3 z-20">
                <Users className="w-10 h-10 mx-auto text-amber-400" />
                <h3 className="text-sm font-bold">All Candidates Hired This Month</h3>
                <p className="text-xs text-stone-400">
                  Fresh resumes from Stanford, MIT, and frontier AI labs arrive automatically at the start of next month.
                </p>
                <button
                  onClick={() => setViewMode('roster')}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                >
                  View Active Roster ({gameState.employees.length})
                </button>
              </div>
            )}

            {/* Mobile Prev / Counter / Next Controls (kept cleanly below CV card) */}
            {candidatePool.length > 0 && (
              <div className="flex sm:hidden items-center justify-center gap-4 w-full z-20 pb-2">
                <button
                  onClick={handlePrev}
                  disabled={candidatePool.length <= 1}
                  className="px-3.5 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-200 text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <span className="text-stone-200 font-mono text-xs font-bold bg-stone-900/90 px-3 py-1.5 rounded-full border border-stone-700">
                  {safeIndex + 1} / {candidatePool.length}
                </span>
                <button
                  onClick={handleNext}
                  disabled={candidatePool.length <= 1}
                  className="px-3.5 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-200 text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Desktop Page Indicator at Bottom Right on Desk */}
            {candidatePool.length > 0 && (
              <div className="hidden sm:block absolute bottom-4 right-6 text-stone-200 font-mono text-xs z-20 font-bold bg-stone-900/80 px-3 py-1 rounded-full border border-stone-700/60">
                {safeIndex + 1} / {candidatePool.length}
              </div>
            )}
          </div>
        ) : (
          /* View Mode 2: Active Team Roster */
          <div className="flex-1 overflow-y-auto p-6 bg-slate-900 text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-cyan-400" />
                  <span>Employed Staff Roster ({gameState.employees.length} / {maxCapacity})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Manage payroll, employee productivity, and active research or engineering assignments
                </p>
              </div>

              <button
                onClick={() => setViewMode('desk')}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Inspect New CVs
              </button>
            </div>

            {gameState.employees.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 font-mono text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">R&amp;D Speed</div>
                  <div className="font-bold text-purple-300">{teamMods.researchSpeedMultiplier}x</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Demand Boost</div>
                  <div className="font-bold text-pink-300">{teamMods.productDemandMultiplier}x</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Train Cost</div>
                  <div className="font-bold text-indigo-300">{Math.round(teamMods.trainingCostMultiplier * 100)}%</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Infra Bill</div>
                  <div className="font-bold text-emerald-300">{Math.round(teamMods.infraCostMultiplier * 100)}%</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Agent Escape</div>
                  <div className="font-bold text-orange-300">+{teamMods.agentEscapeBonus}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">B2B Deals</div>
                  <div className="font-bold text-sky-300">{teamMods.enterpriseDealMultiplier}x</div>
                </div>
              </div>
            )}

            {gameState.employees.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <Users className="w-12 h-12 mx-auto text-slate-600" />
                <p className="text-sm">You are currently operating as a solo founder.</p>
                <button
                  onClick={() => setViewMode('desk')}
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer"
                >
                  Browse Candidate CVs
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gameState.employees.map((emp) => {
                  const meta = EMPLOYEE_ROLE_META[emp.role];

                  return (
                    <div
                      key={emp.id}
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <AvatarGenerator
                          seed={emp.avatarSeed || emp.name}
                          role={emp.role}
                          size={56}
                          className="rounded-xl border border-slate-700 shadow shrink-0"
                        />
                        <div>
                          <div className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                            <span>{emp.name}</span>
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${meta?.colorBadge || 'bg-cyan-950 text-cyan-300 border-cyan-800/60'}`}>
                              {meta?.title || emp.role} · Lv.{emp.level}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {emp.resume.countryFlag} {emp.resume.country} · {emp.resume.university}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-400 mt-1">
                            ${emp.salaryMonthly.toLocaleString()}/mo · Prod {emp.productivity}% · Rating {emp.resume.rating || 85}
                          </div>
                          <div className="text-[10px] font-mono text-amber-300/90 mt-0.5">
                            ⚡ {emp.currentTaskLabel || meta?.autoAction} — {meta?.benefit}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0">
                        {onPromoteEmployee && (
                          <button
                            disabled={(!gameState.infiniteCash && gameState.cash < 2500) || emp.productivity >= 100}
                            onClick={() => onPromoteEmployee(emp.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                              (gameState.infiniteCash || gameState.cash >= 2500) && emp.productivity < 100
                                ? 'bg-indigo-950/70 border border-indigo-700/70 hover:bg-indigo-800 text-indigo-200 cursor-pointer'
                                : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {emp.productivity >= 100 ? 'Maxed' : 'Upskill ($2.5k)'}
                          </button>
                        )}
                        <button
                          onClick={() => {
                            soundManager.playClick();
                            onFireEmployee(emp.id);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900 text-rose-300 text-xs font-mono font-bold cursor-pointer transition-all"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
