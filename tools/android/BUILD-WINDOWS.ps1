param(
  [string]$SdkPath = $env:ANDROID_SDK_ROOT,
  [string]$Keystore = '',
  [string]$Alias = '',
  [string]$JavaHome = $env:JAVA_HOME
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$Root = $PSScriptRoot
$Repo = (Resolve-Path (Join-Path $Root '..\..')).Path
& python (Join-Path $Root 'prepare-assets.py') --repo $Repo
if ($LASTEXITCODE -ne 0) { throw 'Asset preparation failed.' }
if (!$SdkPath) { $SdkPath = $env:ANDROID_HOME }
if (!$SdkPath) { $SdkPath = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$Platform = Join-Path $SdkPath 'platforms\android-36\android.jar'
$ToolsRoot = Join-Path $SdkPath 'build-tools'
if (!(Test-Path $Platform)) { throw 'Install Android SDK Platform 36 in Android Studio > SDK Manager.' }
if (!(Test-Path $ToolsRoot)) { throw 'Install Android SDK Build-Tools 36.x in SDK Manager.' }
$Tools = Get-ChildItem $ToolsRoot -Directory | Where-Object { $_.Name -match '^36\.\d+\.\d+$' } | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (!$Tools) { throw 'Build-Tools 36.x not found.' }
if (!$JavaHome) { $JavaHome = Join-Path $env:ProgramFiles 'Android\Android Studio\jbr' }
$Javac = Join-Path $JavaHome 'bin\javac.exe'
$Jar = Join-Path $JavaHome 'bin\jar.exe'
if (!(Test-Path $Javac) -or !(Test-Path $Jar)) { throw 'Set JAVA_HOME to JDK 17+ or Android Studio jbr.' }
$env:JAVA_HOME = $JavaHome
function Run([string]$Exe, [string[]]$Arguments) {
  & $Exe @Arguments
  if ($LASTEXITCODE -ne 0) { throw "Build failed: $Exe (exit $LASTEXITCODE)" }
}
$Aapt = Join-Path $Tools.FullName 'aapt2.exe'
$D8 = Join-Path $Tools.FullName 'd8.bat'
$Zipalign = Join-Path $Tools.FullName 'zipalign.exe'
$Signer = Join-Path $Tools.FullName 'apksigner.bat'
$Output = Join-Path $Root 'build'
New-Item $Output -ItemType Directory -Force | Out-Null
$Classes = Join-Path $Output 'classes'
$Dex = Join-Path $Output 'dex'
foreach ($Directory in @($Classes,$Dex)) {
  if (Test-Path $Directory) { Remove-Item $Directory -Recurse -Force }
  New-Item $Directory -ItemType Directory | Out-Null
}
$Compiled = Join-Path $Output 'compiled-res.zip'
$Unaligned = Join-Path $Output 'unaligned.apk'
$Aligned = Join-Path $Output 'BB2-Docs-Android-Mobile-V1.4-UNSIGNED.apk'
$ClassJar = Join-Path $Output 'classes.jar'
$Signed = Join-Path $Output 'BB2-Docs-Android-Mobile-V1.4.apk'
foreach ($File in @($Compiled,$Unaligned,$Aligned,$ClassJar,$Signed)) { if (Test-Path $File) { Remove-Item $File -Force } }
$Sources = @(Get-ChildItem (Join-Path $Root 'src') -Filter '*.java' -Recurse | ForEach-Object FullName)
Run $Javac (@('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',$Platform,'-d',$Classes) + $Sources)
Run $Jar @('cf',$ClassJar,'-C',$Classes,'.')
Run $D8 @('--release','--min-api','29','--lib',$Platform,'--output',$Dex,$ClassJar)
Run $Aapt @('compile','--dir',(Join-Path $Root 'res'),'-o',$Compiled)
Run $Aapt @('link','-I',$Platform,'--manifest',(Join-Path $Root 'AndroidManifest.xml'),'-A',(Join-Path $Root 'assets'),'--min-sdk-version','29','--target-sdk-version','36','--version-code','8','--version-name','2.4','-o',$Unaligned,$Compiled)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Archive = [System.IO.Compression.ZipFile]::Open($Unaligned,[System.IO.Compression.ZipArchiveMode]::Update)
try {
  foreach ($File in Get-ChildItem $Dex -Filter 'classes*.dex') {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($Archive,$File.FullName,$File.Name,[System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally { $Archive.Dispose() }
Run $Zipalign @('-f','-P','16','4',$Unaligned,$Aligned)
Run $Zipalign @('-c','-P','16','4',$Aligned)
Run $Aapt @('dump','badging',$Aligned)
if ($Keystore) {
  if (!(Test-Path $Keystore)) { throw 'Keystore not found.' }
  $SignArgs = @('sign','--ks',$Keystore)
  if ($Alias) { $SignArgs += @('--ks-key-alias',$Alias) }
  $SignArgs += @('--out',$Signed,$Aligned)
  Run $Signer $SignArgs
  Run $Signer @('verify','--verbose','--print-certs',$Signed)
  Get-FileHash $Signed -Algorithm SHA256
} else {
  Write-Host 'Unsigned APK generated. Sign with the original release key before installing over V3.'
  Get-FileHash $Aligned -Algorithm SHA256
}
