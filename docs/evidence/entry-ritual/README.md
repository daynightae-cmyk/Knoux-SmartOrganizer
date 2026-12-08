# Entry ritual — captured evidence

Everything here was produced from the packaged application
(`release/win-unpacked/KNOuX SmartOrganizer.exe`), not from the dev server and not
from a mock. The camera is CDP: it waits for the phase class the component
actually sets, then asks the compositor for a frame. No delay constant, debug
flag or progress value was added to the product to make a screenshot possible.

## What was captured

| File | What it shows |
| --- | --- |
| `entry-ritual-ready.png` | The ritual once formation has landed: three orbital rings, the seated mark, the identity block, and the glass door with its explicit action. |
| `entry-ritual-handover.png` | The same window after the door is pressed: the ritual is gone, the workspace is mounted, and the persisted preference is visible in the record below. |
| `entry-ritual-replay.png` | The ritual brought back by the `knoux:replay-entry` event — the same path the Settings row uses. |
| `entry-ritual-returning.png` | A second launch on a profile that already completed the entry: no ritual, straight to the workspace. |
| `entry-ritual-settings.png` | The Settings row in the packaged app: the product's own switch for the entry music and the Replay button. This capture opened the ritual through that button. |
| `entry-ritual-capture.json` | The first-run record: timings, the observed classes and computed styles, and the post-handover state. |
| `entry-ritual-returning.json` | The returning-visitor record: absence of the ritual, the persisted preference, and the page it opened on. |

## Measured on this machine

- First paint of the ritual: **1049 ms** after the debugger attached (a cold,
  isolated profile; the boot Splash runs before it and is a separate gate).
- Formation settled (`entry-ritual--ready`): **3.38 s** after attach.
- Orbital rings rendered: **3**; the outer ring reports the `entry-orbit-a`
  animation as running.
- The door panel computes `backdrop-filter: blur(18px) saturate(1.18)`.
- Handover: the ritual unmounts, `localStorage["knoux.entry.v1"]` reads
  `{"seen":true,"muted":false}`, the scroll lock is released, and the page is
  `home`.
- Returning profile: no ritual after 7 s, preference still present.
- Replay: the ritual returns, and the skip control still ends it.

## What this evidence does not claim

- It does not claim the entry is pixel-identical to any earlier build; no such
  build exists in this repository, so there was nothing to match.
- It does not claim the audio cue was heard. The cue is synthesised with WebAudio
  and Chromium only allows it after a trusted gesture; the capture is driven by
  CDP, so the sound path was exercised but not acoustically verified.
- It does not claim reduced-motion was photographed. The still path is covered by
  the class and the media query, and is not represented by an image here.

## Reproduce

```bash
npm run desktop:pack
npm run smoke:entry
```

`KNOUX_ENTRY_PROFILE=<dir>` keeps the profile between runs, and
`KNOUX_ENTRY_EXPECT=seen` flips the run into the returning-visitor assertion.
