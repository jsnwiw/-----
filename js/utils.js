/**
 * @fileoverview 공통 유틸리티 모듈.
 * 숫자 보정, 깨진 UTF-8(Mojibake) 복구, 원신 UID/버전/배너 메타 변환,
 * Canvas 렌더링 보조, 클립보드/URL 검증, 환경 판별, Enka.Network 프로필 조회를 제공합니다.
 */

import {
  DEFAULT_ENKA_RELAY_URL,
  GENSHIN_VERSION_DATES,
  STANDARD_5STAR_NAMES,
  WISH_POOLS
} from "./constants.js";

/**
 * 숫자를 정수로 내림한 뒤 [min, max] 범위로 제한합니다.
 * @param {number|string} val
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clampInt(val, min, max) {
  const num = Math.floor(Number(val) || 0);
  return Math.max(min, Math.min(max, num));
}

/**
 * Latin-1/Windows-1252로 잘못 디코딩된 UTF-8 문자열(Mojibake)을 원복합니다.
 * 복구 결과에 한글·일본어·한자가 포함된 경우에만 변환된 문자열을 반환합니다.
 * @param {unknown} value
 * @returns {string}
 */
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

/** DOM 요소를 생성하고 선택적으로 클래스명과 텍스트를 지정합니다. */
export function detailElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined && text !== null && text !== "") element.textContent = text;
  return element;
}

