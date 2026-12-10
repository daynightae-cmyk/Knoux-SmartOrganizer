# Surface and evidence audit — 2026-12-10

Question audited: **does `apps/gemini-ui/visual-evidence/closure-20261025/final`
still describe the application as it stands today?**

Answer: **no.** The folder is a historical dossier of the standalone Gemini
renderer as it looked on 2026-10-25, and it is now explicitly marked as
superseded. This record explains what each surface is, which evidence belongs
to which surface, what the audit exposed, and what was changed.

## 1. The two surfaces

| | Root SmartOrganizer renderer | Gemini renderer |
| --- | --- | --- |
| Path | `src/`, `electron/`, `shared/` | `apps/gemini-ui/` |
| Package | `knoux-smartorganizer` 0.4.0 | `knoux-gemini-renderer` 0.4.0-gemini.0 |
| Destinations | 17 (Home, Smart Scan, Clipboard Vault, Studio, Applications, Files, Storage, Cleanup, Startup, System, Services, Network, Hardware, Repair, Automation, History, Settings) | 14 (Home, Smart Scan, Studio, Google Workspace, Applications, Files, Storage, Cleanup, Startup, System, Repair, Services, Automation, Settings) |
| Native providers | its own `electron/windows-providers.cjs` + the twelve read-only engines | reuses the root providers through `extraResources/native/` |
| Build | `npm run build` | `npm run app:build` |
| Packaged output | `release/win-unpacked/` (verified by the CI release workflow) | `release/gemini/win-unpacked/` (was `release/win-unpacked/` until 2026-12-10) |
| Current evidence | `docs/evidence/visual-acceptance/` — 76 scenarios, zero overflow | `apps/gemini-ui/visual-evidence/platform-00/` — measured receipts + 14-route sweep |

The README records the 2026-12-08 decision that the Gemini renderer is the
shipping interface; the CI release workflow and `docs/USER_GUIDE.md` still
describe the root renderer. **That contradiction is real and is still open for
the owner to settle** — this audit does not decide it. What it removes is the
silent collision: both builders used to write to `release/win-unpacked`, so
whichever pack ran last overwrote the other (on 2026-12-10 the root build
replaced the Gemini build at the documented shipping path).

## 2. Verdict per evidence folder

| Folder | Subject | Verdict |
| --- | --- | --- |
| `apps/gemini-ui/visual-evidence/closure-20261025/final` | Gemini renderer, captured 2026-10-25 at `cc7e2e2`, engine not connected | **Superseded.** Home, Cleanup, Files, Storage, Smart Scan, Settings and Studio changed materially afterwards; the shared chrome changed for the rest; the Services capture documents seeded numbers that were never measured. Marked with `PROVENANCE.md`. |
| `apps/gemini-ui/visual-evidence/platform-00/` | Gemini renderer, measured receipts | **Current** — refreshed 2026-12-10 from the live Electron runtime (all 12 smoke checks + 14-route sweep green). |
| `docs/evidence/visual-acceptance/` | Root renderer, 76 scenarios | **Current** for the root renderer (captured 2026-12-10, after the measured Service Commander restore in `5ab9ae2`). |
| `docs/design/references/` | Approved art direction (10 frames + 11 approved screens) | **Authoritative** for both surfaces — composition and palette, never runtime metrics. |

## 3. What the audit exposed

The closure captures show a Service Commander ribbon reading **271 discovered
/ 189 running / 82 stopped / 122 automatic / 98 manual / 51 disabled**. Those
six numbers were the hardcoded `SERVICE_COMMANDER_METRICS` constant in
`apps/gemini-ui/src/lib/services-inventory.ts` — they were never measured, and
they contradicted the Gemini Home surface, which already reported the measured
`105/274` service inventory from the native bridge.

The same file also seeded the service register (14 invented rows), the
dependency graph and five fake activity entries.

## 4. What changed

