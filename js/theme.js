import {
  DAYPHASE_STORAGE_KEY,
  DAY_PHASES,
  NATION_STORAGE_KEY,
  NATION_THEMES,
  THEME_STORAGE_KEY,
} from "./constants.js";
import { dom } from "./dom.js";
import { drawNationLandscape } from "./nation-landscapes.js";
import { state } from "./state.js";

const NATION_ORDER = Object.keys(NATION_THEMES);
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

/** Resolve the bundled 1024x512 landscape asset path for a nation and day phase. */
export function getSceneImageSrc(nation = state.nationPreference, phase = getResolvedDayPhase()) {
  const validNation = Object.prototype.hasOwnProperty.call(NATION_THEMES, nation) ? nation : "default";
  const validPhase = RESOLVED_DAYPHASES.includes(phase) ? phase : "day";
  return `./assets/scenes/${validNation}-${validPhase}.png`;
}

const STAR_COLORS = ["#ffe6a3", "#f4f8ff", "#9fc6ff", "#d8c2ff"];

const NATION_CANVAS_PALETTES = {
  default: {
    sunGlow: "rgba(255, 248, 214, 0.42)",
    celestiaFill: "rgba(182, 208, 234, 0.42)",
    moteShape: "circle",
    moteDir: -1,
    moteColors: ["#fff6d4", "#ffe39c", "#d8f5ff", "#b8f2de"],
    dayPrisms: ["#fffbe8", "#ffe6a6"],
    nebulae: ["rgba(56, 108, 194, 0.16)", "rgba(92, 86, 178, 0.14)", "rgba(44, 128, 176, 0.13)"],
    starColors: STAR_COLORS,
    constellationStroke: "rgba(176, 206, 255, 0.2)",
    meteorHead: "#ffe69c",
    meteorCore: "#f4b942"
  },
  mondstadt: {
    sunGlow: "rgba(222, 255, 238, 0.42)",
    celestiaFill: "rgba(164, 224, 212, 0.46)",
    moteShape: "circle",
    moteDir: -1,
    moteColors: ["#e8fff7", "#9df0d4", "#fff6cf", "#b6f7e2"],
    dayPrisms: ["#e6fff6", "#8cf0cf"],
    nebulae: ["rgba(40, 168, 138, 0.16)", "rgba(74, 196, 176, 0.13)", "rgba(42, 132, 166, 0.14)"],
    starColors: ["#d4fff0", "#ffeaa8", "#8ae8ca", "#eef8ff"],
    constellationStroke: "rgba(138, 236, 206, 0.24)",
    meteorHead: "#a8ffe4",
    meteorCore: "#4ad4a8"
  },
  liyue: {
    sunGlow: "rgba(255, 226, 158, 0.46)",
    celestiaFill: "rgba(235, 192, 128, 0.46)",
    moteShape: "ember",
    moteDir: -1,
    moteColors: ["#ffe29a", "#ffc257", "#ff9e4a", "#fff3cf"],
    dayPrisms: ["#ffe8a8", "#ffc761"],
    nebulae: ["rgba(204, 136, 46, 0.16)", "rgba(176, 94, 40, 0.14)", "rgba(222, 168, 72, 0.12)"],
    starColors: ["#ffe59c", "#ffd073", "#fff4db", "#ffb469"],
    constellationStroke: "rgba(242, 196, 114, 0.24)",
    meteorHead: "#ffeaad",
    meteorCore: "#f0a635"
  },
  inazuma: {
    sunGlow: "rgba(255, 214, 245, 0.42)",
    celestiaFill: "rgba(202, 166, 234, 0.46)",
    moteShape: "petal",
    moteDir: 1,
    moteColors: ["#ffd2ea", "#f7a8d4", "#e3b8ff", "#fff0f8"],
    dayPrisms: ["#f5d4ff", "#ffbde4"],
    nebulae: ["rgba(146, 76, 214, 0.18)", "rgba(196, 102, 184, 0.14)", "rgba(104, 64, 178, 0.15)"],
    starColors: ["#eed4ff", "#ffbfe6", "#c694ff", "#fff0fc"],
    constellationStroke: "rgba(212, 164, 255, 0.25)",
    meteorHead: "#f2c4ff",
    meteorCore: "#b86eff"
  },
  sumeru: {
    sunGlow: "rgba(236, 255, 198, 0.42)",
    celestiaFill: "rgba(168, 220, 154, 0.46)",
    moteShape: "diamond",
    moteDir: -1,
    moteColors: ["#dcffba", "#9ae878", "#f6f09e", "#c2f5a8"],
    dayPrisms: ["#ebffcf", "#a4e879"],
    nebulae: ["rgba(56, 164, 88, 0.16)", "rgba(124, 188, 72, 0.13)", "rgba(38, 134, 104, 0.14)"],
    starColors: ["#d8ffb8", "#a4eb82", "#fff2aa", "#e8ffe2"],
    constellationStroke: "rgba(154, 232, 128, 0.24)",
    meteorHead: "#d6ffb3",
    meteorCore: "#6fd45a"
  },
  fontaine: {
    sunGlow: "rgba(214, 242, 255, 0.44)",
    celestiaFill: "rgba(158, 204, 244, 0.48)",
    moteShape: "droplet",
    moteDir: -1,
    moteColors: ["#d4f1ff", "#88d0ff", "#fff3cf", "#b2e2ff"],
    dayPrisms: ["#e0f5ff", "#7acbff"],
    nebulae: ["rgba(42, 126, 224, 0.18)", "rgba(68, 168, 235, 0.14)", "rgba(32, 92, 188, 0.15)"],
    starColors: ["#cfefff", "#84cbff", "#ffe8ad", "#eef8ff"],
    constellationStroke: "rgba(134, 202, 255, 0.24)",
    meteorHead: "#bce8ff",
    meteorCore: "#4baeff"
  },
  natlan: {
    sunGlow: "rgba(255, 204, 148, 0.48)",
    celestiaFill: "rgba(234, 164, 118, 0.46)",
    moteShape: "ember",
    moteDir: -1,
    moteColors: ["#ffd28c", "#ff8d4a", "#ff5c38", "#fff0c4"],
    dayPrisms: ["#ffd694", "#ff8647"],
    nebulae: ["rgba(214, 78, 42, 0.18)", "rgba(232, 128, 46, 0.14)", "rgba(164, 48, 36, 0.16)"],
    starColors: ["#ffd196", "#ff9457", "#ffe8ba", "#ff7252"],
    constellationStroke: "rgba(255, 162, 108, 0.25)",
    meteorHead: "#ffcf87",
    meteorCore: "#ff6933"
  },
  snezhnaya: {
    sunGlow: "rgba(224, 248, 255, 0.45)",
    celestiaFill: "rgba(176, 218, 240, 0.5)",
    moteShape: "snowflake",
    moteDir: 1,
    moteColors: ["#ffffff", "#d4f3ff", "#9ee5ff", "#e8f8ff"],
    dayPrisms: ["#ffffff", "#9be7ff"],
    nebulae: ["rgba(72, 178, 224, 0.16)", "rgba(128, 212, 244, 0.14)", "rgba(54, 134, 196, 0.15)"],
    starColors: ["#ffffff", "#aee8ff", "#d8f5ff", "#ffeeb8"],
    constellationStroke: "rgba(166, 228, 255, 0.25)",
    meteorHead: "#dcf6ff",
    meteorCore: "#6fd4ff"
  }
};

