/**
 * 캐릭터 빌드 카드 캔버스 생성·편집·내보내기 모듈
 * - Enka.Network 쇼케이스 데이터(스탯, 무기, 5부위 성유물 및 치명가치 CV)를 파싱하거나 수동 입력을 받아
 *   1200x630(2x 레티나) 빌드 카드를 캔버스에 렌더링하고 PNG 저장/클립보드 복사/공유를 지원합니다.
 */
import { ENKA_ASSET_BASE, NATION_THEMES, YATTA_ASSET_BASE } from "./constants.js";
import { analyzeCharacterArtifacts } from "./artifact-analyzer.js";
import { findCharacterByNameOrId } from "./characters.js";
import { dom, setCloudFeedback } from "./dom.js";
import { hooks, saveCloudSettings, state } from "./state.js";
import { drawRoundedRect, fetchEnkaUidProfile, formatNumber, truncateCanvasText } from "./utils.js";

// 성유물 장착 슬롯 ID → 한국어 부위명 매핑
const SLOT_LABELS = {
  EQUIP_BRACER: "생명의 꽃",
  EQUIP_NECKLACE: "죽음의 깃털",
  EQUIP_SHOES: "시간의 모래",
  EQUIP_RING: "공간의 성배",
  EQUIP_DRESS: "이성의 왕관"
};

// Enka.Network 성유물 주/부옵션 프로퍼티 ID → 축약 표시명 매핑
const PROP_SHORT = {
  FIGHT_PROP_HP: "HP",
  FIGHT_PROP_HP_PERCENT: "HP%",
  FIGHT_PROP_ATTACK: "공격력",
  FIGHT_PROP_ATTACK_PERCENT: "공%",
  FIGHT_PROP_DEFENSE: "방어력",
  FIGHT_PROP_DEFENSE_PERCENT: "방%",
  FIGHT_PROP_CHARGE_EFFICIENCY: "원충%",
  FIGHT_PROP_ELEMENT_MASTERY: "원마",
  FIGHT_PROP_CRITICAL: "치확%",
  FIGHT_PROP_CRITICAL_HURT: "치피%",
  FIGHT_PROP_HEAL_ADD: "치유%",
  FIGHT_PROP_PHYSICAL_ADD_HURT: "물리피해%",
  FIGHT_PROP_FIRE_ADD_HURT: "불피해%",
  FIGHT_PROP_ELEC_ADD_HURT: "번개피해%",
  FIGHT_PROP_WATER_ADD_HURT: "물피해%",
  FIGHT_PROP_GRASS_ADD_HURT: "풀피해%",
  FIGHT_PROP_WIND_ADD_HURT: "바람피해%",
  FIGHT_PROP_ROCK_ADD_HURT: "바위피해%",
  FIGHT_PROP_ICE_ADD_HURT: "얼음피해%"
};

// 원소별 카드 배경 글로우 포인트 컬러
const ELEMENT_ACCENTS = {
  "불": "#e86e4b",
  "물": "#4f9ce8",
  "바람": "#52c7a4",
  "번개": "#b47ef0",
  "풀": "#7bc754",
  "얼음": "#7ecfed",
  "바위": "#e3b34b"
};

