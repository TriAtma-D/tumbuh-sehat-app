# Tumbuh Sehat — Project Log

> Maintained by the coding agent. **Rule: update this file at the end of every
> session and every version bump.** New agents read this first to recover the
> last checkpoint. Keep `README.md` for users; this file is for development memory.

## Tech stack

- **Web app:** React 19 + TypeScript + Vite, Tailwind CSS, single-file offline build (`index.html`)
- **Android shell:** plain Java WebView (`com.tumbuh.growth`), Gradle `assembleDebug`, minSdk 26 / targetSdk 35
- **Data:** `localStorage` (per-baby keys), WHO 2006 growth standards as TS data modules
- **Validation:** Playwright script `scripts/validate.mjs` (screenshots into `artifacts/`)
- **Build:** `scripts/build-android.ps1` — builds web, copies assets into Android, assembles APK, refreshes root APK
- **UI language:** Indonesian (e.g. "Mengerti", KMS-style labels)

## Current checkpoint (updated: session of 2025-11 reconstruction)

- Latest APK: **v0.5.6** (`Tumbuh-v0.5.6-debug.*` + signed `Tumbuh-v0.5.6-release.apk`/`.aab` + `Tumbuh-v0.5.6-mapping.txt`, Nov 25)
- Git HEAD: `08d52be` (v0.4.2, Oct 30) — **all milestone/avatar work since then is UNCOMMITTED**
- Uncommitted changes: milestone checking feature (`src/data/milestones.ts`, `MilestoneCheck` type, per-baby `tumbuh-milestones-*` keys), baby avatars (`public/avatars/` + Android assets), Development tab in chart view (+316 CSS, +153 TS lines), validate.mjs extended for the Development tab
- Next loose ends: commit the v0.5.x work; physical-phone install/render still unverified

### Session log (unreleased)
- Chart crosshair animation smoothed: crosshair line, highlight circle, and tooltip now move via CSS `transform` with a 150ms ease-out transition instead of snapping (SVG x/cx attributes can't transition reliably); tooltip test updated to read the transform

## Changelog by version

### v0.5.6 (Nov 25) — current
- Settings > Data: **Export data** (JSON backup of all babies + measurements + milestones; uses the `TumbuhAndroid.saveText` bridge on Android, browser download on web) and **Import data** (file picker, structural validation, confirm dialog, merge-by-id restore)
- Native: `MainActivity` now implements `onShowFileChooser` so `<input type=file>` works in the WebView (was a no-op)
- New check: `scripts/test-import-export.mjs` — code asserts export payload + round-trip restore + garbage rejection; Jev confirms the Data section renders (noul 0.98)
- versionCode 16; verified: targetSdk 36, signed release AAB, JS bridge methods kept under R8

### v0.5.5 (Nov 25)
- Play requirements: `compileSdk`/`targetSdk` 35 → 36 (build script now checks for platform 36 / build-tools 36.1.0)
- Release builds now run R8 (`minifyEnabled` + `shrinkResources`); `proguard-rules.pro` keeps `@JavascriptInterface` methods so the `TumbuhAndroid` WebView bridge survives (verified in release dex)
- Build delivers `Tumbuh-vX.Y.Z-mapping.txt` — upload to Play Console with the AAB to clear the deobfuscation warning
- versionCode 15

### v0.5.4 (Nov 23)
- Chart tap/drag crosshair: tap or press-drag on the line chart shows a tooltip with the nearest measurement (date + value); follows the finger/mouse via pointer capture; `touch-action: pan-y` keeps page scrolling intact
- New check: `scripts/test-chart-tooltip.mjs` — Playwright drives a real drag (code asserts nearest-point correctness) + Jev judges the rendered screenshot (tooltip presence via Noul, tooltip-vs-dot clearance via Box + geometry; touch Noul not gated — small-object spatial precision is a documented Jev weak spot)
- versionCode 14

### v0.5.3 (Nov 18)
- Release signing: new `tumbuh-release.keystore` (alias `tumbuh`), credentials in gitignored `android/keystore.properties`; build script now also delivers signed `*-release.apk`/`.aab` (debug AABs were unsigned — that's why Play rejected them)
- `sign_key.json` fingerprint updated to the release cert
- Renamed Android package/applicationId to `tumbuh_sehat_v03.myapp` (namespace, `MainActivity` package + path); matches the Google Digital Asset Link
- `sign_key.json` corrected: package `tumbuh_sehat_v03.myapp` + fingerprint of the local debug signing cert (was a foreign package/key)
- versionCode 13

### v0.5.2 (Nov 18)
- Fix: weight/length decrement labels in monitoring now show red down arrow (`.down` variants of `.metric-delta` / `.trend-pill`); length delta no longer hardcodes `+`
- Build script now also produces an AAB (`:app:bundleDebug`); releases deliver both APK + AAB
- New check: `scripts/test-trend-labels.mjs` — Jev cross-checks trend-label logic (needs `TYPESAFE_API_KEY` env); all 5 cases pass
- versionCode 12; package.json synced to 0.5.2
- Note: v0.5.x work still uncommitted on top of git HEAD `08d52be` (v0.4.2)

### v0.5.1 (Nov 2)
- Developmental milestone checklist (KPSP-style bands, domain labels, per-age-band progress segments)
- Always-open inline checklist; ticking autosaves to localStorage; done items sink to bottom; tip dialog ("Mengerti")
- Baby avatars (web `public/avatars/` + Android assets)
- Playwright validation extended for Development tab
- versionCode 9 → 11

### v0.5.0 (Oct 31)
- Development/milestone feature work continued from v0.5.1 notes; details not recorded at the time

### v0.4.2 (Oct 30) — git HEAD
- Offline-first baby growth tracker with WHO reference charts
- Multi-baby profiles with per-child measurement storage and switching
- Mandatory onboarding on first launch, no dummy data
- WHO 2006: 7 z-score lines (weight-for-age, length-for-age, 0–24 months, sex-specific)
- KMS-style normal band (−2 SD to +1 SD) with referral boundary highlights
- Back-button navigation (modals close first); Playwright validation suite

### v0.4.1 / v0.4.0 (Oct 30)
- Iterations toward the v0.4.2 state (chart/refinement fixes); details not recorded

### v0.3.3 / v0.3.0 (Oct 29–30)
- Early working builds; details not recorded (pre-dates this log)

## Session protocol (for the agent)

1. Start of session: read this file + `AGENTS.md` to recover the checkpoint.
2. During work: note notable changes under "Current checkpoint" as you go.
3. End of session / version bump: move checkpoint notes into a new "### vX.Y.Z" entry, update "Current checkpoint", bump version references.
