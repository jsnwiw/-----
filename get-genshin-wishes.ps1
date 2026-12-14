# ==============================================================================
# 원신 기원 기록 일괄 추출 및 UIGF v4.1 JSON 생성 스크립트
# - 로컬 웹캐시에서 authkey URL을 찾은 뒤 HoYoverse API를 호출해 전체 기록을 수집하고
#   바탕화면 JSON 저장 및 클립보드 복사를 수행함 (CORS 우회용)
# ==============================================================================
param([string]$providedInstallPath)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

# 1단계: 사용자 지정 경로 또는 output_log.txt에서 게임 데이터 폴더 확인
$gameDataPath = ''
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
  $logText = Get-Content -LiteralPath $logFile.FullName -Raw -Encoding UTF8
  $gamePaths = [regex]::Matches($logText, '(?i)[A-Z]:[\\/][^\r\n"]*?[\\/](?:GenshinImpact_Data|YuanShen_Data)(?=[\\/])')
  if ($gamePaths.Count -eq 0) {
    throw '로그에서 게임 설치 위치를 찾지 못했습니다. 기원 기록 화면을 연 뒤 다시 시도하세요.'
  }
  $gameDataPath = $gamePaths[$gamePaths.Count - 1].Value -replace '/', '\'
}

# 2단계: webCaches 내 최신 data_2 캐시 파일 목록 조회
$cacheRoot = Join-Path $gameDataPath 'webCaches'
$cacheFiles = @(Get-ChildItem -LiteralPath $cacheRoot -Filter 'data_2' -File -Recurse -Force -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending)
if ($cacheFiles.Count -eq 0) {
  throw '게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.'
}

# 3단계: 캐시에서 허용된 HoYoverse 기원 API / 웹뷰 URL 추출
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

if (-not $readAnyCache) {
  throw '게임 캐시를 읽을 수 없습니다. 게임을 종료한 뒤 다시 시도하세요.'
}
$links = if ($apiLinks.Count -gt 0) { $apiLinks } else { $webviewLinks }
if ($links.Count -eq 0) {
  throw '기원 링크를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.'
}

# 추출된 URL의 쿼리 파라미터에서 authkey, game_biz 및 API 베이스 도메인 판별
$wishUri = [Uri]$links[$links.Count - 1]
$query = [System.Web.HttpUtility]::ParseQueryString($wishUri.Query)
$gameBiz = [string]$query.Get('game_biz')
if (-not $query.Get('authkey') -or -not $gameBiz) {
  throw '기원 인증 정보를 확인할 수 없습니다. 게임에서 기원 기록을 다시 여세요.'
}

# 중국 서버(.mihoyo.com / hk4e_cn)와 글로벌 서버 엔드포인트 분기
$apiBase = if ($gameBiz -eq 'hk4e_cn' -or $wishUri.Host.ToLowerInvariant().EndsWith('.mihoyo.com')) {
  'https://public-operation-hk4e.mihoyo.com/'
} else {
  'https://public-operation-hk4e-sg.hoyoverse.com/'
}

$queryKeys = @('authkey', 'authkey_ver', 'sign_type', 'auth_appid', 'game_biz', 'region', 'game_uid', 'device_type', 'plat_type', 'platform', 'lang', 'timezone', 'timestamp')
$lang = $query.Get('lang')
if (-not $lang) { $lang = 'ko-kr' }

# 기원 배너 코드별 한국어 표시 이름 매핑
$poolNames = @{
  '301' = '캐릭터 이벤트 기원'
  '302' = '무기 이벤트 기원'
  '200' = '상시 기원'
  '500' = '묶음 기원'
  '100' = '초보자 기원'
}

