# Tumbuh Sehat App

An offline-first baby growth tracking MVP for parents. The project includes the interactive React app, an Android WebView shell, a verified debug APK, and reproducible build scripts.

## Included

- Baby profile and overview
- Weight and length measurement entry
- Measurement history with add, edit, and delete
- Weight and length trend charts
- Reminder controls and visit summary
- Local browser storage and Android native copy/export
- Offline single-file web bundle for Android

## Install the prepared APK

Use `Tumbuh-v0.1.0-debug.apk` on a phone running Android 8.0 or newer. This is a debug build for personal testing, not a Play Store release.

## Migrate to the requested folder

From this project folder, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\migrate-to-g.ps1
```

The script targets:

```text
G:\Deddy\Pi Agent\tumbuh_sehat_app
```

For safety, it stops if the destination already contains files.

## Run the web app

```powershell
npm ci
npm run dev -- --port 7100
```

## Rebuild the Android APK

Install the prerequisites listed in `BUILD_PREPARATION.md`, then run:

```powershell
npm run android:build -- -JdkHome "C:\path\to\jdk-17" -AndroidHome "C:\path\to\Android\Sdk"
```

The build script installs no global tools. It builds the web app, copies the offline assets into Android, runs `:app:assembleDebug`, and refreshes the root APK.

## Verification status

The web production build and automated desktop/mobile interactions passed. The APK compiled, its signature and offline contents were checked, and it requests no Android permissions. Physical-phone installation and rendering have not yet been verified.

This is a prototype using sample data. It does not provide validated medical growth classifications or diagnosis.
