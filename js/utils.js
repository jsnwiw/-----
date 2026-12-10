import {
  GENSHIN_VERSION_DATES,
  STANDARD_5STAR_NAMES,
  WISH_POOLS
} from "./constants.js";

export function clampInt(val, min, max) {
  const num = Math.floor(Number(val) || 0);
  return Math.max(min, Math.min(max, num));
}

export function repairMojibakeText(value) {
  const str = String(value ?? "");
  if (!str || !/[\u0080-\u00FF]/.test(str)) return str;
  const win1252Map = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85,
    0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
    0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
    0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C,
    0x017E: 0x9E, 0x0178: 0x9F
  };
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0xFF) {
      bytes[i] = code;
    } else if (win1252Map[code] !== undefined) {
      bytes[i] = win1252Map[code];
    } else {
      return str;
    }
  }
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (/[\uAC00-\uD7A3\u3131-\u318E\u3040-\u30FF\u4E00-\u9FFF]/.test(decoded)) {
      return decoded;
    }
  } catch {
    // Ignore strings that are not valid UTF-8 sequences
  }
  return str;
}

export function detailElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined && text !== null && text !== "") element.textContent = text;
  return element;
}

export function titleCase(value) {
  return String(value || "")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function serverLabelFromUid(uid) {
  const s = String(uid || "");
  if (s === "sample") return "샘플 미리보기";
  if (s.startsWith("18")) return "Asia";
  const map = {
    "6": "America",
    "7": "Europe",
    "8": "Asia",
    "9": "TW / HK / MO",
    "1": "CN",
    "2": "CN",
    "3": "CN",
    "5": "CN"
  };
  return map[s[0]] || "Global";
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString("ko-KR");
}

export function formatWishDateShort(timeStr) {
  const datePart = String(timeStr || "").split(" ")[0];
  return datePart ? datePart.replace(/-/g, ".") : "—";
}

export function getPoolMeta(poolKey) {
  return WISH_POOLS[poolKey] || {
    label: `기원 ${poolKey}`,
    sub: "기타 기원",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 99
  };
}

export function isStandard5Star(name) {
  return STANDARD_5STAR_NAMES.has(String(name || "").trim().toLowerCase());
}

export function cleanGameRichText(text) {
  return String(text || "")
    .replace(/\\n/g, "\n")
    .replace(/<\/?color(?:=[^>]*)?>/gi, "")
    .replace(/\{LINK#[^}]*\}/gi, "")
    .replace(/\{\/LINK\}/gi, "");
}

export function resolveGenshinVersion(timeStr) {
  const datePart = String(timeStr || "").split(" ")[0].trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return "기타";

  const v6Start = new Date("2025-09-10T00:00:00Z").getTime();
  const targetMs = new Date(`${datePart}T00:00:00Z`).getTime();
  if (!Number.isNaN(targetMs) && targetMs >= v6Start) {
    const idx = Math.floor((targetMs - v6Start) / (42 * 86400 * 1000));
    const major = 6 + Math.floor(idx / 9);
    const minor = idx % 9;
    return `v${major}.${minor}`;
  }

  let matched = GENSHIN_VERSION_DATES[0].version;
  for (let i = 0; i < GENSHIN_VERSION_DATES.length; i += 1) {
    if (datePart >= GENSHIN_VERSION_DATES[i].start) {
      matched = GENSHIN_VERSION_DATES[i].version;
    } else {
      break;
    }
  }
  return `v${matched}`;
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function truncateCanvasText(ctx, text, maxWidth) {
  const str = String(text || "");
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export async function copyTextFromTextarea(textarea, button, feedback, successMessage) {
  if (button.disabled) return;
  const origLabel = button.textContent;
  try {
    await navigator.clipboard.writeText(textarea.value);
    feedback.textContent = successMessage;
    feedback.className = "wish-feedback compact-feedback success";
    button.textContent = "복사됨 ✓";
    setTimeout(() => { button.textContent = origLabel; }, 1600);
  } catch {
    textarea.focus();
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    feedback.textContent = copied
      ? successMessage
      : "자동 복사를 사용할 수 없습니다. 명령을 직접 선택해 복사해 주세요.";
    feedback.className = copied
      ? "wish-feedback compact-feedback success"
      : "wish-feedback compact-feedback error";
  }
}

export function validateCorsProxyUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("입력한 CORS 프록시 URL 형식을 확인해 주세요.");
  }
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw new Error("CORS 프록시 URL은 HTTPS 또는 localhost 주소만 사용할 수 있습니다.");
  }
  return parsed.href;
}

export function isExternalHttpsWeb() {
  return window.location.protocol === "https:" && !["localhost", "127.0.0.1"].includes(window.location.hostname);
}

export function isStandaloneApp() {
  return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

export function isIosSafariBrowser() {
  const ua = navigator.userAgent || "";
  return /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
}

export function isInAppMobileBrowser() {
  const ua = navigator.userAgent || "";
  return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
}

export function isTouchMobileDevice() {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
}

export function detectPreferredImportTab() {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/i.test(ua)) return "android";
  if (/Mac|Linux/i.test(ua) && !/Windows/i.test(ua)) return "mac";
  return "pc";
}

export async function fetchJson(url, options = {}) {
  const response = await fetch(url, { cache: "no-cache", ...options });
  if (!response.ok) {
    throw new Error(`API 요청 실패 (${response.status})`);
  }
  return response.json();
}

export function enkaHttpErrorMessage(status) {
  const messages = {
    400: "UID 형식을 확인해 주세요.",
    404: "계정을 찾지 못했거나 프로필이 비공개 상태입니다.",
    424: "게임 업데이트 중이거나 Enka.Network에서 데이터를 가져오지 못했습니다.",
    429: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    500: "Enka.Network 서버 오류입니다. 잠시 후 다시 시도해 주세요.",
    503: "Enka.Network가 일시적으로 이용할 수 없습니다."
  };
  return messages[status] || `캐릭터 조회에 실패했습니다 (HTTP ${status}).`;
}

async function fetchEnkaSource(src, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(src.url, { cache: "no-store", signal: controller.signal });
    if (src.kind === "allorigins-get") {
      if (!response.ok) {
        throw new Error(enkaHttpErrorMessage(response.status));
      }
      const wrapper = await response.json();
      const innerCode = Number(wrapper?.status?.http_code || 0);
      if (innerCode >= 400) {
        const apiErr = new Error(enkaHttpErrorMessage(innerCode));
        apiErr.isEnkaApiStatus = true;
        throw apiErr;
      }
      if (!wrapper?.contents) {
        throw new Error("Enka 응답 본문이 비어 있습니다.");
      }
      const parsed = JSON.parse(wrapper.contents);
      if (parsed && typeof parsed === "object" && parsed.playerInfo) {
        return parsed;
      }
      throw new Error("프로필 응답을 읽을 수 없습니다.");
    }

    if (!response.ok) {
      const apiErr = new Error(enkaHttpErrorMessage(response.status));
      if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
        apiErr.isEnkaApiStatus = true;
      }
      throw apiErr;
    }

    const data = await response.json();
    if (!data || typeof data !== "object" || !data.playerInfo) {
      throw new Error("프로필 응답을 읽을 수 없습니다.");
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchEnkaUidProfile(uid, { customProxyUrl = "", localServerMode = "" } = {}) {
  const cleanUid = String(uid || "").trim();
  if (!/^\d{6,10}$/.test(cleanUid)) {
    throw new Error("UID는 숫자 6~10자리로 입력해 주세요.");
  }

  const enkaUrl = `https://enka.network/api/uid/${encodeURIComponent(cleanUid)}/`;
  const validatedProxy = validateCorsProxyUrl(customProxyUrl);
  const isLoopback = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const usesLocalProxy = !validatedProxy && localServerMode !== "external-only" && (
    localServerMode === "local-ps" || localServerMode === "desktop-app" || isLoopback
  );

  if (validatedProxy) {
    const proxied = new URL(validatedProxy);
    proxied.searchParams.set("url", enkaUrl);
    try {
      return await fetchEnkaSource({ kind: "direct", url: proxied.href }, 16000);
    } catch (err) {
      if (err?.isEnkaApiStatus) throw err;
      throw new Error("등록한 개인 CORS 프록시에서 Enka.Network에 연결하지 못했습니다. 주소를 확인해 주세요.");
    }
  }

  if (usesLocalProxy) {
    try {
      return await fetchEnkaSource({ kind: "direct", url: `/api/enka-proxy?uid=${encodeURIComponent(cleanUid)}` }, 20000);
    } catch (err) {
      if (err?.isEnkaApiStatus) throw err;
      // If local bridge endpoint returned 502 or network timeout, surface friendly diagnostic
      if (err instanceof TypeError || err?.name === "AbortError") {
        throw new Error("로컬 앱 중계 서버에서 Enka.Network에 연결하지 못했습니다. 인터넷/방화벽 상태를 확인하거나 ⚙ 설정에서 개인 프록시를 등록해 주세요.");
      }
      throw err;
    }
  }

  // External HTTPS web / installed PWA: race public CORS relays concurrently to avoid sequential stalls
  const relaySources = [
    { kind: "direct", url: `https://api.allorigins.win/raw?url=${encodeURIComponent(enkaUrl)}` },
    { kind: "allorigins-get", url: `https://api.allorigins.win/get?url=${encodeURIComponent(enkaUrl)}` }
  ];
  const attempts = relaySources.map((src) => fetchEnkaSource(src, 15000));
  try {
    return await Promise.any(attempts);
  } catch (aggErr) {
    const errors = Array.isArray(aggErr?.errors) ? aggErr.errors : [];
    const apiErr = errors.find((e) => e?.isEnkaApiStatus);
    if (apiErr) throw apiErr;
    throw new Error("공용 Enka.Network 중계 서버가 일시 응답 지연 상태입니다. PC에서는 티바트 스테이션.exe를 실행하거나, 웹·모바일에서는 ⚙ 설정의 개인 CORS 프록시(무료 Cloudflare Worker)를 등록해 주세요.");
  }
}

export function elementSlugFromVision(vision) {
  const s = String(vision || "").trim().toLowerCase();
  if (!s) return "";
  if (s === "불" || s === "pyro" || s === "fire") return "pyro";
  if (s === "물" || s === "hydro" || s === "water") return "hydro";
  if (s === "바람" || s === "anemo" || s === "wind") return "anemo";
  if (s === "번개" || s === "electro" || s === "electric") return "electro";
  if (s === "풀" || s === "dendro" || s === "grass") return "dendro";
  if (s === "얼음" || s === "cryo" || s === "ice") return "cryo";
  if (s === "바위" || s === "geo" || s === "rock") return "geo";
  return "";
}
