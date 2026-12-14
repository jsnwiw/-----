# ==============================================================================
# Teyvat Station 데스크톱 앱(.exe) 빌드 스크립트
# - .NET Framework csc.exe로 TeyvatStation.cs를 컴파일하고 정적 웹 리소스를 내장함
# ==============================================================================
$ErrorActionPreference = 'Stop'

# 64비트 .NET Framework 설치 경로에서 최신 csc.exe(C# 컴파일러) 탐색
$csc = Get-ChildItem 'C:\Windows\Microsoft.NET\Framework64' -Filter 'csc.exe' -Recurse -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
if (-not $csc) {
  throw '.NET Framework csc.exe를 찾지 못했습니다.'
}

# 출력 파일 및 입력 소스/아이콘 경로 설정
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$outExe = Join-Path $root '티바트 스테이션.exe'
$srcFile = Join-Path $root 'TeyvatStation.cs'
$iconFile = Join-Path $root 'assets\app-icon.ico'

# 실행 파일에 포함할 기본 정적 웹 리소스 목록
$resources = @(
  'index.html',
  'styles.css',
  'app.js',
  'firebase-config.json',
  'manifest.webmanifest',
  'sw.js',
  'get-genshin-wish-url.ps1',
  'get-genshin-wishes.ps1',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/apple-touch-icon.png',
  'assets/app-icon.ico',
  'assets/banner-char.png',
  'assets/banner-weapon.png',
  'assets/banner-standard.png',
  'assets/banner-chronicled.png'
)

# js, css, assets/scenes 폴더 내 파일들을 동적으로 리소스 목록에 추가
foreach ($dirName in @('js', 'css', 'assets/scenes')) {
  $subDir = Join-Path $root ($dirName -replace '/', '\')
  if (Test-Path -LiteralPath $subDir) {
    $dynamicFiles = Get-ChildItem -LiteralPath $subDir -File | Sort-Object Name | ForEach-Object { "$dirName/$($_.Name)" }
    $resources += $dynamicFiles
  }
}

# 디스크에 실제로 존재하는 파일만 /resource 컴파일 옵션으로 변환
$resArgs = foreach ($rel in $resources) {
  $disk = Join-Path $root ($rel -replace '/', '\')
  if (Test-Path -LiteralPath $disk) {
    "/resource:`"$disk`",$rel"
  }
}

# WinForms GUI 앱(/target:winexe)으로 컴파일하기 위한 csc.exe 인자 구성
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

# C# 소스 컴파일 실행 및 종료 코드 확인
& $csc @cscArgs
if ($LASTEXITCODE -ne 0) {
  throw "컴파일 실패 (exit code $LASTEXITCODE)"
}

# 빌드 결과 파일 크기 출력
$info = Get-Item -LiteralPath $outExe
Write-Host ("✦ 빌드 완료: {0} ({1:N0} KB)" -f $info.FullName, ($info.Length / 1KB)) -ForegroundColor Green
