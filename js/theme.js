import {
  DAYPHASE_STORAGE_KEY,
  DAY_PHASES,
  NATION_STORAGE_KEY,
  NATION_THEMES,
  THEME_STORAGE_KEY,
} from "./constants.js";
import { dom } from "./dom.js";
import { state } from "./state.js";

const NATION_ORDER = Object.keys(NATION_THEMES);
const DAYPHASE_ORDER = ["auto", "dawn", "day", "sunset", "night"];
const RESOLVED_DAYPHASES = ["dawn", "day", "sunset", "night"];

const NATION_PHASE_DESCS = {
  default: {
    dawn: "별이 떨어지는 호수 · 고요한 새벽 안개",
    day: "바람이 모이는 해안 · 청명한 낮",
    sunset: "절운간 운해 · 황금빛 노을",
    night: "극지의 별 왕궁 · 별밤과 오로라",
  },
  mondstadt: {
    dawn: "별이 떨어지는 호수 · 이른 아침",
    day: "몬드성 전경 · 자유와 바람의 도시",
    sunset: "페보니우스 대성당 · 노을빛 창가",
    night: "바람드래곤의 폐허 · 푸른 밤안개",
  },
  liyue: {
    dawn: "현련산 청천 · 이른 아침 계곡",
    day: "리월항 · 만선이 모이는 항구의 낮",
    sunset: "절운간 · 불타는 황금빛 노을",
    night: "남천문 달빛 고목 · 달밤의 여운",
  },
  inazuma: {
    dawn: "산호궁 · 진줏빛 아침 안개",
    day: "백호의 들판 · 맑은 낮 벚꽃과 천수각",
    sunset: "나루카미 다이샤 · 저녁 어스름의 벚나무",
    night: "고세키 마을 · 보랏빛 야경",
  },
  sumeru: {
    dawn: "간다르바 성곽 · 이른 아침 숲",
    day: "수메르성 · 맑은 낮 거대 신목",
    sunset: "영원의 오아시스 · 장밋빛 황혼",
    night: "비마라 마을 · 등불이 빛나는 밤",
  },
  fontaine: {
    dawn: "베릴 산 · 맑고 상쾌한 아침",
    day: "폰타인성 · 투명한 낮과 루키나 분수",
    sunset: "에피클레스 오페라 하우스 · 황혼의 금빛 조명",
    night: "잿빛 강 · 등불이 밝힌 밤",
  },
  natlan: {
    dawn: "나무살이 절벽 마을 · 상쾌한 아침 바람",
    day: "성화 경기장 · 찬란한 한낮의 투기장",
    sunset: "테즈카테페톤코 산맥 · 주홍빛 노을",
    night: "성야의 제단 · 밤영혼의 푸른 밤빛",
  },
  snezhnaya: {
    dawn: "여명이 밝아오는 눈마을 · 스네즈나야의 새벽",
    day: "얼지 않는 항구 · 맑은 낮 설원의 철교",
    sunset: "중앙 철도 허브 · 따뜻한 황혼 햇살",
    night: "극지의 별 왕궁 · 오로라가 수놓인 밤",
  },
};

const DAYPHASE_FALLBACK_META = {
  auto: { icon: "🕒", label: "시간대 자동", shortLabel: "자동" },
  dawn: { icon: "🌅", label: "새벽", shortLabel: "새벽" },
  day: { icon: "☀️", label: "낮", shortLabel: "낮" },
  sunset: { icon: "🌇", label: "노을", shortLabel: "노을" },
  night: { icon: "🌌", label: "밤", shortLabel: "밤" },
};

const sceneState = {
  container: null,
  layers: [],
  activeIdx: 0,
  currentKey: "",
  loaded: false,
};

let themeMorphTimer = 0;
let activeViewTransition = null;
let clockSyncBound = false;

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.("(prefers-color-scheme: reduce)").matches || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/** Resolve the bundled 1024x512 landscape asset path for a nation and day phase. */
export function getSceneImageSrc(nation = state.nationPreference, phase = getResolvedDayPhase()) {
  const validNation = Object.prototype.hasOwnProperty.call(NATION_THEMES, nation) ? nation : "default";
  const validPhase = RESOLVED_DAYPHASES.includes(phase) ? phase : "day";
  return `./assets/scenes/${validNation}-${validPhase}.png`;
}

