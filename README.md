# Tumbuh Sehat App

An offline-first baby growth tracking app for parents. React web app packaged as a native Android app (WebView shell), with WHO growth reference charts and developmental milestone tracking. No account, no backend, no internet permission — data stays on the device.

## Download

Get the latest APK from the [**Releases**](https://github.com/TriAtma-D/tumbuh-sehat-app/releases) page. Works on Android 8.0 (API 26) or newer.

| Version | Package | Notes |
|---|---|---|
| v0.7.4 (latest) | `tumbuh_sehat_v03.myapp` | targetSdk 36, signed release build |
| v0.5.3+ | `tumbuh_sehat_v03.myapp` | package renamed — uninstall older builds first |

> Older builds (`com.tumbuh.growth`, ≤ v0.5.2) install as a *different app*. Uninstall them before installing v0.5.3+; local data does not carry over (use Settings → Export/Import to migrate).

## Features

- Multi-baby profiles with avatars and per-child storage
- Weight & length measurements: add, edit, delete, history
- WHO 2006 growth charts, 0–6 years: weight/length-for-age (0–24 mo baby cards, 24–60 mo toddler cards auto-switched by age) plus weight-for-height with gizi classification (Permenkes 2/2020), KMS normal band and referral highlights
- Pinch-to-zoom charts: two-finger pinch zooms the age axis (up to 8×), drag to pan, double-tap to reset; tap shows a tooltip that stays on the point
- Developmental milestone checklist (Buku KIA / KPSP-style bands, 0–6 years) with bilingual stimulation tips
- English + Bahasa Indonesia UI (Settings → Bahasa)
- Light & dark themes (Settings → Theme) with animated wallpaper cross-fade
- JSON backup & restore (Settings → Data)
- Offline single-file web bundle; app-like back navigation (back walks previous screens; at Home, double-back with a notice closes the app); reminder controls

## Changelog

Full history in [CHANGELOG.md](CHANGELOG.md). Recent:

- **v0.7.4** — zoom tooltip stays on the tapped point; zoomed chart content clipped to the plot area
- **v0.7.3** — Android 15/16 hardware-back fix (predictive back bypassed `onBackPressed`)
- **v0.7.2** — cold-start back-button fix (sentinel history entry)
- **v0.7.1** — dark-mode contrast fixes for hardcoded text colors
- **v0.7.0** — pinch-zoom + drag-pan on all growth charts; tap-inspect tooltip
- **v0.6.2** — English + Bahasa Indonesia; back-navigation floor model with double-back-to-exit
- **v0.6.1** — dark theme with night wallpaper; dark-mode readability sweep
- **v0.6.0** — 2–6 years phase: toddler charts, W/H + gizi, milestone bands, theme system
- **v0.5.6** — JSON import/export in Settings; WebView file chooser
- **v0.5.5** — targetSdk 36; R8 minification + deobfuscation mapping
- **v0.5.4** — chart tap/drag crosshair tooltip
- **v0.5.3** — package renamed to `tumbuh_sehat_v03.myapp`; signed release builds
- **v0.5.2** — decrement labels show red down arrow
- **v0.5.1** — milestone checklist + baby avatars
- **v0.4.2** — multi-baby profiles, WHO reference charts, onboarding

## Run the web app

```powershell
npm ci
npm run dev -- --port 7100
```

## Rebuild the Android app

Install JDK 17, Android SDK Platform 36, and Build Tools 36.1.0 (see `BUILD_PREPARATION.md`), then:

```powershell
npm run android:build -- -JdkHome "C:\path\to\jdk-17" -AndroidHome "C:\path\to\Android\Sdk"
```

Builds the web app, copies assets into Android, assembles debug + signed release APK/AAB, and copies them to the project root. Release signing credentials live in the gitignored `android/keystore.properties`.

## Tests

```powershell
node scripts/validate.mjs              # UI regression suite (Playwright)
node scripts/test-chart-tooltip.mjs    # chart crosshair + Jev visual check
node scripts/test-import-export.mjs    # backup round-trip + Jev visual check
node scripts/test-trend-labels.mjs     # Jev cross-check of trend labels
node scripts/test-chart-zoom.mjs       # pinch/pan/tap/double-tap zoom contract (real multi-touch)
node scripts/test-back-navigation.mjs  # back-walk + double-back-to-exit contract incl. cold start
node scripts/test-dark-theme.mjs       # dark-mode contrast asserts + Jev readability sweep
node scripts/test-language.mjs         # EN/ID dictionary parity + Jev language check
node scripts/test-toddler-phase.mjs    # 24–60 mo window switch, W/H gizi, milestone gating
```

Jev/TypeSafe checks require `TYPESAFE_API_KEY` in the environment.

## Disclaimer

This is a prototype. It does not provide validated medical growth classifications or diagnosis. Always discuss health concerns with a professional.
