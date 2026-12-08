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

- Latest APK: **v0.7.4** (`Tumbuh-v0.7.4-debug.*` + signed `Tumbuh-v0.7.4-release.apk`/`.aab` + `Tumbuh-v0.7.4-mapping.txt`, Dec 8). Previous APKs kept per owner rule.
- v0.7.4 adds: zoom tooltip stays on the tapped point; zoomed chart content clipped to the plot area
- v0.7.3 adds: Android 15/16 hardware-back fix (predictive back bypassed `onBackPressed`; manifest opt-out + `OnBackInvokedCallback`)
- v0.7.2 adds: cold-start back-button fix (sentinel history entry) + StrictMode-safe navigation effect
- v0.7.1 adds: dark-mode contrast fixes for the three owner-reported invisible texts (see version entry)
- v0.7.0 adds: pinch-zoom + drag-pan on all growth charts (x-axis only), double-tap reset, tap-inspect tooltip that persists after finger lift
- v0.6.2 adds: i18n (EN + Bahasa Indonesia), back-navigation floor model + double-back-to-exit (native bridge `TumbuhAndroid.exitApp` in MainActivity)
- Git HEAD: `08d52be` (v0.4.2, Oct 30) — **all milestone/avatar work since then is UNCOMMITTED**
- Uncommitted changes: milestone checking feature (`src/data/milestones.ts`, `MilestoneCheck` type, per-baby `tumbuh-milestones-*` keys), baby avatars (`public/avatars/` + Android assets), Development tab in chart view (+316 CSS, +153 TS lines), validate.mjs extended for the Development tab
- Next loose ends: commit the v0.5.x work; physical-phone install/render still unverified

