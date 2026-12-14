/**
 * @fileoverview 기원 기록 가져오기 모달 및 공식 API 연동 모듈.
 * PowerShell 캐시/URL 추출 명령 생성, HoYoverse `getGachaLog` 페이지네이션 조회,
 * 로컬 브리지(`/api/wish-url`, `/api/wish-proxy`) 및 개인 CORS 프록시 라우팅을 담당합니다.
 */

import {
  WISH_API_HOSTS,
  WISH_API_QUERY_KEYS,
  WISH_GACHA_TYPES,
  WISH_WEBVIEW_HOSTS
} from "./constants.js";
import { dom } from "./dom.js";
import { hooks, saveCloudSettings, state } from "./state.js";
import {
  copyTextFromTextarea,
  detectPreferredImportTab,
  formatNumber,
  getPoolMeta,
  isExternalHttpsWeb,
  isInAppMobileBrowser,
  validateCorsProxyUrl
} from "./utils.js";
import { extractWishGroups, parseWishTextInput } from "./wish-engine.js";

/**
 * 사용자 지정 설치 경로 또는 원신 `output_log.txt`에서 `GenshinImpact_Data`/`YuanShen_Data` 경로를 찾는 PowerShell 스니펫을 생성합니다.
 * @returns {string}
 */
function buildGameDataPathPowerShell() {
  return String.raw`$gameDataPath = ''
if (-not [string]::IsNullOrWhiteSpace($providedInstallPath)) {
  $providedInstallPath = [Environment]::ExpandEnvironmentVariables($providedInstallPath.Trim().Trim('"'))
  if (-not (Test-Path -LiteralPath $providedInstallPath -PathType Container)) { throw '입력한 원신 설치 위치를 찾지 못했습니다. 폴더 경로를 확인하세요.' }
  $resolvedInstallPath = (Resolve-Path -LiteralPath $providedInstallPath).Path
  if ((Split-Path -Leaf $resolvedInstallPath) -eq 'StarRail_Data') { throw '스타레일 경로입니다. 원신의 GenshinImpact_Data 또는 YuanShen_Data 경로를 입력하세요.' }
  if ((Split-Path -Leaf $resolvedInstallPath) -in @('GenshinImpact_Data', 'YuanShen_Data')) {
    $gameDataPath = $resolvedInstallPath
  } else {
    $gameDataDirectory = Get-ChildItem -LiteralPath $resolvedInstallPath -Directory -Recurse -Force -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -in @('GenshinImpact_Data', 'YuanShen_Data') } |
      Select-Object -First 1
    if ($gameDataDirectory) { $gameDataPath = $gameDataDirectory.FullName }
  }
  if (-not $gameDataPath) { throw '입력한 폴더 안에서 GenshinImpact_Data 또는 YuanShen_Data 폴더를 찾지 못했습니다.' }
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
  if (-not $logFile) { throw '게임 로그를 찾지 못했습니다. 원신에서 기원 기록 화면을 연 뒤 다시 시도하세요.' }
  $logText = Get-Content -LiteralPath $logFile.FullName -Raw -Encoding UTF8
  $gamePaths = [regex]::Matches($logText, '(?i)[A-Z]:[\\/][^\r\n"]*?[\\/](?:GenshinImpact_Data|YuanShen_Data)(?=[\\/])')
  if ($gamePaths.Count -eq 0) { throw '로그에서 게임 설치 위치를 찾지 못했습니다. 기원 기록 화면을 연 뒤 다시 시도하세요.' }
  $gameDataPath = $gamePaths[$gamePaths.Count - 1].Value -replace '/', '\'
}`;
}

/**
 * 인게임 웹뷰 캐시(`webCaches/.../data_2`)를 파일 잠금 공유 모드(`ReadWrite | Delete`)로 읽는 PowerShell 스니펫을 생성합니다.
 * @returns {string}
 */
function buildWishCacheReadPowerShell() {
  return String.raw`$cacheRoot = Join-Path $gameDataPath 'webCaches'
$cacheFiles = @(Get-ChildItem -LiteralPath $cacheRoot -Filter 'data_2' -File -Recurse -Force -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending)
if ($cacheFiles.Count -eq 0) { throw '게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.' }
$cacheBytes = $null
$cacheShare = [IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete
foreach ($cacheFile in $cacheFiles) {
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
  if ($cacheBytes -and $cacheBytes.Length -gt 0) { break }
}
if (-not $cacheBytes -or $cacheBytes.Length -eq 0) { throw '게임 캐시를 읽을 수 없습니다. 게임을 종료한 뒤 다시 시도하세요.' }
$cacheText = [Text.Encoding]::GetEncoding(28591).GetString($cacheBytes)`;
}

/** PowerShell 단일 따옴표 인자 이스케이프 */
function quotePowerShellArgument(value) {
  return `'${String(value || "").replace(/'/g, "''")}'`;
}

