/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — Smart Scan Hero Section
 *
 * The hero is the showpiece of the workspace: a cinematic band with a living
 * light source, a conic halo around the target emblem and an honest
 * "read-only measurement" badge. No animated element uses a blur filter, so
 * the band stays fluid on a demo laptop.
 */

import React from 'react';
import { Target } from 'lucide-react';

export interface SmartScanHeroProps {
  isArabic?: boolean;
}

export const SmartScanHero: React.FC<SmartScanHeroProps> = ({ isArabic = false }) => {
  return (
    <div className="scan-hero knx-glass knx-glass--strong knx-rise knx-hero-sweep shrink-0 min-h-fit relative overflow-hidden rounded-2xl border border-cyan-400/40 p-4 shadow-[0_0_40px_-18px_rgba(14,165,233,0.55)] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      {/* Planetary horizon ambient glow — soft radial light, no blur filter. */}
      <div
        className="absolute -top-24 -right-16 w-[26rem] h-[26rem] rounded-full pointer-events-none opacity-70"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(34,211,238,0.26) 0%, rgba(59,130,246,0.14) 38%, rgba(59,130,246,0) 68%)',
        }}
      />
      <div
        className="absolute -bottom-24 -left-20 w-80 h-80 rounded-full pointer-events-none opacity-70"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(99,102,241,0.26) 0%, rgba(139,92,246,0.12) 42%, rgba(139,92,246,0) 70%)',
        }}
      />

      <div className="z-10 flex items-center gap-3.5">
        {/* Glowing HUD Icon Emblem with a slow conic halo. */}
        <div className="knx-halo relative w-11 h-11 rounded-xl flex items-center justify-center shrink-0">
          <div className="relative w-11 h-11 rounded-xl bg-gradient-to-tr from-[#1e40af] via-[#2563eb] to-[#38bdf8] flex items-center justify-center shadow-[0_0_22px_rgba(56,189,248,0.65)] border border-cyan-300/60">
            <Target className="w-5 h-5 text-white" />
          </div>
          <span className="knx-dot-pulse absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cyan-400 border-2 border-[#061833]" />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-0.5">
            <span className="px-2 py-0.5 rounded bg-cyan-400/20 text-cyan-200 text-[10px] font-mono font-bold tracking-wider uppercase border border-cyan-400/40">
              KNOuX Smart Scan
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 border border-emerald-500/40">
              <span className="knx-dot-pulse w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {isArabic ? 'قياس محلي للقراءة فقط' : 'Local read-only measurement'}
            </span>
          </div>

          <h1 className="knx-gradient-text text-xl sm:text-2xl font-black tracking-tight leading-snug">
            {isArabic ? 'الفحص الذكي' : 'Smart Scan'}
          </h1>
          <p className="scan-hero-copy text-xs text-slate-300 max-w-2xl font-medium leading-relaxed">
            {isArabic
              ? 'قياس فعلي للجهاز: ملفات مؤقتة، مكررات متحققة، ملفات كبيرة، تعرّض خصوصية وضغط التخزين.'
              : 'Real measurements of this device: temporary files, verified duplicates, large files, privacy exposure and storage pressure.'}
          </p>
        </div>
      </div>

      <div className="scan-hero-tagline z-10 text-right md:text-end bg-cyan-950/40 px-3.5 py-2 rounded-xl border border-cyan-500/20 shrink-0">
        <span className="text-[11px] font-semibold text-cyan-300 tracking-wide block leading-tight">
          {isArabic ? (
            <>
              افحص بذكاء.<br />غدًا أنظف وأسرع وأكثر أمانًا.
            </>
          ) : (
            <>
              Scan smarter.<br />A cleaner, faster,<br />safer tomorrow.
            </>
          )}
        </span>
      </div>
    </div>
  );
};