// 사용자 활성 테마(라이트/다크 + 9종 국가 테마)별 빌드 카드 캔버스 팔레트
const BUILD_CARD_DARK_PALETTES = {
  default: {
    bg: ["#0b1428", "#152544", "#1e3456"],
    frame: "#c69d58",
    innerFrame: "rgba(218, 189, 130, 0.32)",
    cardBg: "rgba(17, 30, 54, 0.78)",
    portraitBg: "rgba(9, 17, 36, 0.52)",
    weaponBg: "rgba(29, 49, 84, 0.85)",
    slotBg: "rgba(26, 44, 77, 0.80)",
    rowEven: "rgba(25, 42, 74, 0.70)",
    rowOdd: "rgba(20, 35, 62, 0.55)",
    border: "rgba(148, 180, 224, 0.32)",
    inkMain: "#f3f6fc",
    inkSub: "#a8bdd8",
    gold: "#ebbf6e",
    crit: "#f5c86b",
    badgeBg: "#ebbf6e",
    badgeInk: "#15233d",
    scrimEnd: "rgba(6, 12, 28, 0.92)",
    highCv: "#52c7a4",
    auraAlpha: "44"
  },
  mondstadt: {
    bg: ["#041317", "#09252b", "#185156"],
    frame: "#68e0b8",
    innerFrame: "rgba(104, 224, 184, 0.32)",
    cardBg: "rgba(14, 38, 43, 0.82)",
    portraitBg: "rgba(7, 24, 28, 0.56)",
    weaponBg: "rgba(21, 60, 67, 0.86)",
    slotBg: "rgba(19, 51, 57, 0.82)",
    rowEven: "rgba(21, 56, 62, 0.72)",
    rowOdd: "rgba(15, 42, 47, 0.58)",
    border: "rgba(100, 224, 184, 0.42)",
    inkMain: "#eefcf7",
    inkSub: "#9ed6c5",
    gold: "#68e0b8",
    crit: "#9af5d8",
    badgeBg: "#68e0b8",
    badgeInk: "#07241d",
    scrimEnd: "rgba(4, 18, 21, 0.92)",
    highCv: "#9ff7d6",
    auraAlpha: "42"
  },
  liyue: {
    bg: ["#120b05", "#24160a", "#4d3015"],
    frame: "#f0ba5a",
    innerFrame: "rgba(242, 188, 92, 0.34)",
    cardBg: "rgba(34, 22, 12, 0.82)",
    portraitBg: "rgba(20, 12, 6, 0.56)",
    weaponBg: "rgba(54, 36, 20, 0.86)",
    slotBg: "rgba(43, 28, 16, 0.82)",
    rowEven: "rgba(49, 32, 18, 0.72)",
    rowOdd: "rgba(38, 24, 13, 0.58)",
    border: "rgba(242, 188, 92, 0.44)",
    inkMain: "#fff8ec",
    inkSub: "#d6b892",
    gold: "#f0ba5a",
    crit: "#ffd47d",
    badgeBg: "#f0ba5a",
    badgeInk: "#241405",
    scrimEnd: "rgba(16, 9, 4, 0.92)",
    highCv: "#7ae0a8",
    auraAlpha: "42"
  },
  inazuma: {
    bg: ["#0d061c", "#1c0f38", "#3f216e"],
    frame: "#cf96ff",
    innerFrame: "rgba(207, 150, 255, 0.34)",
    cardBg: "rgba(27, 16, 51, 0.82)",
    portraitBg: "rgba(15, 8, 31, 0.56)",
    weaponBg: "rgba(44, 27, 79, 0.86)",
    slotBg: "rgba(35, 21, 64, 0.82)",
    rowEven: "rgba(40, 24, 72, 0.72)",
    rowOdd: "rgba(30, 18, 56, 0.58)",
    border: "rgba(204, 146, 255, 0.44)",
    inkMain: "#f8f2ff",
    inkSub: "#c5aee3",
    gold: "#cf96ff",
    crit: "#eabfff",
    badgeBg: "#cf96ff",
    badgeInk: "#1b0a33",
    scrimEnd: "rgba(12, 5, 26, 0.92)",
    highCv: "#78e0b8",
    auraAlpha: "44"
  },
  sumeru: {
    bg: ["#05140d", "#0b2619", "#1a5236"],
    frame: "#8be072",
    innerFrame: "rgba(139, 224, 114, 0.32)",
    cardBg: "rgba(15, 38, 25, 0.82)",
    portraitBg: "rgba(7, 22, 13, 0.56)",
    weaponBg: "rgba(26, 63, 42, 0.86)",
    slotBg: "rgba(21, 51, 34, 0.82)",
    rowEven: "rgba(23, 56, 37, 0.72)",
    rowOdd: "rgba(17, 42, 28, 0.58)",
    border: "rgba(132, 224, 116, 0.42)",
    inkMain: "#f2fbf0",
    inkSub: "#a8cfa6",
    gold: "#8be072",
    crit: "#b7f598",
    badgeBg: "#8be072",
    badgeInk: "#08240e",
    scrimEnd: "rgba(5, 18, 10, 0.92)",
    highCv: "#a8f285",
    auraAlpha: "42"
  },
  fontaine: {
    bg: ["#040d1f", "#091d40", "#174685"],
    frame: "#74c2ff",
    innerFrame: "rgba(116, 194, 255, 0.34)",
    cardBg: "rgba(14, 31, 61, 0.82)",
    portraitBg: "rgba(6, 16, 36, 0.56)",
    weaponBg: "rgba(24, 52, 99, 0.86)",
    slotBg: "rgba(19, 41, 79, 0.82)",
    rowEven: "rgba(21, 46, 88, 0.72)",
    rowOdd: "rgba(16, 35, 68, 0.58)",
    border: "rgba(108, 186, 255, 0.44)",
    inkMain: "#f1f7ff",
    inkSub: "#a4c4e6",
    gold: "#74c2ff",
    crit: "#a3d8ff",
    badgeBg: "#74c2ff",
    badgeInk: "#061b38",
    scrimEnd: "rgba(4, 12, 30, 0.92)",
    highCv: "#68e0b8",
    auraAlpha: "44"
  },
  natlan: {
    bg: ["#160605", "#2b0e0b", "#572017"],
    frame: "#ff8b54",
    innerFrame: "rgba(255, 139, 84, 0.34)",
    cardBg: "rgba(36, 16, 13, 0.82)",
    portraitBg: "rgba(22, 8, 6, 0.56)",
    weaponBg: "rgba(59, 28, 23, 0.86)",
    slotBg: "rgba(46, 21, 17, 0.82)",
    rowEven: "rgba(52, 24, 19, 0.72)",
    rowOdd: "rgba(40, 18, 15, 0.58)",
    border: "rgba(255, 134, 82, 0.44)",
    inkMain: "#fff4ee",
    inkSub: "#deb0a0",
    gold: "#ff8b54",
    crit: "#ffb37c",
    badgeBg: "#ff8b54",
    badgeInk: "#2b0904",
    scrimEnd: "rgba(20, 6, 5, 0.92)",
    highCv: "#6ad8a8",
    auraAlpha: "44"
  },
  snezhnaya: {
    bg: ["#05111c", "#0b2236", "#1b4b70"],
    frame: "#86e0ff",
    innerFrame: "rgba(134, 224, 255, 0.34)",
    cardBg: "rgba(15, 35, 54, 0.82)",
    portraitBg: "rgba(6, 18, 30, 0.56)",
    weaponBg: "rgba(25, 57, 84, 0.86)",
    slotBg: "rgba(20, 46, 69, 0.82)",
    rowEven: "rgba(23, 52, 77, 0.72)",
    rowOdd: "rgba(17, 39, 59, 0.58)",
    border: "rgba(134, 224, 255, 0.44)",
    inkMain: "#f2faff",
    inkSub: "#a8cce0",
    gold: "#86e0ff",
    crit: "#b5ecff",
    badgeBg: "#86e0ff",
    badgeInk: "#062133",
    scrimEnd: "rgba(4, 15, 26, 0.92)",
    highCv: "#72e8c0",
    auraAlpha: "44"
  },
  nodkrai: {
    bg: ["#050d1a", "#0a1b30", "#184261"],
    frame: "#7ce6f5",
    innerFrame: "rgba(124, 230, 245, 0.34)",
    cardBg: "rgba(13, 30, 48, 0.82)",
    portraitBg: "rgba(5, 15, 28, 0.56)",
    weaponBg: "rgba(22, 50, 74, 0.86)",
    slotBg: "rgba(18, 40, 62, 0.82)",
    rowEven: "rgba(20, 46, 70, 0.72)",
    rowOdd: "rgba(15, 34, 54, 0.58)",
    border: "rgba(124, 230, 242, 0.44)",
    inkMain: "#eefbfe",
    inkSub: "#9ed0db",
    gold: "#7ce6f5",
    crit: "#a8f1fc",
    badgeBg: "#7ce6f5",
    badgeInk: "#052029",
    scrimEnd: "rgba(4, 12, 24, 0.92)",
    highCv: "#74e8be",
    auraAlpha: "44"
  }
};