function removeLegacyEffectCanvases() {
  document.getElementById("teyvat-day-canvas")?.remove();
  document.getElementById("teyvat-sky-canvas")?.remove();
}

function ensureSceneBackdrop() {
  removeLegacyEffectCanvases();
  if (sceneState.container && document.body.contains(sceneState.container)) {
    return sceneState;
  }
  let container = document.getElementById("teyvat-scene-backdrop");
  if (!container) {
    container = document.createElement("div");
    container.id = "teyvat-scene-backdrop";
    container.className = "teyvat-scene-backdrop";
    container.setAttribute("aria-hidden", "true");
    const imgA = document.createElement("img");
    const imgB = document.createElement("img");
    imgA.className = "teyvat-scene-img";
    imgB.className = "teyvat-scene-img";
    imgA.alt = "";
    imgB.alt = "";
    imgA.decoding = "async";
    imgB.decoding = "async";
    container.append(imgA, imgB);
    document.body.prepend(container);
  }
  sceneState.container = container;
  sceneState.layers = Array.from(container.querySelectorAll(".teyvat-scene-img"));
  return sceneState;
}

function isSceneImageReady() {
  const active = sceneState.layers[sceneState.activeIdx];
  return Boolean(active && active.complete && active.naturalWidth > 0 && active.classList.contains("is-active"));
}

function updateSceneBackdrop(nation, { immediate = false, phase = getResolvedDayPhase() } = {}) {
  const { layers } = ensureSceneBackdrop();
  if (layers.length < 2) return;
  const validNation = Object.prototype.hasOwnProperty.call(NATION_THEMES, nation) ? nation : "default";
  const validPhase = RESOLVED_DAYPHASES.includes(phase) ? phase : "day";
  const sceneKey = `${validNation}:${validPhase}`;
  const src = getSceneImageSrc(validNation, validPhase);
  if (sceneState.currentKey === sceneKey && isSceneImageReady()) return;
  sceneState.currentKey = sceneKey;

  const currentIdx = sceneState.activeIdx;
  const nextIdx = currentIdx === 0 ? 1 : 0;
  const curImg = layers[currentIdx];
  const nextImg = layers[nextIdx];

  const activate = () => {
    if (sceneState.currentKey !== sceneKey) return;
    sceneState.activeIdx = nextIdx;
    sceneState.loaded = true;
    nextImg.classList.add("is-active");
    curImg.classList.remove("is-active");
  };

  nextImg.onload = activate;
  nextImg.onerror = () => {
    if (sceneState.currentKey === sceneKey) {
      sceneState.loaded = false;
      nextImg.classList.remove("is-active");
    }
  };
  if (nextImg.getAttribute("src") !== src) {
    nextImg.src = src;
  }
  if (nextImg.complete && nextImg.naturalWidth > 0) {
    if (immediate) {
      curImg.classList.remove("is-active");
    }
    activate();
  }
}

function runSmoothThemeTransition(applySync) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    applySync();
    return;
  }
  const root = document.documentElement;
  root.classList.add("is-theme-switching");
  clearTimeout(themeMorphTimer);
  themeMorphTimer = setTimeout(() => {
    root.classList.remove("is-theme-switching");
  }, 600);

  if (typeof document.startViewTransition === "function") {
    try {
      if (activeViewTransition?.skipTransition) {
        activeViewTransition.skipTransition();
      }
      const vt = document.startViewTransition(() => {
        applySync();
      });
      activeViewTransition = vt;
      vt.ready?.catch(() => {});
      vt.finished?.catch(() => {}).finally(() => {
        if (activeViewTransition === vt) activeViewTransition = null;
      });
      return;
    } catch {
      // Fallback to direct DOM apply with CSS color morphing
    }
  }
  applySync();
}