function getNationPalette() {
  return NATION_CANVAS_PALETTES[state.nationPreference] || NATION_CANVAS_PALETTES.default;
}

const CONSTELLATION_TEMPLATES = [
  {
    anchor: [0.16, 0.24],
    scale: 0.14,
    points: [
      [0.0, 0.25],
      [0.24, 0.08],
      [0.52, 0.18],
      [0.72, 0.0],
      [0.64, 0.44],
      [0.36, 0.52],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [5, 0],
    ],
  },
  {
    anchor: [0.76, 0.2],
    scale: 0.15,
    points: [
      [0.0, 0.16],
      [0.28, 0.0],
      [0.58, 0.14],
      [0.42, 0.42],
      [0.78, 0.48],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
  },
  {
    anchor: [0.56, 0.68],
    scale: 0.13,
    points: [
      [0.0, 0.3],
      [0.26, 0.12],
      [0.54, 0.24],
      [0.84, 0.06],
      [0.48, 0.56],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
  },
];

const skyState = {
  active: false,
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  dpr: 1,
  rafId: 0,
  resizeTimer: 0,
  lastFrameAt: 0,
  nextMeteorAt: 0,
  stars: [],
  prisms: [],
  constellations: [],
  meteors: [],
  listenersBound: false,
};

const dayState = {
  active: false,
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  dpr: 1,
  rafId: 0,
  resizeTimer: 0,
  lastFrameAt: 0,
  clouds: [],
  motes: [],
  prisms: [],
  listenersBound: false,
};

let themeMorphTimer = 0;
let transitionCleanupTimer = 0;
let activeTransitionLayer = null;
let activeViewTransition = null;

const sceneState = {
  container: null,
  layers: [],
  activeIdx: 0,
  currentKey: "",
  loaded: false
};

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

function ensureSceneBackdrop() {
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
    if (dayState.active) drawDayFrame(performance.now(), { animate: !prefersReducedMotion() });
    if (skyState.active) drawSkyFrame(performance.now(), { animate: !prefersReducedMotion() });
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
  if (prefersReducedMotion()) {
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
      // Fallback to canvas snapshot crossfade
    }
  }
  beginThemeTransition();
  applySync();
}

function beginThemeTransition() {
  if (prefersReducedMotion()) return;
  const root = document.documentElement;
  if (!root.dataset.theme) return;

  if (activeTransitionLayer) {
    activeTransitionLayer.remove();
    activeTransitionLayer = null;
  }
  clearTimeout(transitionCleanupTimer);
  clearTimeout(themeMorphTimer);

  const layer = document.createElement("div");
  layer.className = "teyvat-theme-transition";
  layer.setAttribute("aria-hidden", "true");
  const bodyCs = getComputedStyle(document.body);
  layer.style.backgroundColor = bodyCs.backgroundColor;
  if (bodyCs.backgroundImage && bodyCs.backgroundImage !== "none") {
    layer.style.backgroundImage = bodyCs.backgroundImage;
    layer.style.backgroundSize = bodyCs.backgroundSize || "100% 100%";
  }

  const prevCanvas = root.dataset.theme === "dark" ? skyState.canvas : dayState.canvas;
  if (prevCanvas && prevCanvas.width > 0 && prevCanvas.height > 0) {
    const snap = document.createElement("canvas");
    snap.width = prevCanvas.width;
    snap.height = prevCanvas.height;
    const sctx = snap.getContext("2d");
    if (sctx) {
      sctx.drawImage(prevCanvas, 0, 0);
      layer.appendChild(snap);
    }
  }

  const pageShell = document.querySelector(".page-shell");
  if (pageShell && pageShell.parentNode === document.body) {
    document.body.insertBefore(layer, pageShell);
  } else {
    document.body.appendChild(layer);
  }
  activeTransitionLayer = layer;
  root.classList.add("is-theme-switching");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (layer.isConnected) layer.classList.add("is-fading");
    });
  });

  themeMorphTimer = setTimeout(() => {
    root.classList.remove("is-theme-switching");
  }, 380);

  transitionCleanupTimer = setTimeout(() => {
    if (activeTransitionLayer === layer) {
      layer.remove();
      activeTransitionLayer = null;
    }
  }, 470);
}