const BUILD_CARD_LIGHT_PALETTES = {
  default: {
    bg: ["#dbeafd", "#ecf4fe", "#f8fbff"],
    frame: "#3576bd",
    innerFrame: "rgba(53, 118, 189, 0.30)",
    cardBg: "rgba(255, 255, 255, 0.90)",
    portraitBg: "rgba(224, 237, 252, 0.65)",
    weaponBg: "#e7f1fc",
    slotBg: "#edf4fc",
    rowEven: "#f5f9ff",
    rowOdd: "#e8f1fb",
    border: "rgba(142, 183, 226, 0.78)",
    inkMain: "#192b45",
    inkSub: "#4e6787",
    gold: "#2c6cb6",
    crit: "#b56e12",
    badgeBg: "#245086",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(20, 40, 68, 0.86)",
    highCv: "#1b8a64",
    auraAlpha: "32"
  },
  mondstadt: {
    bg: ["#cbeee2", "#e4f6f0", "#f3fbf8"],
    frame: "#2c7a64",
    innerFrame: "rgba(44, 122, 100, 0.28)",
    cardBg: "rgba(250, 254, 252, 0.90)",
    portraitBg: "rgba(210, 240, 229, 0.65)",
    weaponBg: "#def2eb",
    slotBg: "#e6f6f0",
    rowEven: "#f2fbf7",
    rowOdd: "#e2f3ec",
    border: "rgba(144, 204, 184, 0.78)",
    inkMain: "#1d3c34",
    inkSub: "#476d62",
    gold: "#1d8a69",
    crit: "#13684e",
    badgeBg: "#195d4a",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(15, 48, 39, 0.86)",
    highCv: "#117a59",
    auraAlpha: "34"
  },
  liyue: {
    bg: ["#f2dcb3", "#f8ebd2", "#fdf7eb"],
    frame: "#9a5a1c",
    innerFrame: "rgba(154, 90, 28, 0.28)",
    cardBg: "rgba(255, 251, 242, 0.90)",
    portraitBg: "rgba(242, 224, 188, 0.65)",
    weaponBg: "#f2e0bc",
    slotBg: "#f7ead0",
    rowEven: "#fdf7ea",
    rowOdd: "#f3e5c8",
    border: "rgba(220, 184, 126, 0.78)",
    inkMain: "#482c14",
    inkSub: "#7a5837",
    gold: "#c27816",
    crit: "#995508",
    badgeBg: "#5a2c10",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(56, 32, 14, 0.86)",
    highCv: "#1b855e",
    auraAlpha: "34"
  },
  inazuma: {
    bg: ["#e5d0f7", "#f1e4fc", "#f9f3fe"],
    frame: "#6f3ea1",
    innerFrame: "rgba(111, 62, 161, 0.28)",
    cardBg: "rgba(252, 249, 255, 0.90)",
    portraitBg: "rgba(228, 208, 246, 0.65)",
    weaponBg: "#eadcf8",
    slotBg: "#f1e6fb",
    rowEven: "#f9f4fe",
    rowOdd: "#ede0f9",
    border: "rgba(204, 178, 232, 0.78)",
    inkMain: "#34214d",
    inkSub: "#675085",
    gold: "#7e40bd",
    crit: "#5d2994",
    badgeBg: "#44246d",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(38, 20, 62, 0.86)",
    highCv: "#1b8a64",
    auraAlpha: "34"
  },
  sumeru: {
    bg: ["#cfeac2", "#e3f4da", "#f3faee"],
    frame: "#3a7538",
    innerFrame: "rgba(58, 117, 56, 0.28)",
    cardBg: "rgba(249, 253, 245, 0.90)",
    portraitBg: "rgba(214, 236, 202, 0.65)",
    weaponBg: "#e0f0d6",
    slotBg: "#e9f5e2",
    rowEven: "#f4faf0",
    rowOdd: "#e4f2dc",
    border: "rgba(170, 210, 154, 0.78)",
    inkMain: "#223d23",
    inkSub: "#4d6e4c",
    gold: "#2f853b",
    crit: "#22632b",
    badgeBg: "#1d5028",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(20, 48, 24, 0.86)",
    highCv: "#1d7a47",
    auraAlpha: "34"
  },
  fontaine: {
    bg: ["#cae3fa", "#e2f0fd", "#f2f8ff"],
    frame: "#2865a8",
    innerFrame: "rgba(40, 101, 168, 0.28)",
    cardBg: "rgba(249, 252, 255, 0.90)",
    portraitBg: "rgba(210, 230, 249, 0.65)",
    weaponBg: "#dcecfa",
    slotBg: "#e6f1fc",
    rowEven: "#f3f9ff",
    rowOdd: "#e2effc",
    border: "rgba(168, 204, 238, 0.78)",
    inkMain: "#1b3454",
    inkSub: "#4a688a",
    gold: "#1d6ec4",
    crit: "#135196",
    badgeBg: "#163f73",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(16, 38, 68, 0.86)",
    highCv: "#168565",
    auraAlpha: "34"
  },
  natlan: {
    bg: ["#f7d1bf", "#fae3d7", "#fdf3ed"],
    frame: "#a63d20",
    innerFrame: "rgba(166, 61, 32, 0.28)",
    cardBg: "rgba(255, 250, 246, 0.90)",
    portraitBg: "rgba(245, 212, 196, 0.65)",
    weaponBg: "#f6dcd0",
    slotBg: "#fae7de",
    rowEven: "#fdf5f0",
    rowOdd: "#f7e2d7",
    border: "rgba(232, 178, 152, 0.78)",
    inkMain: "#472116",
    inkSub: "#7d4a3a",
    gold: "#c94620",
    crit: "#9c2f10",
    badgeBg: "#752310",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(58, 20, 12, 0.86)",
    highCv: "#1b855e",
    auraAlpha: "34"
  },
  snezhnaya: {
    bg: ["#cde6f5", "#e2f1fa", "#f2f9fd"],
    frame: "#3d799c",
    innerFrame: "rgba(61, 121, 156, 0.28)",
    cardBg: "rgba(248, 252, 255, 0.90)",
    portraitBg: "rgba(212, 233, 245, 0.65)",
    weaponBg: "#dfeef6",
    slotBg: "#e8f3fa",
    rowEven: "#f4fafd",
    rowOdd: "#e4f0f8",
    border: "rgba(176, 212, 232, 0.78)",
    inkMain: "#1c3a4f",
    inkSub: "#4e6e85",
    gold: "#227ea6",
    crit: "#175c7a",
    badgeBg: "#1c4966",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(18, 42, 60, 0.86)",
    highCv: "#168565",
    auraAlpha: "34"
  },
  nodkrai: {
    bg: ["#c4e8f0", "#dcf2f7", "#eff9fb"],
    frame: "#2c7a8f",
    innerFrame: "rgba(44, 122, 143, 0.28)",
    cardBg: "rgba(246, 252, 254, 0.90)",
    portraitBg: "rgba(206, 235, 242, 0.65)",
    weaponBg: "#daf0f6",
    slotBg: "#e4f5f9",
    rowEven: "#f2fbfd",
    rowOdd: "#e0f2f6",
    border: "rgba(154, 212, 224, 0.78)",
    inkMain: "#173442",
    inkSub: "#476c7a",
    gold: "#1d8299",
    crit: "#135c70",
    badgeBg: "#164c5e",
    badgeInk: "#ffffff",
    scrimEnd: "rgba(12, 36, 48, 0.86)",
    highCv: "#168565",
    auraAlpha: "34"
  }
};

// 현재 사용자가 사용 중인 앱 테마(라이트/다크 + 국가 테마) 또는 고정 '원소 별밤' 팔레트 반환
function resolveBuildCardPalette() {
  if (state.buildCardState.theme === "starlight") {
    return BUILD_CARD_DARK_PALETTES.default;
  }
  const isDark = document.documentElement.dataset.theme === "dark";
  const nation = document.documentElement.dataset.nation || state.nationPreference || "default";
  const pool = isDark ? BUILD_CARD_DARK_PALETTES : BUILD_CARD_LIGHT_PALETTES;
  return pool[nation] || pool.default;
}

// 빌드 카드 테마 버튼 라벨과 눌림 상태(aria-pressed)를 사용자 활성 테마에 맞춰 동기화
function syncBuildThemePills() {
  const isDark = document.documentElement.dataset.theme === "dark";
  const nation = document.documentElement.dataset.nation || state.nationPreference || "default";
  const nationMeta = NATION_THEMES[nation] || NATION_THEMES.default;
  const userLabelEl = document.getElementById("build-card-user-theme-label");
  if (userLabelEl) {
    userLabelEl.textContent = `현재 테마 (${nationMeta.shortLabel} · ${isDark ? "다크" : "라이트"})`;
  }
  const activeMode = state.buildCardState.theme === "starlight" ? "starlight" : "user";
  document.querySelectorAll(".build-theme-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", String((pill.dataset.buildTheme || "user") === activeMode));
  });
}

