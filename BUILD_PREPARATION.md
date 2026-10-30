# Tumbuh build preparation

## 1. What has been prepared

The original interactive mockup has been packaged as a maintainable Android project with:

- React 19 + TypeScript + Vite for the interface
- Tailwind CSS and Lucide icons for styling and iconography
- `vite-plugin-singlefile` for a self-contained offline HTML bundle
- A native Java Android `WebView` activity
- Persistent local storage through WebView DOM storage
- Native Android clipboard and summary-export bridges
- Full-screen Android styling without the desktop mockup frame
- An adaptive launcher icon
- A Gradle wrapper and Android application module
- Automated browser validation and Android build scripts

No account, backend, cloud service, or internet permission is required by the current APK.

## 2. Toolchain prepared and tested

| Component | Prepared version |
| --- | --- |
| Node.js | 24.21.0; Node.js 20+ is the general requirement |
| npm | 11.12.1 |
| Java | Eclipse Temurin JDK 17.0.20.1+1 |
| Android command-line tools | 11076708 |
| Android SDK Platform | android-35 |
| Android Build Tools | 35.0.0 |
| Android Platform Tools | Installed for ADB/device checks |
| Android Gradle Plugin | 8.9.1 |
| Gradle wrapper | 8.11.1 with SHA-256 verification |
| compileSdk / targetSdk | 35 |
| minSdk | 26 (Android 8.0) |
| Application ID | `com.tumbuh.growth` |
| App version | 0.1.0, versionCode 1 |

The original build tools were installed locally inside the workspace rather than globally. They are intentionally excluded from this clean migration bundle because they are large and machine-specific.

## 3. Destination prerequisites

On the machine used for `G:\Deddy\Pi Agent\tumbuh_sehat_app`, install or provide:

1. Node.js 20 or newer and npm.
2. JDK 17.
3. Android SDK Platform 35.
4. Android SDK Build Tools 35.0.0.
5. Android Platform Tools if you want ADB installation or device debugging.

Android Studio can install the JDK and SDK components through its Setup Wizard and SDK Manager. A separate Android Studio installation is not required if equivalent command-line tools are already available.

## 4. Migrate

From the extracted migration project, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\migrate-to-g.ps1
```

Destination:

```text
G:\Deddy\Pi Agent\tumbuh_sehat_app
```

The script refuses to overwrite a non-empty destination. If that happens, move the existing folder aside or copy the files manually after reviewing them.

## 5. Build at the destination

Open PowerShell and run:

```powershell
Set-Location "G:\Deddy\Pi Agent\tumbuh_sehat_app"
npm ci
npm run android:build -- -JdkHome "C:\actual\path\to\jdk-17" -AndroidHome "C:\actual\path\to\Android\Sdk"
```

Replace the two tool paths with the actual installations. If `JAVA_HOME` and `ANDROID_HOME` are already set for the current terminal, this shorter command works:

```powershell
npm run android:build
```

The script performs these steps:

1. Checks the Java and Android SDK paths.
2. Runs the TypeScript and Vite production build.
3. Copies `dist/` into `android/app/src/main/assets/`.
4. Runs `:app:assembleDebug` using the included Gradle wrapper.
5. Copies the resulting APK to `Tumbuh-v0.1.0-debug.apk` in the project root.
6. Prints the APK SHA-256 hash.

## 6. Manual build equivalent

If you prefer to run each step yourself:

```powershell
Set-Location "G:\Deddy\Pi Agent\tumbuh_sehat_app"
npm ci
npm run build
Copy-Item .\dist\* .\android\app\src\main\assets\ -Recurse -Force
Set-Location .\android
.\gradlew.bat :app:assembleDebug
```

The Android Gradle output is:

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

## 7. Validation already completed

- TypeScript and Vite production build passed.
- Custom application source passed ESLint checks.
- Desktop and phone-width browser layouts were inspected.
- Browser automation passed add, edit, delete, chart switching, reminder toggles, and demo reset.
- Offline single-file packaging passed the same browser flow.
- `:app:assembleDebug` completed successfully.
- APK package: `com.tumbuh.growth`.
- APK debug signature verified.
- APK permission dump shows no requested Android permissions.
- Offline HTML, JavaScript, CSS, launcher resources, and native code are packaged.
- Current prepared APK SHA-256:

```text
b4d9c6005df2060ce21bae0136790a880a28bf6b441c23e695cc090680278c2a
```

`npm ci` also reported 15 dependency-audit findings: 1 low, 3 moderate, and 11 high. No automatic `npm audit fix` was applied because forced dependency upgrades could break the verified build. Review and resolve these findings before public release; they do not block personal testing of the debug APK.

## 8. Remaining verification and release work

- Install and exercise the APK on the target physical phone.
- Check text sizing, back navigation, keyboard behavior, and summary export on that device.
- Validate any future clinical reference calculations with qualified health professionals.
- Create and protect a private release signing key before public distribution.
- Review privacy, store, target-SDK, and medical/health app requirements before publication.

Do not distribute the debug certificate or treat this debug APK as a production release.
