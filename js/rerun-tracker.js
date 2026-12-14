/**
 * @fileoverview 한정 5성 캐릭터 · 무기 미복각 대기열 트래커 모듈.
 * - 주요 한정 5성 캐릭터와 무기의 마지막 픽업 일자·버전을 추적하고, Yatta API 최신 캐릭터/무기 및
 *   사용자 본인의 최근 기원 기록(`301`/`400`/`302`/`500`)과 대조해 경과 일수와 대기 순위를 계산합니다.
 * - `내 명단` 즐겨찾기 토글 및 DP 원석 계산기(`#calc-dialog`) 바로가기를 제공합니다.
 */

import { computeBannerSchedule } from "./banner-countdown.js";
import { attachImageWithFallback, findCharacterByNameOrId, toggleFavorite } from "./characters.js";
import { YATTA_ASSET_BASE } from "./constants.js";
import { dom } from "./dom.js";
import { hooks, state } from "./state.js";
import { detailElement, elementSlugFromVision, isStandard5Star, resolveGenshinVersion } from "./utils.js";

/**
 * 주요 한정 5성 캐릭터의 검증된 최근 픽업 시작일/버전 맵 (한국어 원본명 기준).
 * - 묶음 기원(Chronicle) 및 이벤트 기원을 포함해 가장 최근 복각/출시 일자를 기록합니다.
 * - Yatta API의 `release` 타임스탬프나 사용자 기원 기록이 이보다 최신이면 자동으로 최신 일자를 우선 사용합니다.
 */
export const CHARACTER_LAST_RERUN = {
  "벤티": { date: "2025-05-07", ver: "v5.6" },
  "클레": { date: "2024-03-13", ver: "v4.5(묶음)" },
  "타르탈리아": { date: "2025-01-21", ver: "v5.3(묶음)" },
  "종려": { date: "2024-12-10", ver: "v5.2" },
  "알베도": { date: "2024-03-13", ver: "v4.5(묶음)" },
  "감우": { date: "2025-01-21", ver: "v5.3(묶음)" },
  "소": { date: "2025-01-21", ver: "v5.3(묶음)" },
  "호두": { date: "2024-10-29", ver: "v5.1" },
  "유라": { date: "2024-03-13", ver: "v4.5(묶음)" },
  "카에데하라 카즈하": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "카미사토 아야카": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "요이미야": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "라이덴 쇼군": { date: "2025-05-27", ver: "v5.6" },
  "산고노미야 코코미": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "아라타키 이토": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "신학": { date: "2025-06-18", ver: "v5.7" },
  "야에 미코": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "카미사토 아야토": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "야란": { date: "2024-08-06", ver: "v4.8" },
  "사이노": { date: "2023-11-28", ver: "v4.2" },
  "닐루": { date: "2024-07-17", ver: "v4.8" },
  "나히다": { date: "2024-10-29", ver: "v5.1" },
  "방랑자": { date: "2024-05-14", ver: "v4.6" },
  "알하이탐": { date: "2024-06-05", ver: "v4.7" },
  "백출": { date: "2025-01-21", ver: "v5.3(묶음)" },
  "리니": { date: "2024-11-20", ver: "v5.2" },
  "느비예트": { date: "2024-12-10", ver: "v5.2" },
  "라이오슬리": { date: "2025-03-04", ver: "v5.4" },
  "푸리나": { date: "2025-03-04", ver: "v5.4" },
  "나비아": { date: "2025-05-07", ver: "v5.6" },
  "한운": { date: "2025-03-26", ver: "v5.5" },
  "치오리": { date: "2025-05-27", ver: "v5.6(묶음)" },
  "아를레키노": { date: "2025-01-21", ver: "v5.3" },
  "클로린드": { date: "2025-01-21", ver: "v5.3" },
  "시그윈": { date: "2025-02-12", ver: "v5.4" },
  "에밀리": { date: "2025-07-08", ver: "v5.7" },
  "말라니": { date: "2024-08-28", ver: "v5.0" },
  "키니치": { date: "2025-05-27", ver: "v5.6" },
  "실로닌": { date: "2025-04-15", ver: "v5.5" },
  "차스카": { date: "2024-11-20", ver: "v5.2" },
  "마비카": { date: "2025-07-08", ver: "v5.7" },
  "시틀라리": { date: "2025-07-30", ver: "v5.8" },
  "바레사": { date: "2025-03-26", ver: "v5.5" },
  "에스코피에": { date: "2025-05-07", ver: "v5.6" },
  "스커크": { date: "2025-06-18", ver: "v5.7" },
  "이네파": { date: "2025-07-30", ver: "v5.8" }
};