- `apps/gemini-ui/electron/native/provider-bridge.cjs` — the services summary
  now carries the measured service rows (bounded to 400) next to the counts,
  and the protected designation is applied from
  `apps/gemini-ui/electron/native/protected-services.cjs` (a read-only mirror
  of the root privileged runner's denylist).
- `apps/gemini-ui/src/services/useServicesNative.ts` — new hook: reads the
  native bridge, maps measured rows onto the register, and reports
  `measured` / `unavailable`. A fixture or a missing bridge yields an explicit
  unavailable state, never a fallback number.
- `apps/gemini-ui/src/pages/ServicesPage.tsx` — the ribbon, the filter pills
  and the register are driven by that measurement; the page prints its
  provenance (`Measured on this device · Win32_Service · read-only · <time>`);
  the seeded register, dependency graph and activity log are gone; the session
  activity block now states that the read-only bridge never changes a service.
- `apps/gemini-ui/src/lib/services-inventory.ts` — the metric constant now
  declares shape only (no `count`); the seeded register/activity/graph exports
  were deleted.
- `apps/gemini-ui/src/pages/tests/ServicesPage.test.tsx` — the verification
  suite now fails if a seeded number, register or activity log returns.
- `apps/gemini-ui/electron/main.cjs` — the visual sweep waits for the
  measured Services ribbon instead of capturing the loading state.
- `apps/gemini-ui/electron-builder.config.cjs` + `scripts/native-smoke.cjs` —
  the Gemini renderer packages into `release/gemini/`, so it can no longer
  overwrite the root build the CI release workflow verifies.
- `apps/gemini-ui/visual-evidence/closure-20261025/PROVENANCE.md` — the
  per-capture verdict for the closure dossier.

## 5. Verification performed

| Check | Command | Result |
| --- | --- | --- |
| Gemini typecheck | `npm --prefix apps/gemini-ui run lint` | pass |
| Gemini production build | `npm --prefix apps/gemini-ui run build` | pass |
| Services verification suite | `npx tsx apps/gemini-ui/src/pages/tests/ServicesPage.test.tsx` | 14/14 pass |
| Live Electron smoke + 14-route sweep | `npm --prefix apps/gemini-ui run visual:sweep` | `ok: true`, 12/12 checks green, 0 console issues |
| Measured ribbon in the live capture | `apps/gemini-ui/visual-evidence/platform-00/sweep-services.png` | 273 discovered / 115 running / 158 stopped / 63 automatic / 192 manual / 16 disabled / 14 protected, `Win32_Service`, read-only |
| Gemini packaged into its own path | `npm run app:pack` | `release/gemini/win-unpacked/` (root `release/win-unpacked/` untouched) |
| Packaged Gemini smoke | `npm run app:smoke` | 11/11 checks green, receipt points at `release/gemini/win-unpacked/resources/app.asar` |
| Root gates | `npm run check`, `npm run lint`, `npm test` | pass — 446/446 tests across 34 files |

## 6. Still open

1. **One shipping surface.** The README (2026-12-08) names the Gemini renderer
   as the product; the CI release workflow, the user guide and the
   `docs/evidence/visual-acceptance/` receipts describe the root renderer.
   The owner decides which one ships; until then both are kept measured and
   both package to their own path.
2. **Gemini Services in Arabic.** The Arabic Service Commander is not part of
   the sweep yet — the provenance line and the empty states are translated, but
   an Arabic capture of that route is still missing.
3. **Packaged Gemini smoke after the path change.** `npm run app:pack` →
   `release/gemini/` and the packaged smoke against it have to be re-run to
   close the receipt for the new location. — **Closed on 2026-12-10**: the
   packaged smoke passes from `release/gemini/win-unpacked/` (11/11 checks).
4. **Gemini control actions.** The Service Commander still offers a session
   preview of Start/Stop/Restart. It is labelled as a preview in the modal and
   mutates nothing on Windows, but the action surface itself is not exposed by
   the read-only bridge.
5. **Gemini Studio seed flash.** `apps/gemini-ui/src/studio/context.tsx` still
   initialises the gallery with `IMAGE_GALLERY_FIXTURE` before the measured
   read lands, so a brief flash of seeded rows remains possible. Same class of
   defect as the Services register, on a different surface.
