# Section reference map — 2026-12-08

This is the map the implementation work follows. It answers one question per
section: which owner-approved frame is the target for day, which for night, and
what is missing.

## What is in the folder

| Folder | Meaning |
| --- | --- |
| `approved-20261030/` | The 11 owner-approved frames that were actually present in the source set. `03_CINEMATIC_SPLASH_APPROVED.png` is declared by the source manifest but the file was already absent. |
| `day-night-20261027/` | The day/night pairs from `VISUAL_REDESIGN_DAY_NIGHT_20261027/references`, recovered by SHA-256 from the owner's 100-image approved folder. 19 of the 20 registry hashes are exact matches. |
| `approved-20261024/` (root `REF-01..REF-10`) | The earlier ten Aurora frames. Kept as a separate generation; they are not duplicates of the 2026-10-30 set. |
| `REFERENCE_MANIFEST.json` | The 2026-10-24 manifest for the ten legacy frames. |
| `MANIFEST_20261030.json` | SHA-256, dimensions and source index for the 31 curated files in this pass. |

All 31 curated files have unique SHA-256 values (31/31). The source folder's
three byte-identical duplicates were removed and are recorded in
`docs/ops/20261208/REFERENCE_DEDUPE_20261208.md`.

## Screen map

`A` = owner-approved frame, `D` = day, `N` = night, `—` = no owner-approved
frame found. A `*` means the closest available dark frame is used but the
registry hash for that exact file is absent from disk.

| Current page / route | Day | Night | Approved | Status |
| --- | --- | --- | --- | --- |
| Home `/home` | `approved-20261030/01_HOME_DAY_APPROVED.png` | `approved-20261030/02_HOME_NIGHT_APPROVED.png` | A | Complete pair |
| Smart Scan `/scan` | `day-night-20261027/smart-scan-day.png` | `day-night-20261027/smart-scan-night.png` | — | Complete pair |
| Organization Studio `/studio` | `day-night-20261027/studio-day.png` | `day-night-20261027/studio-night.png` | `04_ORGANIZATION_STUDIO_APPROVED.png` | Pair + approved |
| Clipboard Vault `/clipboard` | — | — | — | **No approved frame**; page was added after the 15-screen contract |
| Files `/files` | `day-night-20261027/files-day.png` | `day-night-20261027/files-night.png` | — | Complete pair |
| Applications `/applications` | — | `day-night-20261027/applications-night.png` | — | **Day missing** |
| Storage `/storage` | `day-night-20261027/storage-day.png` | `day-night-20261027/storage-night.png` | `05_STORAGE_ATLAS_APPROVED.png` | Pair + approved |
| Cleanup `/cleanup` | `day-night-20261027/cleanup-day.png` | `day-night-20261027/cleanup-night.png` | — | Complete pair |
| Startup `/startup` | `day-night-20261027/startup-day.png` | `day-night-20261027/startup-night.png` | `06_STARTUP_CONTROL_APPROVED.png` | Pair + approved |
| System `/system` | `day-night-20261027/system-day.png` | `day-night-20261027/system-night.png`* | `07_SYSTEM_PERFORMANCE_APPROVED.png` | Day + dark; the exact registry night hash is absent |
| Network `/network` | — | — | — | In the approved IA this is a workspace inside System Performance; no separate frame |
| Hardware `/hardware` | — | — | — | Same: inside System Performance; no separate frame |
| Repair `/repair` | `day-night-20261027/repair-day.png` | `day-night-20261027/repair-night.png` | `09_RECOVERY_REPAIR_APPROVED.png` | Pair + approved |
| Services `/services` | `day-night-20261027/services-day.png` | `day-night-20261027/services-night.png` | `08_SERVICE_COMMANDER_APPROVED.png` | Pair + approved |
| Automation `/automation` | `approved-20261030/10_AUTOMATION_STUDIO_APPROVED.png` | `day-night-20261027/automation-night.png`* | `10_AUTOMATION_STUDIO_APPROVED.png` | Approved day + closest dark |
| History `/history` | — | — | — | **No approved frame**; utility page added later |
| Settings `/settings` | `approved-20261030/12_SETTINGS_AI_APPROVED.png` | — | A | **Night missing** |
| Google Workspace (no route) | `approved-20261030/11_GOOGLE_WORKSPACE_APPROVED.png` | — | A | Integration reference only; the app has no workspace route |
| Boot Splash / Cinematic Entry | `03_CINEMATIC_SPLASH_APPROVED.png` **absent** | `splash-day` / `splash-night` **absent** | declared, file missing | **All splash frames missing from disk**; the existing Splash remains the baseline |
| Shared circular brand | — | — | `00_knoux-circular-logo-day.png` **absent** | Existing logo asset remains the source of truth |

## The 11 hashes that could not be found on disk

The owner manifests name these files; none exist as bytes in the 2,184 images
hashed across the ANIMA tree, the retired Gemini UI, `Base/apps/gemini-ui`,
`Downloads`, or the reference folders. They were not deleted by this pass.

- `03_CINEMATIC_SPLASH_APPROVED.png` — `d7984136…`
- `night 08_system.png` — `2cd8f768…`
- `00_knoux-circular-logo-day.png` — `c02c3ba9…`
- `day 05_storage.png` (registry variant) — `7b47c1be…`
- `day 08_system.png` (registry variant) — `0b2e4bb6…`
- `automation` day registry — `fa3ffdc4…`
- `08_AUTOMATION_NIGHT_1672x941.png` — `bd3bf69c…`
- `workspace` day registry — `9dcb4c40…`
- `applications` day registry — `38dc803f…`
- `01-splash.png` — `2eb2384c…`
- `splash-night-approved.png` — `def9e27b…`

## What this means for implementation

1. **Home** has a complete day/night pair. It is the first section that can be
   held against a real, owner-approved target without substitution.
2. **Studio, Storage, Startup, System, Repair, Services** have a pair plus an
   approved frame; use the approved frame for the hero composition and the pair
   for the theme.
3. **Files, Smart Scan, Cleanup** have a complete pair but no separately
   approved frame. The pair itself is owner-supplied.
4. **Applications** has only a night frame. Do not invent a daylight frame;
   keep the shared light theme and mark the daylight approval as pending.
5. **Settings** has only a daylight frame. The dark appearance is a shared-theme
   derivative, not an owner-approved dark screenshot.
6. **Clipboard, History, Network, Hardware** were added after the 15-screen
   contract. Network and Hardware inherit the System reference; Clipboard and
   History have no visual contract and must not be described as reference-exact.
7. **Splash** frames are lost. The current Splash is the working baseline; the
   entry ritual is a separate, already-shipped surface.

The next section is chosen from this table, not from guesswork.