# UTF-8 응답 스트림을 직접 읽어 한글 깨짐 없이 JSON으로 파싱하는 헬퍼 함수
function Invoke-Utf8JsonGet([string]$Uri) {
  $resp = Invoke-WebRequest -Uri $Uri -Method Get -TimeoutSec 30 -MaximumRedirection 0 -UseBasicParsing -ErrorAction Stop
  if ($resp.RawContentStream) {
    $resp.RawContentStream.Position = 0
    $reader = New-Object System.IO.StreamReader($resp.RawContentStream, [Text.Encoding]::UTF8)
    try {
      $rawJson = $reader.ReadToEnd()
    } finally {
      $reader.Dispose()
    }
  } else {
    $rawJson = [Text.Encoding]::UTF8.GetString([Text.Encoding]::GetEncoding(28591).GetBytes([string]$resp.Content))
  }
  return ($rawJson | ConvertFrom-Json)
}

# 4단계: 5대 기원 배너(301 캐릭터, 302 무기, 200 상시, 500 묶음, 100 초보자) 순회 수집
$allItems = New-Object System.Collections.ArrayList
$uid = ''
$poolCounts = @{}

foreach ($gachaType in @('301', '302', '200', '500', '100')) {
  $page = 1
  $endId = ''
  $poolCount = 0
  $poolOldestTime = ''
  $isSecondaryPool = $gachaType -in @('100', '500')
  Write-Host ("  → {0} (최대 1년 전체) 불러오는 중..." -f $poolNames[$gachaType]) -ForegroundColor Cyan

  try {
    while ($page -le 5000) {
      $requestParams = @{}
      foreach ($key in $queryKeys) {
        $value = $query.Get($key)
        if (-not [string]::IsNullOrWhiteSpace($value)) { $requestParams[$key] = $value }
      }
      if (-not $requestParams.ContainsKey('auth_appid')) { $requestParams['auth_appid'] = 'webview_gacha' }
      $requestParams['gacha_type'] = $gachaType
      $requestParams['page'] = [string]$page
      $requestParams['size'] = '20'
      $requestParams['lang'] = $lang
      if ($endId) { $requestParams['end_id'] = $endId } else { $null = $requestParams.Remove('end_id') }

      $requestQuery = ($requestParams.Keys | Sort-Object | ForEach-Object {
        [Uri]::EscapeDataString([string]$_) + '=' + [Uri]::EscapeDataString([string]$requestParams[$_])
      }) -join '&'
      $apiUrl = $apiBase + 'gacha_info/api/getGachaLog?' + $requestQuery

      $result = $null
      $lastError = $null
      # 요청 과부하(retcode -110) 또는 일시적 네트워크 오류 시 지수형 대기로 최대 8회 재시도 (대용량 1년치 수집 안정화)
      for ($attempt = 1; $attempt -le 8; $attempt++) {
        try {
          $result = Invoke-Utf8JsonGet $apiUrl
          $lastError = $null
        } catch {
          $lastError = $_
          if ($attempt -lt 8) {
            Start-Sleep -Milliseconds (1200 * $attempt)
            continue
          }
          throw
        }
        if ([string]$result.retcode -eq '-110' -and $attempt -lt 8) {
          Start-Sleep -Milliseconds (1200 * $attempt)
          continue
        }
        break
      }

      if ([string]$result.retcode -ne '0') {
        if ([string]$result.message -match '(?i)authkey' -or [string]$result.retcode -in @('-100', '-101')) {
          throw '인증 링크가 만료되었습니다. 원신에서 기원 기록 화면을 다시 연 뒤 재실행하세요.'
        }
        throw ("원신 API 오류 ({0}: {1})" -f $result.retcode, $result.message)
      }

      $pageItems = @($result.data.list)
      if ($pageItems.Count -eq 0) { break }
      if (-not $uid) { $uid = [string]$pageItems[0].uid }

      foreach ($item in $pageItems) {
        $count = [string]$item.count
        if (-not $count) { $count = '1' }
        $itemTime = [string]$item.time
        if ($itemTime) { $poolOldestTime = $itemTime }
        $null = $allItems.Add([pscustomobject][ordered]@{
          uigf_gacha_type = $gachaType
          gacha_type = [string]$item.gacha_type
          item_id = [string]$item.item_id
          count = $count
          time = $itemTime
          name = [string]$item.name
          item_type = [string]$item.item_type
          rank_type = [string]$item.rank_type
          id = [string]$item.id
        })
        $poolCount += 1
      }

      if (($page % 25) -eq 0 -and $poolOldestTime) {
        Write-Host ("    … {0} {1}p 수집 중 (~{2}까지, 누적 {3}개)" -f $poolNames[$gachaType], $page, $poolOldestTime.Substring(0, [Math]::Min(10, $poolOldestTime.Length)), $poolCount) -ForegroundColor DarkCyan
      }

      $nextEndId = [string]$pageItems[$pageItems.Count - 1].id
      if ($pageItems.Count -lt 20 -or -not $nextEndId -or $nextEndId -eq $endId) { break }
      $endId = $nextEndId
      $page += 1
      Start-Sleep -Milliseconds 380
    }
    $poolCounts[$gachaType] = $poolCount
    $oldestNote = if ($poolOldestTime) { " · 가장 오래된 기록 $($poolOldestTime.Substring(0, [Math]::Min(10, $poolOldestTime.Length)))" } else { '' }
    Write-Host ("    ✓ {0}: {1}개{2}" -f $poolNames[$gachaType], $poolCount, $oldestNote) -ForegroundColor DarkGray
  } catch {
    if ($_.Exception.Message -match '만료' -or -not $isSecondaryPool) {
      throw
    }
    $poolCounts[$gachaType] = $poolCount
    Write-Host ("    ! {0} 건너뜀 ({1})" -f $poolNames[$gachaType], $_.Exception.Message) -ForegroundColor Yellow
  }
  Start-Sleep -Milliseconds 350
}

