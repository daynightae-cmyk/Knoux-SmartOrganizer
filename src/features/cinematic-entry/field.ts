/**
 * The motes that gather around the emblem during the entry ritual.
 *
 * Deliberately small: a bounded pool, drawn on one canvas at device pixel ratio,
 * that drifts toward the stage and dissolves. It stops when the document is
 * hidden and is never started at all under reduced motion, so the ritual costs a
 * still image rather than a loop on a laptop that asked for stillness.
 */
export interface EntryFieldHandle {
  stop(): void;
}

interface Mote {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  tone: string;
}

const TONES = ['#ffffff', '#d8cbff', '#a9d4ff', '#e9ddff'];

export function startEntryField(canvas: HTMLCanvasElement, active: () => boolean): EntryFieldHandle {
  const context = canvas.getContext('2d');
  if (!context) return { stop() {} };

  let frame = 0;
  let running = true;
  let width = 0;
  let height = 0;
  let motes: Mote[] = [];

  const build = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    // Density follows the surface, not a constant: a small window gets few
    // enough motes to stay legible, a large one does not look empty.
    const count = Math.max(28, Math.min(96, Math.round((width * height) / 16000)));
    motes = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 0.18 + Math.random() * 0.62;
      return {
        x: 0.5 + Math.cos(angle) * distance * 0.72,
        y: 0.5 + Math.sin(angle) * distance * 0.62,
        radius: 0.6 + Math.random() * 1.5,
        speed: 0.00004 + Math.random() * 0.00012,
        drift: (Math.random() - 0.5) * 0.00018,
        phase: Math.random() * Math.PI * 2,
        tone: TONES[Math.floor(Math.random() * TONES.length)] ?? '#ffffff'
      };
    });
  };

  const paint = (time: number) => {
    if (!running) return;
    context.clearRect(0, 0, width, height);

    for (const mote of motes) {
      // Pull toward the centre: the ritual ends on the mark, so the field
      // converges instead of scattering.
      mote.x += (0.5 - mote.x) * mote.speed * 60 + mote.drift;
      mote.y += (0.48 - mote.y) * mote.speed * 60;
      const shimmer = 0.45 + Math.sin(time * 0.0011 + mote.phase) * 0.4;
      const distance = Math.hypot(mote.x - 0.5, mote.y - 0.48);

      context.globalAlpha = Math.max(0, Math.min(1, shimmer * (0.25 + distance)));
      context.fillStyle = mote.tone;
      context.beginPath();
      context.arc(mote.x * width, mote.y * height, mote.radius, 0, Math.PI * 2);
      context.fill();

      if (distance < 0.06) {
        mote.x = 0.5 + (Math.random() - 0.5) * 1.3;
        mote.y = 0.5 + (Math.random() - 0.5) * 1.1;
      }
    }
    context.globalAlpha = 1;

    if (active()) frame = requestAnimationFrame(paint);
  };

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
    } else if (running && active()) {
      frame = requestAnimationFrame(paint);
    }
  };

  build();
  frame = requestAnimationFrame(paint);
  window.addEventListener('resize', build);
  document.addEventListener('visibilitychange', onVisibility);

  return {
    stop() {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', build);
      document.removeEventListener('visibilitychange', onVisibility);
      context.clearRect(0, 0, width, height);
    }
  };
}