/** 상시 5성 무기 ID (미복각 대기열 제외 대상) */
const STANDARD_5STAR_WEAPON_IDS = new Set([
  "11501", "11502", "12501", "12502", "13502",
  "13505", "14501", "14502", "15501", "15502"
]);

/** Yatta 무기 ID → 전무 소유 캐릭터 또는 묶음 한정 정보 매핑 */
const SIGNATURE_WEAPON_BY_ID = {
  "11503": { owner: "카에데하라 카즈하" },
  "11504": { owner: "한정 무기", date: "2024-03-13", ver: "v4.5(묶음)" },
  "11505": { owner: "한정 무기", date: "2025-01-21", ver: "v5.3(묶음)" },
  "11509": { owner: "카미사토 아야카" },
  "11510": { owner: "카미사토 아야토" },
  "11511": { owner: "닐루" },
  "11512": { owner: "알하이탐" },
  "11513": { owner: "푸리나" },
  "11514": { owner: "치오리" },
  "11515": { owner: "클로린드" },
  "11516": { owner: "실로닌" },
  "11517": { owner: "스커크" },
  "12503": { owner: "유라" },
  "12504": { owner: "한정 무기", date: "2025-01-21", ver: "v5.3(묶음)" },
  "12510": { owner: "아라타키 이토" },
  "12511": { owner: "한정 무기", date: "2024-03-13", ver: "v4.5(묶음)" },
  "12512": { owner: "나비아" },
  "12513": { owner: "키니치" },
  "12514": { owner: "마비카" },
  "13501": { owner: "호두" },
  "13504": { owner: "종려" },
  "13507": { owner: "신학" },
  "13509": { owner: "라이덴 쇼군" },
  "13511": { owner: "사이노" },
  "13512": { owner: "아를레키노" },
  "13513": { owner: "에밀리" },
  "13514": { owner: "에스코피에" },
  "13515": { owner: "이네파" },
  "14504": { owner: "한정 무기", date: "2025-01-21", ver: "v5.3(묶음)" },
  "14505": { owner: "백출" },
  "14506": { owner: "산고노미야 코코미" },
  "14509": { owner: "야에 미코" },
  "14511": { owner: "나히다" },
  "14512": { owner: "방랑자" },
  "14513": { owner: "라이오슬리" },
  "14514": { owner: "느비예트" },
  "14515": { owner: "한운" },
  "14516": { owner: "말라니" },
  "14517": { owner: "시틀라리" },
  "14519": { owner: "바레사" },
  "15503": { owner: "벤티" },
  "15507": { owner: "타르탈리아" },
  "15508": { owner: "야란" },
  "15509": { owner: "요이미야" },
  "15511": { owner: "한정 무기", date: "2024-03-13", ver: "v4.5(묶음)" },
  "15512": { owner: "리니" },
  "15513": { owner: "시그윈" },
  "15514": { owner: "차스카" }
};

const rerunState = {
  mode: "char",
  sort: "longest",
  onlyFavorites: false,
  element: "",
  query: "",
};

function isTravelerOrAloy(char) {
  const baseId = String(char?.baseId || String(char?.id || "").split("-")[0]);
  const name = char?.rawName || char?.name || "";
  return baseId === "10000005" || baseId === "10000007" || baseId === "10000062" || name === "에일로이";
}

// 사용자의 실제 기원 기록(301/400/302/500)에서 해당 캐릭터/무기의 최근 획득 일자 추출
function buildUserLatestEventPullMap() {
  const map = new Map();
  const records = state.currentAnalysis?.records || [];
  records.forEach((rec) => {
    if (rec.rank !== 5) return;
    if (rec.poolKey !== "301" && rec.poolKey !== "302" && rec.poolKey !== "500") return;
    const key = String(rec.name || "").trim();
    const datePart = String(rec.time || "").slice(0, 10);
    if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return;
    const prev = map.get(key);
    if (!prev || datePart > prev) map.set(key, datePart);
  });
  return map;
}

/**
 * 한정 5성 캐릭터 목록의 마지막 픽업 일자·버전·경과 일수 및 대기 상태를 계산합니다.
 * @param {number} [nowMs]
 */
