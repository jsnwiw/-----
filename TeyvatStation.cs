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
    internal static class Program
    {
        private const int StartPort = 8765;
        private const int MaxPortTries = 20;

        private static readonly string[] AllowedHosts = {
            "hk4e-api-os.hoyoverse.com",
            "hk4e-api-os.mihoyo.com",
            "public-operation-hk4e-sg.hoyoverse.com",
            "hk4e-api.mihoyo.com",
            "public-operation-hk4e.mihoyo.com",
            "gs.hoyoverse.com",
            "webstatic-sea.hoyoverse.com",
            "webstatic.hoyoverse.com",
            "webstatic.mihoyo.com"
        };

        private static readonly string[] ProxyApiHosts = {
            "public-operation-hk4e-sg.hoyoverse.com",
            "public-operation-hk4e.mihoyo.com",
            "hk4e-api-os.hoyoverse.com",
            "hk4e-api-os.mihoyo.com",
            "hk4e-api.mihoyo.com"
        };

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

        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        private static void Main(string[] args)
        {
            try { SetProcessDPIAware(); } catch { }
            try { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072 | (SecurityProtocolType)12288; }
            catch { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool headlessTest = args != null && args.Any(a => string.Equals(a, "--check-only", StringComparison.OrdinalIgnoreCase));
            bool noBrowser = args != null && args.Any(a => string.Equals(a, "--no-browser", StringComparison.OrdinalIgnoreCase));
            _baseDir = AppDomain.CurrentDomain.BaseDirectory;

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

            Thread serverThread = new Thread(ServeLoop) { IsBackground = true };
            serverThread.Start();

            if (noBrowser)
            {
                while (_running) Thread.Sleep(200);
                StopHttpServer();
                return;
            }

            using (NotifyIcon tray = CreateTrayIcon())
            {
                Process browserProc = LaunchAppWindow("http://localhost:" + _port + "/");
                if (browserProc != null)
                {
                    Thread watchThread = new Thread(() =>
                    {
                        try
                        {
                            DateTime started = DateTime.UtcNow;
                            browserProc.WaitForExit();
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

        private static void HandleRequest(HttpListenerContext ctx)
        {
            try
            {
                string reqPath = ctx.Request.Url.AbsolutePath ?? "/";

                if (reqPath == "/api/health")
                {
                    WriteJson(ctx, 200, "{\"ok\":true,\"mode\":\"desktop-app\",\"port\":" + _port + "}");
                    return;
                }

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

                if (reqPath == "/api/wish-proxy")
                {
                    HandleWishProxyRequest(ctx);
                    return;
                }

                if (reqPath == "/api/enka-proxy")
                {
                    HandleEnkaProxyRequest(ctx);
                    return;
                }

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
            }
            finally
            {
                try { ctx.Response.Close(); } catch { }
            }
        }

        private static byte[] ReadStaticAsset(string rel)
        {
            string normalized = rel.Replace('/', Path.DirectorySeparatorChar).Replace("..", "");
            if (normalized.Contains(':')) return null;

            string diskPath = Path.GetFullPath(Path.Combine(_baseDir, normalized));
            string rootFull = Path.GetFullPath(_baseDir);
            if (diskPath.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase) && File.Exists(diskPath))
            {
                return File.ReadAllBytes(diskPath);
            }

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

        private static void WriteJson(HttpListenerContext ctx, int statusCode, string json)
        {
            byte[] bytes = Encoding.UTF8.GetBytes(json);
            ctx.Response.StatusCode = statusCode;
            ctx.Response.ContentType = "application/json; charset=utf-8";
            ctx.Response.Headers["Cache-Control"] = "no-store";
            ctx.Response.ContentLength64 = bytes.Length;
            ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
        }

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