if ($allItems.Count -eq 0) {
  throw '가져올 기원 기록이 없습니다. 최근 1년 내 기원 기록이 있는지 확인하세요.'
}

# 5단계: 수집한 기록을 UIGF v4.1 표준 JSON 포맷으로 직렬화해 바탕화면에 저장
$uigf = [ordered]@{
  info = [ordered]@{
    export_timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    export_app = 'Teyvat Station'
    export_app_version = '2.0.0'
    version = 'v4.1'
  }
  hk4e = @(
    [ordered]@{
      uid = $uid
      timezone = 8
      lang = $lang
      list = @($allItems.ToArray())
    }
  )
}

$compactJson = $uigf | ConvertTo-Json -Depth 10 -Compress
$outputName = 'genshin-wish-history-{0}.json' -f (Get-Date -Format 'yyyyMMdd-HHmmss')
$outputPath = Join-Path ([Environment]::GetFolderPath('Desktop')) $outputName
[IO.File]::WriteAllText($outputPath, $compactJson, (New-Object System.Text.UTF8Encoding($false)))

# 6단계: 웹에서 바로 붙여넣을 수 있도록 클립보드 복사 (Set-Clipboard 실패 시 clip.exe 폴백)
$copied = $false
for ($attempt = 1; $attempt -le 3; $attempt++) {
  try {
    Set-Clipboard -Value $compactJson -ErrorAction Stop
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
      $compactJson | & $clipExe
      $OutputEncoding = $prevEnc
      if ($LASTEXITCODE -eq 0) { $copied = $true }
    }
  } catch {
    $copied = $false
  }
}

Write-Host ""
if ($copied) {
  Write-Host ("✦ 총 {0}개의 기원 기록을 클립보드에 복사했습니다!" -f $allItems.Count) -ForegroundColor Green
  Write-Host ("  웹사이트 3단계 입력란에 Ctrl+V 로 붙여넣고 [기원 기록 가져오기]를 누르세요.") -ForegroundColor Yellow
  Write-Host ("  (바탕화면 백업 파일: {0})" -f $outputPath) -ForegroundColor DarkGray
} else {
  Write-Host ("✦ 총 {0}개의 기원 기록을 바탕화면에 저장했습니다: {1}" -f $allItems.Count, $outputPath) -ForegroundColor Yellow
  Write-Host "  클립보드 복사가 차단되어 'UIGF 파일 · 클라우드' 탭에서 위 파일을 선택해 주세요." -ForegroundColor Yellow
}