// CORS 이미지 Promise 캐시 및 최신 비동기 렌더 취소용 시퀀스 번호
const buildImageCache = new Map();
let buildRenderSeq = 0;
let activeRenderPromise = null;

// 캔버스 오염(tainted canvas)을 방지하기 위해 CORS 쿼리 파라미터와 3.5초 타임아웃으로 이미지 로드
function loadCorsImage(url) {
  if (!url) return Promise.resolve(null);
  if (buildImageCache.has(url)) return buildImageCache.get(url);

  const corsUrl = /^https?:\/\//i.test(url)
    ? `${url}${url.includes("?") ? "&" : "?"}tvcors=1`
    : url;

  const prom = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => {
      buildImageCache.delete(url);
      resolve(null);
    }, 3500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      buildImageCache.delete(url);
      resolve(null);
    };
    img.src = corsUrl;
  });
  buildImageCache.set(url, prom);
  return prom;
}

// 고정 수치 스탯은 정수로, 백분율 스탯은 소수점 1자리 '%' 형식으로 포매팅
function formatPropValue(prop, val) {
  const num = Number(val || 0);
  if (prop === "FIGHT_PROP_HP" || prop === "FIGHT_PROP_ATTACK" || prop === "FIGHT_PROP_DEFENSE" || prop === "FIGHT_PROP_ELEMENT_MASTERY") {
    return String(Math.round(num));
  }
  return `${num.toFixed(1)}%`;
}

/**
 * Enka.Network 아바타 객체(`fightPropMap`, `equipList` 등)를 빌드 카드 상태 구조로 파싱합니다.
 * 각 성유물의 치명타 확률*2 + 치명타 피해로 부위별 치명가치(CV)를 함께 산출합니다.
 */
export function parseEnkaAvatarToBuild(avatar, playerInfo = {}) {
  const avatarId = String(avatar?.avatarId ?? avatar?.avatarID ?? "");
  const matched = findCharacterByNameOrId(avatarId);
  const fp = avatar?.fightPropMap || {};

  const hp = Math.round(Number(fp["2000"] || 0)) || 18000;
  const atk = Math.round(Number(fp["2001"] || 0)) || 1800;
  const def = Math.round(Number(fp["2002"] || 0)) || 750;
  const em = Math.round(Number(fp["28"] || 0));
  const cr = Number((Number(fp["20"] || 0.05) * 100).toFixed(1));
  const cd = Number((Number(fp["22"] || 0.5) * 100).toFixed(1));
  const er = Number((Number(fp["23"] || 1.0) * 100).toFixed(1));

  const dmgKeys = ["30", "40", "41", "42", "43", "44", "45", "46"];
  const maxElem = Math.max(...dmgKeys.map((k) => Number(fp[k] || 0) * 100), 0);
  const elemDmg = Number(maxElem.toFixed(1));

  const level = Number(avatar?.propMap?.["4001"]?.val || avatar?.level || 90);
  const constellation = Array.isArray(avatar?.talentIdList) ? avatar.talentIdList.length : Number(avatar?.constellation || 0);

  const equipList = Array.isArray(avatar?.equipList) ? avatar.equipList : [];
  const weaponEquip = equipList.find((e) => e?.flat?.itemType === "ITEM_WEAPON" || e?.weapon);
  const weaponMeta = weaponEquip?.itemId ? state.weaponById.get(String(weaponEquip.itemId)) : null;
  const weaponName = weaponMeta?.name || (weaponEquip?.itemId ? `무기 #${weaponEquip.itemId}` : "장착 무기");
  const weaponLevel = Number(weaponEquip?.weapon?.level || 90);
  const affixVals = Object.values(weaponEquip?.weapon?.affixMap || {});
  const weaponRefine = Math.min(5, Math.max(1, Number(affixVals[0] ?? 0) + 1));

  const artifactDiag = analyzeCharacterArtifacts(avatar);
  const pieceMap = new Map(artifactDiag.pieces.map((p) => [p.equipType, p]));

  const artifacts = equipList
    .filter((e) => e?.flat?.itemType === "ITEM_RELIQUARY" || e?.reliquary)
    .map((e) => {
      const flat = e.flat || {};
      const slot = SLOT_LABELS[flat.equipType] || "성유물";
      const pieceLv = Math.min(20, Math.max(0, Number(e.reliquary?.level || 1) - 1));
      const mainProp = flat.reliquaryMainstat?.mainPropId || "";
      const mainVal = flat.reliquaryMainstat?.statValue ?? 0;
      const subs = Array.isArray(flat.reliquarySubstats) ? flat.reliquarySubstats : [];
      const diagPiece = pieceMap.get(flat.equipType);

      let pieceCv = 0;
      const subItems = subs.map((s) => {
        const pId = s?.appendPropId || "";
        const sVal = Number(s?.statValue || 0);
        if (pId === "FIGHT_PROP_CRITICAL") pieceCv += sVal * 2;
        if (pId === "FIGHT_PROP_CRITICAL_HURT") pieceCv += sVal;
        return {
          label: PROP_SHORT[pId] || pId,
          valueText: formatPropValue(pId, sVal)
        };
      });

      return {
        slot,
        level: pieceLv,
        mainLabel: PROP_SHORT[mainProp] || "주옵",
        mainValue: formatPropValue(mainProp, mainVal),
        subs: subItems,
        cv: Number(pieceCv.toFixed(1)),
        grade: diagPiece?.grade || "",
        effectiveRv: diagPiece?.effectiveRv || 0
      };
    });

  return {
    mode: "enka",
    charId: matched ? matched.id : avatarId,
    nickname: playerInfo?.nickname || state.enkaProfile?.uid || "",
    level,
    constellation,
    weaponName,
    weaponLevel,
    weaponRefine,
    hp,
    atk,
    def,
    em,
    cr,
    cd,
    er,
    elemDmg,
    artifactSet: artifacts.length ? `성유물 ${artifacts.length}부위 장착` : "성유물 정보 없음",
    artifacts,
    artifactDiag
  };
}

/** 파싱된 빌드 데이터를 상태에 반영하고 입력 폼과 캔버스를 즉시 갱신합니다. */
export function applyBuildToState(parsed) {
  Object.assign(state.buildCardState, parsed);
  syncBuildInputsFromState();
  syncBuildDiagStrip();
  renderBuildCardCanvas();
}

function syncBuildDiagStrip() {
  const strip = document.getElementById("build-card-diag-strip");
  if (!strip) return;
  const diag = state.buildCardState?.artifactDiag;
  if (!diag || !Array.isArray(state.buildCardState?.artifacts) || state.buildCardState.artifacts.length === 0) {
    strip.hidden = true;
    strip.textContent = "";
    return;
  }
  strip.hidden = false;
  strip.textContent = `✦ 성유물 종합 ${diag.overallGrade} 등급 · 총 ${diag.totalCv} CV · 유효 RV ${diag.totalEffectiveRv}% (${diag.totalEffectiveRolls}회) · ${diag.adviceText}`;
}