function ensureDayCanvas() {
  if (dayState.canvas && document.body.contains(dayState.canvas)) {
    return dayState.canvas;
  }
  const existing = document.getElementById("teyvat-day-canvas");
  if (existing) {
    dayState.canvas = existing;
    dayState.ctx = existing.getContext("2d");
    return existing;
  }
  const canvas = document.createElement("canvas");
  canvas.id = "teyvat-day-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const { container: sceneContainer } = ensureSceneBackdrop();
  if (sceneContainer?.parentNode === document.body) {
    sceneContainer.after(canvas);
  } else {
    document.body.prepend(canvas);
  }
  dayState.canvas = canvas;
  dayState.ctx = canvas.getContext("2d");
  return canvas;
}

function buildDayScene(w, h) {
  const pal = getNationPalette();
  dayState.clouds = Array.from({ length: 8 }, (_, idx) => {
    const bandY = h * (0.12 + (idx % 4) * 0.14) + (Math.random() - 0.5) * 24;
    const widthScale = 150 + Math.random() * 190;
    return {
      x: (idx / 8) * (w + 260) - 130,
      y: bandY,
      rx: widthScale,
      ry: 28 + Math.random() * 24,
      speed: 5 + Math.random() * 7,
      alpha: 0.24 + Math.random() * 0.2,
    };
  });

  const dir = pal.moteDir || -1;
  dayState.motes = Array.from({ length: 44 }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.5 + Math.random() * 2.8,
    vx: (dir > 0 ? 6 : 4) + Math.random() * 10,
    vy: dir * (7 + Math.random() * 12),
    phase: Math.random() * Math.PI * 2,
    speed: 0.0014 + Math.random() * 0.002,
    baseAlpha: 0.35 + Math.random() * 0.45,
    color: pal.moteColors[idx % pal.moteColors.length],
    shape: pal.moteShape || "circle",
  }));

  dayState.prisms = Array.from({ length: 12 }, (_, idx) => ({
    x: Math.random() * w,
    y: h * (0.06 + Math.random() * 0.65),
    size: 4 + Math.random() * 5,
    baseAlpha: 0.35 + Math.random() * 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0012 + Math.random() * 0.0016,
    color: pal.dayPrisms[idx % pal.dayPrisms.length],
  }));
}