function getDayPhaseMeta(phase) {
  const entry = Array.isArray(DAY_PHASES)
    ? DAY_PHASES.find((item) => item?.id === phase)
    : DAY_PHASES?.[phase];
  const fallback = DAYPHASE_FALLBACK_META[phase] || DAYPHASE_FALLBACK_META.auto;
  return {
    icon: entry?.icon || fallback.icon,
    label: entry?.label || fallback.label,
    shortLabel: entry?.shortLabel || entry?.label || fallback.shortLabel,
  };
}

/** Resolve local clock hour (0-23) into dawn / day / sunset / night. */
export function resolveDayPhaseForHour(hour = new Date().getHours()) {
  const numeric = Number(hour);
  const safeHour = Number.isFinite(numeric)
    ? ((Math.floor(numeric) % 24) + 24) % 24
    : new Date().getHours();
  if (safeHour >= 5 && safeHour <= 7) return "dawn";
  if (safeHour >= 8 && safeHour <= 16) return "day";
  if (safeHour >= 17 && safeHour <= 19) return "sunset";
  return "night";
}

/** Return the active lighting phase, resolving "auto" from the clock. */
export function getResolvedDayPhase(pref = state.dayPhasePreference, hour) {
  if (RESOLVED_DAYPHASES.includes(pref)) return pref;
  return resolveDayPhaseForHour(hour);
}

export function getResolvedTheme(pref, hour) {
  if (pref === "dark" || pref === "light") return pref;
  if (pref === "time") {
    return resolveDayPhaseForHour(hour) === "night" ? "dark" : "light";
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemePreference(pref, { persist = false, animate = persist } = {}) {
  const prevResolved = document.documentElement.dataset.theme || "";
  state.themePreference = ["light", "dark", "system", "time"].includes(pref) ? pref : "light";
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.themePreference);
    } catch {
      // Ignore storage quota restrictions
    }
  }
  const resolved = getResolvedTheme(state.themePreference);
  const commitDom = () => {
    document.documentElement.dataset.theme = resolved;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", resolved === "dark" ? "#050a18" : "#244b7a");

    updateSceneBackdrop(state.nationPreference, { immediate: !animate });

    if (dom.themeToggleIcon) dom.themeToggleIcon.textContent = resolved === "dark" ? "☀" : "🌙";
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.setAttribute("aria-pressed", String(resolved === "dark"));
      dom.themeToggleBtn.title = resolved === "dark" ? "라이트 모드(낮 풍경)로 전환" : "다크 모드(밤 풍경)로 전환";
    }
    document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill.dataset.themePref === state.themePreference));
    });
    updateScenicHud();
  };

  if (animate && prevResolved && prevResolved !== resolved) {
    runSmoothThemeTransition(commitDom);
  } else {
    commitDom();
  }
}

export function applyNationPreference(nation, { persist = false, animate = persist } = {}) {
  const valid = Object.prototype.hasOwnProperty.call(NATION_THEMES, nation) ? nation : "default";
  const prevNation = document.documentElement.dataset.nation || "default";
  state.nationPreference = valid;
  if (persist) {
    try {
      localStorage.setItem(NATION_STORAGE_KEY, valid);
    } catch {
      // Ignore storage quota restrictions
    }
  }

  const commitDom = () => {
    document.documentElement.dataset.nation = valid;
    if (dom.nationThemeSelect && dom.nationThemeSelect.value !== valid) {
      dom.nationThemeSelect.value = valid;
    }
    document.querySelectorAll(".settings-nation-pill").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill.dataset.nationPref === valid));
    });
    updateSceneBackdrop(valid, { immediate: !animate });
    updateScenicHud();
  };

  if (animate && document.documentElement.dataset.theme && prevNation !== valid) {
    runSmoothThemeTransition(commitDom);
  } else {
    commitDom();
  }
}