/** 현재 `state.buildCardState` 값을 모달 내 입력 필드들에 동기화합니다. */
export function syncBuildInputsFromState() {
  const bs = state.buildCardState;
  if (dom.buildCardCharSelect && bs.charId) dom.buildCardCharSelect.value = bs.charId;
  if (dom.buildCardLevelInput) dom.buildCardLevelInput.value = String(bs.level);
  if (dom.buildCardConstSelect) dom.buildCardConstSelect.value = String(bs.constellation);
  if (dom.buildCardWeaponInput) dom.buildCardWeaponInput.value = bs.weaponName;
  if (dom.buildCardWeaponLvInput) dom.buildCardWeaponLvInput.value = String(bs.weaponLevel);
  if (dom.buildCardWeaponRefSelect) dom.buildCardWeaponRefSelect.value = String(bs.weaponRefine);
  if (dom.buildCardHpInput) dom.buildCardHpInput.value = String(bs.hp);
  if (dom.buildCardAtkInput) dom.buildCardAtkInput.value = String(bs.atk);
  if (dom.buildCardDefInput) dom.buildCardDefInput.value = String(bs.def);
  if (dom.buildCardEmInput) dom.buildCardEmInput.value = String(bs.em);
  if (dom.buildCardCrInput) dom.buildCardCrInput.value = String(bs.cr);
  if (dom.buildCardCdInput) dom.buildCardCdInput.value = String(bs.cd);
  if (dom.buildCardErInput) dom.buildCardErInput.value = String(bs.er);
  if (dom.buildCardElemInput) dom.buildCardElemInput.value = String(bs.elemDmg);
  if (dom.buildCardSetInput) dom.buildCardSetInput.value = bs.artifactSet;
  if (dom.buildCardNicknameInput) dom.buildCardNicknameInput.value = bs.nickname;
}

/** 모달 내 입력 필드 값을 범위 제한과 함께 `state.buildCardState`로 읽어옵니다. */
export function readBuildInputsToState() {
  const bs = state.buildCardState;
  const clampNum = (raw, fallback, min = 0, max = Infinity) => {
    const val = String(raw ?? "").trim();
    if (!val) return fallback;
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };
  if (dom.buildCardCharSelect?.value) bs.charId = dom.buildCardCharSelect.value;
  bs.level = clampNum(dom.buildCardLevelInput?.value, bs.level || 90, 1, 90);
  bs.constellation = clampNum(dom.buildCardConstSelect?.value, 0, 0, 6);
  bs.weaponName = (dom.buildCardWeaponInput?.value || "").trim();
  bs.weaponLevel = clampNum(dom.buildCardWeaponLvInput?.value, bs.weaponLevel || 90, 1, 90);
  bs.weaponRefine = clampNum(dom.buildCardWeaponRefSelect?.value, 1, 1, 5);
  bs.hp = clampNum(dom.buildCardHpInput?.value, 0, 0);
  bs.atk = clampNum(dom.buildCardAtkInput?.value, 0, 0);
  bs.def = clampNum(dom.buildCardDefInput?.value, 0, 0);
  bs.em = clampNum(dom.buildCardEmInput?.value, 0, 0);
  bs.cr = clampNum(dom.buildCardCrInput?.value, 0, 0, 300);
  bs.cd = clampNum(dom.buildCardCdInput?.value, 0, 0, 500);
  bs.er = clampNum(dom.buildCardErInput?.value, 0, 0, 400);
  bs.elemDmg = clampNum(dom.buildCardElemInput?.value, 0, 0, 300);
  bs.artifactSet = (dom.buildCardSetInput?.value || "").trim();
  bs.nickname = (dom.buildCardNicknameInput?.value || "").trim();
}

/** 도감 캐릭터 목록으로 빌드 카드 캐릭터 선택 드롭다운을 채웁니다. */
export function refreshBuildCardCatalog() {
  if (!dom.buildCardCharSelect) return;
  const prev = dom.buildCardCharSelect.value || state.buildCardState.charId;
  dom.buildCardCharSelect.replaceChildren();
  const seen = new Set();
  state.characters.forEach((c) => {
    const key = c.id;
    if (!key || seen.has(key)) return;
    seen.add(key);
    dom.buildCardCharSelect.add(new Option(`${c.name} (${c.vision || "원소"} · ${c.rarity}★)`, key));
  });
  if (prev && seen.has(prev)) {
    dom.buildCardCharSelect.value = prev;
  } else if (state.characters.length > 0) {
    const nowSec = Math.floor(Date.now() / 1000);
    const isTraveler = (c) => c.baseId === "10000005" || c.baseId === "10000007";
    const defaultChar =
      state.characters.find((c) => !isTraveler(c) && !c.beta && (!c.release || c.release <= nowSec)) ||
      state.characters.find((c) => !isTraveler(c)) ||
      state.characters[0];
    state.buildCardState.charId = defaultChar.id;
    dom.buildCardCharSelect.value = defaultChar.id;
  }
  if (dom.buildCardDialog?.open && state.characters.length > 0) {
    renderBuildCardCanvas();
  }
}

/** UID로 Enka.Network 프로필을 조회해 쇼케이스 캐릭터 목록과 첫 번째 캐릭터 빌드를 불러옵니다. */
export async function loadEnkaBuildProfile(uidRaw) {
  const uid = String(uidRaw || "").trim();
  if (!/^\d{6,10}$/.test(uid)) {
    setCloudFeedback(dom.buildCardFeedback, "UID는 숫자 6~10자리로 입력해 주세요.", "error");
    return;
  }
  if (dom.buildCardEnkaLoadBtn) dom.buildCardEnkaLoadBtn.disabled = true;
  setCloudFeedback(dom.buildCardFeedback, `UID ${uid} 빌드 정보를 Enka.Network에서 불러오는 중...`, "");
  try {
    const data = await fetchEnkaUidProfile(uid, {
      customProxyUrl: dom.wishProxyUrlInput?.value || state.cloudSettings.wishProxyUrl || "",
      localServerMode: state.detectedServerMode
    });
    state.cloudSettings.lastEnkaUid = uid;
    saveCloudSettings();
    if (dom.accountUid && !dom.accountUid.value) dom.accountUid.value = uid;
    const avatars = Array.isArray(data?.avatarInfoList) ? data.avatarInfoList : [];
    if (!avatars.length) {
      throw new Error("공개된 상세 쇼케이스 캐릭터가 없습니다. 인게임에서 '캐릭터 상세 정보 공개'를 켜 주세요.");
    }
    state.enkaProfile = { uid, playerInfo: data.playerInfo || {}, avatars };
    populateEnkaAvatarDropdown(0);
    applyBuildToState(parseEnkaAvatarToBuild(avatars[0], data.playerInfo));
    setCloudFeedback(dom.buildCardFeedback, `${avatars.length}명의 쇼케이스 빌드 데이터를 불러왔습니다!`, "success");
  } catch (err) {
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "Enka 조회 실패", "error");
  } finally {
    if (dom.buildCardEnkaLoadBtn) dom.buildCardEnkaLoadBtn.disabled = false;
  }
}

