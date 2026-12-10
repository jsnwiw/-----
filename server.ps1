param(
  [int]$StartPort = 8765,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$extractorScript = Join-Path $rootDir 'get-genshin-wish-url.ps1'

$listener = $null
$port = $StartPort
for ($candidate = $StartPort; $candidate -le ($StartPort + 20); $candidate++) {
  $testListener = New-Object System.Net.HttpListener
  $testListener.Prefixes.Add("http://localhost:$candidate/")
  try {
    $testListener.Start()
    $listener = $testListener
    $port = $candidate
    break
  } catch {
    $testListener.Close()
  }
}

if (-not $listener) {
  throw "사용 가능한 로컬 포트를 찾지 못했습니다 ($StartPort~$($StartPort + 20))."
}

$baseUrl = "http://localhost:$port/"
Write-Host ""
Write-Host "  ✦ Teyvat Station 원신 기원 트래커 서버 실행 중" -ForegroundColor Yellow
Write-Host "  접속 주소: ${baseUrl}#import" -ForegroundColor Cyan
Write-Host "  이 창을 닫으면 로컬 서버가 종료됩니다. (Ctrl+C 로 종료)" -ForegroundColor DarkGray
Write-Host ""

if (-not $NoBrowser) {
  Start-Process "${baseUrl}#import"
}

$proxyAllowedHosts = @(
  'public-operation-hk4e-sg.hoyoverse.com',
  'public-operation-hk4e.mihoyo.com',
  'hk4e-api-os.hoyoverse.com',
  'hk4e-api-os.mihoyo.com',
  'hk4e-api.mihoyo.com'
)

function Write-JsonResponse($ctx, [int]$statusCode, $payload) {
  $ctx.Response.StatusCode = $statusCode
  $ctx.Response.ContentType = 'application/json; charset=utf-8'
  $ctx.Response.Headers['Cache-Control'] = 'no-store'
  $json = $payload | ConvertTo-Json -Depth 5 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
}

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.ps1'  = 'text/plain; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.ico'  = 'image/x-icon'
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
      $reqPath = $ctx.Request.Url.AbsolutePath

      if ($reqPath -eq '/api/health') {
        Write-JsonResponse $ctx 200 @{ ok = $true; mode = 'local-ps'; port = $port }
        continue
      }

      if ($reqPath -eq '/api/wish-url') {
        $installPath = [System.Web.HttpUtility]::ParseQueryString($ctx.Request.Url.Query)['installPath']
        try {
          $url = & $extractorScript -providedInstallPath $installPath -PrintOnly
          Write-JsonResponse $ctx 200 @{ ok = $true; url = [string]$url }
        } catch {
          Write-JsonResponse $ctx 400 @{ ok = $false; error = $_.Exception.Message }
        }
        continue
      }

      if ($reqPath -eq '/api/wish-proxy') {
        $targetUrl = [System.Web.HttpUtility]::ParseQueryString($ctx.Request.Url.Query)['url']
        $targetUri = $null
        $isValidTarget = $false
        if (-not [string]::IsNullOrWhiteSpace($targetUrl) -and [Uri]::TryCreate($targetUrl, [UriKind]::Absolute, [ref]$targetUri)) {
          if ($targetUri.Scheme -eq 'https' -and
              $targetUri.IsDefaultPort -and
              [string]::IsNullOrEmpty($targetUri.UserInfo) -and
              ($proxyAllowedHosts -contains $targetUri.Host.ToLowerInvariant()) -and
              ($targetUri.AbsolutePath -match '^/(?:event/)?gacha_info/api/getGachaLog/?$')) {
            $isValidTarget = $true
          }
        }
        if (-not $isValidTarget) {
          Write-JsonResponse $ctx 403 @{ ok = $false; error = '허용된 HoYoverse 공식 기원 API 주소만 프록시할 수 있습니다.' }
          continue
        }
        try {
          $resp = Invoke-WebRequest -Uri $targetUri.AbsoluteUri -Method Get -TimeoutSec 30 -MaximumRedirection 0 -UseBasicParsing -ErrorAction Stop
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
          $ctx.Response.StatusCode = 200
          $ctx.Response.ContentType = 'application/json; charset=utf-8'
          $ctx.Response.Headers['Cache-Control'] = 'no-store'
          $bytes = [Text.Encoding]::UTF8.GetBytes($rawJson)
          $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } catch {
          Write-JsonResponse $ctx 502 @{ ok = $false; error = $_.Exception.Message }
        }
        continue
      }

      if ($reqPath -eq '/api/enka-proxy') {
        $uid = [string]([System.Web.HttpUtility]::ParseQueryString($ctx.Request.Url.Query)['uid'])
        if ($uid -notmatch '^\d{6,10}$') {
          Write-JsonResponse $ctx 400 @{ ok = $false; error = 'UID는 숫자 6~10자리여야 합니다.' }
          continue
        }
        try {
          $enkaUrl = "https://enka.network/api/uid/$uid/"
          $resp = Invoke-WebRequest -Uri $enkaUrl -Method Get -Headers @{ 'User-Agent' = 'TeyvatStation/2.0' } -TimeoutSec 30 -MaximumRedirection 0 -UseBasicParsing -ErrorAction Stop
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
          $ctx.Response.StatusCode = 200
          $ctx.Response.ContentType = 'application/json; charset=utf-8'
          $ctx.Response.Headers['Cache-Control'] = 'no-store'
          $bytes = [Text.Encoding]::UTF8.GetBytes($rawJson)
          $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } catch [System.Net.WebException] {
          $errResp = $_.Exception.Response
          if ($errResp) {
            try {
              $statusCode = [int]$errResp.StatusCode
              $sr = New-Object System.IO.StreamReader($errResp.GetResponseStream(), [Text.Encoding]::UTF8)
              $errBody = $sr.ReadToEnd()
              $sr.Dispose()
              $ctx.Response.StatusCode = $statusCode
              $ctx.Response.ContentType = 'application/json; charset=utf-8'
              $ctx.Response.Headers['Cache-Control'] = 'no-store'
              $errBytes = [Text.Encoding]::UTF8.GetBytes($(if ($errBody) { $errBody } else { '{"ok":false,"error":"Enka API error"}' }))
              $ctx.Response.OutputStream.Write($errBytes, 0, $errBytes.Length)
            } catch {
              Write-JsonResponse $ctx 502 @{ ok = $false; error = $_.Exception.Message }
            }
          } else {
            Write-JsonResponse $ctx 502 @{ ok = $false; error = $_.Exception.Message }
          }
        } catch {
          Write-JsonResponse $ctx 502 @{ ok = $false; error = $_.Exception.Message }
        }
        continue
      }

      $relPath = $reqPath.TrimStart('/')
      if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = 'index.html' }
      $safeRel = $relPath -replace '/', '\'
      $fullPath = [IO.Path]::GetFullPath((Join-Path $rootDir $safeRel))
      $rootFull = [IO.Path]::GetFullPath($rootDir)

      if (-not $fullPath.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase) -or
          -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
        $ctx.Response.StatusCode = 404
        $notFound = [Text.Encoding]::UTF8.GetBytes('Not Found')
        $ctx.Response.OutputStream.Write($notFound, 0, $notFound.Length)
        continue
      }

      $ext = [IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $ctx.Response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
      $ctx.Response.Headers['Cache-Control'] = 'no-cache'
      $bytes = [IO.File]::ReadAllBytes($fullPath)
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } finally {
      $ctx.Response.Close()
    }
  }
} finally {
  if ($listener.IsListening) { $listener.Stop() }
  $listener.Close()
}
