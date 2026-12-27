# Builds the signed GenomeAtlas Android app (APK) from the sources in android/.
#
#   powershell -ExecutionPolicy Bypass -File scripts\build-android-apk.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\build-android-apk.ps1 -ServerUrl http://192.168.1.50:3000
#
# The first run downloads a small portable Android toolchain (JDK 17, Android
# build-tools 34, Android 14 platform) into .tools\android -- nothing is installed
# system-wide. The resulting APK is written to dist\GenomeAtlas-android.apk and
# published to frontend\public\downloads\GenomeAtlas-android.apk so the phone can
# download it from http://<PC-IP>:3000/android.
param(
  [string]$ServerUrl = ""
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $repo "android"
$toolsBase = Join-Path $repo ".tools\android"
$buildDir = Join-Path $repo ".android-build"

function Get-LanIPv4 {
  $routes = Get-NetRoute -DestinationPrefix "0.0.0.0/0" -ErrorAction SilentlyContinue |
    Sort-Object { $_.RouteMetric + $_.InterfaceMetric }
  foreach ($r in $routes) {
    $addr = Get-NetIPAddress -InterfaceIndex $r.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
      Select-Object -First 1
    if ($addr) { return $addr.IPAddress }
  }
  $addr = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
    Select-Object -First 1
  if ($addr) { return $addr.IPAddress }
  return $null
}

# ---------------------------------------------------------------------------
# Portable toolchain (downloaded once into .tools\android)
# ---------------------------------------------------------------------------
$jdkDir = Join-Path $toolsBase "jdk"
$buildToolsDir = Join-Path $toolsBase "build-tools"
$platformJar = Join-Path $toolsBase "platform\android-36\android.jar"
$downloadsDir = Join-Path $toolsBase "downloads"

function Get-ToolchainFile {
  param([string]$FileName, [string]$Url)
  $out = Join-Path $downloadsDir $FileName
  if (Test-Path -LiteralPath $out) { return $out }
  New-Item -ItemType Directory -Force -Path $downloadsDir | Out-Null
  Write-Output "Downloading $FileName ..."
  & curl.exe -s -L --fail --retry 3 --retry-delay 2 --max-time 500 -o $out $Url
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $out)) {
    throw "Could not download $FileName from $Url"
  }
  return $out
}

function Expand-ZipTo {
  param([string]$ZipPath, [string]$Destination)
  $tmp = Join-Path $toolsBase ("extract-" + [guid]::NewGuid().ToString("N"))
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  & tar.exe -xf $ZipPath -C $tmp
  if ($LASTEXITCODE -ne 0) { throw "Could not extract $ZipPath" }
  $entries = @(Get-ChildItem -LiteralPath $tmp)
  if ($entries.Count -eq 1 -and $entries[0].PSIsContainer) {
    Move-Item -LiteralPath $entries[0].FullName -Destination $Destination
    Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  } else {
    Move-Item -LiteralPath $tmp -Destination $Destination
  }
}