function drawDayMote(ctx, m, alpha, now) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = m.color;
  ctx.strokeStyle = m.color;
  ctx.translate(m.x, m.y);
  if (m.shape === "petal") {
    ctx.rotate(m.phase + now * 0.0012);
    ctx.beginPath();
    ctx.ellipse(0, 0, m.r * 1.45, m.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.shape === "snowflake") {
    const s = m.r * 1.45;
    ctx.lineWidth = 1.1;
    ctx.rotate(m.phase + now * 0.0007);
    ctx.beginPath();
    ctx.moveTo(-s, 0); ctx.lineTo(s, 0);
    ctx.moveTo(0, -s); ctx.lineTo(0, s);
    ctx.moveTo(-s * 0.7, -s * 0.7); ctx.lineTo(s * 0.7, s * 0.7);
    ctx.moveTo(s * 0.7, -s * 0.7); ctx.lineTo(-s * 0.7, s * 0.7);
    ctx.stroke();
  } else if (m.shape === "diamond") {
    const s = m.r * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
  } else if (m.shape === "droplet") {
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, m.r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, alpha * 1.2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCelestiaSilhouette(ctx, w, h) {
  const cx = w * 0.78;
  const cy = h * 0.17;
  const scale = Math.max(0.75, Math.min(1.25, Math.min(w, h) / 760));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 140);
  aura.addColorStop(0, "rgba(255, 248, 214, 0.45)");
  aura.addColorStop(0.5, "rgba(218, 238, 255, 0.16)");
  aura.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 140, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(182, 208, 234, 0.42)";
  ctx.strokeStyle = "rgba(255, 246, 214, 0.5)";
  ctx.lineWidth = 1;

  // Floating island spire & ring silhouette
  ctx.beginPath();
  ctx.moveTo(-64, 8);
  ctx.lineTo(-22, -6);
  ctx.lineTo(-6, -34);
  ctx.lineTo(10, -10);
  ctx.lineTo(54, 4);
  ctx.lineTo(24, 24);
  ctx.lineTo(0, 38);
  ctx.lineTo(-34, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Orbiting sky fragments
  [
    [-86, -12, 14, 7],
    [76, -18, 12, 6],
    [42, 34, 10, 5],
  ].forEach(([fx, fy, fw, fh]) => {
    ctx.beginPath();
    ctx.moveTo(fx, fy - fh);
    ctx.lineTo(fx + fw, fy);
    ctx.lineTo(fx, fy + fh);
    ctx.lineTo(fx - fw, fy);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

function drawDayCloud(ctx, cloud) {
  ctx.save();
  ctx.globalAlpha = cloud.alpha;
  const puffs = [
    [0, 0, cloud.rx * 0.56, cloud.ry],
    [-cloud.rx * 0.34, cloud.ry * 0.22, cloud.rx * 0.38, cloud.ry * 0.72],
    [cloud.rx * 0.34, cloud.ry * 0.18, cloud.rx * 0.4, cloud.ry * 0.78],
  ];
  for (const [ox, oy, rx, ry] of puffs) {
    const grad = ctx.createRadialGradient(
      cloud.x + ox,
      cloud.y + oy - ry * 0.2,
      rx * 0.1,
      cloud.x + ox,
      cloud.y + oy,
      rx
    );
    grad.addColorStop(0, "rgba(255, 253, 246, 0.92)");
    grad.addColorStop(0.65, "rgba(248, 251, 255, 0.52)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cloud.x + ox, cloud.y + oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDayFrame(now, { animate = true } = {}) {
  const canvas = dayState.canvas;
  const ctx = dayState.ctx;
  if (!canvas || !ctx || !dayState.width || !dayState.height) return;

  const w = dayState.width;
  const h = dayState.height;
  const dt = dayState.lastFrameAt ? Math.min(0.05, Math.max(0, (now - dayState.lastFrameAt) / 1000)) : 0.016;
  dayState.lastFrameAt = now;

  ctx.setTransform(dayState.dpr, 0, 0, dayState.dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, w, h);

  const pal = getNationPalette();
  const phase = getResolvedDayPhase();
  const phaseGlowMap = {
    dawn: { cx: 0.22, cy: 0.26, inner: "rgba(255, 174, 152, 0.34)", mid: "rgba(255, 198, 174, 0.20)" },
    day: { cx: 0.14, cy: 0.08, inner: pal.sunGlow, mid: "rgba(255, 243, 204, 0.12)" },
    sunset: { cx: 0.24, cy: 0.32, inner: "rgba(255, 118, 66, 0.38)", mid: "rgba(255, 146, 92, 0.22)" },
    night: { cx: 0.78, cy: 0.14, inner: "rgba(164, 198, 255, 0.24)", mid: "rgba(130, 172, 245, 0.14)" },
  };
  const glowSpec = phaseGlowMap[phase] || phaseGlowMap.day;

  // Atmospheric sun / horizon / moonlight glow
  const sunGlow = ctx.createRadialGradient(
    w * glowSpec.cx,
    h * glowSpec.cy,
    0,
    w * glowSpec.cx,
    h * glowSpec.cy,
    Math.max(w, h) * 0.62,
  );
  sunGlow.addColorStop(0, glowSpec.inner);
  sunGlow.addColorStop(0.45, glowSpec.mid);
  sunGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  drawCelestiaSilhouette(ctx, w, h);
  if (!isSceneImageReady()) {
    drawNationLandscape(ctx, w, h, state.nationPreference, false, now);
  }

  for (const cloud of dayState.clouds) {
    if (animate) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.rx > w + 40) cloud.x = -cloud.rx - 40;
    }
    drawDayCloud(ctx, cloud);
  }

  for (const m of dayState.motes) {
    if (animate) {
      m.x += (m.vx + Math.sin(now * 0.001 + m.phase) * 4) * dt;
      m.y += m.vy * dt;
      if (m.y < -14) m.y = h + 14;
      if (m.y > h + 14) m.y = -14;
      if (m.x > w + 14) m.x = -14;
    }
    const pulse = animate ? 0.58 + 0.42 * Math.sin(now * m.speed + m.phase) : 0.85;
    drawDayMote(ctx, m, Math.max(0.15, Math.min(0.95, m.baseAlpha * pulse)), now);
  }

  for (const p of dayState.prisms) {
    const twinkle = animate ? 0.45 + 0.55 * Math.sin(now * p.speed + p.phase) : 0.85;
    drawFourPointPrism(ctx, p.x, p.y, p.size, p.color, p.baseAlpha * twinkle);
  }
}

function resizeDayCanvas() {
  const canvas = ensureDayCanvas();
  const w = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
  const h = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 800);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  dayState.width = w;
  dayState.height = h;
  dayState.dpr = dpr;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  buildDayScene(w, h);
  drawDayFrame(performance.now(), { animate: !prefersReducedMotion() });
}

function scheduleDayLoop() {
  if (!dayState.active || document.hidden || prefersReducedMotion()) return;
  if (dayState.rafId) return;
  dayState.lastFrameAt = performance.now();
  const tick = (now) => {
    if (!dayState.active || document.hidden || prefersReducedMotion()) {
      dayState.rafId = 0;
      return;
    }
    drawDayFrame(now, { animate: true });
    dayState.rafId = requestAnimationFrame(tick);
  };
  dayState.rafId = requestAnimationFrame(tick);
}

function handleDayVisibilityChange() {
  if (!dayState.active) return;
  if (document.hidden) {
    if (dayState.rafId) {
      cancelAnimationFrame(dayState.rafId);
      dayState.rafId = 0;
    }
  } else if (prefersReducedMotion()) {
    drawDayFrame(performance.now(), { animate: false });
  } else {
    scheduleDayLoop();
  }
}

function handleDayResize() {
  if (!dayState.active) return;
  clearTimeout(dayState.resizeTimer);
  dayState.resizeTimer = setTimeout(() => {
    if (dayState.active) resizeDayCanvas();
  }, 150);
}

function startDaySky() {
  const wasActive = dayState.active;
  dayState.active = true;
  ensureDayCanvas();
  if (!dayState.listenersBound) {
    document.addEventListener("visibilitychange", handleDayVisibilityChange);
    window.addEventListener("resize", handleDayResize, { passive: true });
    dayState.listenersBound = true;
  }
  if (!wasActive || !dayState.width || !dayState.height) {
    resizeDayCanvas();
  }
  if (prefersReducedMotion()) {
    drawDayFrame(performance.now(), { animate: false });
  } else {
    scheduleDayLoop();
  }
}

function stopDaySky() {
  dayState.active = false;
  if (dayState.rafId) {
    cancelAnimationFrame(dayState.rafId);
    dayState.rafId = 0;
  }
  clearTimeout(dayState.resizeTimer);
  if (dayState.listenersBound) {
    document.removeEventListener("visibilitychange", handleDayVisibilityChange);
    window.removeEventListener("resize", handleDayResize);
    dayState.listenersBound = false;
  }
}

function ensureSkyCanvas() {
  if (skyState.canvas && document.body.contains(skyState.canvas)) {
    return skyState.canvas;
  }
  const existing = document.getElementById("teyvat-sky-canvas");
  if (existing) {
    skyState.canvas = existing;
    skyState.ctx = existing.getContext("2d");
    return existing;
  }
  const canvas = document.createElement("canvas");
  canvas.id = "teyvat-sky-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const { container: sceneContainer } = ensureSceneBackdrop();
  if (sceneContainer?.parentNode === document.body) {
    sceneContainer.after(canvas);
  } else {
    document.body.prepend(canvas);
  }
  skyState.canvas = canvas;
  skyState.ctx = canvas.getContext("2d");
  return canvas;
}

function buildSkyScene(w, h) {
  const pal = getNationPalette();
  skyState.stars = Array.from({ length: 170 }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    radius: 0.55 + Math.random() * 1.35,
    baseAlpha: 0.35 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0008 + Math.random() * 0.0022,
    color: pal.starColors[idx % pal.starColors.length],
  }));

  skyState.prisms = Array.from({ length: 14 }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    size: 4.5 + Math.random() * 5.5,
    baseAlpha: 0.45 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0011 + Math.random() * 0.0018,
    color: pal.starColors[idx % pal.starColors.length],
  }));

  const minSide = Math.min(w, h);
  skyState.constellations = CONSTELLATION_TEMPLATES.map((tpl) => {
    const ox = tpl.anchor[0] * w;
    const oy = tpl.anchor[1] * h;
    const span = minSide * tpl.scale * 2.1;
    const nodes = tpl.points.map(([px, py], i) => ({
      x: ox + px * span,
      y: oy + py * span,
      radius: i === 1 || i === 2 ? 2.2 : 1.7,
    }));
    return { nodes, edges: tpl.edges };
  });
}

