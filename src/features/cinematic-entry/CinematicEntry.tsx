import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { useStore } from '../../state/store';
import { EntryAudio } from './audio';
import { startEntryField, type EntryFieldHandle } from './field';
import { loadEntryPreferences, saveEntryPreferences, type EntryPreferences } from './preferences';
import './entry.css';

/**
 * The entry ritual.
 *
 * The boot Splash stays exactly what it is: the real, indeterminate wait before
 * the store has a device reading. This is the moment after it - a deliberate
 * arrival that shows the same emblem the product opens with, lets the rings
 * close around it, and hands the workspace over on an explicit gesture.
 *
 * Three rules shape it:
 *  - It is shown once per profile. `seen` is persisted, and a profile that has
 *    already arrived goes straight to work.
 *  - It can always be left. Escape, Enter, Space, any click on the field and a
 *    twelve second fallback all complete it, because a first-run gate that
 *    cannot be dismissed is worse than no gate.
 *  - Nothing is invented. There is no progress value here, no fabricated scan,
 *    no fake readiness - the rings close, the mark seats, the workspace opens.
 */
type Phase = 'idle' | 'forming' | 'ready' | 'entering' | 'done';

const FORM_MS = 2400;
const ENTER_MS = 1400;
const FORM_REDUCED_MS = 220;
const ENTER_REDUCED_MS = 160;
/** A first-run gate that cannot be dismissed is a defect, so it dismisses itself. */
const IDLE_MS = 12000;

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  return reduced;
}