/** PowerShell 큰따옴표 문자열 내부 특수문자(백틱, $, ") 이스케이프 */
function escapePowerShellDoubleQuotedString(value) {
  return String(value).replace(/`/g, "``").replace(/\$/g, "`$").replace(/"/g, '`"');
}

/**
 * 원신 게임 캐시에서 authkey를 추출하고 공식 API를 순회해 바탕화면에 UIGF v4.1 JSON을 저장하는 독립 PowerShell 스크립트를 생성합니다.
 * @param {string} installPath
 * @returns {string}
 */
function buildWishPowerShellCommand(installPath) {
  const script = String.raw`param([string]$providedInstallPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
${buildGameDataPathPowerShell()}
$cacheRoot = Join-Path $gameDataPath 'webCaches'
$cacheFiles = @(Get-ChildItem -LiteralPath $cacheRoot -Filter 'data_2' -File -Recurse -Force -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending)
if ($cacheFiles.Count -eq 0) { throw '게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.' }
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
    try { $parsedUrl = [Uri]$candidateUrl } catch { continue }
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
if (-not $readAnyCache) { throw '게임 캐시를 읽을 수 없습니다. 게임을 종료한 뒤 다시 시도하세요.' }
$links = if ($apiLinks.Count -gt 0) { $apiLinks } else { $webviewLinks }
if ($links.Count -eq 0) { throw '기원 링크를 찾지 못했습니다. 게임에서 기원 기록 화면을 다시 연 뒤 재시도하세요.' }
$wishUri = [Uri]$links[$links.Count - 1]
$query = [System.Web.HttpUtility]::ParseQueryString($wishUri.Query)
$gameBiz = [string]$query.Get('game_biz')
if (-not $query.Get('authkey') -or -not $gameBiz) {
  throw '기원 인증 정보를 확인할 수 없습니다. 게임에서 기원 기록을 다시 여세요.'
}
$apiBase = if ($gameBiz -eq 'hk4e_cn' -or $wishUri.Host.ToLowerInvariant().EndsWith('.mihoyo.com')) {
  'https://public-operation-hk4e.mihoyo.com/'
} else {
  'https://public-operation-hk4e-sg.hoyoverse.com/'
}
$queryKeys = @('authkey', 'authkey_ver', 'sign_type', 'auth_appid', 'game_biz', 'region', 'game_uid', 'device_type', 'plat_type', 'platform', 'lang', 'timezone', 'timestamp')
$lang = $query.Get('lang')
if (-not $lang) { $lang = 'ko-kr' }
$allItems = New-Object System.Collections.ArrayList
$uid = ''
foreach ($gachaType in @('301', '302', '200', '500', '100')) {
  $page = 1
  $endId = ''
  $isSecondaryPool = $gachaType -in @('100', '500')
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
      for ($attempt = 1; $attempt -le 8; $attempt++) {
        try {
          $resp = Invoke-WebRequest -Uri $apiUrl -Method Get -TimeoutSec 30 -MaximumRedirection 0 -UseBasicParsing -ErrorAction Stop
          if ($resp.RawContentStream) {
            $resp.RawContentStream.Position = 0
            $sr = New-Object System.IO.StreamReader($resp.RawContentStream, [Text.Encoding]::UTF8)
            try { $rawJson = $sr.ReadToEnd() } finally { $sr.Dispose() }
          } else {
            $rawJson = [Text.Encoding]::UTF8.GetString([Text.Encoding]::GetEncoding(28591).GetBytes([string]$resp.Content))
          }
          $result = $rawJson | ConvertFrom-Json
        } catch {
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
          throw '인증 링크가 만료되었습니다. 게임에서 기원 기록을 다시 여세요.'
        }
        throw ("원신 API 오류 ({0}: {1})" -f $result.retcode, $result.message)
      }
      $pageItems = @($result.data.list)
      if ($pageItems.Count -eq 0) { break }
      if (-not $uid) { $uid = [string]$pageItems[0].uid }
      foreach ($item in $pageItems) {
        $count = [string]$item.count
        if (-not $count) { $count = '1' }
        $null = $allItems.Add([pscustomobject][ordered]@{
          uigf_gacha_type = $gachaType
          gacha_type = [string]$item.gacha_type
          item_id = [string]$item.item_id
          count = $count
          time = [string]$item.time
          name = [string]$item.name
          item_type = [string]$item.item_type
          rank_type = [string]$item.rank_type
          id = [string]$item.id
        })
      }
      $nextEndId = [string]$pageItems[$pageItems.Count - 1].id
      if ($pageItems.Count -lt 20 -or -not $nextEndId -or $nextEndId -eq $endId) { break }
      $endId = $nextEndId
      $page += 1
      Start-Sleep -Milliseconds 380
    }
  } catch {
    if ($_.Exception.Message -match '만료' -or -not $isSecondaryPool) { throw }
  }
  Start-Sleep -Milliseconds 350
}
if ($allItems.Count -eq 0) { throw '기원 기록을 찾지 못했습니다.' }
$uigf = [ordered]@{
  info = [ordered]@{
    export_timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    export_app = 'Teyvat Station'
    export_app_version = '2.0.0'
    version = 'v4.1'
  }
  hk4e = @([ordered]@{ uid = $uid; timezone = 8; lang = $lang; list = @($allItems.ToArray()) })
}
$compactJson = $uigf | ConvertTo-Json -Depth 10 -Compress
$outputName = 'genshin-wish-history-{0}.json' -f (Get-Date -Format 'yyyyMMdd-HHmmss')
$outputPath = Join-Path ([Environment]::GetFolderPath('Desktop')) $outputName
[IO.File]::WriteAllText($outputPath, $compactJson, (New-Object System.Text.UTF8Encoding($false)))
Write-Host ("기원 기록 {0}개를 {1}에 저장했습니다." -f $allItems.Count, $outputPath) -ForegroundColor Green`;
  return `& {\n${script}\n} ${quotePowerShellArgument(installPath)}`;
}