// 조회된 Enka 쇼케이스 캐릭터 선택 드롭다운 채우기
function populateEnkaAvatarDropdown(selectedIndex = 0) {
  const avatars = state.enkaProfile?.avatars || [];
  if (!dom.buildCardEnkaSelectWrap || !dom.buildCardEnkaSelect) return;
  if (!avatars.length) {
    dom.buildCardEnkaSelectWrap.hidden = true;
    return;
  }
  dom.buildCardEnkaSelectWrap.hidden = false;
  dom.buildCardEnkaSelect.replaceChildren();
  avatars.forEach((av, idx) => {
    const matched = findCharacterByNameOrId(String(av.avatarId ?? av.avatarID ?? ""));
    const lv = av?.propMap?.["4001"]?.val || av?.level || "";
    dom.buildCardEnkaSelect.add(new Option(`${matched?.name || `캐릭터 ${idx + 1}`}${lv ? ` (Lv.${lv})` : ""}`, String(idx)));
  });
  const safeIdx = Math.min(Math.max(0, selectedIndex), avatars.length - 1);
  dom.buildCardEnkaSelect.value = String(safeIdx);
}

/**
 * 캐릭터 일러스트, 무기·8대 전투 스탯, 장착 성유물 5부위 요약 및 총 치명가치(CV)를 2x 해상도 캔버스에 그립니다.
 * 텍스트·레이아웃을 먼저 그린 뒤 CORS 가챠 일러스트를 비동기로 로드해 덮어 그립니다.
 */
export function renderBuildCardCanvas({ skipImage = false } = {}) {
  syncBuildThemePills();
  if (!dom.buildCardCanvas) return Promise.resolve();
  const renderToken = ++buildRenderSeq;
  const run = (async () => {
    try {
      if (document.fonts?.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 150))]);
      }
    } catch {
      // 웹폰트 대기 실패 시 기본 폰트로 진행
    }
    if (renderToken !== buildRenderSeq) return;

    const canvas = dom.buildCardCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bs = state.buildCardState;
    const char = findCharacterByNameOrId(bs.charId) || state.characters[0] || null;
    const pal = resolveBuildCardPalette();
    const accent = ELEMENT_ACCENTS[char?.vision] || "#e5bf75";

    const drawCard = (splashImg) => {
      if (renderToken !== buildRenderSeq) return;
      const SCALE = 2;
      const W = 1200;
      const H = 630;
      if (canvas.width !== W * SCALE) canvas.width = W * SCALE;
      if (canvas.height !== H * SCALE) canvas.height = H * SCALE;

      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, pal.bg[0]);
      bgGrad.addColorStop(0.55, pal.bg[1]);
      bgGrad.addColorStop(1, pal.bg[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      const aura = ctx.createRadialGradient(210, 290, 20, 210, 290, 320);
      aura.addColorStop(0, `${accent}${pal.auraAlpha}`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 16);
      ctx.stroke();

      ctx.strokeStyle = pal.innerFrame;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 12);
      ctx.stroke();

      const { cardBg, border: cardBorder, inkMain, inkSub } = pal;

      // 좌측 영역: 캐릭터 가챠 일러스트 / 원소·돌파·레벨 오버레이
      drawRoundedRect(ctx, 42, 42, 340, 546, 14);
      ctx.fillStyle = pal.portraitBg;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.save();
      drawRoundedRect(ctx, 42, 42, 340, 546, 14);
      ctx.clip();
      if (splashImg) {
        const scale = Math.max(340 / splashImg.width, 546 / splashImg.height) * 1.12;
        const dw = splashImg.width * scale;
        const dh = splashImg.height * scale;
        ctx.drawImage(splashImg, 42 + (340 - dw) / 2, 42 + (546 - dh) / 2 - 12, dw, dh);
      } else {
        ctx.fillStyle = accent;
        ctx.font = '700 84px "Noto Serif KR", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("✦", 212, 295);
      }
      const bottomScrim = ctx.createLinearGradient(0, 410, 0, 588);
      bottomScrim.addColorStop(0, "rgba(0,0,0,0)");
      bottomScrim.addColorStop(1, pal.scrimEnd);
      ctx.fillStyle = bottomScrim;
      ctx.fillRect(42, 410, 340, 178);
      ctx.restore();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffe5a8";
      ctx.font = '700 13px "Noto Sans KR", sans-serif';
      ctx.fillText(`${char?.vision || "티바트"} · ${char?.weapon || "캐릭터"} · ${bs.constellation}돌파`, 62, 514);

      ctx.fillStyle = "#ffffff";
      ctx.font = '700 32px "Noto Serif KR", "Noto Sans KR", sans-serif';
      ctx.fillText(truncateCanvasText(ctx, char?.rawName || char?.name || "여행자 빌드", 250), 62, 550);

      ctx.textAlign = "right";
      ctx.fillStyle = "#f4d38c";
      ctx.font = '700 18px "Noto Sans KR", sans-serif';
      ctx.fillText(`Lv.${bs.level}`, 362, 550);
      ctx.textAlign = "left";

      // 중앙 영역: 장착 무기 및 8대 주요 스탯 테이블
      drawRoundedRect(ctx, 400, 42, 346, 546, 14);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = pal.gold;
      ctx.font = '700 12px "Noto Sans KR", sans-serif';
      ctx.fillText("WEAPON & ATTRIBUTES", 422, 68);

      drawRoundedRect(ctx, 420, 86, 306, 66, 10);
      ctx.fillStyle = pal.weaponBg;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.stroke();
      ctx.fillStyle = inkMain;
      ctx.font = '700 17px "Noto Sans KR", sans-serif';
      ctx.fillText(truncateCanvasText(ctx, bs.weaponName || "장착 무기 미입력", 220), 436, 110);
      ctx.fillStyle = inkSub;
      ctx.font = '600 13px "Noto Sans KR", sans-serif';
      ctx.fillText(truncateCanvasText(ctx, `Lv.${bs.weaponLevel} · ${bs.weaponRefine}재련 · ${bs.artifactSet || "성유물"}`, 276), 436, 134);

      const statRows = [
        ["HP (체력)", formatNumber(bs.hp)],
        ["공격력 (ATK)", formatNumber(bs.atk)],
        ["방어력 (DEF)", formatNumber(bs.def)],
        ["원소 마스터리", formatNumber(bs.em)],
        ["치명타 확률", `${Number(bs.cr).toFixed(1)}%`],
        ["치명타 피해", `${Number(bs.cd).toFixed(1)}%`],
        ["원소 충전 효율", `${Number(bs.er).toFixed(1)}%`],
        ["원소/물리 피해", `${Number(bs.elemDmg).toFixed(1)}%`]
      ];

      statRows.forEach(([label, val], idx) => {
        const sy = 172 + idx * 47;
        drawRoundedRect(ctx, 420, sy, 306, 39, 8);
        ctx.fillStyle = idx % 2 === 0 ? pal.rowEven : pal.rowOdd;
        ctx.fill();

        ctx.fillStyle = inkSub;
        ctx.font = '600 14px "Noto Sans KR", sans-serif';
        ctx.fillText(label, 436, sy + 20);

        ctx.textAlign = "right";
        ctx.fillStyle = idx === 4 || idx === 5 ? pal.crit : inkMain;
        ctx.font = '700 16px "Noto Sans KR", sans-serif';
        ctx.fillText(val, 710, sy + 20);
        ctx.textAlign = "left";
      });

      // 우측 영역: 장착 성유물 5부위 요약 및 총 치명가치(CV) 배지
      drawRoundedRect(ctx, 764, 42, 394, 546, 14);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const artifacts = Array.isArray(bs.artifacts) ? bs.artifacts.slice(0, 5) : [];
      const totalCv = artifacts.reduce((sum, a) => sum + Number(a.cv || 0), 0);
      const estStatCv = Number((bs.cr * 2 + bs.cd - 60).toFixed(1));
      const shownCv = artifacts.length ? totalCv.toFixed(1) : Math.max(0, estStatCv).toFixed(1);

      ctx.fillStyle = inkMain;
      ctx.font = '700 18px "Noto Sans KR", sans-serif';
      ctx.fillText("✦ 장착 성유물 요약", 784, 72);

      drawRoundedRect(ctx, 998, 55, 142, 32, 999);
      ctx.fillStyle = pal.badgeBg;
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = pal.badgeInk;
      ctx.font = '700 13px "Noto Sans KR", sans-serif';
      ctx.fillText(`총 치명가치 ${shownCv}`, 1069, 71);
      ctx.textAlign = "left";

      if (artifacts.length > 0) {
        artifacts.forEach((art, idx) => {
          const ay = 100 + idx * 90;
          drawRoundedRect(ctx, 784, ay, 354, 80, 10);
          ctx.fillStyle = pal.slotBg;
          ctx.fill();
          ctx.strokeStyle = cardBorder;
          ctx.stroke();

          ctx.fillStyle = pal.gold;
          ctx.font = '700 12.5px "Noto Sans KR", sans-serif';
          ctx.fillText(`${art.slot} (+${art.level})`, 798, ay + 20);

          ctx.fillStyle = inkMain;
          ctx.font = '700 16px "Noto Sans KR", sans-serif';
          ctx.fillText(`${art.mainLabel} ${art.mainValue}`, 798, ay + 46);

          ctx.textAlign = "right";
          ctx.fillStyle = art.cv >= 35 ? pal.highCv : inkSub;
          ctx.font = '700 12px "Noto Sans KR", sans-serif';
          const gradeSuffix = art.grade ? ` · ${art.grade}` : "";
          ctx.fillText(`CV ${art.cv.toFixed(1)}${gradeSuffix}`, 1124, ay + 20);

          const subLine = art.subs.slice(0, 4).map((s) => `${s.label} ${s.valueText}`).join(" · ");
          ctx.fillStyle = inkSub;
          ctx.font = '500 11.5px "Noto Sans KR", sans-serif';
          ctx.fillText(truncateCanvasText(ctx, subLine, 210), 1124, ay + 52);
          ctx.textAlign = "left";
        });
      } else {
        drawRoundedRect(ctx, 784, 108, 354, 210, 12);
        ctx.fillStyle = pal.slotBg;
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = inkMain;
        ctx.font = '700 16px "Noto Sans KR", sans-serif';
        if (bs.mode === "enka") {
          ctx.fillText("인게임 '캐릭터 상세 정보 공개' 꺼짐", 961, 186);
          ctx.fillStyle = inkSub;
          ctx.font = '500 13px "Noto Sans KR", sans-serif';
          ctx.fillText("게임 내 진열장 상세 정보 공개가 꺼져 있어", 961, 218);
          ctx.fillText("장착 성유물과 세부 스탯을 불러오지 못했습니다.", 961, 240);
        } else {
          ctx.fillText("직접 입력 모드 / Enka 미연동", 961, 186);
          ctx.fillStyle = inkSub;
          ctx.font = '500 13px "Noto Sans KR", sans-serif';
          ctx.fillText("상단에서 원신 UID를 불러오면 5부위 성유물과", 961, 218);
          ctx.fillText("부옵션 점수(CV)가 자동으로 채워집니다.", 961, 240);
        }
        ctx.textAlign = "left";
      }

      ctx.fillStyle = inkSub;
      ctx.font = '600 12px "Noto Sans KR", sans-serif';
      const nick = bs.nickname ? `${bs.nickname} · ` : "";
      ctx.fillText(truncateCanvasText(ctx, `${nick}TEYVAT STATION BUILD CARD`, 354), 784, 566);
    };

    // 텍스트 레이아웃을 우선 렌더링한 뒤, 캐릭터 가챠 일러스트를 병렬 로드해 반영
    drawCard(null);

    if (char && !skipImage) {
      const iconName = char.icon || "";
      const slug = iconName.startsWith("UI_AvatarIcon_") ? iconName.slice("UI_AvatarIcon_".length) : "";
      const gachaCandidates = [
        slug ? `${YATTA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
        slug ? `${ENKA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : ""
      ].filter(Boolean);
      const fallbackUrl = char.smallIcon || char.image || "";

      let splashImg = null;
      if (gachaCandidates.length) {
        try {
          splashImg = await Promise.any(
            gachaCandidates.map((u) =>
              loadCorsImage(u).then((img) => {
                if (!img) throw new Error("image load failed");
                return img;
              })
            )
          );
        } catch {
          splashImg = null;
        }
      }
      if (!splashImg && fallbackUrl && renderToken === buildRenderSeq) {
        splashImg = await loadCorsImage(fallbackUrl);
      }
      if (renderToken !== buildRenderSeq) return;
      if (splashImg) {
        drawCard(splashImg);
      }
    }
  })();

  activeRenderPromise = run;
  return run;
}

