using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web;
using System.Windows.Forms;

namespace TeyvatStationApp
{
    /// <summary>
    /// 티바트 스테이션 데스크톱 앱 진입점 및 내장 로컬 HTTP 서버/프록시 호스트.
    /// 정적 웹 리소스 서빙, 시스템 트레이 제어, Edge/Chrome 앱 모드 창 실행,
    /// 기원 URL 추출 및 HoYoverse/Enka API CORS 프록시 기능을 제공한다.
    /// </summary>
    internal static class Program
    {
        // 로컬 HTTP 서버 시작 포트 및 최대 재시도 오프셋(8765~8785)
        private const int StartPort = 8765;
        private const int MaxPortTries = 20;

        // 기원 URL 추출 시 허용할 공식 HoYoverse/miHoYo 호스트 목록
        private static readonly string[] AllowedHosts = {
            "hk4e-api-os.hoyoverse.com",
            "hk4e-api-os.mihoyo.com",
            "public-operation-hk4e-sg.hoyoverse.com",
            "hk4e-api.mihoyo.com",
            "public-operation-hk4e.mihoyo.com",
            "gs.hoyoverse.com",
            "webstatic-sea.hoyoverse.com",
            "webstatic-sea.mihoyo.com",
            "webstatic.hoyoverse.com",
            "webstatic.mihoyo.com"
        };

        // /api/wish-proxy 에서 허용할 공식 기원 로그 API 호스트 목록 (SSRF 방지)
        private static readonly string[] ProxyApiHosts = {
            "public-operation-hk4e-sg.hoyoverse.com",
            "public-operation-hk4e.mihoyo.com",
            "hk4e-api-os.hoyoverse.com",
            "hk4e-api-os.mihoyo.com",
            "hk4e-api.mihoyo.com"
        };

        // 정적 파일 확장자별 HTTP Content-Type 매핑 테이블
        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { ".html", "text/html; charset=utf-8" },
            { ".css", "text/css; charset=utf-8" },
            { ".js", "application/javascript; charset=utf-8" },
            { ".json", "application/json; charset=utf-8" },
            { ".webmanifest", "application/manifest+json; charset=utf-8" },
            { ".ps1", "text/plain; charset=utf-8" },
            { ".svg", "image/svg+xml" },
            { ".png", "image/png" },
            { ".ico", "image/x-icon" }
        };

        private static HttpListener _listener;
        private static int _port = StartPort;
        private static string _baseDir;
        private static volatile bool _running = true;

