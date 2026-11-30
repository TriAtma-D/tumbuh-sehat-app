[CmdletBinding()]
param(
    [string]$JdkHome = $env:JAVA_HOME,
    [string]$AndroidHome = $(if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { $env:ANDROID_SDK_ROOT })
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$AndroidProject = Join-Path $ProjectRoot 'android'

if (-not $JdkHome -or -not (Test-Path (Join-Path $JdkHome 'bin\java.exe'))) {
    throw 'JDK 17 was not found. Pass -JdkHome "C:\path\to\jdk-17" or set JAVA_HOME.'
}
if (-not $AndroidHome -or -not (Test-Path (Join-Path $AndroidHome 'platforms\android-36'))) {
    throw 'Android SDK Platform 36 was not found. Pass -AndroidHome "C:\path\to\Android\Sdk" or set ANDROID_HOME.'
}
if (-not (Test-Path (Join-Path $AndroidHome 'build-tools\36.1.0'))) {
    throw 'Android Build Tools 36.1.0 were not found in the supplied Android SDK.'
}

$env:JAVA_HOME = [System.IO.Path]::GetFullPath($JdkHome)
$env:ANDROID_HOME = [System.IO.Path]::GetFullPath($AndroidHome)
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

Push-Location $ProjectRoot
try {
    if (-not (Test-Path 'node_modules')) {
        & npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    }

    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'The web production build failed.' }

    $AssetDirectory = Join-Path $AndroidProject 'app\src\main\assets'
    New-Item -ItemType Directory -Path $AssetDirectory -Force | Out-Null
    Get-ChildItem -Force $AssetDirectory | Remove-Item -Recurse -Force
    Copy-Item -Path (Join-Path $ProjectRoot 'dist\*') -Destination $AssetDirectory -Recurse -Force

    Push-Location $AndroidProject
    try {
        & .\gradlew.bat :app:assembleDebug :app:bundleDebug :app:assembleRelease :app:bundleRelease
        if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed.' }
    }
    finally {
        Pop-Location
    }

    $BuiltApk = Join-Path $AndroidProject 'app\build\outputs\apk\debug\app-debug.apk'
    $BuiltAab = Join-Path $AndroidProject 'app\build\outputs\bundle\debug\app-debug.aab'
    $DeliveredApk = Join-Path $ProjectRoot 'Tumbuh-v0.5.6-debug.apk'
    $DeliveredAab = Join-Path $ProjectRoot 'Tumbuh-v0.5.6-debug.aab'
    $BuiltReleaseApk = Join-Path $AndroidProject 'app\build\outputs\apk\release\app-release.apk'
    $BuiltReleaseAab = Join-Path $AndroidProject 'app\build\outputs\bundle\release\app-release.aab'
    $DeliveredReleaseApk = Join-Path $ProjectRoot 'Tumbuh-v0.5.6-release.apk'
    $DeliveredReleaseAab = Join-Path $ProjectRoot 'Tumbuh-v0.5.6-release.aab'
    Copy-Item -LiteralPath $BuiltApk -Destination $DeliveredApk -Force
    Copy-Item -LiteralPath $BuiltAab -Destination $DeliveredAab -Force
    Copy-Item -LiteralPath $BuiltReleaseApk -Destination $DeliveredReleaseApk -Force
    Copy-Item -LiteralPath $BuiltReleaseAab -Destination $DeliveredReleaseAab -Force
    # R8 mapping for Play Console crash deobfuscation (only exists when minify ran)
    $Mapping = Join-Path $AndroidProject 'app\build\outputs\mapping\release\mapping.txt'
    if (Test-Path $Mapping) {
        Copy-Item -LiteralPath $Mapping -Destination (Join-Path $ProjectRoot 'Tumbuh-v0.5.6-mapping.txt') -Force
    }

    foreach ($Artifact in @($DeliveredApk, $DeliveredAab, $DeliveredReleaseApk, $DeliveredReleaseAab)) {
        $Hash = Get-FileHash -Algorithm SHA256 -LiteralPath $Artifact
        Write-Host "Ready: $Artifact"
        Write-Host "SHA-256: $($Hash.Hash.ToLowerInvariant())"
    }
}
finally {
    Pop-Location
}