// 빌드 카드 내보내기 버튼 일시 잠금
function setBuildExportBusy(busy) {
  [dom.buildCardDownloadBtn, dom.buildCardCopyBtn, dom.buildCardShareBtn].forEach((btn) => {
    if (btn) btn.disabled = busy;
  });
}

// 현재 캔버스 렌더 완료를 기다린 뒤 PNG Blob 생성 (외부 이미지 CORS 오염 시 안전한 폴백 재렌더)
async function getBuildCardPngBlob() {
  if (!dom.buildCardCanvas) {
    throw new Error("빌드 캔버스를 찾지 못했습니다.");
  }
  if (activeRenderPromise) {
    await activeRenderPromise.catch(() => {});
  } else {
    await renderBuildCardCanvas();
  }

  const canvasToBlob = () =>
    new Promise((resolve, reject) => {
      try {
        dom.buildCardCanvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("PNG 이미지를 생성하지 못했습니다."));
        }, "image/png");
      } catch (err) {
        reject(err);
      }
    });

  try {
    return await canvasToBlob();
  } catch (err) {
    if (err?.name === "SecurityError" || String(err?.message || "").toLowerCase().includes("tainted")) {
      await renderBuildCardCanvas({ skipImage: true });
      return canvasToBlob();
    }
    throw err;
  }
}