/**
 * 호스팅 환경(외부 HTTPS 웹 vs 로컬/파일)에 따라 적절한 `.ps1` 도우미 스크립트를 실행하는 1줄 PowerShell 명령을 생성합니다.
 * @param {string} installPath
 * @returns {string}
 */
function buildWishUrlPowerShellCommand(installPath) {
  const scriptFile = isExternalHttpsWeb() ? "get-genshin-wishes.ps1" : "get-genshin-wish-url.ps1";
  const helperUrl = new URL(scriptFile, window.location.href);
  let scriptExpression;
  if (helperUrl.protocol === "file:") {
    const helperPath = decodeURIComponent(helperUrl.pathname)
      .replace(/^\/([A-Za-z]:)/, "$1")
      .replace(/\//g, "\\");
    scriptExpression = `(Get-Content -Raw -Encoding UTF8 ${escapePowerShellDoubleQuotedString(quotePowerShellArgument(helperPath))})`;
  } else {
    scriptExpression = `(&{$w=New-Object Net.WebClient;$w.Encoding=[Text.Encoding]::UTF8;$w.DownloadString(${escapePowerShellDoubleQuotedString(quotePowerShellArgument(helperUrl.href))})})`;
  }
  const installPathArgument = escapePowerShellDoubleQuotedString(quotePowerShellArgument(installPath));
  const invocation = installPath
    ? `&{$(${scriptExpression})} ${installPathArgument}`
    : `&{$(${scriptExpression})}`;
  return `[Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12; Invoke-Expression "${invocation}"`;
}

/** 설치 경로 입력값을 기준으로 두 PowerShell 명령어 textarea를 최신화합니다. */
export function refreshWishPowerShellCommands() {
  const installPath = dom.wishInstallPath.value.trim();
  dom.wishPowerShellCommand.value = buildWishPowerShellCommand(installPath);
  dom.wishUrlPowerShellCommand.value = buildWishUrlPowerShellCommand(installPath);
}

/**
 * 텍스트 덩어리에서 `authkey=`가 포함된 HTTP(S) 기원 URL을 추출하고, 쿼리 문자열 내 `+` 문자를 `%2B`로 보정합니다.
 * @param {string} rawText
 * @returns {string}
 */
function extractWishUrlFromText(rawText) {
  const cleaned = String(rawText || "").replace(/\\u0026/gi, "&");
  const candidates = cleaned.match(/https?:\/\/[^\s"'<>()[\]{}]+/gi) || [];
  const preferred = candidates.find((u) => /authkey=/i.test(u)) || candidates[0] || cleaned.trim();
  const qIndex = preferred.indexOf("?");
  if (qIndex === -1) return preferred;
  const hashIndex = preferred.indexOf("#", qIndex);
  const head = preferred.slice(0, qIndex + 1);
  const queryPart = hashIndex === -1 ? preferred.slice(qIndex + 1) : preferred.slice(qIndex + 1, hashIndex);
  const tail = hashIndex === -1 ? "" : preferred.slice(hashIndex);
  return head + queryPart.replace(/\+/g, "%2B") + tail;
}

/**
 * 입력 URL 호스트가 공식 API 또는 웹뷰 허용 목록에 속하는지 검증하고, 중국(mihoyo)/글로벌(hoyoverse) API 엔드포인트를 결정합니다.
 * @param {URL} sourceUrl
 * @returns {string}
 */
function resolveWishApiBase(sourceUrl) {
  const host = sourceUrl.hostname.toLowerCase();
  if (WISH_API_HOSTS[host]) {
    if (!/^\/(?:event\/)?gacha_info\/api\/getGachaLog\/?$/.test(sourceUrl.pathname)) {
      throw new Error("공식 기원 API 경로(/gacha_info/api/getGachaLog)가 아닙니다.");
    }
    return WISH_API_HOSTS[host];
  }
  if (WISH_WEBVIEW_HOSTS.has(host)) {
    const gameBiz = (sourceUrl.searchParams.get("game_biz") || "").toLowerCase();
    return gameBiz === "hk4e_cn" || host.endsWith(".mihoyo.com")
      ? "https://public-operation-hk4e.mihoyo.com/"
      : "https://public-operation-hk4e-sg.hoyoverse.com/";
  }
  throw new Error("HTTPS HoYoverse 공식 기원 API 또는 웹뷰 URL만 사용할 수 있습니다.");
}

/**
 * 공식 `getGachaLog` 요청 URL을 조립하고, 개인 CORS 프록시 또는 로컬 앱 중계(`/api/wish-proxy`)가 활성화된 경우 프록시 URL로 감쌉니다.
 */
function buildWishApiRequest(rawInput, gachaType, page, endId) {
  const normalizedInput = extractWishUrlFromText(rawInput);
  let sourceUrl;
  try {
    sourceUrl = new URL(normalizedInput);
  } catch {
    throw new Error("기원 기록 URL 형식을 확인해 주세요.");
  }

  if (sourceUrl.protocol !== "https:" || sourceUrl.username || sourceUrl.password || sourceUrl.port) {
    throw new Error("HTTPS HoYoverse 공식 기원 URL만 사용할 수 있습니다.");
  }

  const apiBase = resolveWishApiBase(sourceUrl);
  const sourceParams = sourceUrl.searchParams;
  if (!sourceParams.get("authkey") || !/^hk4e_[a-z0-9_]+$/i.test(sourceParams.get("game_biz") || "")) {
    throw new Error("URL에 기원 인증 정보(authkey, game_biz)가 없습니다. 게임에서 기원 기록 화면을 다시 여세요.");
  }

  const requestUrl = new URL("gacha_info/api/getGachaLog", apiBase);
  const requestParams = requestUrl.searchParams;
  WISH_API_QUERY_KEYS.forEach((key) => {
    const value = sourceParams.get(key);
    if (value) requestParams.set(key, value);
  });
  if (!requestParams.has("auth_appid")) requestParams.set("auth_appid", "webview_gacha");
  requestParams.set("gacha_type", gachaType);
  requestParams.set("page", String(page));
  requestParams.set("size", "20");
  if (!requestParams.has("lang")) requestParams.set("lang", "ko-kr");
  if (endId) requestParams.set("end_id", endId);

  const proxyUrl = validateCorsProxyUrl(dom.wishProxyUrlInput?.value || state.cloudSettings.wishProxyUrl || "");
  if (proxyUrl) {
    const proxied = new URL(proxyUrl);
    proxied.searchParams.set("url", requestUrl.href);
    return proxied;
  }
  if (state.detectedServerMode === "local-ps" || state.detectedServerMode === "desktop-app") {
    const localProxied = new URL("/api/wish-proxy", window.location.origin);
    localProxied.searchParams.set("url", requestUrl.href);
    return localProxied;
  }
  return requestUrl;
}

/** `AbortSignal` 취소를 지원하는 비동기 대기 함수 */
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      }, { once: true });
    }
  });
}