export function buildCharacterRerunQueue(nowMs = Date.now()) {
  const userPullMap = buildUserLatestEventPullMap();
  const nowSec = Math.floor(nowMs / 1000);
  const items = [];

  (state.characters || []).forEach((char) => {
    if (!char || Number(char.rarity) !== 5 || char.beta) return;
    if (isTravelerOrAloy(char)) return;
    const rawName = String(char.rawName || char.name || "").trim();
    if (!rawName || isStandard5Star(rawName)) return;

    // 미래 미출시 캐릭터 제외 (3일 여유)
    const relSec = Number(char.release || 0);
    if (relSec > nowSec + 259200) return;

    const staticEntry = CHARACTER_LAST_RERUN[rawName];
    const relDate = relSec > 0 ? new Date(relSec * 1000).toISOString().slice(0, 10) : "";
    const userPullDate = userPullMap.get(rawName) || "";

    let lastDate = staticEntry?.date || relDate || "2024-01-01";
    let verLabel = staticEntry?.ver || (relDate ? resolveGenshinVersion(relDate) : "이전 버전");
    let basis = staticEntry ? "배너 기록" : "출시일 기준";

    if (relDate && relDate > lastDate) {
      lastDate = relDate;
      verLabel = resolveGenshinVersion(relDate);
      basis = "최신 출시";
    }
    if (userPullDate && userPullDate > lastDate) {
      lastDate = userPullDate;
      verLabel = resolveGenshinVersion(userPullDate);
      basis = "내 기원 기록";
    }

    const lastMs = Date.parse(`${lastDate}T00:00:00Z`);
    const daysSince = Number.isNaN(lastMs) ? 0 : Math.max(0, Math.floor((nowMs - lastMs) / 86400000));
    const versionsSince = Math.floor(daysSince / 42);
    const tier = daysSince >= 365 ? "urgent" : daysSince >= 180 ? "waiting" : "recent";

    items.push({
      kind: "char",
      id: char.id,
      name: rawName,
      rarity: 5,
      vision: char.vision || "",
      weapon: char.weapon || "",
      imageCandidates: char.imageCandidates || [char.smallIcon || char.image].filter(Boolean),
      lastDate,
      verLabel,
      basis,
      daysSince,
      versionsSince,
      tier
    });
  });

  return items;
}

/**
 * 한정 5성 무기 목록의 마지막 픽업 추정 일자·경과 일수 목록을 생성합니다.
 * @param {number} [nowMs]
 */
export function buildWeaponRerunQueue(nowMs = Date.now()) {
  const userPullMap = buildUserLatestEventPullMap();
  const charQueueMap = new Map(buildCharacterRerunQueue(nowMs).map((c) => [c.name, c]));
  const items = [];

  (state.latestWeapons || []).forEach((w) => {
    const id = String(w?.id || "");
    const name = String(w?.name || "").trim();
    if (!name || STANDARD_5STAR_WEAPON_IDS.has(id)) return;

    const meta = SIGNATURE_WEAPON_BY_ID[id];
    const ownerName = meta?.owner && meta.owner !== "한정 무기" ? meta.owner : "";
    const ownerInfo = ownerName ? charQueueMap.get(ownerName) : null;
    const userPullDate = userPullMap.get(name) || "";

    let lastDate = ownerInfo?.lastDate || meta?.date || "";
    let verLabel = ownerInfo?.verLabel || meta?.ver || "";
    let basis = ownerName ? `${ownerName} 픽업 연동` : (meta?.owner || "무기 기원");

    if (userPullDate && (!lastDate || userPullDate > lastDate)) {
      lastDate = userPullDate;
      verLabel = resolveGenshinVersion(userPullDate);
      basis = "내 기원 기록";
    }
    if (!lastDate) return;

    const lastMs = Date.parse(`${lastDate}T00:00:00Z`);
    const daysSince = Number.isNaN(lastMs) ? 0 : Math.max(0, Math.floor((nowMs - lastMs) / 86400000));
    const versionsSince = Math.floor(daysSince / 42);
    const tier = daysSince >= 365 ? "urgent" : daysSince >= 180 ? "waiting" : "recent";

    const iconUrl = `${YATTA_ASSET_BASE}/${encodeURIComponent(w.icon)}.png`;
    items.push({
      kind: "weapon",
      id: String(w.id),
      name,
      ownerName,
      rarity: 5,
      vision: ownerInfo?.vision || "",
      imageCandidates: [iconUrl],
      lastDate,
      verLabel,
      basis,
      daysSince,
      versionsSince,
      tier
    });
  });

  return items;
}

