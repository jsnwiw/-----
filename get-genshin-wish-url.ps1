# ==============================================================================
# 원신 로컬 웹캐시에서 기원 인증 URL(authkey 포함)을 추출하는 스크립트
# - -PrintOnly 지정 시 URL만 표준 출력, 미지정 시 클립보드 복사 수행
# ==============================================================================
param(
  [string]$providedInstallPath,
  [switch]$PrintOnly
)

$ErrorActionPreference = 'Stop'
$gameDataPath = ''

# 1단계: 사용자 지정 경로 또는 게임 로그(output_log.txt)에서 게임 데이터 폴더 탐색
if (-not [string]::IsNullOrWhiteSpace($providedInstallPath)) {
  $providedInstallPath = [Environment]::ExpandEnvironmentVariables($providedInstallPath.Trim().Trim('"'))
  if (-not (Test-Path -LiteralPath $providedInstallPath -PathType Container)) {
    throw '입력한 원신 설치 위치를 찾지 못했습니다. 폴더 경로를 확인하세요.'
  }
  $resolvedInstallPath = (Resolve-Path -LiteralPath $providedInstallPath).Path
  if ((Split-Path -Leaf $resolvedInstallPath) -eq 'StarRail_Data') {
    throw '스타레일 경로입니다. 원신의 GenshinImpact_Data 또는 YuanShen_Data 경로를 입력하세요.'
  }
  if ((Split-Path -Leaf $resolvedInstallPath) -in @('GenshinImpact_Data', 'YuanShen_Data')) {
    $gameDataPath = $resolvedInstallPath
  } else {
    $gameDataDirectory = Get-ChildItem -LiteralPath $resolvedInstallPath -Directory -Recurse -Force -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -in @('GenshinImpact_Data', 'YuanShen_Data') } |
      Select-Object -First 1
    if ($gameDataDirectory) { $gameDataPath = $gameDataDirectory.FullName }
  }
  if (-not $gameDataPath) {
    throw '입력한 폴더 안에서 GenshinImpact_Data 또는 YuanShen_Data 폴더를 찾지 못했습니다.'
  }
} else {
  # 글로벌/중국 서버 output_log 파일 후보 중 가장 최근 수정된 로그 파일 선택
  $logPaths = @(
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\HoYoverse\Genshin Impact\output_log.txt'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt.last'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\HoYoverse\Genshin Impact\output_log.txt.last'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\原神\output_log.txt'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\HoYoverse\原神\output_log.txt')
  )
  $logFile = $logPaths | Where-Object { Test-Path -LiteralPath $_ } |
    ForEach-Object { Get-Item -LiteralPath $_ -ErrorAction SilentlyContinue } |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $logFile) {
    throw '게임 로그를 찾지 못했습니다. 원신에서 기원 기록 화면을 연 뒤 다시 시도하세요.'
  }
  # 로그 내 경로 문자열에서 GenshinImpact_Data 또는 YuanShen_Data 경로 추출
  $logText = Get-Content -LiteralPath $logFile.FullName -Raw -Encoding UTF8
  $gamePaths = [regex]::Matches($logText, '(?i)[A-Z]:[\\/][^\r\n"]*?[\\/](?:GenshinImpact_Data|YuanShen_Data)(?=[\\/])')
  if ($gamePaths.Count -eq 0) {
    throw '로그에서 게임 설치 위치를 찾지 못했습니다. 기원 기록 화면을 연 뒤 다시 시도하세요.'
  }
  $gameDataPath = $gamePaths[$gamePaths.Count - 1].Value -replace '/', '\'
}

# 2단계: webCaches 하위에서 최신 data_2 캐시 파일 목록 조회
$cacheRoot = Join-Path $gameDataPath 'webCaches'
$cacheFiles = @(Get-ChildItem -LiteralPath $cacheRoot -Filter 'data_2' -File -Recurse -Force -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending)
if ($cacheFiles.Count -eq 0) {
  throw '게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.'
}