/**
 * 기원 인증 URL을 사용해 5개 기원 풀(`WISH_GACHA_TYPES`)의 전체 페이지를 순회 조회합니다.
 * 속도 제한(HTTP 429 / API retcode -110) 시 지수형 백오프 재시도를 수행하며, `100`/`500` 보조 풀의 비치명적 오류는 건너뜁니다.
 */
async function fetchWishHistoryFromUrl(rawUrl, { onProgress, signal } = {}) {
  const records = [];
  const poolCounts = {};
  let detectedUid = "";
  const hasCustomProxy = Boolean((dom.wishProxyUrlInput?.value || state.cloudSettings.wishProxyUrl || "").trim());
  const usesLocalProxy = state.detectedServerMode === "local-ps" || state.detectedServerMode === "desktop-app";

  for (let poolIndex = 0; poolIndex < WISH_GACHA_TYPES.length; poolIndex += 1) {
    const gachaType = WISH_GACHA_TYPES[poolIndex];
    const isSecondaryPool = gachaType === "100" || gachaType === "500";
    let page = 1;
    let endId = "";
    let poolCount = 0;
    let oldestTime = "";

    try {
      while (page <= 5000) {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        onProgress?.({
          poolKey: gachaType,
          poolIndex,
          totalPools: WISH_GACHA_TYPES.length,
          page,
          fetchedCount: records.length,
          oldestDate: oldestTime ? oldestTime.slice(0, 10) : ""
        });

        const requestUrl = buildWishApiRequest(rawUrl, gachaType, page, endId);
        let result = null;
        let attempts = 0;

        while (attempts < 8) {
          attempts += 1;
          let response;
          try {
            response = await fetch(requestUrl, {
              method: "GET",
              credentials: "omit",
              cache: "no-store",
              redirect: "error",
              signal
            });
          } catch (err) {
            if (err?.name === "AbortError") throw err;
            const isLocalhost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
            // 브라우저 직접 호출이 CORS로 차단되는 환경에서는 재시도 없이 즉시 안내 메시지 반환
            if (!isLocalhost && !hasCustomProxy && !usesLocalProxy) {
              throw new Error(
                window.location.protocol === "file:"
                  ? "file:// 환경에서 브라우저 CORS 제한으로 차단되었습니다. 실행하기.bat으로 열거나 'UIGF 파일 · 클라우드' 탭을 사용해 주세요."
                  : "외부 웹에서는 HoYoverse가 직접 URL 호출(CORS)을 차단합니다. Windows PC 탭의 1줄 PowerShell 명령어로 기록 데이터를 바로 복사해 붙여넣거나, 개인 CORS 프록시 / UIGF 파일을 이용해 주세요."
              );
            }
            if (attempts < (hasCustomProxy ? 2 : 8)) {
              await sleep(1200 * attempts, signal);
              continue;
            }
            throw new Error("HoYoverse 공식 API(또는 프록시)에 연결하지 못했습니다. URL/프록시 주소와 네트워크 상태를 확인해 주세요.");
          }

          if (!response.ok) {
            if ((response.status === 429 || response.status >= 500) && attempts < 8) {
              await sleep(1200 * attempts, signal);
              continue;
            }
            throw new Error(`공식 기원 API 요청에 실패했습니다 (HTTP ${response.status}).`);
          }

          try {
            result = await response.json();
          } catch {
            throw new Error("공식 기원 API 응답을 읽을 수 없습니다.");
          }

          if (String(result?.retcode) === "-110" && attempts < 8) {
            await sleep(1200 * attempts, signal);
            continue;
          }
          break;
        }

        if (String(result?.retcode) !== "0") {
          if (/authkey/i.test(String(result?.message || "")) || String(result?.retcode) === "-101" || String(result?.retcode) === "-100") {
            throw new Error("인증 URL이 만료되었거나 유효하지 않습니다. 게임에서 기원 기록을 다시 연 뒤 URL을 새로 추출하세요.");
          }
          throw new Error(`공식 기원 API 오류 (코드 ${String(result?.retcode ?? "알 수 없음")}: ${result?.message || ""})`);
        }

        const pageItems = result?.data?.list;
        if (!Array.isArray(pageItems)) {
          throw new Error("공식 기원 API 응답에 기록 목록이 없습니다.");
        }
        if (pageItems.length === 0) break;

        pageItems.forEach((item) => {
          if (!detectedUid && item?.uid) detectedUid = String(item.uid);
          if (item?.time) oldestTime = String(item.time);
          records.push({ ...item, uigf_gacha_type: gachaType });
          poolCount += 1;
        });

        const nextEndId = String(pageItems[pageItems.length - 1]?.id || "");
        if (pageItems.length < 20) break;
        if (!nextEndId || nextEndId === endId) break;
        endId = nextEndId;
        page += 1;
        await sleep(380, signal);
      }
    } catch (error) {
      // 인증 만료·CORS 차단·주력 풀(301/302/200) 오류는 상위로 전파하고, 초보자/묶음 풀의 단순 오류만 무시
      if (error?.name === "AbortError" || !isSecondaryPool || /만료|유효하지|CORS|file:\/\//i.test(error?.message || "")) {
        throw error;
      }
    }

    poolCounts[gachaType] = poolCount;
    await sleep(350, signal);
  }

  if (records.length === 0) {
    throw new Error("공식 API 서버에서 가져올 기원 기록이 없습니다. HoYoverse 서버는 최근 1년(구 6개월) 이내 기록만 보관하므로, 더 오래된 첫 뽑기 기록은 'UIGF 파일 · 클라우드' 탭에서 .xlsx/.json/.csv 백업을 병합해 주세요.");
  }

  return { uid: detectedUid || "default", list: records, poolCounts };
}

