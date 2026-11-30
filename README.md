# Tumbuh Sehat App

An offline-first baby growth tracking app for parents. React web app packaged as a native Android app (WebView shell), with WHO growth reference charts and developmental milestone tracking. No account, no backend, no internet permission — data stays on the device.

## Download

Get the latest APK from the [**Releases**](https://github.com/TriAtma-D/tumbuh-sehat-app/releases) page. Works on Android 8.0 (API 26) or newer.

| Version | Package | Notes |
|---|---|---|
| v0.5.6 (latest) | `tumbuh_sehat_v03.myapp` | targetSdk 36, signed release build |
| v0.5.3+ | `tumbuh_sehat_v03.myapp` | package renamed — uninstall older builds first |

> Older builds (`com.tumbuh.growth`, ≤ v0.5.2) install as a *different app*. Uninstall them before installing v0.5.3+; local data does not carry over (use Settings → Export/Import to migrate).

## Features

- Multi-baby profiles with avatars and per-child storage
- Weight & length measurements: add, edit, delete, history
- WHO 2006 growth charts (weight/length-for-age, 0–24 months, sex-specific) with KMS normal band and referral highlights
- Tap/drag chart crosshair showing the nearest measurement
- Developmental milestone checklist (Buku KIA / KPSP-style bands) with progress tracking
- JSON backup & restore (Settings → Data)
- Offline single-file web bundle; back-button navigation; reminder controls

## Changelog

Full history in [CHANGELOG.md](CHANGELOG.md). Recent:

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
```

Jev/TypeSafe checks require `TYPESAFE_API_KEY` in the environment.

## Disclaimer

This is a prototype. It does not provide validated medical growth classifications or diagnosis. Always discuss health concerns with a professional.
