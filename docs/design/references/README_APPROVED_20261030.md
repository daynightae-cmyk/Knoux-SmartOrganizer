# The 2026-10-30 approved visual set

This folder is the newest owner-approved visual contract for KNOuX
SmartOrganizer. It is concept art, not runtime evidence: the numbers in the
frames are illustrative and must never be rendered as measured data.

## Provenance

The source is:

```
D:\01_المشاريع\كنوكس_مساحة_العمل\
  KNOuX_ANIMA_V0_INTEGRATION_20261030_062624\incoming\
  KNOuX_APPROVED_ANIMA_VISUAL_REFERENCES_2026-10-30\approved_references
```

It contained 100 PNGs plus `README.txt` and `SHA256_MANIFEST.json`. The
manifest declares 12 approved screens. Eleven were present; the cinematic
splash frame was already missing.

The source `README.txt` says the images are a visual contract and must not be
used as static application backgrounds. It also says the missing day/night
pairs must not be invented: retain the shared theme and mark approval pending.
This library follows that rule.

## What was brought into the repository

| Set | Files | What it is |
| --- | --- | --- |
| `approved-20261030/` | 11 | The approved frames that exist |
| `day-night-20261027/` | 20 | Day/night pairs recovered by SHA-256 from the same 100-image folder |
| `MANIFEST_20261030.json` | 1 | SHA-256, bytes, dimensions, source index and notes for every curated file |

The 20 day/night files were chosen from the `VISUAL_REDESIGN_DAY_NIGHT_20261027`
registry. 19 of the 20 registry hashes matched an exact file in the 100-image
folder. The twentieth (night System) uses the closest available dark render and
is marked as such in the manifest.

The three byte-identical duplicates in the source folder were removed:

| Removed | Survivor | SHA-256 |
| --- | --- | --- |
| `01_organization-studio.png` | `صورة ChatGPT 27 أكتوبر 2026، 09_23_15 ص-2.png` | `fdac6aad…` |
| `REF-01_Smart_Organization_Studio_47064417.png` | `REF-01_Smart_Organization_Studio.png` | `47064417…` |
| `knoux_smartorganizer_command_centre_c5fa1b1a.png` | `knoux_smartorganizer_command_centre.png` | `c5fa1b1a…` |

That removed 6.42 MB and left 97 PNGs in the source folder. The receipt is
`docs/ops/20261208/REFERENCE_DEDUPE_20261208.md`.

## What is not here

- No invented daylight frame for Applications.
- No invented night frame for Settings or Google Workspace.
- No replacement for the missing cinematic splash.
- No replacement for the missing circular brand logo.
- No new render, upscale, recolour or "close enough" image.

The missing names and hashes are listed in `SECTION_REFERENCE_MAP.md`.