/** 가져온 풀별 건수를 요약 문자열(` (캐릭터 이벤트 120 · 상시 기원 40)`)로 포맷합니다. */
function formatPoolSummaryText(poolCounts) {
  if (!poolCounts) return "";
  const parts = WISH_GACHA_TYPES
    .filter((k) => Number(poolCounts[k]) > 0)
    .map((k) => `${getPoolMeta(k).shortLabel || getPoolMeta(k).label} ${formatNumber(poolCounts[k])}`);
  return parts.length ? ` (${parts.join(" · ")})` : "";
}

/**
 * 입력창의 텍스트(JSON/CSV 데이터 또는 기원 인증 URL)를 판별해 즉시 파싱하거나 공식 API로 기원 기록을 가져옵니다.
 * 진행률 바 갱신 및 `AbortController` 취소 제어를 함께 처리합니다.
 */
export async function startUrlImport(rawUrl, feedbackEl, clearInputEl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    feedbackEl.textContent = "먼저 PowerShell에서 복사한 기원 데이터나 URL을 붙여넣어 주세요.";
    feedbackEl.className = "wish-feedback compact-feedback error";
    return;
  }

  // URL이 아닌 JSON/CSV 텍스트가 붙여넣어진 경우(외부 웹 PowerShell 전체 데이터 복사 모드) 바로 파싱 경로로 처리
  const looksLikeUrl = /https?:\/\/[^\s"'<>]+/i.test(trimmed);
  if (trimmed.startsWith("{") || trimmed.startsWith("[") || (!looksLikeUrl && (trimmed.includes(",") || trimmed.includes("\t")))) {
    try {
      const groups = parseWishTextInput(trimmed);
      hooks.saveAndDisplayWishGroups?.(groups, {
        merge: dom.wishMergeToggle.checked,
        sourceLabel: "직접 붙여넣기 가져오기"
      });
      feedbackEl.textContent = "기원 기록을 성공적으로 불러왔습니다!";
      feedbackEl.className = "wish-feedback compact-feedback success";
      if (clearInputEl) clearInputEl.value = "";
      closeImportDialog();
      return;
    } catch (error) {
      feedbackEl.textContent = error instanceof SyntaxError
        ? "데이터 형식을 확인해 주세요. 올바른 JSON 또는 CSV/TSV가 아닙니다."
        : error.message;
      feedbackEl.className = "wish-feedback compact-feedback error";
      return;
    }
  }

  state.activeImportAbortController = new AbortController();
  dom.importWishUrlButton.disabled = true;
  if (dom.autoExtractImportBtn) dom.autoExtractImportBtn.disabled = true;
  dom.cancelWishUrlButton.hidden = false;
  dom.wishImportProgress.hidden = false;
  dom.wishProgressBar.style.width = "8%";
  dom.wishProgressLabel.textContent = "공식 HoYoverse API 연결 중...";
  dom.wishProgressCount.textContent = "0개";
  feedbackEl.textContent = "기원 기록을 불러오는 중입니다. 잠시만 기다려 주세요...";
  feedbackEl.className = "wish-feedback compact-feedback";

  try {
    const group = await fetchWishHistoryFromUrl(trimmed, {
      signal: state.activeImportAbortController.signal,
      onProgress: ({ poolKey, poolIndex, totalPools, page, fetchedCount, oldestDate }) => {
        const pct = Math.min(96, Math.round(((poolIndex + 0.15) / totalPools) * 100));
        dom.wishProgressBar.style.width = `${pct}%`;
        const dateNote = oldestDate ? ` · ~${oldestDate}` : "";
        dom.wishProgressLabel.textContent = `${getPoolMeta(poolKey).label} (${page}p${dateNote})`;
        dom.wishProgressCount.textContent = `${formatNumber(fetchedCount)}개`;
      }
    });

    dom.wishProgressBar.style.width = "100%";
    dom.wishProgressLabel.textContent = "기록 분석 완료!";
    dom.wishProgressCount.textContent = `${formatNumber(group.list.length)}개`;

    const summarySuffix = formatPoolSummaryText(group.poolCounts);
    hooks.saveAndDisplayWishGroups?.([group], {
      merge: dom.wishMergeToggle.checked,
      sourceLabel: `공식 API URL 가져오기${summarySuffix}`
    });

    feedbackEl.textContent = `${formatNumber(group.list.length)}개 기록을 가져왔습니다!${summarySuffix} 인증 URL은 입력란에서 지웠습니다.`;
    feedbackEl.className = "wish-feedback compact-feedback success";
    if (clearInputEl) clearInputEl.value = "";
    closeImportDialog();
  } catch (error) {
    if (error?.name === "AbortError") {
      feedbackEl.textContent = "가져오기를 중단했습니다.";
      feedbackEl.className = "wish-feedback compact-feedback";
    } else {
      feedbackEl.textContent = error instanceof Error ? error.message : "기원 기록을 가져오지 못했습니다.";
      feedbackEl.className = "wish-feedback compact-feedback error";
    }
  } finally {
    state.activeImportAbortController = null;
    dom.importWishUrlButton.disabled = false;
    if (dom.autoExtractImportBtn) dom.autoExtractImportBtn.disabled = false;
    dom.cancelWishUrlButton.hidden = true;
    setTimeout(() => {
      if (!state.activeImportAbortController) dom.wishImportProgress.hidden = true;
    }, 900);
  }
}