        // Win32 DPI 인식 설정 API (고해상도 디스플레이 흐림 방지)
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        /// <summary>
        /// 애플리케이션 주 진입점. 실행 인자 확인, 기존 인스턴스 재사용, 로컬 서버 기동,
        /// 트레이 아이콘 생성 및 브라우저 앱 창 모니터링을 수행한다.
        /// </summary>
        [STAThread]
        private static void Main(string[] args)
        {
            try { SetProcessDPIAware(); } catch { }
            // 외부 HTTPS API(HoYoverse, Enka.Network) 통신을 위해 TLS 1.2/1.3 활성화
            try { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072 | (SecurityProtocolType)12288; }
            catch { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            // --check-only(포트 바인딩 점검 후 종료) 및 --no-browser(헤드리스 서버 모드) 분기
            bool headlessTest = args != null && args.Any(a => string.Equals(a, "--check-only", StringComparison.OrdinalIgnoreCase));
            bool noBrowser = args != null && args.Any(a => string.Equals(a, "--no-browser", StringComparison.OrdinalIgnoreCase));
            _baseDir = AppDomain.CurrentDomain.BaseDirectory;

            // 이미 로컬 서버(8765)가 실행 중이면 중복 실행 대신 기존 서버로 앱 창만 열기
            if (!headlessTest && !noBrowser && TryCheckExistingInstance(StartPort))
            {
                LaunchAppWindow("http://localhost:" + StartPort + "/");
                return;
            }

            if (!StartHttpServer())
            {
                MessageBox.Show(
                    "사용 가능한 로컬 포트를 찾지 못했습니다 (8765~8785).",
                    "티바트 스테이션",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            if (headlessTest)
            {
                StopHttpServer();
                return;
            }

            // 백그라운드 스레드에서 HttpListener 요청 수신 루프 시작
            Thread serverThread = new Thread(ServeLoop) { IsBackground = true };
            serverThread.Start();

            if (noBrowser)
            {
                while (_running) Thread.Sleep(200);
                StopHttpServer();
                return;
            }

            // 시스템 트레이 아이콘을 유지한 채 브라우저 앱 창 실행
            using (NotifyIcon tray = CreateTrayIcon())
            {
                Process browserProc = LaunchAppWindow("http://localhost:" + _port + "/");
                if (browserProc != null)
                {
                    // 사용자가 브라우저 앱 창을 닫으면(초기 리다이렉트 제외) 데스크톱 앱도 함께 종료
                    Thread watchThread = new Thread(() =>
                    {
                        try
                        {
                            DateTime started = DateTime.UtcNow;
                            browserProc.WaitForExit();
                            // 2.5초 이상 실행 후 종료된 경우에만 정상 종료로 간주 (기존 프로필 창에 탭 합류 시 조기 종료 방지)
                            if ((DateTime.UtcNow - started).TotalMilliseconds > 2500)
                            {
                                _running = false;
                                StopHttpServer();
                                Application.Exit();
                            }
                        }
                        catch
                        {
                        }
                    }) { IsBackground = true };
                    watchThread.Start();
                }

                Application.Run();
                tray.Visible = false;
            }

            _running = false;
            StopHttpServer();
        }

        /// <summary>
        /// 지정 포트에서 이미 Teyvat Station 서버가 응답 중인지 /api/health로 확인한다.
        /// </summary>
        private static bool TryCheckExistingInstance(int port)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://localhost:" + port + "/api/health");
                req.Timeout = 700;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Encoding.UTF8))
                {
                    string body = sr.ReadToEnd();
                    return body.Contains("\"ok\":true") && (body.Contains("desktop-app") || body.Contains("local-ps"));
                }
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// StartPort부터 MaxPortTries 범위까지 빈 포트를 찾아 HttpListener를 시작한다.
        /// </summary>
        private static bool StartHttpServer()
        {
            for (int candidate = StartPort; candidate <= StartPort + MaxPortTries; candidate++)
            {
                HttpListener test = new HttpListener();
                test.Prefixes.Add("http://localhost:" + candidate + "/");
                try
                {
                    test.Start();
                    _listener = test;
                    _port = candidate;
                    return true;
                }
                catch
                {
                    try { test.Close(); } catch { }
                }
            }
            return false;
        }

        /// <summary>
        /// 실행 중인 HttpListener를 안전하게 중지하고 리소스를 해제한다.
        /// </summary>
        private static void StopHttpServer()
        {
            try
            {
                if (_listener != null)
                {
                    if (_listener.IsListening) _listener.Stop();
                    _listener.Close();
                }
            }
            catch
            {
            }
        }

        /// <summary>
        /// 우측 하단 시스템 트레이 아이콘과 컨텍스트 메뉴(열기, 기원 가져오기, 종료)를 생성한다.
        /// </summary>
        private static NotifyIcon CreateTrayIcon()
        {
            Icon appIcon = null;
            try
            {
                appIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch
            {
            }

            ContextMenuStrip menu = new ContextMenuStrip();
            menu.Items.Add("티바트 스테이션 열기", null, (s, e) => LaunchAppWindow("http://localhost:" + _port + "/"));
            menu.Items.Add("기원 기록 바로 가져오기", null, (s, e) => LaunchAppWindow("http://localhost:" + _port + "/#import"));
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("종료", null, (s, e) =>
            {
                _running = false;
                StopHttpServer();
                Application.Exit();
            });

            NotifyIcon tray = new NotifyIcon
            {
                Text = "티바트 스테이션 (포트 " + _port + ")",
                Icon = appIcon ?? SystemIcons.Application,
                ContextMenuStrip = menu,
                Visible = true
            };
            tray.DoubleClick += (s, e) => LaunchAppWindow("http://localhost:" + _port + "/");
            return tray;
        }

        /// <summary>
        /// 설치된 Edge 또는 Chrome을 전용 프로필(--app 모드)으로 실행해 독립 앱 창을 연다.
        /// </summary>
        private static Process LaunchAppWindow(string url)
        {
            string browser = FindAppBrowser();
            if (!string.IsNullOrEmpty(browser))
            {
                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "TeyvatStation",
                    "AppProfile"
                );
                Directory.CreateDirectory(profileDir);

                Rectangle area = Screen.PrimaryScreen.WorkingArea;
                int winW = Math.Min(1640, Math.Max(1280, area.Width - 80));
                int winH = Math.Min(1020, Math.Max(820, area.Height - 60));

                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = browser,
                    Arguments = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size={2},{3} --no-first-run --no-default-browser-check",
                        url,
                        profileDir,
                        winW,
                        winH
                    ),
                    UseShellExecute = false
                };
                try
                {
                    return Process.Start(psi);
                }
                catch
                {
                }
            }