function spawnMeteor(w, h) {
  const pal = getNationPalette();
  const isNation = Math.random() < 0.78;
  const startX = w * (0.28 + Math.random() * 0.68);
  const startY = h * (-0.05 + Math.random() * 0.38);
  const angle = Math.PI * (0.68 + Math.random() * 0.14);
  const speed = 560 + Math.random() * 340;
  skyState.meteors.push({
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    length: 95 + Math.random() * 90,
    life: 0,
    maxLife: 0.9 + Math.random() * 0.55,
    headColor: isNation ? pal.meteorHead : "#e0baff",
    coreColor: isNation ? pal.meteorCore : "#a972ff",
  });
}

function drawFourPointPrism(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2.1);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const inner = size * 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(size, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, size);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSkyFrame(now, { animate = true } = {}) {
  const canvas = skyState.canvas;
  const ctx = skyState.ctx;
  if (!canvas || !ctx || !skyState.width || !skyState.height) return;

  const w = skyState.width;
  const h = skyState.height;
  const dt = skyState.lastFrameAt ? Math.min(0.05, Math.max(0, (now - skyState.lastFrameAt) / 1000)) : 0.016;
  skyState.lastFrameAt = now;

  ctx.setTransform(skyState.dpr, 0, 0, skyState.dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, w, h);

  const pal = getNationPalette();

  // Diagonal Milky Way nebula glows
  const nebulae = [
    { x: w * 0.22, y: h * 0.18, r: Math.max(w, h) * 0.45, color: pal.nebulae[0] },
    { x: w * 0.56, y: h * 0.44, r: Math.max(w, h) * 0.48, color: pal.nebulae[1] },
    { x: w * 0.82, y: h * 0.78, r: Math.max(w, h) * 0.42, color: pal.nebulae[2] },
  ];
  for (const n of nebulae) {
    const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    grad.addColorStop(0, n.color);
    grad.addColorStop(1, "rgba(5, 10, 24, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Constellations
  ctx.save();
  ctx.strokeStyle = pal.constellationStroke;
  ctx.lineWidth = 1;
  for (const c of skyState.constellations) {
    ctx.beginPath();
    for (const [a, b] of c.edges) {
      ctx.moveTo(c.nodes[a].x, c.nodes[a].y);
      ctx.lineTo(c.nodes[b].x, c.nodes[b].y);
    }
    ctx.stroke();

    for (const node of c.nodes) {
      const aura = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, node.radius * 4.5);
      aura.addColorStop(0, "rgba(255, 232, 168, 0.75)");
      aura.addColorStop(1, "rgba(255, 232, 168, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffe8ae";
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Twinkling background stars
  for (const s of skyState.stars) {
    const twinkle = animate ? 0.55 + 0.45 * Math.sin(now * s.speed + s.phase) : 0.85;
    ctx.globalAlpha = Math.max(0.15, Math.min(1, s.baseAlpha * twinkle));
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 4-point Teyvat prism stars
  for (const p of skyState.prisms) {
    const twinkle = animate ? 0.5 + 0.5 * Math.sin(now * p.speed + p.phase) : 0.9;
    drawFourPointPrism(ctx, p.x, p.y, p.size, p.color, p.baseAlpha * twinkle);
  }

  // Wish shooting stars
  if (animate) {
    if (!skyState.nextMeteorAt) skyState.nextMeteorAt = now + 1400;
    if (now >= skyState.nextMeteorAt) {
      spawnMeteor(w, h);
      skyState.nextMeteorAt = now + 3200 + Math.random() * 3800;
    }

    for (let i = skyState.meteors.length - 1; i >= 0; i--) {
      const m = skyState.meteors[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.life >= m.maxLife) {
        skyState.meteors.splice(i, 1);
        continue;
      }

      const progress = m.life / m.maxLife;
      const alpha = Math.sin(progress * Math.PI);
      const speed = Math.hypot(m.vx, m.vy) || 1;
      const tailX = m.x - (m.vx / speed) * m.length;
      const tailY = m.y - (m.vy / speed) * m.length;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const trail = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      trail.addColorStop(0, m.headColor);
      trail.addColorStop(0.35, m.coreColor);
      trail.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.strokeStyle = trail;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      drawFourPointPrism(ctx, m.x, m.y, 4.5, m.headColor, alpha);
      ctx.restore();
    }
  }

  if (!isSceneImageReady()) {
    drawNationLandscape(ctx, w, h, state.nationPreference, true, now);
  }
}

function resizeSkyCanvas() {
  const canvas = ensureSkyCanvas();
  const w = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
  const h = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 800);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  skyState.width = w;
  skyState.height = h;
  skyState.dpr = dpr;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  buildSkyScene(w, h);
  drawSkyFrame(performance.now(), { animate: !prefersReducedMotion() });
}

function scheduleSkyLoop() {
  if (!skyState.active || document.hidden || prefersReducedMotion()) return;
  if (skyState.rafId) return;
  skyState.lastFrameAt = performance.now();
  const tick = (now) => {
    if (!skyState.active || document.hidden || prefersReducedMotion()) {
      skyState.rafId = 0;
      return;
    }
    drawSkyFrame(now, { animate: true });
    skyState.rafId = requestAnimationFrame(tick);
  };
  skyState.rafId = requestAnimationFrame(tick);
}

function handleVisibilityChange() {
  if (!skyState.active) return;
  if (document.hidden) {
    if (skyState.rafId) {
      cancelAnimationFrame(skyState.rafId);
      skyState.rafId = 0;
    }
  } else if (prefersReducedMotion()) {
    drawSkyFrame(performance.now(), { animate: false });
  } else {
    scheduleSkyLoop();
  }
}

function handleSkyResize() {
  if (!skyState.active) return;
  clearTimeout(skyState.resizeTimer);
  skyState.resizeTimer = setTimeout(() => {
    if (skyState.active) resizeSkyCanvas();
  }, 150);
}

function startStarrySky() {
  const wasActive = skyState.active;
  skyState.active = true;
  ensureSkyCanvas();
  if (!skyState.listenersBound) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("resize", handleSkyResize, { passive: true });
    skyState.listenersBound = true;
  }
  if (!wasActive || !skyState.width || !skyState.height) {
    skyState.meteors = [];
    skyState.nextMeteorAt = 0;
    resizeSkyCanvas();
  }
  if (prefersReducedMotion()) {
    drawSkyFrame(performance.now(), { animate: false });
  } else {
    scheduleSkyLoop();
  }
}

function stopStarrySky() {
  skyState.active = false;
  if (skyState.rafId) {
    cancelAnimationFrame(skyState.rafId);
    skyState.rafId = 0;
  }
  clearTimeout(skyState.resizeTimer);
  skyState.meteors = [];
  if (skyState.listenersBound) {
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("resize", handleSkyResize);
    skyState.listenersBound = false;
  }
}

const DAYPHASE_ORDER = ["auto", "dawn", "day", "sunset", "night"];
const RESOLVED_DAYPHASES = ["dawn", "day", "sunset", "night"];
const DAYPHASE_FALLBACK_META = {
  auto: { icon: "🕒", label: "시간대 자동", shortLabel: "자동" },
  dawn: { icon: "🌅", label: "새벽", shortLabel: "새벽" },
  day: { icon: "☀️", label: "낮", shortLabel: "낮" },
  sunset: { icon: "🌇", label: "노을", shortLabel: "노을" },
  night: { icon: "🌌", label: "밤", shortLabel: "밤" },
};
let clockSyncBound = false;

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
    if (metaTheme) metaTheme.setAttribute("content", resolved === "dark" ? "#050a18" : "#4a3525");

    updateSceneBackdrop(state.nationPreference, { immediate: !animate });
    if (resolved === "dark") {
      stopDaySky();
      startStarrySky();
    } else {
      stopStarrySky();
      startDaySky();
    }

    if (dom.themeToggleIcon) dom.themeToggleIcon.textContent = resolved === "dark" ? "☀" : "🌙";
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.setAttribute("aria-pressed", String(resolved === "dark"));
      dom.themeToggleBtn.title = resolved === "dark" ? "라이트 모드(낮 풍경)로 전환" : "다크 모드(별밤 티바트)로 전환";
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
    if (dayState.active) resizeDayCanvas();
    if (skyState.active) resizeSkyCanvas();
  };

  if (animate && document.documentElement.dataset.theme && prevNation !== valid) {
    runSmoothThemeTransition(commitDom);
  } else {
    commitDom();
  }
}

/** Apply landscape time-of-day lighting phase ("auto", "dawn", "day", "sunset", "night"). */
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
    if (dayState.active) {
      drawDayFrame(performance.now(), { animate: !prefersReducedMotion() });
    }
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