function Initialize-Toolchain {
  if (-not (Test-Path -LiteralPath (Join-Path $jdkDir "bin\javac.exe"))) {
    $zip = Get-ToolchainFile -FileName "jdk17.zip" -Url "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse"
    Expand-ZipTo -ZipPath $zip -Destination $jdkDir
  }
  if (-not (Test-Path -LiteralPath (Join-Path $buildToolsDir "aapt2.exe"))) {
    $zip = Get-ToolchainFile -FileName "build-tools-r36.zip" -Url "https://redirector.gvt1.com/edgedl/android/repository/build-tools_r36_windows.zip"
    Expand-ZipTo -ZipPath $zip -Destination $buildToolsDir
  }
  if (-not (Test-Path -LiteralPath $platformJar)) {
    $zip = Get-ToolchainFile -FileName "platform-36.zip" -Url "https://redirector.gvt1.com/edgedl/android/repository/platform-36_r02.zip"
    $platformRoot = Join-Path $toolsBase "platform"
    New-Item -ItemType Directory -Force -Path $platformRoot | Out-Null
    $tmp = Join-Path $toolsBase ("extract-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Force -Path $tmp | Out-Null
    & tar.exe -xf $zip -C $tmp
    if ($LASTEXITCODE -ne 0) { throw "Could not extract $zip" }
    $extracted = Get-ChildItem -LiteralPath $tmp -Directory | Select-Object -First 1
    if (-not $extracted) { throw "Unexpected platform archive layout: $zip" }
    $target = Join-Path $platformRoot "android-36"
    if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
    Move-Item -LiteralPath $extracted.FullName -Destination $target
    Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  }
}

Initialize-Toolchain

$jdkHome = $jdkDir
$env:JAVA_HOME = $jdkHome
$env:PATH = (Join-Path $jdkHome "bin") + ";" + $env:PATH
$aapt2 = Join-Path $buildToolsDir "aapt2.exe"
$d8 = Join-Path $buildToolsDir "d8.bat"
$zipalign = Join-Path $buildToolsDir "zipalign.exe"
$apksigner = Join-Path $buildToolsDir "apksigner.bat"
$javac = Join-Path $jdkHome "bin\javac.exe"
$jar = Join-Path $jdkHome "bin\jar.exe"
$keytool = Join-Path $jdkHome "bin\keytool.exe"

if (-not $ServerUrl) {
  $ip = Get-LanIPv4
  if (-not $ip) { $ip = "172.20.10.6" }
  $ServerUrl = "http://{0}:3000" -f $ip
}
if ($ServerUrl -notmatch "^(?i)https?://") { $ServerUrl = "http://$ServerUrl" }
$ServerUrl = $ServerUrl.TrimEnd("/")

Write-Output "Building GenomeAtlas for Android (default server: $ServerUrl)..."

# ---------------------------------------------------------------------------
# Build directory, resources, generated config, launcher icons
# ---------------------------------------------------------------------------
if (Test-Path -LiteralPath $buildDir) { Remove-Item -LiteralPath $buildDir -Recurse -Force }
$resDir = Join-Path $buildDir "res"
$genDir = Join-Path $buildDir "gen"
$objDir = Join-Path $buildDir "obj"
$dexDir = Join-Path $buildDir "dex"
foreach ($d in @($buildDir, $genDir, $objDir, $dexDir)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }
Copy-Item -LiteralPath (Join-Path $androidDir "res") -Destination $resDir -Recurse

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$escapedUrl = [System.Security.SecurityElement]::Escape($ServerUrl)
$configXml = "<?xml version=`"1.0`" encoding=`"utf-8`"?>`r`n<resources>`r`n    <string name=`"default_server_url`">$escapedUrl</string>`r`n</resources>`r`n"
[System.IO.File]::WriteAllText((Join-Path $resDir "values\config.xml"), $configXml, $utf8NoBom)

Add-Type -AssemblyName System.Drawing
function Resize-Png {
  param([string]$Source, [string]$Dest, [int]$Size)
  $src = [System.Drawing.Image]::FromFile($Source)
  try {
    $bmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.Clear([System.Drawing.Color]::Transparent)
      $g.DrawImage($src, 0, 0, $Size, $Size)
    } finally { $g.Dispose() }
    $parent = Split-Path -Parent $Dest
    if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
    $bmp.Save($Dest, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
  } finally { $src.Dispose() }
}

$legacyIcon = Join-Path $repo "frontend\public\icons\icon-512.png"
$maskableIcon = Join-Path $repo "frontend\public\icons\icon-maskable-512.png"
$densities = @(
  @{ name = "mdpi"; legacy = 48; fg = 108 },
  @{ name = "hdpi"; legacy = 72; fg = 162 },
  @{ name = "xhdpi"; legacy = 96; fg = 216 },
  @{ name = "xxhdpi"; legacy = 144; fg = 324 },
  @{ name = "xxxhdpi"; legacy = 192; fg = 432 }
)
foreach ($d in $densities) {
  $dir = Join-Path $resDir ("mipmap-" + $d.name)
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Resize-Png -Source $legacyIcon -Dest (Join-Path $dir "ic_launcher.png") -Size $d.legacy
  Resize-Png -Source $maskableIcon -Dest (Join-Path $dir "ic_launcher_foreground.png") -Size $d.fg
}

# ---------------------------------------------------------------------------
# Compile resources and link the base APK
# ---------------------------------------------------------------------------
$resZip = Join-Path $buildDir "resources.zip"
& $aapt2 compile --dir $resDir -o $resZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed." }

$baseApk = Join-Path $buildDir "base.apk"
$manifest = Join-Path $androidDir "AndroidManifest.xml"
& $aapt2 link -o $baseApk -I $platformJar --manifest $manifest -R $resZip --java $genDir --auto-add-overlay
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $baseApk)) { throw "aapt2 link failed." }