            try
            {
                return Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            }
            catch
            {
                return null;
            }
        }

        /// <summary>
        /// 시스템에 설치된 Microsoft Edge 또는 Google Chrome 실행 파일 경로를 탐색한다.
        /// </summary>
        private static string FindAppBrowser()
        {
            string[] candidates = {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe")
            };
            return candidates.FirstOrDefault(File.Exists);
        }

        /// <summary>
        /// 들어오는 HTTP 연결을 수신해 스레드 풀 작업자에서 비동기 처리하도록 분배한다.
        /// </summary>
        private static void ServeLoop()
        {
            while (_running && _listener != null && _listener.IsListening)
            {
                HttpListenerContext ctx;
                try
                {
                    ctx = _listener.GetContext();
                }
                catch
                {
                    break;
                }

                ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx));
            }
        }

        /// <summary>
        /// 단일 HTTP 요청을 경로별로 라우팅하여 API 또는 정적 에셋 응답을 반환한다.
        /// </summary>
        private static void HandleRequest(HttpListenerContext ctx)
        {
            try
            {
                string reqPath = ctx.Request.Url.AbsolutePath ?? "/";

                // 서버 상태 확인 엔드포인트
                if (reqPath == "/api/health")
                {
                    WriteJson(ctx, 200, "{\"ok\":true,\"mode\":\"desktop-app\",\"port\":" + _port + "}");
                    return;
                }

                // 로컬 원신 웹캐시에서 기원 인증 URL 자동 추출
                if (reqPath == "/api/wish-url")
                {
                    try
                    {
                        var qs = HttpUtility.ParseQueryString(ctx.Request.Url.Query ?? "");
                        string installPath = qs["installPath"];
                        string wishUrl = ExtractGenshinWishUrl(installPath);
                        WriteJson(ctx, 200, "{\"ok\":true,\"url\":\"" + EscapeJson(wishUrl) + "\"}");
                    }
                    catch (Exception ex)
                    {
                        WriteJson(ctx, 400, "{\"ok\":false,\"error\":\"" + EscapeJson(ex.Message) + "\"}");
                    }
                    return;
                }

                // HoYoverse 공식 기원 로그 API 프록시
                if (reqPath == "/api/wish-proxy")
                {
                    HandleWishProxyRequest(ctx);
                    return;
                }

                // Enka.Network 공개 진열장 API 프록시
                if (reqPath == "/api/enka-proxy")
                {
                    HandleEnkaProxyRequest(ctx);
                    return;
                }

                // 정적 리소스 요청 처리 (루트 경로는 index.html 반환)
                string rel = reqPath.TrimStart('/');
                if (string.IsNullOrWhiteSpace(rel)) rel = "index.html";

                byte[] payload = ReadStaticAsset(rel);
                if (payload == null)
                {
                    ctx.Response.StatusCode = 404;
                    byte[] nf = Encoding.UTF8.GetBytes("Not Found");
                    ctx.Response.OutputStream.Write(nf, 0, nf.Length);
                    return;
                }

                string ext = Path.GetExtension(rel);
                string mime;
                ctx.Response.ContentType = MimeTypes.TryGetValue(ext, out mime) ? mime : "application/octet-stream";
                ctx.Response.Headers["Cache-Control"] = "no-cache";
                ctx.Response.ContentLength64 = payload.Length;
                ctx.Response.OutputStream.Write(payload, 0, payload.Length);
            }
            catch
            {
                try { WriteJson(ctx, 500, "{\"ok\":false,\"error\":\"Internal server error\"}"); } catch { }
            }
            finally
            {
                try { ctx.Response.Close(); } catch { }
            }
        }

        /// <summary>
        /// 정적 에셋을 실행 파일 인접 디스크에서 우선 읽고, 없으면 내장 임베디드 리소스에서 로드한다.
        /// </summary>
        private static byte[] ReadStaticAsset(string rel)
        {
            // 상위 디렉터리 이동(..) 및 드라이브 콜론(:) 차단으로 경로 탐색 방지
            string normalized = rel.Replace('/', Path.DirectorySeparatorChar).Replace("..", "");
            if (normalized.Contains(':')) return null;

            // 1순위: 실행 파일과 같은 폴더의 실제 디스크 파일 서빙
            string diskPath = Path.GetFullPath(Path.Combine(_baseDir, normalized));
            string rootFull = Path.GetFullPath(_baseDir);
            if (!rootFull.EndsWith(Path.DirectorySeparatorChar.ToString()))
            {
                rootFull += Path.DirectorySeparatorChar;
            }
            if (diskPath.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase) && File.Exists(diskPath))
            {
                return File.ReadAllBytes(diskPath);
            }

            // 2순위: csc.exe /resource로 EXE 내부에 컴파일된 매니페스트 리소스 서빙
            string resName = rel.Replace('\\', '/').TrimStart('/');
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream s = asm.GetManifestResourceStream(resName))
            {
                if (s == null) return null;
                using (MemoryStream ms = new MemoryStream())
                {
                    s.CopyTo(ms);
                    return ms.ToArray();
                }
            }
        }

        /// <summary>
        /// /api/wish-proxy 요청을 처리한다.
        /// 허용된 HoYoverse 공식 기원 API 도메인과 getGachaLog 경로인지 검증한 뒤 결과를 중계한다.
        /// </summary>
        private static void HandleWishProxyRequest(HttpListenerContext ctx)
        {
            var qs = HttpUtility.ParseQueryString(ctx.Request.Url.Query ?? "");
            string targetUrl = qs["url"];
            Uri target;
            if (string.IsNullOrWhiteSpace(targetUrl) ||
                !Uri.TryCreate(targetUrl, UriKind.Absolute, out target) ||
                target.Scheme != "https" ||
                !target.IsDefaultPort ||
                !string.IsNullOrEmpty(target.UserInfo) ||
                !ProxyApiHosts.Contains(target.Host.ToLowerInvariant()) ||
                !Regex.IsMatch(target.AbsolutePath, @"^/(?:event/)?gacha_info/api/getGachaLog/?$"))
            {
                WriteJson(ctx, 403, "{\"ok\":false,\"error\":\"허용된 HoYoverse 공식 기원 API 주소만 프록시할 수 있습니다.\"}");
                return;
            }

            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(target.AbsoluteUri);
                req.Method = "GET";
                req.Timeout = 30000;
                req.AllowAutoRedirect = false;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (Stream stream = resp.GetResponseStream())
                using (StreamReader sr = new StreamReader(stream, Encoding.UTF8))
                {
                    string body = sr.ReadToEnd();
                    WriteJson(ctx, (int)resp.StatusCode, body);
                }
            }
            catch (WebException wex)
            {
                HttpWebResponse errResp = wex.Response as HttpWebResponse;
                if (errResp != null)
                {
                    try
                    {
                        using (errResp)
                        using (Stream stream = errResp.GetResponseStream())
                        using (StreamReader sr = new StreamReader(stream, Encoding.UTF8))
                        {
                            string body = sr.ReadToEnd();
                            WriteJson(ctx, (int)errResp.StatusCode, string.IsNullOrWhiteSpace(body) ? "{\"ok\":false,\"error\":\"API 오류\"}" : body);
                            return;
                        }
                    }
                    catch
                    {
                    }
                }
                WriteJson(ctx, 502, "{\"ok\":false,\"error\":\"" + EscapeJson(wex.Message) + "\"}");
            }
            catch (Exception ex)
            {
                WriteJson(ctx, 502, "{\"ok\":false,\"error\":\"" + EscapeJson(ex.Message) + "\"}");
            }
        }

        /// <summary>
        /// /api/enka-proxy 요청을 처리한다.
        /// 숫자 6~10자리 UID를 검증한 뒤 Enka.Network API에서 공개 프로필 JSON을 중계한다.
        /// </summary>
        private static void HandleEnkaProxyRequest(HttpListenerContext ctx)
        {
            var qs = HttpUtility.ParseQueryString(ctx.Request.Url.Query ?? "");
            string uid = (qs["uid"] ?? "").Trim();
            if (!Regex.IsMatch(uid, @"^\d{6,10}$"))
            {
                WriteJson(ctx, 400, "{\"ok\":false,\"error\":\"UID는 숫자 6~10자리여야 합니다.\"}");
                return;
            }

            try
            {
                string enkaUrl = "https://enka.network/api/uid/" + uid + "/";
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(enkaUrl);
                req.Method = "GET";
                req.Timeout = 25000;
                req.AllowAutoRedirect = true;
                req.Accept = "application/json";
                req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
                req.UserAgent = "TeyvatStation/2.0 (Genshin Impact Tracker)";
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (Stream stream = resp.GetResponseStream())
                using (StreamReader sr = new StreamReader(stream, Encoding.UTF8))
                {
                    string body = sr.ReadToEnd();
                    WriteJson(ctx, (int)resp.StatusCode, body);
                }
            }
            catch (WebException wex)
            {
                HttpWebResponse errResp = wex.Response as HttpWebResponse;
                if (errResp != null)
                {
                    try
                    {
                        using (errResp)
                        using (Stream stream = errResp.GetResponseStream())
                        using (StreamReader sr = new StreamReader(stream, Encoding.UTF8))
                        {
                            string body = sr.ReadToEnd();
                            WriteJson(ctx, (int)errResp.StatusCode, string.IsNullOrWhiteSpace(body) ? "{\"ok\":false,\"error\":\"Enka API 오류\"}" : body);
                            return;
                        }
                    }
                    catch
                    {
                    }
                }
                WriteJson(ctx, 502, "{\"ok\":false,\"error\":\"" + EscapeJson(wex.Message) + "\"}");
            }
            catch (Exception ex)
            {
                WriteJson(ctx, 502, "{\"ok\":false,\"error\":\"" + EscapeJson(ex.Message) + "\"}");
            }
        }

        /// <summary>
        /// UTF-8 JSON 본문과 캐시 비활성화 헤더를 HTTP 응답으로 전송한다.
        /// </summary>
        private static void WriteJson(HttpListenerContext ctx, int statusCode, string json)
        {
            byte[] bytes = Encoding.UTF8.GetBytes(json);
            ctx.Response.StatusCode = statusCode;
            ctx.Response.ContentType = "application/json; charset=utf-8";
            ctx.Response.Headers["Cache-Control"] = "no-store";
            ctx.Response.ContentLength64 = bytes.Length;
            ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
        }

        /// <summary>
        /// JSON 문자열 리터럴에 안전하게 삽입할 수 있도록 특수 문자를 이스케이프한다.
        /// </summary>
        private static string EscapeJson(string value)
        {
            if (string.IsNullOrEmpty(value)) return "";
            StringBuilder sb = new StringBuilder(value.Length + 8);
            foreach (char ch in value)
            {
                switch (ch)
                {
                    case '\\': sb.Append("\\\\"); break;
                    case '"': sb.Append("\\\""); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (ch < ' ')
                            sb.AppendFormat("\\u{0:x4}", (int)ch);
                        else
                            sb.Append(ch);
                        break;
                }
            }
            return sb.ToString();
        }

        /// <summary>
        /// 원신 webCaches 내 최신 data_2 파일에서 authkey가 포함된 기원 URL을 추출한다.
        /// </summary>
        private static string ExtractGenshinWishUrl(string providedInstallPath)
        {
            string gameDataPath = ResolveGameDataPath(providedInstallPath);
            string cacheRoot = Path.Combine(gameDataPath, "webCaches");
            if (!Directory.Exists(cacheRoot))
            {
                throw new Exception("게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.");
            }

            var cacheFiles = new DirectoryInfo(cacheRoot)
                .GetFiles("data_2", SearchOption.AllDirectories)
                .OrderByDescending(f => f.LastWriteTimeUtc)
                .ToList();

            if (cacheFiles.Count == 0)
            {
                throw new Exception("게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.");
            }

            string pattern = @"https?://[^\x00-\x20""'<>]+?(?:/(?:event/)?gacha_info/api/getGachaLog|/genshin/event/[^\x00-\x20""'<>]+|/hk4e/event/[^\x00-\x20""'<>]+)\?[^\x00-\x20""'<>]+";
            List<string> apiLinks = new List<string>();
            List<string> webviewLinks = new List<string>();
            bool readAnyCache = false;
            Encoding latin1 = Encoding.GetEncoding(28591);

            // 실행 중인 게임 프로세스가 캐시를 점유 중이어도 읽을 수 있도록 공유 모드로 오픈
            foreach (FileInfo cacheFile in cacheFiles)
            {
                byte[] cacheBytes = null;
                try
                {
                    using (FileStream fs = new FileStream(cacheFile.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                    using (MemoryStream ms = new MemoryStream())
                    {
                        fs.CopyTo(ms);
                        cacheBytes = ms.ToArray();
                    }
                }
                catch (IOException)
                {
                    continue;
                }

                if (cacheBytes == null || cacheBytes.Length == 0) continue;
                readAnyCache = true;

                // 바이너리 캐시를 Latin-1(28591) 문자열로 변환해 API 직접 링크와 웹뷰 링크를 구분 수집
                string cacheText = latin1.GetString(cacheBytes);
                foreach (Match match in Regex.Matches(cacheText, pattern, RegexOptions.IgnoreCase))
                {
                    string candidateUrl = match.Value.Replace("\\u0026", "&").TrimEnd('"', '\'', ')', ']', '}', ',', ';');
                    Uri parsed;
                    if (!Uri.TryCreate(candidateUrl, UriKind.Absolute, out parsed)) continue;
                    if (parsed.Scheme != "https") continue;
                    if (!AllowedHosts.Contains(parsed.Host.ToLowerInvariant())) continue;
                    if (!Regex.IsMatch(candidateUrl, @"[?&]authkey=[^&]+", RegexOptions.IgnoreCase)) continue;
                    if (!Regex.IsMatch(candidateUrl, @"[?&]game_biz=hk4e_[a-z0-9_]+", RegexOptions.IgnoreCase)) continue;

                    if (Regex.IsMatch(parsed.AbsolutePath, @"^/(?:event/)?gacha_info/api/getGachaLog/?$"))
                        apiLinks.Add(parsed.AbsoluteUri);
                    else
                        webviewLinks.Add(parsed.AbsoluteUri);
                }

                if (apiLinks.Count > 0 || webviewLinks.Count > 0) break;
            }

            if (!readAnyCache)
            {
                throw new Exception("게임 캐시를 읽을 수 없습니다. 게임을 종료한 뒤 다시 시도하세요.");
            }

            List<string> finalLinks = apiLinks.Count > 0 ? apiLinks : webviewLinks;
            if (finalLinks.Count == 0)
            {
                throw new Exception("기원 링크를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.");
            }

            return finalLinks[finalLinks.Count - 1];
        }

        /// <summary>
        /// 직접 입력된 경로 또는 게임 로그(output_log.txt)에서 GenshinImpact_Data/YuanShen_Data 폴더 경로를 판별한다.
        /// </summary>
        private static string ResolveGameDataPath(string providedInstallPath)
        {
            if (!string.IsNullOrWhiteSpace(providedInstallPath))
            {
                string expanded = Environment.ExpandEnvironmentVariables(providedInstallPath.Trim().Trim('"'));
                if (!Directory.Exists(expanded))
                {
                    throw new Exception("입력한 원신 설치 위치를 찾지 못했습니다. 폴더 경로를 확인하세요.");
                }
                string resolved = Path.GetFullPath(expanded).TrimEnd('\\');
                string leaf = Path.GetFileName(resolved);
                if (string.Equals(leaf, "StarRail_Data", StringComparison.OrdinalIgnoreCase))
                {
                    throw new Exception("스타레일 경로입니다. 원신의 GenshinImpact_Data 또는 YuanShen_Data 경로를 입력하세요.");
                }
                if (string.Equals(leaf, "GenshinImpact_Data", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(leaf, "YuanShen_Data", StringComparison.OrdinalIgnoreCase))
                {
                    return resolved;
                }
                string found = Directory.GetDirectories(resolved, "*", SearchOption.AllDirectories)
                    .FirstOrDefault(d =>
                    {
                        string name = Path.GetFileName(d);
                        return string.Equals(name, "GenshinImpact_Data", StringComparison.OrdinalIgnoreCase) ||
                               string.Equals(name, "YuanShen_Data", StringComparison.OrdinalIgnoreCase);
                    });
                if (string.IsNullOrEmpty(found))
                {
                    throw new Exception("입력한 폴더 안에서 GenshinImpact_Data 또는 YuanShen_Data 폴더를 찾지 못했습니다.");
                }
                return found;
            }

            string userProfile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            string[] logCandidates = {
                Path.Combine(userProfile, @"AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt"),
                Path.Combine(userProfile, @"AppData\LocalLow\HoYoverse\Genshin Impact\output_log.txt"),
                Path.Combine(userProfile, @"AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt.last"),
                Path.Combine(userProfile, @"AppData\LocalLow\HoYoverse\Genshin Impact\output_log.txt.last"),
                Path.Combine(userProfile, @"AppData\LocalLow\miHoYo\原神\output_log.txt"),
                Path.Combine(userProfile, @"AppData\LocalLow\HoYoverse\原神\output_log.txt")
            };

            FileInfo logFile = logCandidates
                .Where(File.Exists)
                .Select(p => new FileInfo(p))
                .OrderByDescending(f => f.LastWriteTimeUtc)
                .FirstOrDefault();

            if (logFile == null)
            {
                throw new Exception("게임 로그를 찾지 못했습니다. 원신에서 기원 기록 화면을 연 뒤 다시 시도하세요.");
            }

            string logText = File.ReadAllText(logFile.FullName, Encoding.UTF8);
            MatchCollection matches = Regex.Matches(
                logText,
                @"(?i)[A-Z]:[\\/][^\r\n""]*?[\\/](?:GenshinImpact_Data|YuanShen_Data)(?=[\\/])"
            );
            if (matches.Count == 0)
            {
                throw new Exception("로그에서 게임 설치 위치를 찾지 못했습니다. 기원 기록 화면을 연 뒤 다시 시도하세요.");
            }

            return matches[matches.Count - 1].Value.Replace('/', '\\');
        }
    }
}