function createRerunCard(entry) {
  const card = detailElement("article", `rerun-card tier-${entry.tier}`);
  const elSlug = elementSlugFromVision(entry.vision);
  if (elSlug) card.dataset.element = elSlug;

  const head = detailElement("div", "rerun-card-head");
  const avatarWrap = detailElement("div", "pulled-avatar-wrap rerun-avatar");
  avatarWrap.textContent = "★";
  if (entry.imageCandidates?.length) {
    const img = document.createElement("img");
    img.alt = entry.name;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    attachImageWithFallback(img, entry.imageCandidates, () => {
      avatarWrap.textContent = "★";
    });
    avatarWrap.replaceChildren(img);
  }

  const titleBox = detailElement("div", "rerun-title-box");
  const nameEl = detailElement("strong", "rerun-name", entry.name);
  if (elSlug) {
    nameEl.classList.add("element-name");
    nameEl.dataset.element = elSlug;
  }
  const subText = entry.kind === "weapon"
    ? (entry.ownerName ? `${entry.ownerName} 전무 · ${entry.basis}` : entry.basis)
    : `${entry.vision || "5★"} · ${entry.weapon || ""}`.replace(/\s·\s$/, "");
  titleBox.append(nameEl, detailElement("span", "rerun-sub", subText));

  const tierText = entry.tier === "urgent" ? "복각 유력" : entry.tier === "waiting" ? "대기 중" : "최근 픽업";
  const waitBadge = detailElement("span", `rerun-days-badge tier-${entry.tier}`, `${entry.daysSince}일째 · ${tierText}`);
  head.append(avatarWrap, titleBox, waitBadge);

  const metaRow = detailElement("div", "rerun-meta-row");
  metaRow.append(
    detailElement("span", "", `최근 픽업: ${entry.lastDate} (${entry.verLabel})`),
    detailElement("span", "", `약 ${entry.versionsSince}버전 경과`)
  );

  const actions = detailElement("div", "rerun-actions-row");
  if (entry.kind === "char") {
    const matchedChar = findCharacterByNameOrId(entry.id) || findCharacterByNameOrId(entry.name);
    const isFav = Boolean(matchedChar && state.favorites.has(matchedChar.id));
    const favBtn = detailElement("button", "cream-pill-btn compact-pill", isFav ? "♥ 내 명단" : "♡ 내 명단 추가");
    favBtn.type = "button";
    favBtn.setAttribute("aria-pressed", String(isFav));
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!matchedChar) return;
      toggleFavorite(matchedChar.id);
      renderRerunTracker();
    });
    actions.append(favBtn);
  }

  const calcBtn = detailElement("button", "navy-pill-btn compact-pill", "🧮 원석 계획");
  calcBtn.type = "button";
  calcBtn.addEventListener("click", () => {
    hooks.openCalcDialog?.();
    if (dom.calcAutofillNote) {
      dom.calcAutofillNote.textContent = `${entry.name} (${entry.daysSince}일째 미복각) 복각 대비 목표 저축 확률을 계산해 보세요!`;
    }
  });
  actions.append(calcBtn);

  card.append(head, metaRow, actions);
  return card;
}

/**
 * 미복각 대기열 섹션 전체(요약, 필터, 카드 목록)를 렌더링합니다.
 */