# 3단계: 허용된 HoYoverse 호스트와 authkey/game_biz 쿼리를 포함한 기원 URL 매칭
$allowedHosts = @(
  'hk4e-api-os.hoyoverse.com',
  'hk4e-api-os.mihoyo.com',
  'public-operation-hk4e-sg.hoyoverse.com',
  'hk4e-api.mihoyo.com',
  'public-operation-hk4e.mihoyo.com',
  'gs.hoyoverse.com',
  'webstatic-sea.hoyoverse.com',
  'webstatic-sea.mihoyo.com',
  'webstatic.hoyoverse.com',
  'webstatic.mihoyo.com'
)
$pattern = 'https?://[^\x00-\x20"''<>]+?(?:/(?:event/)?gacha_info/api/getGachaLog|/genshin/event/[^\x00-\x20"''<>]+|/hk4e/event/[^\x00-\x20"''<>]+)\?[^\x00-\x20"''<>]+'
# 게임 실행 중 잠긴 캐시도 읽을 수 있도록 ReadWrite/Delete 공유 모드로 파일 열기
$cacheShare = [IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete
$apiLinks = @()
$webviewLinks = @()
$readAnyCache = $false

foreach ($cacheFile in $cacheFiles) {
  $cacheBytes = $null
  $cacheStream = $null
  $cacheMemory = $null
  try {
    $cacheStream = [IO.File]::Open($cacheFile.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Read, $cacheShare)
    $cacheMemory = New-Object System.IO.MemoryStream
    $cacheStream.CopyTo($cacheMemory)
    $cacheBytes = $cacheMemory.ToArray()
  } catch [System.IO.IOException] {
    continue
  } finally {
    if ($cacheMemory) { $cacheMemory.Dispose() }
    if ($cacheStream) { $cacheStream.Dispose() }
  }
  if (-not $cacheBytes -or $cacheBytes.Length -eq 0) { continue }
  $readAnyCache = $true

  # 바이너리 캐시를 Latin-1(28591)로 디코딩해 URL 패턴 추출 (API 직접 주소 우선)
  $cacheText = [Text.Encoding]::GetEncoding(28591).GetString($cacheBytes)
  foreach ($candidate in [regex]::Matches($cacheText, $pattern, [Text.RegularExpressions.RegexOptions]::IgnoreCase)) {
    $candidateUrl = $candidate.Value.Replace('\u0026', '&').TrimEnd([char[]]@('"', [char]39, ')', ']', '}', ',', ';'))
    try {
      $parsedUrl = [Uri]$candidateUrl
    } catch {
      continue
    }
    if ($parsedUrl.Scheme -eq 'https' -and
        $allowedHosts -contains $parsedUrl.Host.ToLowerInvariant() -and
        $candidateUrl -match '(?i)[?&]authkey=[^&]+' -and
        $candidateUrl -match '(?i)[?&]game_biz=hk4e_[a-z0-9_]+') {
      if ($parsedUrl.AbsolutePath -match '^/(?:event/)?gacha_info/api/getGachaLog/?$') {
        $apiLinks += $parsedUrl.AbsoluteUri
      } else {
        $webviewLinks += $parsedUrl.AbsoluteUri
      }
    }
  }
  if ($apiLinks.Count -gt 0 -or $webviewLinks.Count -gt 0) { break }
}
# API 링크가 있으면 우선 사용하고, 없으면 웹뷰 링크 사용
$links = if ($apiLinks.Count -gt 0) { $apiLinks } else { $webviewLinks }
if (-not $readAnyCache) {
  throw '게임 캐시를 읽을 수 없습니다. 게임을 종료한 뒤 다시 시도하세요.'
}
if ($links.Count -eq 0) {
  throw '허용된 HoYoverse 기원 URL을 찾지 못했습니다. 기원 기록 화면을 다시 연 뒤 시도하세요.'
}

# 가장 마지막(최신) URL 선택 및 -PrintOnly 분기
$foundUrl = $links[$links.Count - 1]
if ($PrintOnly) {
  Write-Output $foundUrl
  exit 0
}

# 4단계: 클립보드 복사 시도 (Set-Clipboard 최대 3회 재시도 후 clip.exe 폴백)
$copied = $false
for ($attempt = 1; $attempt -le 3; $attempt++) {
  try {
    Set-Clipboard -Value $foundUrl -ErrorAction Stop
    $copied = $true
    break
  } catch {
    Start-Sleep -Milliseconds 120
  }
}

if (-not $copied) {
  try {
    $clipExe = Join-Path $env:SystemRoot 'System32\clip.exe'
    if (Test-Path -LiteralPath $clipExe) {
      $prevEnc = $OutputEncoding
      $OutputEncoding = [Text.Encoding]::Unicode
      $foundUrl | & $clipExe
      $OutputEncoding = $prevEnc
      if ($LASTEXITCODE -eq 0) { $copied = $true }
    }
  } catch {
    $copied = $false
  }
}

if ($copied) {
  Write-Host '원신 기원 URL을 클립보드에 복사했습니다! 브라우저의 URL 입력란에 붙여넣으세요.' -ForegroundColor Green
} else {
  Write-Host '클립보드 자동 복사가 다른 프로그램에 의해 차단되었습니다. 아래 URL을 직접 복사해 브라우저에 붙여넣으세요 (타인과 공유 금지):' -ForegroundColor Yellow
  Write-Output $foundUrl
}
