/**
 * KNOuX SmartOrganizer — Cinematic boot reveal.
 *
 * A short branded overture for the first paint: the mark draws its halo, a
 * hairline of light fills, then the whole overlay dissolves into the Home
 * command center. It never blocks input, it never traps focus and it
 * disappears completely from the DOM, so it can never end up in a screenshot
 * or slow a live session down.
 */
import React, { useEffect, useState } from 'react';

const EXIT_AT_MS = 1500;
const REMOVE_AT_MS = 2150;

export const BootReveal: React.FC = () => {
  const [phase, setPhase] = useState<'enter' | 'exit' | 'done'>('enter');

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('done');
      return;
    }

    const exitTimer = window.setTimeout(() => setPhase('exit'), EXIT_AT_MS);
    const removeTimer = window.setTimeout(() => setPhase('done'), REMOVE_AT_MS);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      data-testid="boot-reveal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#03060f]"
      style={{
        animation: phase === 'exit' ? 'knx-boot-out 620ms cubic-bezier(0.4, 0, 0.2, 1) forwards' : undefined,
        pointerEvents: 'none',
      }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <span
          className="absolute left-1/2 top-1/2 w-[46rem] h-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(37,99,235,0.30) 0%, rgba(34,211,238,0.12) 38%, rgba(34,211,238,0) 68%)',
            animation: 'knx-boot-breathe 2.4s ease-in-out infinite alternate',
          }}
        />
      </div>

      <div className="relative flex flex-col items-center gap-4">
        <div
          className="knx-halo w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ animation: 'knx-boot-mark 900ms cubic-bezier(0.16, 0.84, 0.44, 1) both' }}
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1e40af] via-[#2563eb] to-[#38bdf8] flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.85)] border border-cyan-300/50">
            <span className="text-3xl font-black text-white">K</span>
          </div>
        </div>

        <div className="text-center" style={{ animation: 'knx-boot-mark 900ms 140ms cubic-bezier(0.16, 0.84, 0.44, 1) both' }}>
          <div className="knx-gradient-text text-lg font-black tracking-[0.32em] uppercase">KNOuX</div>
          <div className="text-[10px] font-mono tracking-[0.42em] uppercase text-cyan-300/70 mt-1">
            SmartOrganizer
          </div>
        </div>

        <div
          className="h-px w-56 bg-[#0f2444] overflow-hidden"
          style={{ animation: 'knx-boot-mark 700ms 260ms cubic-bezier(0.16, 0.84, 0.44, 1) both' }}
        >
          <span
            className="block h-full w-full origin-left"
            style={{
              background: 'linear-gradient(90deg, rgba(56,189,248,0), rgba(125,211,252,0.95), rgba(167,139,250,0.9))',
              animation: 'knx-boot-line 1.1s cubic-bezier(0.4, 0, 0.2, 1) forwards',
            }}
          />
        </div>
      </div>
    </div>
  );
};