# ---------------------------------------------------------------------------
# Compile Java sources and convert to DEX
# ---------------------------------------------------------------------------
$rJava = Join-Path $genDir "com\genomeatlas\app\R.java"
$mainJava = Join-Path $androidDir "src\com\genomeatlas\app\MainActivity.java"
& $javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $platformJar -Xlint:-options -d $objDir $rJava $mainJava
if ($LASTEXITCODE -ne 0) { throw "javac failed." }

$classesJar = Join-Path $buildDir "classes.jar"
& $jar cf $classesJar -C $objDir .
if ($LASTEXITCODE -ne 0) { throw "Could not package compiled classes." }

& $d8 --release --min-api 24 --lib $platformJar --output $dexDir $classesJar
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $dexDir "classes.dex"))) { throw "d8 failed." }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($baseApk, [System.IO.Compression.ZipArchiveMode]::Update)
try {
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
    $zip, (Join-Path $dexDir "classes.dex"), "classes.dex",
    [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
} finally { $zip.Dispose() }

$alignedApk = Join-Path $buildDir "aligned.apk"
& $zipalign -f -p 4 $baseApk $alignedApk
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $alignedApk)) { throw "zipalign failed." }

# ---------------------------------------------------------------------------
# Sign (self-signed development key; generated once in android\)
# ---------------------------------------------------------------------------
$keystore = Join-Path $androidDir "genomeatlas-dev.keystore"
$storePass = "genomeatlas"
$keyAlias = "genomeatlas"
if (-not (Test-Path -LiteralPath $keystore)) {
  Write-Output "Creating signing key (android\genomeatlas-dev.keystore)..."
  & $keytool -genkeypair -keystore $keystore -storepass $storePass -keypass $storePass -alias $keyAlias `
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=GenomeAtlas, OU=Mobile, O=GenomeAtlas, L=Local, C=US"
  if ($LASTEXITCODE -ne 0) { throw "keytool failed." }
}

$apkOut = Join-Path $buildDir "GenomeAtlas-android.apk"
& $apksigner sign --ks $keystore --ks-key-alias $keyAlias --ks-pass "pass:$storePass" --key-pass "pass:$storePass" `
  --out $apkOut $alignedApk
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $apkOut)) { throw "apksigner sign failed." }

$verifyOut = & $apksigner verify --verbose $apkOut
$verifyExit = $LASTEXITCODE
$verifyOut | Select-Object -First 6
if ($verifyExit -ne 0) { throw "apksigner verify failed." }

# ---------------------------------------------------------------------------
# Publish
# ---------------------------------------------------------------------------
$distDir = Join-Path $repo "dist"
$publicDir = Join-Path $repo "frontend\public\downloads"
New-Item -ItemType Directory -Force -Path $distDir, $publicDir | Out-Null
Copy-Item -LiteralPath $apkOut -Destination (Join-Path $distDir "GenomeAtlas-android.apk") -Force
Copy-Item -LiteralPath $apkOut -Destination (Join-Path $publicDir "GenomeAtlas-android.apk") -Force

$sizeKb = [math]::Round((Get-Item -LiteralPath $apkOut).Length / 1KB, 0)
Write-Output ""
Write-Output "APK built: $apkOut ($sizeKb KB)"
Write-Output "Published: dist\GenomeAtlas-android.apk"
Write-Output "Published: frontend\public\downloads\GenomeAtlas-android.apk"
Write-Output "Download : http://<PC-IP>:3000/downloads/GenomeAtlas-android.apk"
Write-Output ""
& $aapt2 dump badging $apkOut | Select-String -Pattern "^package:|^sdkVersion:|^targetSdkVersion:|^application-label:|^uses-permission:|^launchable-activity:" | ForEach-Object { $_.Line }
