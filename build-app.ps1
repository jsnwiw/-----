$ErrorActionPreference = 'Stop'

$csc = Get-ChildItem 'C:\Windows\Microsoft.NET\Framework64' -Filter 'csc.exe' -Recurse -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
if (-not $csc) {
  throw '.NET Framework csc.exe를 찾지 못했습니다.'
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$outExe = Join-Path $root '티바트 스테이션.exe'
$srcFile = Join-Path $root 'TeyvatStation.cs'
$iconFile = Join-Path $root 'assets\app-icon.ico'

$resources = @(
  'index.html',
  'styles.css',
  'app.js',
  'firebase-config.json',
  'manifest.webmanifest',
  'sw.js',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/apple-touch-icon.png',
  'assets/app-icon.ico',
  'assets/banner-char.png',
  'assets/banner-weapon.png',
  'assets/banner-standard.png',
  'assets/banner-chronicled.png'
)

foreach ($dirName in @('js', 'css', 'assets/scenes')) {
  $subDir = Join-Path $root ($dirName -replace '/', '\')
  if (Test-Path -LiteralPath $subDir) {
    $dynamicFiles = Get-ChildItem -LiteralPath $subDir -File | Sort-Object Name | ForEach-Object { "$dirName/$($_.Name)" }
    $resources += $dynamicFiles
  }
}

$resArgs = foreach ($rel in $resources) {
  $disk = Join-Path $root ($rel -replace '/', '\')
  if (Test-Path -LiteralPath $disk) {
    "/resource:`"$disk`",$rel"
  }
}

$cscArgs = @(
  '/nologo',
  '/target:winexe',
  '/optimize+',
  '/utf8output',
  "/win32icon:`"$iconFile`"",
  "/out:`"$outExe`"",
  '/r:System.dll',
  '/r:System.Drawing.dll',
  '/r:System.Web.dll',
  '/r:System.Windows.Forms.dll'
) + $resArgs + @("`"$srcFile`"")

& $csc @cscArgs
if ($LASTEXITCODE -ne 0) {
  throw "컴파일 실패 (exit code $LASTEXITCODE)"
}

$info = Get-Item -LiteralPath $outExe
Write-Host ("✦ 빌드 완료: {0} ({1:N0} KB)" -f $info.FullName, ($info.Length / 1KB)) -ForegroundColor Green