/** Apply landscape time-of-day image phase ("auto", "dawn", "day", "sunset", "night"). */
export function applyDayPhasePreference(pref, { persist = false, animate = persist } = {}) {
  const valid = DAYPHASE_ORDER.includes(pref) ? pref : "auto";
  const prevResolved = document.documentElement.dataset.dayphase || "";
  state.dayPhasePreference = valid;
  if (persist) {
    try {
      localStorage.setItem(DAYPHASE_STORAGE_KEY, valid);
    } catch {
      // Ignore storage quota restrictions
    }
  }

  const resolved = getResolvedDayPhase(valid);
  const commitDom = () => {
    document.documentElement.dataset.dayphase = resolved;
    document.querySelectorAll(".settings-dayphase-pill").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill.dataset.dayphasePref === valid));
    });
    updateSceneBackdrop(state.nationPreference, { immediate: !animate, phase: resolved });
    updateScenicHud();
  };

  if (animate && prevResolved && prevResolved !== resolved) {
    runSmoothThemeTransition(commitDom);
  } else {
    commitDom();
  }
}

function updateScenicHud() {
  const isScenic = document.documentElement.dataset.scenic === "true";
  const toggleBtn = document.getElementById("scenic-toggle-btn");
  const hud = document.getElementById("scenic-hud");
  const titleEl = document.getElementById("scenic-hud-title");
  const subEl = document.getElementById("scenic-hud-sub");
  const phaseBtn = document.getElementById("scenic-phase-btn");
  const topbarPhaseBtn = document.getElementById("topbar-dayphase-btn");
  const topbarPhaseIcon = document.getElementById("topbar-dayphase-icon");
  const topbarPhaseLabel = document.getElementById("topbar-dayphase-label");
  const themeBtn = document.getElementById("scenic-theme-btn");
  const info = NATION_THEMES[state.nationPreference] || NATION_THEMES.default;
  const resolvedTheme = getResolvedTheme(state.themePreference);
  const phasePref = state.dayPhasePreference || "auto";
  const resolvedPhase = getResolvedDayPhase(phasePref);
  const phaseMeta = getDayPhaseMeta(resolvedPhase);
  const nationDescs = NATION_PHASE_DESCS[info.id] || NATION_PHASE_DESCS.default;
  const baseDesc = nationDescs[resolvedPhase] || nationDescs.day || "";
  const phaseLabel = phasePref === "auto"
    ? `🕒 자동 (${phaseMeta.icon} ${phaseMeta.shortLabel})`
    : `${phaseMeta.icon} ${phaseMeta.shortLabel}`;

  if (toggleBtn) toggleBtn.setAttribute("aria-pressed", String(isScenic));
  if (hud) hud.hidden = !isScenic;
  if (titleEl) titleEl.textContent = `${info.icon} ${info.label}`;
  if (subEl) subEl.textContent = baseDesc ? `${baseDesc} · ${phaseLabel}` : phaseLabel;
  if (phaseBtn) {
    phaseBtn.textContent = phasePref === "auto"
      ? `🕒 자동 · ${phaseMeta.shortLabel}`
      : `${phaseMeta.icon} ${phaseMeta.shortLabel}`;
    phaseBtn.title = `풍경 시간대 전환 (현재: ${phaseLabel})`;
  }
  if (topbarPhaseIcon) {
    topbarPhaseIcon.textContent = phasePref === "auto" ? "🕒" : phaseMeta.icon;
  }
  if (topbarPhaseLabel) {
    topbarPhaseLabel.textContent = phasePref === "auto"
      ? `자동 · ${phaseMeta.shortLabel}`
      : phaseMeta.shortLabel;
  }
  if (topbarPhaseBtn) {
    topbarPhaseBtn.title = `UI를 띄운 채 풍경 시간대 전환 (${info.shortLabel}: ${baseDesc || phaseLabel})`;
  }
  if (themeBtn) {
    themeBtn.textContent = resolvedTheme === "dark" ? "☀ 낮 보기" : "🌙 밤 보기";
  }
}

export function setScenicMode(enabled) {
  document.documentElement.dataset.scenic = enabled ? "true" : "false";
  updateScenicHud();
}

function stepNation(delta) {
  const idx = Math.max(0, NATION_ORDER.indexOf(state.nationPreference));
  const next = NATION_ORDER[(idx + delta + NATION_ORDER.length) % NATION_ORDER.length];
  applyNationPreference(next, { persist: true });
}