/** 하이픈(-) 구분 문자열을 공백으로 바꾸고 각 단어 첫 글자를 대문자로 변환합니다. */
export function titleCase(value) {
  return String(value || "")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** 원신 UID 첫 자리(또는 18 접두사)를 기준으로 게임 서버 리전 라벨을 반환합니다. */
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

/** 숫자를 한국어 천 단위 구분 포맷 문자열로 변환합니다. */
export function formatNumber(n) {
  return Number(n || 0).toLocaleString("ko-KR");
}

/** `YYYY-MM-DD HH:MM:SS` 형식의 기원 시각을 `YYYY.MM.DD` 짧은 날짜로 변환합니다. */
export function formatWishDateShort(timeStr) {
  const datePart = String(timeStr || "").split(" ")[0];
  return datePart ? datePart.replace(/-/g, ".") : "—";
}

/** 기원 풀 코드(301/302/200/500/100)에 해당하는 배너 이름·천장·소모 원석 메타데이터를 반환합니다. */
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

/** 캐릭터명이 상시 5성(50/50 픽뚫 대상)인지 판별합니다. */
export function isStandard5Star(name) {
  return STANDARD_5STAR_NAMES.has(String(name || "").trim().toLowerCase());
}

/** 인게임 텍스트의 `<color>`, `{LINK#...}`, 이스케이프 개행 태그를 제거합니다. */
export function cleanGameRichText(text) {
  return String(text || "")
    .replace(/\\n/g, "\n")
    .replace(/<\/?color(?:=[^>]*)?>/gi, "")
    .replace(/\{LINK#[^}]*\}/gi, "")
    .replace(/\{\/LINK\}/gi, "");
}

/**
 * 기원 날짜(`YYYY-MM-DD ...`)에 해당하는 원신 버전을 계산합니다.
 * v6.0(2025-09-10) 이후는 42일(6주) 주기로 버전을 추정하고, 이전은 시작일 테이블과 매칭합니다.
 * @param {string} timeStr
 * @returns {string}
 */
export function resolveGenshinVersion(timeStr) {
  const datePart = String(timeStr || "").split(" ")[0].trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return "기타";

  // v6.0 이후: 6주(42일) 간격 및 메이저당 9개 마이너 버전 규칙으로 추정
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

/** 2D Canvas에 둥근 모서리 사각형 경로를 그립니다. */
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

/** Canvas 렌더링 폭(`maxWidth`)을 초과하는 텍스트를 말줄임표(`…`)로 잘라냅니다. */
export function truncateCanvasText(ctx, text, maxWidth) {
  const str = String(text || "");
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

/**
 * textarea 값을 클립보드로 복사하고(Clipboard API 실패 시 execCommand 폴백), 버튼/피드백 UI를 갱신합니다.
 */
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

/**
 * 사용자 입력 CORS 프록시 URL이 유효한 HTTPS 또는 localhost 주소인지 검증합니다.
 * @param {string} raw
 * @returns {string} 정규화된 URL 또는 빈 문자열
 */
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

/** localhost가 아닌 외부 HTTPS 웹 환경에서 실행 중인지 확인합니다. */
export function isExternalHttpsWeb() {
  return window.location.protocol === "https:" && !["localhost", "127.0.0.1"].includes(window.location.hostname);
}

/** PWA 독립 실행(Standalone) 모드 여부 확인 */
export function isStandaloneApp() {
  return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

/** iOS 기기(iPhone/iPad/iPod) 브라우저 여부 확인 */
export function isIosSafariBrowser() {
  const ua = navigator.userAgent || "";
  return /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
}

/** 카카오톡·네이버·인스타그램 등 모바일 인앱 브라우저 여부 확인 */
export function isInAppMobileBrowser() {
  const ua = navigator.userAgent || "";
  return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
}

/** 터치 모바일 기기(iOS/Android) 여부 확인 */
export function isTouchMobileDevice() {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
}

/** 실행 기기 OS를 판별하여 기원 가져오기 모달의 기본 탭(`ios`/`android`/`mac`/`pc`)을 선택합니다. */
export function detectPreferredImportTab() {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/i.test(ua)) return "android";
  if (/Mac|Linux/i.test(ua) && !/Windows/i.test(ua)) return "mac";
  return "pc";
}

/** 캐시 비활성화(`no-cache`)와 타임아웃 옵션으로 JSON 응답을 fetch합니다. */
export async function fetchJson(url, options = {}) {
  const { timeoutMs = 15000, signal: externalSignal, ...restOptions } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }
  try {
    const response = await fetch(url, { cache: "no-cache", ...restOptions, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`API 요청 실패 (${response.status})`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

/** Enka.Network HTTP 상태 코드에 대응하는 사용자 안내 메시지를 반환합니다. */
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

/**
 * 단일 Enka.Network 엔드포인트(직접/프록시 또는 allorigins `/get` 래퍼)에서 프로필 JSON을 조회합니다.
 * @param {{ kind: string, url: string }} src
 * @param {number} [timeoutMs=15000]
 */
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
        if (innerCode < 500 && innerCode !== 408 && innerCode !== 429) {
          apiErr.isEnkaApiStatus = true;
        }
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

/**
 * UID로 Enka.Network 프로필을 조회합니다.
 * 우선순위: 1) 사용자 지정 CORS 프록시 2) 로컬 중계(`/api/enka-proxy`) 3) 공용 CORS 릴레이(`Promise.any` 병렬 경합)
 * @param {string} uid
 * @param {{ customProxyUrl?: string, localServerMode?: string }} [options]
 */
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
      // 정적 로컬 서버(브리지 미실행으로 /api/enka-proxy 404) 또는 로컬 502일 때는 기본 Cloudflare 워커로 폴백 시도
      const hasBridge = localServerMode === "local-ps" || localServerMode === "desktop-app";
      if (err?.isEnkaApiStatus && hasBridge) throw err;
      if (!DEFAULT_ENKA_RELAY_URL) {
        if (err?.isEnkaApiStatus) throw err;
        if (err instanceof TypeError || err?.name === "AbortError") {
          throw new Error("로컬 앱 중계 서버에서 Enka.Network에 연결하지 못했습니다. 인터넷/방화벽 상태를 확인하거나 ⚙ 설정에서 개인 프록시를 등록해 주세요.");
        }
        throw err;
      }
    }
  }

  // External HTTPS web / installed PWA: try primary Cloudflare Enka relay first, then fall back to public CORS relays
  if (DEFAULT_ENKA_RELAY_URL) {
    try {
      const primaryUrl = new URL(DEFAULT_ENKA_RELAY_URL);
      primaryUrl.searchParams.set("url", enkaUrl);
      return await fetchEnkaSource({ kind: "direct", url: primaryUrl.href }, 15000);
    } catch (err) {
      if (err?.isEnkaApiStatus) throw err;
    }
  }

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
    throw new Error("Enka.Network 중계 서버에 일시적으로 연결하지 못했습니다. 잠시 후 다시 시도하거나 ⚙ 설정에서 개인 CORS 프록시를 등록해 주세요.");
  }
}

/** 원소 이름(한국어/영문/API 코드)을 CSS/데이터셋용 영문 슬러그(`pyro` 등)로 정규화합니다. */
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
