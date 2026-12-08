/**
 * The entry cue, synthesised on this device.
 *
 * No sample, no download, no licence: two short WebAudio gestures. `unlock` is
 * the sound of the emblem seating itself as the ritual opens; `enter` is the
 * wider chord that lands when the workspace is handed over.
 *
 * Nothing ever starts on mount. Chromium only lets an AudioContext run after a
 * trusted gesture, so both cues are requested from a handler and a refusal is
 * reported rather than thrown - a muted machine is not a broken boot.
 */
export type EntryCue = 'unlock' | 'enter';

export class EntryAudio {
  private context: AudioContext | null = null;
  private generation = 0;

  async play(cue: EntryCue): Promise<boolean> {
    const generation = this.generation;
    try {
      this.context ??= new AudioContext();
      const context = this.context;
      if (context.state === 'suspended') await context.resume();
      if (generation !== this.generation || context.state !== 'running') return false;

      const now = context.currentTime;
      const tone = (
        frequency: number,
        offset: number,
        duration: number,
        volume: number,
        type: OscillatorType = 'sine'
      ) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now + offset);
        gain.gain.setValueAtTime(0, now + offset);
        gain.gain.linearRampToValueAtTime(volume, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(now + offset);
        oscillator.stop(now + offset + duration + 0.02);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
      };

      if (cue === 'unlock') {
        // A clean fifth: the ring closes around the mark.
        tone(880, 0, 0.3, 0.012);
        tone(1320, 0.08, 0.4, 0.008);
      } else {
        // A quiet fundamental, then the chord that opens out. The triangle tick
        // is the glass of the panel rather than a note of the chord.
        tone(1500, 0, 0.045, 0.025, 'triangle');
        tone(110, 0.03, 0.8, 0.035);
        [220, 277.18, 329.63, 440].forEach((frequency, index) => {
          tone(frequency, 0.06 + index * 0.065, 1.05, 0.016);
        });
        tone(1760, 0.24, 0.6, 0.006);
      }
      return true;
    } catch {
      return false;
    }
  }

  dispose(): void {
    this.generation += 1;
    const context = this.context;
    this.context = null;
    if (context && context.state !== 'closed') void context.close().catch(() => {});
  }
}