function stepDayPhase() {
  const idx = Math.max(0, DAYPHASE_ORDER.indexOf(state.dayPhasePreference || "auto"));
  const next = DAYPHASE_ORDER[(idx + 1) % DAYPHASE_ORDER.length];
  applyDayPhasePreference(next, { persist: true });
}

function syncClockDrivenAppearance() {
  if (state.dayPhasePreference === "auto") {
    const nextPhase = resolveDayPhaseForHour();
    if (document.documentElement.dataset.dayphase !== nextPhase) {
      applyDayPhasePreference("auto", { persist: false, animate: true });
    }
  }
  if (state.themePreference === "time") {
    const nextTheme = getResolvedTheme("time");
    if (document.documentElement.dataset.theme !== nextTheme) {
      applyThemePreference("time", { persist: false, animate: true });
    }
  }
}

export function initThemeSupport() {
  let saved = "light";
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (["light", "dark", "system", "time"].includes(raw)) saved = raw;
  } catch {
    // Ignore storage read failure
  }
  let savedNation = "default";
  try {
    const rawNation = localStorage.getItem(NATION_STORAGE_KEY);
    if (rawNation && Object.prototype.hasOwnProperty.call(NATION_THEMES, rawNation)) {
      savedNation = rawNation;
    }
  } catch {
    // Ignore storage read failure
  }
  let savedDayPhase = "auto";
  try {
    const rawPhase = localStorage.getItem(DAYPHASE_STORAGE_KEY);
    if (DAYPHASE_ORDER.includes(rawPhase)) savedDayPhase = rawPhase;
  } catch {
    // Ignore storage read failure
  }
  state.nationPreference = savedNation;
  state.dayPhasePreference = savedDayPhase;
  document.documentElement.dataset.nation = savedNation;
  document.documentElement.dataset.dayphase = getResolvedDayPhase(savedDayPhase);
  applyDayPhasePreference(savedDayPhase, { persist: false, animate: false });
  applyThemePreference(saved, { persist: false, animate: false });
  applyNationPreference(savedNation, { persist: false, animate: false });
  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => {
    if (state.themePreference === "system") applyThemePreference("system", { persist: false });
  });
  if (!clockSyncBound) {
    clockSyncBound = true;
    setInterval(syncClockDrivenAppearance, 60_000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) syncClockDrivenAppearance();
    });
  }
}

export function bindThemeEvents() {
  dom.themeToggleBtn?.addEventListener("click", () => {
    const next = getResolvedTheme(state.themePreference) === "dark" ? "light" : "dark";
    applyThemePreference(next, { persist: true });
  });
  document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      applyThemePreference(pill.dataset.themePref || "light", { persist: true });
    });
  });
  document.querySelectorAll(".settings-dayphase-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      applyDayPhasePreference(pill.dataset.dayphasePref || "auto", { persist: true });
    });
  });
  dom.nationThemeSelect?.addEventListener("change", () => {
    applyNationPreference(dom.nationThemeSelect.value || "default", { persist: true });
  });
  document.querySelectorAll(".settings-nation-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      applyNationPreference(pill.dataset.nationPref || "default", { persist: true });
    });
  });
  document.getElementById("scenic-toggle-btn")?.addEventListener("click", () => {
    setScenicMode(document.documentElement.dataset.scenic !== "true");
  });
  document.getElementById("scenic-exit-btn")?.addEventListener("click", () => setScenicMode(false));
  document.getElementById("scenic-prev-btn")?.addEventListener("click", () => stepNation(-1));
  document.getElementById("scenic-next-btn")?.addEventListener("click", () => stepNation(1));
  document.getElementById("scenic-phase-btn")?.addEventListener("click", () => stepDayPhase());
  document.getElementById("topbar-dayphase-btn")?.addEventListener("click", () => stepDayPhase());
  document.getElementById("scenic-theme-btn")?.addEventListener("click", () => {
    const next = getResolvedTheme(state.themePreference) === "dark" ? "light" : "dark";
    applyThemePreference(next, { persist: true });
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && document.documentElement.dataset.scenic === "true" && !document.querySelector("dialog[open]")) {
      setScenicMode(false);
    }
  });
}
