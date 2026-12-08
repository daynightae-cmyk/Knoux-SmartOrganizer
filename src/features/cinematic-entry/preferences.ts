/**
 * Durable state for the entry ritual.
 *
 * It lives beside the settings contract rather than inside it on purpose. The
 * ritual is a one-shot moment, not a preference the settings export has to
 * carry, and a profile that has already met it must still be able to ask for it
 * again without replaying every other setting in the product.
 *
 * The read is total: a corrupt, absent or locked profile returns the defaults,
 * so a broken string in storage can never cost somebody the first launch.
 */
export const ENTRY_PREFERENCE_KEY = 'knoux.entry.v1';

export interface EntryPreferences {
  /** The ritual has been completed once on this profile. */
  seen: boolean;
  /** The cue is silenced for this profile. */
  muted: boolean;
}

export const defaultEntryPreferences: EntryPreferences = { seen: false, muted: false };

export function loadEntryPreferences(
  storage: Pick<Storage, 'getItem'> = localStorage
): EntryPreferences {
  try {
    const raw = JSON.parse(storage.getItem(ENTRY_PREFERENCE_KEY) ?? '{}') as Record<string, unknown>;
    return {
      seen: typeof raw.seen === 'boolean' ? raw.seen : defaultEntryPreferences.seen,
      muted: typeof raw.muted === 'boolean' ? raw.muted : defaultEntryPreferences.muted
    };
  } catch {
    return { ...defaultEntryPreferences };
  }
}

export function saveEntryPreferences(
  value: EntryPreferences,
  storage: Pick<Storage, 'setItem'> = localStorage
): void {
  try {
    storage.setItem(ENTRY_PREFERENCE_KEY, JSON.stringify(value));
  } catch {
    // A profile that refuses storage keeps the ritual for the next launch. That
    // is a smaller failure than an exception thrown through the boot path.
  }
}
