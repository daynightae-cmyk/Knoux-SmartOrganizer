/**
 * KNOuX SmartOrganizer — Showcase (presentation) preferences.
 *
 * The cinematic layer is a real product preference, not a decorative constant:
 * "Cinematic" keeps the ambient aurora, the lens sweep and the staggered
 * reveals, while "Calm" freezes them for a quiet or low-power session.
 * The choice is persisted locally and applied to the document root so every
 * stylesheet can react to it.
 */

export type ShowcaseMode = 'cinematic' | 'calm';

export const SHOWCASE_MODE_KEY = 'knoux.showcase.mode';
export const SHOWCASE_MODE_EVENT = 'knoux:showcase-mode';

export function readShowcaseMode(): ShowcaseMode {
  try {
    const stored = window.localStorage.getItem(SHOWCASE_MODE_KEY);
    return stored === 'calm' ? 'calm' : 'cinematic';
  } catch {
    return 'cinematic';
  }
}

export function applyShowcaseMode(mode: ShowcaseMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-showcase', mode);
}

export function writeShowcaseMode(mode: ShowcaseMode): void {
  try {
    window.localStorage.setItem(SHOWCASE_MODE_KEY, mode);
  } catch {
    // A locked profile is not a reason to break the session.
  }
  applyShowcaseMode(mode);
  window.dispatchEvent(new CustomEvent<ShowcaseMode>(SHOWCASE_MODE_EVENT, { detail: mode }));
}

export function onShowcaseModeChange(listener: (mode: ShowcaseMode) => void): () => void {
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<ShowcaseMode>).detail;
    listener(detail === 'calm' ? 'calm' : 'cinematic');
  };
  window.addEventListener(SHOWCASE_MODE_EVENT, handler);
  return () => window.removeEventListener(SHOWCASE_MODE_EVENT, handler);
}