/** 현재 빌드 카드를 PNG 이미지 파일로 다운로드합니다. */
export async function downloadBuildCardPng() {
  setBuildExportBusy(true);
  setCloudFeedback(dom.buildCardFeedback, "빌드 카드 PNG를 생성하는 중...", "");
  try {
    const blob = await getBuildCardPngBlob();
    const char = findCharacterByNameOrId(state.buildCardState.charId);
    const safeName = String(char?.rawName || char?.name || "character").replace(/[\\/:*?"<>|]+/g, "_");
    const fileName = `teyvat-build-${safeName}.png`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.display = "none";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    setCloudFeedback(dom.buildCardFeedback, `${fileName} 이미지를 저장했습니다!`, "success");
  } catch (err) {
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "이미지 저장 실패", "error");
  } finally {
    setBuildExportBusy(false);
  }
}

/** 현재 빌드 카드 PNG를 시스템 클립보드에 복사합니다. */
export async function copyBuildCardPng() {
  setBuildExportBusy(true);
  setCloudFeedback(dom.buildCardFeedback, "빌드 카드 이미지를 복사하는 중...", "");
  try {
    const blob = await getBuildCardPngBlob();
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      throw new Error("클립보드 이미지 복사를 지원하지 않는 환경입니다.");
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setCloudFeedback(dom.buildCardFeedback, "빌드 카드를 클립보드에 복사했습니다!", "success");
  } catch (err) {
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "이미지 복사 실패", "error");
  } finally {
    setBuildExportBusy(false);
  }
}

/** Web Share API를 지원하는 환경에서 빌드 카드 PNG 파일을 기본 공유 시트로 공유합니다. */
export async function nativeShareBuildCardPng() {
  setBuildExportBusy(true);
  try {
    const blob = await getBuildCardPngBlob();
    const file = new File([blob], "teyvat-build-card.png", { type: "image/png" });
    if (typeof navigator.share !== "function" || !navigator.canShare?.({ files: [file] })) {
      throw new Error("파일 공유가 지원되지 않는 브라우저입니다.");
    }
    await navigator.share({ title: "티바트 스테이션 캐릭터 빌드 카드", files: [file] });
    setCloudFeedback(dom.buildCardFeedback, "빌드 카드를 공유했습니다!", "success");
  } catch (err) {
    if (err?.name === "AbortError") return;
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "공유 실패", "error");
  } finally {
    setBuildExportBusy(false);
  }
}

/** 빌드 카드 모달을 열고 선택된 Enka 쇼케이스 인덱스 또는 기본 상태를 캔버스에 반영합니다. */
export function openBuildCardDialog({ enkaIndex = null, uid = "", updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.buildCardDialog);
  refreshBuildCardCatalog();
  const fallbackUid = state.enkaProfile?.uid ||
    state.cloudSettings.lastEnkaUid ||
    (/^\d{6,10}$/.test(state.wishStore.activeUid || "") ? state.wishStore.activeUid : "");
  if (uid && dom.buildCardUidInput) dom.buildCardUidInput.value = uid;
  else if (fallbackUid && dom.buildCardUidInput && !dom.buildCardUidInput.value) {
    dom.buildCardUidInput.value = fallbackUid;
  }

  if (state.enkaProfile?.avatars?.length) {
    const rawIdx = Number.isInteger(enkaIndex) ? enkaIndex : 0;
    const idx = Math.min(state.enkaProfile.avatars.length - 1, Math.max(0, rawIdx));
    populateEnkaAvatarDropdown(idx);
    if (Number.isInteger(enkaIndex) || state.buildCardState.mode !== "enka") {
      applyBuildToState(parseEnkaAvatarToBuild(state.enkaProfile.avatars[idx], state.enkaProfile.playerInfo));
    } else {
      syncBuildInputsFromState();
      syncBuildDiagStrip();
      renderBuildCardCanvas();
    }
  } else {
    populateEnkaAvatarDropdown(0);
    syncBuildInputsFromState();
    syncBuildDiagStrip();
    renderBuildCardCanvas();
  }

  if (dom.buildCardShareBtn) {
    dom.buildCardShareBtn.hidden = !(typeof navigator.share === "function" && typeof navigator.canShare === "function" && typeof File !== "undefined");
  }
  setCloudFeedback(dom.buildCardFeedback, "", "");
  if (dom.buildCardDialog && !dom.buildCardDialog.open) {
    dom.buildCardDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#build-card") {
    history.replaceState(null, "", "#build-card");
  }
}

/** 빌드 카드 모달을 닫고 URL 해시를 `#wishes`로 복원합니다. */
export function closeBuildCardDialog() {
  if (dom.buildCardDialog && dom.buildCardDialog.open) {
    dom.buildCardDialog.close();
  }
  if (window.location.hash === "#build-card") {
    history.replaceState(null, "", "#wishes");
  }
}

/** 빌드 카드 열기/닫기, 테마 전환, Enka UID 조회, 실시간 입력 반영 및 내보내기 이벤트를 바인딩합니다. */
export function bindBuildCardEvents() {
  [dom.openBuildCardBtn, dom.accountBuildCardBtn].forEach((btn) => {
    btn?.addEventListener("click", () => openBuildCardDialog());
  });
  dom.buildCardDialogClose?.addEventListener("click", closeBuildCardDialog);
  dom.buildCardDialog?.addEventListener("click", (event) => {
    if (event.target === dom.buildCardDialog) closeBuildCardDialog();
  });
  dom.buildCardDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeBuildCardDialog();
  });

  document.querySelectorAll(".build-theme-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.buildCardState.theme = pill.dataset.buildTheme === "starlight" ? "starlight" : "user";
      syncBuildThemePills();
      renderBuildCardCanvas();
    });
  });

  dom.buildCardEnkaLoadBtn?.addEventListener("click", () => loadEnkaBuildProfile(dom.buildCardUidInput?.value));
  dom.buildCardUidInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      loadEnkaBuildProfile(dom.buildCardUidInput?.value);
    }
  });
  dom.buildCardEnkaSelect?.addEventListener("change", () => {
    const idx = Number(dom.buildCardEnkaSelect.value || 0);
    const av = state.enkaProfile?.avatars?.[idx];
    if (av) applyBuildToState(parseEnkaAvatarToBuild(av, state.enkaProfile.playerInfo));
  });

  [
    dom.buildCardCharSelect,
    dom.buildCardLevelInput,
    dom.buildCardConstSelect,
    dom.buildCardWeaponInput,
    dom.buildCardWeaponLvInput,
    dom.buildCardWeaponRefSelect,
    dom.buildCardHpInput,
    dom.buildCardAtkInput,
    dom.buildCardDefInput,
    dom.buildCardEmInput,
    dom.buildCardCrInput,
    dom.buildCardCdInput,
    dom.buildCardErInput,
    dom.buildCardElemInput,
    dom.buildCardSetInput,
    dom.buildCardNicknameInput
  ].forEach((el) => {
    if (!el) return;
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      if (el === dom.buildCardCharSelect) {
        state.buildCardState.mode = "manual";
        state.buildCardState.artifacts = [];
        state.buildCardState.artifactDiag = null;
        syncBuildDiagStrip();
      }
      readBuildInputsToState();
      renderBuildCardCanvas();
    });
  });

  dom.buildCardDownloadBtn?.addEventListener("click", downloadBuildCardPng);
  dom.buildCardCopyBtn?.addEventListener("click", copyBuildCardPng);
  dom.buildCardShareBtn?.addEventListener("click", nativeShareBuildCardPng);
}
