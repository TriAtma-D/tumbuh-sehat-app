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
if (-not $AndroidHome -or -not (Test-Path (Join-Path $AndroidHome 'platforms\android-35'))) {
    throw 'Android SDK Platform 35 was not found. Pass -AndroidHome "C:\path\to\Android\Sdk" or set ANDROID_HOME.'
}
if (-not (Test-Path (Join-Path $AndroidHome 'build-tools\35.0.0'))) {
    throw 'Android Build Tools 35.0.0 were not found in the supplied Android SDK.'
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
        & .\gradlew.bat :app:assembleDebug
        if ($LASTEXITCODE -ne 0) { throw 'Gradle assembleDebug failed.' }
    }
    finally {
        Pop-Location
    }

    $BuiltApk = Join-Path $AndroidProject 'app\build\outputs\apk\debug\app-debug.apk'
    $DeliveredApk = Join-Path $ProjectRoot 'Tumbuh-v0.4.2-debug.apk'
    Copy-Item -LiteralPath $BuiltApk -Destination $DeliveredApk -Force
    $Hash = Get-FileHash -Algorithm SHA256 -LiteralPath $DeliveredApk
    Write-Host "APK ready: $DeliveredApk"
    Write-Host "SHA-256: $($Hash.Hash.ToLowerInvariant())"
}
finally {
    Pop-Location
}