/**
 * 로컬 PowerShell/데스크톱 브리지(`/api/health`)가 실행 중인지 확인해 원클릭 자동 추출 UI를 활성화합니다.
 */
export async function checkLocalServerSupport() {
  if (window.location.protocol === "file:") return;
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.ok && (data.mode === "local-ps" || data.mode === "desktop-app")) {
      state.detectedServerMode = data.mode;
      dom.localServerBox.hidden = false;
    }
  } catch {
    // Static host without local PowerShell bridge
  }
}

/** 로컬 브리지(`/api/wish-url`)에서 기원 URL을 자동 추출한 뒤 즉시 가져오기를 시작합니다. */
export async function autoExtractAndImport() {
  switchImportTab("pc");
  if (dom.autoExtractImportBtn) dom.autoExtractImportBtn.disabled = true;
  if (dom.importWishUrlButton) dom.importWishUrlButton.disabled = true;
  dom.wishUrlFeedback.textContent = "원신 게임 로그와 캐시에서 기원 URL을 자동으로 찾는 중...";
  dom.wishUrlFeedback.className = "wish-feedback compact-feedback";
  try {
    const installPath = dom.wishInstallPath.value.trim();
    const qs = installPath ? `?installPath=${encodeURIComponent(installPath)}` : "";
    const res = await fetch(`/api/wish-url${qs}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data.url) {
      throw new Error(data?.error || "기원 URL을 찾지 못했습니다.");
    }
    dom.wishUrl.value = data.url;
    await startUrlImport(data.url, dom.wishUrlFeedback, dom.wishUrl);
  } catch (error) {
    dom.wishUrlFeedback.textContent = error instanceof Error ? error.message : "자동 URL 추출에 실패했습니다.";
    dom.wishUrlFeedback.className = "wish-feedback compact-feedback error";
    if (dom.autoExtractImportBtn) dom.autoExtractImportBtn.disabled = false;
    if (dom.importWishUrlButton) dom.importWishUrlButton.disabled = false;
  }
}

/** 기원 가져오기 모달 내부 플랫폼 탭(`pc` | `mac` | `ios` | `android` | `file`)을 전환합니다. */
export function switchImportTab(tabName) {
  document.querySelectorAll(".import-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.importTab === tabName));
  });
  document.querySelectorAll(".import-panel").forEach((panel) => {
    panel.hidden = panel.dataset.importPanel !== tabName;
  });
  if (dom.wishUrlSharedBox) {
    dom.wishUrlSharedBox.hidden = tabName === "file";
  }
}

/**
 * 기원 가져오기 모달을 열고 실행 환경(`file://`, 외부 HTTPS, 인앱 브라우저, OS)에 맞게 안내 배너와 기본 탭을 구성합니다.
 */
export function openImportDialog({ updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.importDialog);
  hooks.switchView?.("wishes", { updateHash: false });
  if (dom.wishInstallPath && state.cloudSettings.installPath !== undefined) {
    dom.wishInstallPath.value = state.cloudSettings.installPath || "";
  }
  if (dom.wishMergeToggle) {
    dom.wishMergeToggle.checked = state.cloudSettings.mergeWishes !== false;
  }
  refreshWishPowerShellCommands();
  if (dom.wishProxyUrlInput) dom.wishProxyUrlInput.value = state.cloudSettings.wishProxyUrl || "";

  const isFile = window.location.protocol === "file:";
  const isExternal = isExternalHttpsWeb();
  const preferredTab = detectPreferredImportTab();
  dom.fileOriginNotice.hidden = !isFile;
  dom.httpsCorsNotice.hidden = !isExternal;
  if (dom.inappBrowserNotice) {
    dom.inappBrowserNotice.hidden = !isInAppMobileBrowser();
  }

  if (dom.pcStep2Desc) {
    dom.pcStep2Desc.innerHTML = isExternal
      ? "시작 메뉴에서 <strong>Windows PowerShell</strong>을 실행하고 아래 명령어를 붙여넣은 뒤 <kbd>Enter</kbd>를 누르세요. 웹에서 CORS 오류 없이 바로 쓸 수 있도록 <strong>전체 기원 기록 데이터</strong>를 불러와 클립보드에 복사합니다."
      : "시작 메뉴에서 <strong>Windows PowerShell</strong>을 실행하고 아래 명령어를 붙여넣은 뒤 <kbd>Enter</kbd>를 누르세요. 추출된 URL이 자동으로 클립보드에 복사됩니다.";
  }

  if (isExternal && (preferredTab === "ios" || preferredTab === "android") && !state.cloudSettings.wishProxyUrl && dom.corsProxyDetails) {
    dom.corsProxyDetails.open = true;
  }

  switchImportTab(preferredTab);

  if (!dom.importDialog.open) {
    dom.importDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#import") {
    history.replaceState(null, "", "#import");
  }
}

/** 진행 중인 가져오기를 중단하고 기원 가져오기 모달을 닫습니다. */
export function closeImportDialog() {
  if (state.activeImportAbortController) {
    state.activeImportAbortController.abort();
  }
  if (dom.importDialog.open) {
    dom.importDialog.close();
  }
  if (window.location.hash === "#import") {
    history.replaceState(null, "", "#wishes");
  }
}

/** 기원 가져오기 모달의 탭 전환, 클립보드 복사/붙여넣기, 프록시/설치경로 입력, 자동 추출 및 취소 이벤트를 바인딩합니다. */
export function bindWishImportEvents() {
  [dom.openImportBtn, dom.emptyImportBtn].forEach((btn) => {
    btn.addEventListener("click", () => openImportDialog());
  });
  dom.importDialogClose.addEventListener("click", closeImportDialog);
  dom.importDialog.addEventListener("click", (event) => {
    if (event.target === dom.importDialog) closeImportDialog();
  });
  dom.importDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeImportDialog();
  });
  document.querySelectorAll(".import-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchImportTab(tab.dataset.importTab));
  });

  dom.wishInstallPath.addEventListener("input", () => {
    state.cloudSettings.installPath = dom.wishInstallPath.value.trim();
    if (dom.settingsInstallPath) dom.settingsInstallPath.value = state.cloudSettings.installPath;
    saveCloudSettings();
    refreshWishPowerShellCommands();
  });
  dom.copyWishUrlPowerShellButton.addEventListener("click", () => {
    copyTextFromTextarea(
      dom.wishUrlPowerShellCommand,
      dom.copyWishUrlPowerShellButton,
      dom.wishUrlCopyFeedback,
      "PowerShell 명령어를 복사했습니다. PowerShell 창에 붙여넣고 Enter를 누르세요."
    );
  });
  dom.copyWishPowerShellButton.addEventListener("click", () => {
    copyTextFromTextarea(
      dom.wishPowerShellCommand,
      dom.copyWishPowerShellButton,
      dom.powerShellCopyFeedback,
      "파일 저장용 PowerShell 스크립트를 복사했습니다."
    );
  });

  dom.importWishUrlButton.addEventListener("click", () => startUrlImport(dom.wishUrl.value, dom.wishUrlFeedback, dom.wishUrl));
  dom.pasteWishUrlButton?.addEventListener("click", async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText || !clipText.trim()) {
        dom.wishUrlFeedback.textContent = "클립보드가 비어 있습니다. 먼저 기원 URL이나 JSON을 복사해 주세요.";
        dom.wishUrlFeedback.className = "wish-feedback compact-feedback error";
        return;
      }
      dom.wishUrl.value = clipText.trim();
      dom.wishUrlFeedback.textContent = "클립보드 내용을 붙여넣었습니다. '기원 기록 가져오기'를 눌러 주세요.";
      dom.wishUrlFeedback.className = "wish-feedback compact-feedback success";
    } catch {
      dom.wishUrl.focus();
      dom.wishUrlFeedback.textContent = "입력창을 길게 눌러 직접 '붙여넣기' 해 주세요.";
      dom.wishUrlFeedback.className = "wish-feedback compact-feedback";
    }
  });
  document.querySelectorAll("[data-mobile-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.mobileJump;
      if (target === "file") {
        switchImportTab("file");
      } else if (target === "cloud") {
        closeImportDialog();
        hooks.openCloudDialog?.();
      } else if (target === "proxy" && dom.corsProxyDetails) {
        dom.corsProxyDetails.open = true;
        dom.corsProxyDetails.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  });
  dom.wishProxyUrlInput.addEventListener("input", () => {
    state.cloudSettings.wishProxyUrl = dom.wishProxyUrlInput.value.trim();
    if (dom.settingsProxyUrl) dom.settingsProxyUrl.value = state.cloudSettings.wishProxyUrl;
    saveCloudSettings();
  });
  dom.wishMergeToggle?.addEventListener("change", () => {
    state.cloudSettings.mergeWishes = dom.wishMergeToggle.checked;
    if (dom.settingsMergeWishes) dom.settingsMergeWishes.checked = state.cloudSettings.mergeWishes;
    saveCloudSettings();
  });
  dom.copyCfWorkerBtn.addEventListener("click", () => {
    copyTextFromTextarea(
      dom.cfWorkerCode,
      dom.copyCfWorkerBtn,
      dom.cfWorkerFeedback,
      "Cloudflare Worker 프록시 코드를 복사했습니다."
    );
  });
  dom.copyMacCommandBtn.addEventListener("click", () => {
    copyTextFromTextarea(
      dom.macWishCommand,
      dom.copyMacCommandBtn,
      dom.macCopyFeedback,
      "macOS 터미널 명령어를 복사했습니다."
    );
  });
  dom.importGotoCloudBtn.addEventListener("click", () => hooks.openCloudDialog?.());
  dom.autoExtractImportBtn.addEventListener("click", autoExtractAndImport);
  dom.cancelWishUrlButton.addEventListener("click", () => {
    if (state.activeImportAbortController) state.activeImportAbortController.abort();
  });
}
