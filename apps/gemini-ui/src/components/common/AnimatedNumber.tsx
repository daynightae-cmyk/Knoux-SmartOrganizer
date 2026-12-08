/**
 * KNOuX SmartOrganizer — Animated measured value.
 *
 * Counts a measured number up to its final value so the room sees the
 * telemetry "come alive". Only strings that are genuinely numeric are
 * animated; anything else (durations, mixed units, labels) is rendered as is.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';

const NUMERIC_PATTERN = /^([\d][\d,]*)(?:\.(\d+))?\s*(%|GB|MB|KB|TB|B)?\s*(\/\s*[\d]+)?$/;

interface ParsedValue {
  target: number;
  decimals: number;
  prefix: string;
  suffix: string;
}

function parseNumeric(raw: string): ParsedValue | null {
  const trimmed = raw.trim();
  const match = NUMERIC_PATTERN.exec(trimmed);
  if (!match) return null;
  const whole = match[1].replace(/,/g, '');
  const fraction = match[2] ?? '';
  const unit = match[3] ?? '';
  const ratio = match[4] ?? '';
  const target = Number(`${whole}${fraction ? `.${fraction}` : ''}`);
  if (!Number.isFinite(target)) return null;
  return {
    target,
    decimals: fraction.length,
    prefix: whole.includes(',') ? `${whole.slice(0, whole.indexOf(','))}` : '',
    suffix: `${unit}${ratio}`,
  };
}

export interface AnimatedNumberProps {
  value: string;
  className?: string;
  /** Duration of the count-up in milliseconds. */
  durationMs?: number;
  dir?: 'ltr' | 'rtl';
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  className = '',
  durationMs = 900,
  dir,
}) => {
  const parsed = useMemo(() => parseNumeric(value), [value]);
  const [display, setDisplay] = useState(() => (parsed ? formatDisplay(parsed, 0) : value));
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!parsed) {
      setDisplay(value);
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(formatDisplay(parsed, parsed.target));
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      // easeOutExpo keeps the motion confident instead of bouncy.
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -9 * progress);
      setDisplay(formatDisplay(parsed, parsed.target * eased));
      if (progress < 1) frameRef.current = window.requestAnimationFrame(tick);
    };

    frameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [value, durationMs, parsed]);

  if (!parsed) {
    return <span className={className} dir={dir}>{value}</span>;
  }

  return <span className={className} dir={dir}>{display}</span>;
};

function formatDisplay(parsed: ParsedValue, current: number): string {
  const value = current.toFixed(parsed.decimals);
  const [whole, fraction] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${grouped}${fraction ? `.${fraction}` : ''}${parsed.suffix}`;
}