export default function CinematicEntry({ children }: { children: ReactNode }) {
  const { booted, settings, t } = useStore();
  const [preferences, setPreferences] = useState<EntryPreferences>(loadEntryPreferences);
  const [phase, setPhase] = useState<Phase>('idle');
  const systemReduced = useSystemReducedMotion();

  const reduced =
    systemReduced ||
    settings?.appearance.reduceMotion === true ||
    settings?.appearance.animations === false;
  const soundArmed = settings?.appearance.workspace.soundEffects !== false && !preferences.muted;

  const phaseRef = useRef<Phase>('idle');
  const live = useRef({ reduced, soundArmed, muted: preferences.muted });
  phaseRef.current = phase;
  live.current = { reduced, soundArmed, muted: preferences.muted };

  const started = useRef(false);
  const audio = useRef<EntryAudio | null>(null);
  const field = useRef<EntryFieldHandle | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const primary = useRef<HTMLButtonElement | null>(null);
  const overlay = useRef<HTMLDivElement | null>(null);

  const playing = phase !== 'idle' && phase !== 'done';

  const enter = useCallback((announce = true) => {
    const current = phaseRef.current;
    if (current !== 'ready' && current !== 'forming') return;
    phaseRef.current = 'entering';
    setPhase('entering');
    if (announce && live.current.soundArmed) {
      audio.current ??= new EntryAudio();
      void audio.current.play('enter');
    }
  }, []);

  const finish = useCallback(() => {
    const next: EntryPreferences = { seen: true, muted: live.current.muted };
    saveEntryPreferences(next);
    setPreferences(next);
    phaseRef.current = 'done';
    setPhase('done');
    audio.current?.dispose();
    audio.current = null;
  }, []);

  const unmute = useCallback(() => {
    setPreferences(current => {
      const next: EntryPreferences = { ...current, muted: false };
      saveEntryPreferences(next);
      return next;
    });
    audio.current ??= new EntryAudio();
    void audio.current.play('unlock');
  }, []);

  const mute = useCallback(() => {
    setPreferences(current => {
      const next: EntryPreferences = { ...current, muted: true };
      saveEntryPreferences(next);
      return next;
    });
  }, []);

  // Begin once, and only after the store has a real device reading. Starting
  // before that would put the ritual in front of a boot that is still working.
  useEffect(() => {
    if (!booted || started.current) return;
    started.current = true;
    const replay = new URLSearchParams(location.search).get('cinematic') === 'replay';
    if (preferences.seen && !replay) return;
    phaseRef.current = 'forming';
    setPhase('forming');
    if (!live.current.muted) {
      // Chromium refuses a context before a gesture; the attempt is kept so an
      // Electron profile that allows it opens with the ring seating itself.
      audio.current ??= new EntryAudio();
      void audio.current.play('unlock');
    }
  }, [booted, preferences.seen]);

  // Replay from Settings, or from anything else that dispatches the same event.
  useEffect(() => {
    const onReplay = () => {
      const current = phaseRef.current;
      if (current !== 'idle' && current !== 'done') return;
      phaseRef.current = 'forming';
      setPhase('forming');
      audio.current ??= new EntryAudio();
      if (!live.current.muted) void audio.current.play('unlock');
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && (phaseRef.current === 'forming' || phaseRef.current === 'ready')) {
        event.preventDefault();
        enter(false);
      }
    };
    window.addEventListener('knoux:replay-entry', onReplay);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('knoux:replay-entry', onReplay);
      window.removeEventListener('keydown', onKey);
    };
  }, [enter]);

  // The phase machine. Formation settles into an explicit invitation; the
  // invitation completes itself if nobody answers.
  useEffect(() => {
    if (phase === 'forming') {
      const timer = setTimeout(() => setPhase('ready'), reduced ? FORM_REDUCED_MS : FORM_MS);
      return () => clearTimeout(timer);
    }
    if (phase === 'ready') {
      primary.current?.focus({ preventScroll: true });
      const timer = setTimeout(() => enter(false), IDLE_MS);
      return () => clearTimeout(timer);
    }
    if (phase === 'entering') {
      const timer = setTimeout(finish, reduced ? ENTER_REDUCED_MS : ENTER_MS);
      return () => clearTimeout(timer);
    }
    return;
  }, [phase, reduced, enter, finish]);

  // The field only exists while it is being looked at.
  useEffect(() => {
    if (!playing || reduced || !canvas.current) return;
    field.current = startEntryField(canvas.current, () => phaseRef.current === 'forming' || phaseRef.current === 'ready');
    return () => {
      field.current?.stop();
      field.current = null;
    };
  }, [playing, reduced]);

  // The document behind the door must not scroll: a ritual over a moving page
  // reads as a rendering fault, and the wheel is a control nobody can use yet.
  useEffect(() => {
    if (!playing) return;
    document.documentElement.classList.add('entry-ritual-locked');
    return () => document.documentElement.classList.remove('entry-ritual-locked');
  }, [playing]);

  useEffect(() => () => audio.current?.dispose(), []);

  if (!playing) return <>{children}</>;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      enter(false);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      enter();
      return;
    }
    if (event.key !== 'Tab' || !overlay.current) return;
    const nodes = Array.from(
      overlay.current.querySelectorAll<HTMLElement>('button:not([disabled])')
    );
    if (nodes.length === 0) return;
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey ? index - 1 : index + 1;
    const wrapped = (next + nodes.length) % nodes.length;
    event.preventDefault();
    nodes[wrapped]?.focus();
  };

  return (
    <>
      {children}
      <div
        ref={overlay}
        className={`entry-ritual entry-ritual--${phase}${reduced ? ' entry-ritual--still' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('stage.entry.enter')}
        onKeyDown={onKeyDown}
        onClick={() => enter()}
      >
        <canvas ref={canvas} className="entry-ritual__field" aria-hidden="true" />

        <div className="entry-ritual__scene" aria-hidden="true">
          <span className="entry-ritual__glow entry-ritual__glow--violet" />
          <span className="entry-ritual__glow entry-ritual__glow--blue" />
          <span className="entry-ritual__stars" />
          <span className="entry-ritual__horizon" />
          <span className="entry-ritual__vignette" />
        </div>

        <div className="entry-ritual__stage">
          <div className="entry-ritual__emblem">
            <span className="entry-ritual__halo" />
            <span className="entry-ritual__orbit entry-ritual__orbit--a">
              <i />
            </span>
            <span className="entry-ritual__orbit entry-ritual__orbit--b">
              <i />
            </span>
            <span className="entry-ritual__orbit entry-ritual__orbit--c" />
            <span className="entry-ritual__mark">K</span>
          </div>

          <div className="entry-ritual__identity">
            <span className="entry-ritual__kicker">{t('stage.entry.kicker')}</span>
            <strong className="entry-ritual__word">KNOuX</strong>
            <small>SmartOrganizer</small>
            <em>{t('stage.entry.tagline')}</em>
          </div>

          <div className="entry-ritual__panel">
            <div className="entry-ritual__panel-head">
              <span className="entry-ritual__pulse" aria-hidden="true" />
              <span>{t('stage.entry.promise')}</span>
            </div>
            <div className="entry-ritual__actions">
              <button
                ref={primary}
                type="button"
                className="entry-ritual__enter"
                onClick={event => {
                  event.stopPropagation();
                  enter();
                }}
              >
                <span>{t('stage.entry.enter')}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="entry-ritual__sound"
                aria-pressed={!preferences.muted}
                aria-label={preferences.muted ? t('stage.entry.soundOn') : t('stage.entry.soundOff')}
                title={preferences.muted ? t('stage.entry.soundOn') : t('stage.entry.soundOff')}
                onClick={event => {
                  event.stopPropagation();
                  if (preferences.muted) unmute();
                  else mute();
                }}
              >
                {preferences.muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="entry-ritual__skip"
                onClick={event => {
                  event.stopPropagation();
                  enter(false);
                }}
              >
                {t('stage.entry.skip')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * The Settings row for the ritual.
 *
 * It owns no product state of its own: the replay is the same window event the
 * Home tile dispatches, and the mute is the same preference the overlay writes,
 * so there is exactly one source of truth in both directions.
 */
export function EntryRitualSettings() {
  const { t } = useStore();
  const [muted, setMuted] = useState(() => loadEntryPreferences().muted);

  const toggle = (value: boolean) => {
    const current = loadEntryPreferences();
    saveEntryPreferences({ ...current, muted: value });
    setMuted(value);
  };

  return (
    <div className="entry-setting">
      <label className="setting toggle">
        <span>{t('entry.settings.sound')}</span>
        <input
          type="checkbox"
          checked={!muted}
          onChange={event => toggle(!event.target.checked)}
        />
      </label>
      <div className="setting">
        <span>{t('entry.settings.replayHint')}</span>
        <button
          type="button"
          className="knx-btn knx-btn--secondary"
          onClick={() => window.dispatchEvent(new Event('knoux:replay-entry'))}
        >
          {t('entry.settings.replay')}
        </button>
      </div>
    </div>
  );
}