### Session log (released in v0.6.0)
- Chart crosshair animation smoothed: crosshair line, highlight circle, and tooltip now move via CSS `transform` with a 150ms ease-out transition instead of snapping (SVG x/cx attributes can't transition reliably); tooltip test updated to read the transform
- **Phase: 2–6 years** (from Buku KIA 2024 pp. 71–83 + WHO 2006 tables):
  - Data: `kmsWeightForAge.ts` extended to 0–60 months; new `whoHeightForAge.ts` (24–60 mo, standing) and `whoWeightForHeight.ts` (65–120 cm) — all generated from official WHO xlsx by `scripts/generate-who-data.mjs` (verifies existing 0–24 rows + spot-checks published values); sources in `reference/who-tables/`
  - Gizi classification (Permenkes 2/2020): `wfhCategory()` — gizi buruk/kurang/baik/berisiko gizi lebih/gizi lebih/obesitas from the exact table lookup
  - Charts: age axis auto-switches at 24 months (0–24 baby cards → 24–60 toddler cards, like swapping KMS cards); new **W/H tab** (weight-for-height chart with drag tooltip + gizi chip on the latest record)
  - Milestones: 4 new bands (2–3, 3–4, 4–5, 5–6 y; 49 items) with bilingual tips from the book's stimulation lists
  - Progressive disclosure: W/H tab and 2–6 y bands hidden until the child turns 2; measurement form defaults to Standing at 2+
  - New check: `scripts/test-toddler-phase.mjs` — code asserts window switch, gizi chip vs table, band gating (toddler AND baby regression); Jev confirms all three screens (0.8/0.91/0.99)
  - Known limit: charts cover to 60 months; measurements beyond 5 y stay in history but off-chart (per owner: OK, matches KMS card range)
- **Theme system + "Sunny" theme**: Settings > Theme picker (Default = existing look, Sunny = owner palette #FFF9E8/#6F9E57/#B5DDED/#FFD16A/#FFF/#34443B/#829080). Hardcoded hex colors in App.css refactored to semantic vars (`--app-bg`, `--brand*`, `--ink*`, `--accent`); `[data-theme='sunny']` overrides them + the Tailwind HSL vars in index.css; choice persists in `tumbuh-theme` localStorage. Chart SVGs keep their teal/semantic colors (inline attrs don't follow CSS vars). Verified: attribute + persistence + body bg #FFF9E8 (code), Jev confirms the sunny palette on screen (0.97)
- App background: kawaii teal-hillside illustration (`reference/Kawaii Teal Hillside Sky.png` → compressed 1.1 MB → 49 KB JPEG at `src/assets/bg-hillside.jpg`, base64-inlined into the single-file build) applied to `.app-shell` on both the onboarding and main screens; rendered via an `::before` layer at 40% opacity, sized `100% auto` bottom-anchored with sky color `#F9FAF6` behind it so any screen height fills seamlessly; explicit z-index layering (bg 0 < scroll 1 < nav 15 < modal 35 < toast 40)
- Fix: popup dialogs rendered *under* page content — `backdrop-filter` on `.modal-backdrop` broke compositing over the background layer (headless + old WebView Chromium); removed the blur, slightly darker dim instead. Verified: `elementFromPoint` at dialog center hits the dialog, backdrop opacity 1, Jev confirms dialog-on-top (0.81)
- Background swapped to `Pastel Mint Meadow Wallpaper.png` (941×1672 portrait → 49 KB JPEG `src/assets/bg-meadow.jpg`): sized `auto 100%` so top and bottom edges always fit the screen exactly, left/right crop on narrow screens (per owner), sky fill `#F7FDF9` for wide/landscape gaps. Jev: top edge 0.95, bottom edge 0.97, readable 0.95
- **Sunny theme replaced with Dark theme** (owner palette: bg #0D2F2E, primary #14B8A6, primary dark #115E59, soft #D3F2ED, accent #F59E0B, card #1E3A38): new vars `--card-bg`/`--surface-soft`/`--track`/`--ink-brand` (13 hardcoded `#fff` card backgrounds + segmented tracks + brand text refactored); theme-aware wallpaper — dark uses `Dark Mode Sky Palette Poster.png` (43 KB `bg-night.jpg`), with a fade-out→swap→fade-in transition (300ms) on theme change plus a global color transition. Legacy `sunny` localStorage values fall back to default. Jev caught two real dark-mode bugs (invisible brand text, glaring light control track) — fixed; final: dark 0.97, readable 0.81
- Theme transition smoothed: wallpaper dip-swap replaced with a true cross-fade — both wallpapers stacked as `::before`/`::after` layers, toggled purely by `[data-theme]` with a 600ms ease-in-out opacity transition (no JS timing); color transitions lengthened to 400ms ease-in-out. Dark wallpaper replaced with `night-scene-moved-moon.png` (43 KB). Verified: mid-fade both layers animating (0.18/0.22), end states exact, Jev night 0.97 / readable 0.79
- All color transitions unified with the wallpaper fade: global transition now `600ms ease-in-out` covering background-color, border-color, color, fill/stroke (SVG icons), and box-shadow — fonts, icons, buttons and surfaces cross-fade in sync. Verified: mid-transition button bg interpolates `rgb(15,118,110) → rgb(17,148,135) → rgb(20,184,166)`
- **i18n: English (default) + Bahasa Indonesia**, switchable in Settings > Bahasa; persists in `tumbuh-lang`, sets `documentElement.lang`. New `src/i18n.ts`: 334 keys, EN source + ID in Buku KIA register, `makeT(lang)` with `{placeholder}` interpolation; test asserts both dictionaries define identical keys. All App.tsx strings, dialogs, toasts, aria labels, dates (Intl locale), age labels ("8 bulan", "2 th 3 bln"), and chart tooltips translated. Milestones: `tipsEn` added to all 10 bands + `domainLabelsEn`; dev checklist shows the chosen language first. New check: `scripts/test-language.mjs` — dictionary parity + switch/persistence + Indonesian strings across screens (code); Jev confirms Indonesian UI on settings (0.96) and home (0.97). Gizi category labels stay Indonesian by design (Buku KIA terms)
- **Back navigation reworked to a floor model:** in-app navigation trail (`navTrail`) replaces reading `event.state` — back pops one step toward Home; revisiting a screen (e.g. tapping the Home tab) truncates the trail below it, so back at Home now **exits the app** instead of reopening stale screens; modal-close-back behavior unchanged. New permanent check `scripts/test-back-navigation.mjs` asserts the full contract (linear walk, revisit truncation + exit, add-form round trip + exit)
- Dark-mode readability sweep (Jev flagged, code verified, all fixed): active settings row + empty-card `#eaf7f4` → `--row-active`; white bottom nav → `--nav-bg`; invisible section headings `#243b38` → `--ink`; glaring `--green-soft` chips in dark → `#1d423b`; history date/values/action buttons → `--ink`/`--ink-soft`/`--surface-soft`/`--track`; metric-switch track → `--track`; dev-item Indonesian text + subtitles → `--ink`/`--ink-soft`; range-tab borders → `--line`. New permanent check `scripts/test-dark-theme.mjs` sweeps all 5 screens in dark mode (code + Jev readability per screen: 0.71–0.90)
- Fix: text "blinking" during theme switch was a contrast dip, not a missing transition — text and background luminance crossed at the fade midpoint (gray-on-gray, contrast ~1.05). Text now fades `color 250ms ease 150ms delay` while surfaces keep 600ms: measured contrast through the switch 12.2 → 2.5 (brief) → 10.9, never invisible

## Changelog by version

### v0.7.4 (Dec 8) — current
Zoom polish (owner-reported, both in `GrowthChart` + `WeightForHeightChart`):
- **Tooltip drifted left when zoomed**: `tipX` was clamped in data coordinates while the tooltip is counter-scaled to constant screen size — at zoom k it sat `(k−1)·tipWidth/2` left of the point. Now clamped in screen space (`tx + k·x`) and converted back to data space. Measured offset after fix: 0.0px.
- **Zoomed content spilled off the chart**: panned lines/dots drew over the y-axis labels and outside the card (`overflow: visible`). The zoom group now sits inside an untransformed wrapper `<g>` with a `clipPath` rect matching the plot area (clip on the transformed group itself would zoom with the content — clip coords follow the referencing element's user space).
New permanent asserts in `scripts/test-chart-zoom.mjs`: tooltip center within 25px of the crosshair (or clamped to a plot edge), clip wrapper present with plot-matching rect. Full suite green (zoom, back-nav, toddler, dark theme). versionCode 24.

### v0.7.3 (Dec 8)
Android shell back-button fix (owner-reported: APK still closed the app on back instead of going to the previous screen). Root cause: the app targets SDK 36, and with predictive back the system **never calls `Activity.onBackPressed()`** — it finished the activity directly, so neither the v0.6.2 web back model nor the v0.7.2 sentinel entry could ever run on device. Fix in the shell: (1) `android:enableOnBackInvokedCallback="false"` on `<application>` restores `onBackPressed()` on Android 13–15; (2) `MainActivity` also registers an `OnBackInvokedDispatcher` callback (API 33+) routed to the same `goBackOrFinish()` — this is the only path honored on Android 16 + targetSdk 36, where the manifest opt-out is ignored. Verified: attribute present in the compiled manifest (aapt), Java compiles, web back contract unchanged (full `test-back-navigation.mjs` green). **Needs a physical-phone check: cold start → back walks screens → first back at Home shows the notice → second back closes.** versionCode 23.

### v0.7.2 (Dec 8)
Back-navigation device fix (owner-reported): on a cold app start at Home, the hardware back button finished the activity instantly with no notice — the app's first render never pushed a history entry, so `WebView.canGoBack()` was false and Android's default back handling took over before the web double-back logic could run. Fix: the navigation effect now pushes a sentinel entry on mount, guaranteeing the hardware back always reaches the popstate handler — back walks previous screens down to Home, first back at Home shows the "Press back again to leave" notice, second back within 2.5s exits via the `TumbuhAndroid.exitApp` bridge. Also hardened the navigation effect against StrictMode double-runs (skip when the screen didn't actually change — dev mode was pushing duplicate entries and polluting the trail). New cold-start contract added to `scripts/test-back-navigation.mjs` (fresh context: first back = notice + stays, double back = exits). Full suite green (back-nav, double-back Jev 0.97, zoom, dark theme). versionCode 22.

### v0.7.1 (Dec 8)
Dark-mode contrast fixes (owner-reported, three hardcoded colors invisible on dark surfaces):
- Home latest-measurement value (`.metric-card > strong`) `#173b37` → `var(--ink)` (dark #E8F5F1); unit `small` `#78827b` → `var(--ink-soft)`
- Growth-screen "Latest" value (`.chart-card-header strong`) `#143532` → `var(--ink)`; its `small` `#6d7f7a` → `var(--ink-soft)`
- Posyandu date block (`.visit-date-block strong/span`, the "NOV / 6" chip) was `var(--brand-strong)` #115e59 on the dark `--card-bg` → dark-only override `color: var(--ink)` (bright keeps the branded teal on white)
Permanent computed-color asserts added to `scripts/test-dark-theme.mjs` for all three; Jev confirms visibility on dark Home (0.99) and the full readability sweep stays green (0.82–0.92). versionCode 21.

### v0.7.0 (Dec 8)
**Zoomable monitoring charts.** New shared `src/components/useChartZoom.tsx` hook: two-finger pinch zooms the x-axis around the pinch midpoint (max 8×), one-finger drag pans when zoomed (clamped so plot edges never drag past their resting positions), double-tap/double-click resets, zoom resets on metric/baby/window change. Applied to all three charts (Weight, Length, W/H) by wrapping the plotted content in `translate(tx) scale(k 1)`; Y axis untouched. Distortion countered with `vector-effect="non-scaling-stroke"` on stroked shapes, ellipses with `rx = r/k` for dots, and a `ZoomText` wrapper that counter-scales labels in place. Tap-while-zoomed still picks the tooltip via zoom-aware coordinate inversion `(x - tx) / k`. Behavior fix for touch everywhere: drag-scrub still hides the tooltip on release, but a plain tap now keeps it (previously `pointerleave` on finger lift cleared it instantly). `.growth-chart` got `touch-action: none` so the WebView doesn't steal gestures. New permanent check `scripts/test-chart-zoom.mjs` — real multi-touch via CDP `Input.dispatchTouchEvent`: pinch asserts k > 2, pan asserts tx shift without rescale, tap asserts tooltip with weight, double-tap asserts reset (code); Jev picks the zoomed screenshot in a two-image Choice (top answer gated, probability 0.7–0.8 logged ungated — see `shortcut:` comment). Full regression suite green. versionCode 20.

### v0.6.2 (Dec 8)
Everything since v0.6.1: **i18n** (English default + Bahasa Indonesia, 334 keys, Settings > Bahasa, `tumbuh-lang`), **back-navigation floor model** (in-app `navTrail`; back at Home now exits instead of reopening stale screens; revisit truncates the trail), **double-back-to-exit** at Home (2.5s armed window + "Press back again to leave" notice; Android exits via `TumbuhAndroid.exitApp` bridge, browser walks history to the bottom entry). New permanent checks: `scripts/test-language.mjs`, `scripts/test-back-navigation.mjs` (full contract), `scripts/test-double-back-jev.mjs` (Jev confirms the exit notice on screen, 0.98). versionCode 19.

### v0.6.1 (Dec 5)
Everything in the session log below since v0.6.0: wallpaper fit + popup compositing fix, **Dark theme** (replaces Sunny) with night wallpaper, wallpaper cross-fade, unified color transitions, dark-mode readability sweep, text contrast-dip mitigation. versionCode 18.
**Known issue (deferred by owner):** text still perceived as blinking during theme switch on some screens despite the contrast-dip fix — revisit with a different technique (e.g. overlay snapshot cross-fade) in a future session.

### v0.6.0 (Dec 4)
Everything in the session log below, released: 2–6 y phase (toddler charts, W/H + gizi, milestone bands 2–6 y, progressive disclosure), theme system + Sunny theme, hillside background (40%, mobile-fit), smoothed chart crosshair animation. versionCode 17.

### v0.5.6 (Nov 25)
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
