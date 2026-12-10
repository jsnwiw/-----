import { THEME_STORAGE_KEY } from "./constants.js";
import { dom } from "./dom.js";
import { state } from "./state.js";

const STAR_COLORS = ["#ffe6a3", "#f4f8ff", "#9fc6ff", "#d8c2ff"];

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

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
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
  document.body.prepend(canvas);
  dayState.canvas = canvas;
  dayState.ctx = canvas.getContext("2d");
  return canvas;
}

function buildDayScene(w, h) {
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

  const moteColors = ["#fff6d4", "#ffe39c", "#d8f5ff", "#b8f2de"];
  dayState.motes = Array.from({ length: 42 }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.3 + Math.random() * 2.4,
    vx: 4 + Math.random() * 9,
    vy: -(6 + Math.random() * 11),
    phase: Math.random() * Math.PI * 2,
    speed: 0.0014 + Math.random() * 0.002,
    baseAlpha: 0.32 + Math.random() * 0.42,
    color: moteColors[idx % moteColors.length],
  }));

  dayState.prisms = Array.from({ length: 12 }, (_, idx) => ({
    x: Math.random() * w,
    y: h * (0.06 + Math.random() * 0.65),
    size: 4 + Math.random() * 5,
    baseAlpha: 0.35 + Math.random() * 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0012 + Math.random() * 0.0016,
    color: idx % 2 === 0 ? "#fffbe8" : "#ffe6a6",
  }));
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

  // Warm sunbeams from top-left sky
  const sunGlow = ctx.createRadialGradient(w * 0.14, h * 0.08, 0, w * 0.14, h * 0.08, Math.max(w, h) * 0.58);
  sunGlow.addColorStop(0, "rgba(255, 248, 214, 0.42)");
  sunGlow.addColorStop(0.45, "rgba(255, 243, 204, 0.14)");
  sunGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  drawCelestiaSilhouette(ctx, w, h);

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
      if (m.y < -12) m.y = h + 12;
      if (m.x > w + 12) m.x = -12;
    }
    const pulse = animate ? 0.58 + 0.42 * Math.sin(now * m.speed + m.phase) : 0.85;
    ctx.globalAlpha = Math.max(0.15, Math.min(0.95, m.baseAlpha * pulse));
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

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
  document.body.prepend(canvas);
  skyState.canvas = canvas;
  skyState.ctx = canvas.getContext("2d");
  return canvas;
}

function buildSkyScene(w, h) {
  skyState.stars = Array.from({ length: 170 }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    radius: 0.55 + Math.random() * 1.35,
    baseAlpha: 0.35 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0008 + Math.random() * 0.0022,
    color: STAR_COLORS[idx % STAR_COLORS.length],
  }));

  skyState.prisms = Array.from({ length: 14 }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    size: 4.5 + Math.random() * 5.5,
    baseAlpha: 0.45 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0011 + Math.random() * 0.0018,
    color: idx % 3 === 0 ? "#ffe6a3" : idx % 3 === 1 ? "#eef6ff" : "#a9ceff",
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
  const isGold = Math.random() < 0.72;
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
    headColor: isGold ? "#ffe69c" : "#e0baff",
    coreColor: isGold ? "#f4b942" : "#a972ff",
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

  // Diagonal Milky Way nebula glows
  const nebulae = [
    { x: w * 0.22, y: h * 0.18, r: Math.max(w, h) * 0.45, color: "rgba(56, 108, 194, 0.16)" },
    { x: w * 0.56, y: h * 0.44, r: Math.max(w, h) * 0.48, color: "rgba(92, 86, 178, 0.14)" },
    { x: w * 0.82, y: h * 0.78, r: Math.max(w, h) * 0.42, color: "rgba(44, 128, 176, 0.13)" },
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
  ctx.strokeStyle = "rgba(176, 206, 255, 0.2)";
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

export function getResolvedTheme(pref) {
  if (pref === "dark" || pref === "light") return pref;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemePreference(pref, { persist = false } = {}) {
  state.themePreference = ["light", "dark", "system"].includes(pref) ? pref : "light";
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.themePreference);
    } catch {
      // Ignore storage quota restrictions
    }
  }
  const resolved = getResolvedTheme(state.themePreference);
  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", resolved === "dark" ? "#050a18" : "#4a3525");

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
    dom.themeToggleBtn.title = resolved === "dark" ? "라이트 모드(모험 핸드북)로 전환" : "다크 모드(별밤 티바트)로 전환";
  }
  document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", String(pill.dataset.themePref === state.themePreference));
  });
}

export function initThemeSupport() {
  let saved = "light";
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (["light", "dark", "system"].includes(raw)) saved = raw;
  } catch {
    // Ignore storage read failure
  }
  applyThemePreference(saved, { persist: false });
  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => {
    if (state.themePreference === "system") applyThemePreference("system", { persist: false });
  });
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
}
