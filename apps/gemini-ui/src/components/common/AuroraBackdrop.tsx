/**
 * KNOuX SmartOrganizer — Ambient aurora backdrop.
 *
 * A single living light source that sits behind the workspace and reacts to
 * the pointer with a barely perceptible parallax. It never intercepts input,
 * and it animates only transforms so it stays cheap on a demo laptop.
 */
import React, { useEffect, useRef } from 'react';

export interface AuroraBackdropProps {
  /** `fixed` pins the aurora to the viewport instead of the parent surface. */
  fixed?: boolean;
  className?: string;
  /** Extra intensity for hero-grade surfaces. */
  intensity?: 'soft' | 'standard' | 'rich';
}

export const AuroraBackdrop: React.FC<AuroraBackdropProps> = ({
  fixed = false,
  className = '',
  intensity = 'standard',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let running = false;

    const render = () => {
      currentX += (targetX - currentX) * 0.055;
      currentY += (targetY - currentY) * 0.055;
      host.style.setProperty('--knx-px', `${(currentX * 26).toFixed(2)}px`);
      host.style.setProperty('--knx-py', `${(currentY * 18).toFixed(2)}px`);
      if (running) frame = window.requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      targetX = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
      targetY = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
      if (!running) {
        running = true;
        frame = window.requestAnimationFrame(render);
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    frame = window.requestAnimationFrame(render);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const opacity = intensity === 'rich' ? 0.9 : intensity === 'soft' ? 0.6 : 0.78;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`knx-aurora ${fixed ? 'knx-aurora--fixed' : ''} ${className}`}
      style={{ opacity }}
    >
      <span className="knx-aurora__blob knx-aurora__blob--a" />
      <span className="knx-aurora__blob knx-aurora__blob--b" />
      <span className="knx-aurora__blob knx-aurora__blob--c" />
      <span className="knx-horizon-light" />
    </div>
  );
};