export function renderRerunTracker() {
  const section = document.getElementById("rerun-tracker-section");
  if (!section) return;

  const gridEl = document.getElementById("rerun-grid");
  const summaryEl = document.getElementById("rerun-summary-strip");
  const countEl = document.getElementById("rerun-count-badge");
  const emptyEl = document.getElementById("rerun-empty");
  if (!gridEl || !summaryEl || !countEl || !emptyEl) return;

  const charQueue = buildCharacterRerunQueue();
  const rawList = rerunState.mode === "weapon" ? buildWeaponRerunQueue() : charQueue;
  const favNames = new Set(
    [...state.favorites].map((fid) => findCharacterByNameOrId(fid)?.rawName || findCharacterByNameOrId(fid)?.name).filter(Boolean)
  );

  const filtered = rawList.filter((item) => {
    if (rerunState.onlyFavorites && rerunState.mode === "char" && !state.favorites.has(item.id) && !favNames.has(item.name)) {
      return false;
    }
    if (rerunState.mode === "char" && rerunState.element && item.vision !== rerunState.element) return false;
    if (rerunState.query) {
      const q = rerunState.query.toLocaleLowerCase("ko");
      if (!item.name.toLocaleLowerCase("ko").includes(q) && !String(item.ownerName || "").toLocaleLowerCase("ko").includes(q)) {
        return false;
      }
    }
    return true;
  });

  filtered.sort((a, b) => rerunState.sort === "recent" ? a.daysSince - b.daysSince : b.daysSince - a.daysSince);

  const sched = computeBannerSchedule();
  const topWaitingChar = charQueue.slice().sort((a, b) => b.daysSince - a.daysSince)[0];
  const topFavChar = charQueue
    .filter((c) => state.favorites.has(c.id))
    .sort((a, b) => b.daysSince - a.daysSince)[0];

  summaryEl.replaceChildren(
    detailElement("span", "rerun-summary-pill", `현재 ${sched.versionLabel} (${sched.phase === 1 ? "전반기" : "후반기"})`),
    detailElement(
      "span",
      "rerun-summary-pill is-highlight",
      topWaitingChar ? `최장 미복각: ${topWaitingChar.name} (${topWaitingChar.daysSince}일)` : "데이터 로딩 중"
    ),
    detailElement(
      "span",
      "rerun-summary-pill",
      topFavChar ? `내 명단 최우선: ${topFavChar.name} (${topFavChar.daysSince}일)` : "내 명단에 관심 캐릭터 추가 가능"
    )
  );

  countEl.textContent = `${filtered.length}개`;
  emptyEl.hidden = filtered.length > 0;
  gridEl.replaceChildren(...filtered.map(createRerunCard));
}

/** 캐릭터 도감 뷰 내부 서브 탭(`catalog` | `reruns`)을 전환합니다. */
export function switchCharactersSubView(subView = "catalog") {
  const showReruns = subView === "reruns";
  const catalogControls = document.getElementById("characters-catalog-wrap");
  const rerunSection = document.getElementById("rerun-tracker-section");
  if (catalogControls) catalogControls.hidden = showReruns;
  if (rerunSection) rerunSection.hidden = !showReruns;

  document.querySelectorAll(".char-subview-pill").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.charSubview === (showReruns ? "reruns" : "catalog")));
  });

  if (showReruns) {
    renderRerunTracker();
  }
}

/** 미복각 대기열 필터·모드·정렬·서브뷰 전환 이벤트를 바인딩합니다. */
export function bindRerunTrackerEvents() {
  document.querySelectorAll(".char-subview-pill").forEach((pill) => {
    pill.addEventListener("click", () => switchCharactersSubView(pill.dataset.charSubview || "catalog"));
  });

  document.getElementById("open-reruns-quick-btn")?.addEventListener("click", () => {
    hooks.switchView?.("characters");
    switchCharactersSubView("reruns");
  });

  document.querySelectorAll(".rerun-mode-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      rerunState.mode = pill.dataset.rerunMode === "weapon" ? "weapon" : "char";
      document.querySelectorAll(".rerun-mode-pill").forEach((p) => p.setAttribute("aria-pressed", String(p === pill)));
      const favBtn = document.getElementById("rerun-fav-only-btn");
      if (favBtn) favBtn.hidden = rerunState.mode === "weapon";
      const elemWrap = document.getElementById("rerun-element-filter")?.closest("label");
      if (elemWrap) elemWrap.hidden = rerunState.mode === "weapon";
      renderRerunTracker();
    });
  });

  document.getElementById("rerun-sort-select")?.addEventListener("change", (e) => {
    rerunState.sort = e.target.value === "recent" ? "recent" : "longest";
    renderRerunTracker();
  });

  document.getElementById("rerun-element-filter")?.addEventListener("change", (e) => {
    rerunState.element = e.target.value || "";
    renderRerunTracker();
  });

  document.getElementById("rerun-search")?.addEventListener("input", (e) => {
    rerunState.query = e.target.value.trim();
    renderRerunTracker();
  });

  document.getElementById("rerun-fav-only-btn")?.addEventListener("click", (e) => {
    rerunState.onlyFavorites = !rerunState.onlyFavorites;
    e.currentTarget.setAttribute("aria-pressed", String(rerunState.onlyFavorites));
    renderRerunTracker();
  });
}
