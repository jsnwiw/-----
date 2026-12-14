/**
 * @fileoverview 티바트 7개국(+기본 · 노드크라이) 전용 시네마틱 대기·원소 캔버스 이펙트 엔진.
 * - 현재 활성화된 4K 배경 사진(#teyvat-scene-backdrop .teyvat-scene-img.is-active)의 실제 하늘색,
 *   지평선 안개 색감, 가장 밝은 광원(태양·달·조명) 좌표를 자동 분석해 이펙트를 사진 속에 자연스럽게 동화시킵니다.
 * - 3중 심도 레이어(원경 안개·광원 → 중경 고디테일 액터 → 전경 아웃포커싱 보케)와 오프스크린 스프라이트 캐시로
 *   모바일/데스크톱 모두에서 부드러운 60fps 품질을 유지하며, 저전력 탭 정지 및 저모션 접근성을 준수합니다.
 */

const CANVAS_ID = "teyvat-nation-fx-canvas";
const TAU = Math.PI * 2;
const REDUCED_MOTION_RE = "(prefers-reduced-motion: reduce)";

/** 국가별 기본 대표 RGB 팔레트 (배경 이미지 로드 전 폴백 및 사진 색조 블렌딩 기준) */
const NATION_BASE_PALETTES = {
  default: { primary: [188, 228, 255], secondary: [255, 224, 158], mist: [204, 224, 248] },
  mondstadt: { primary: [148, 246, 214], secondary: [232, 255, 240], mist: [182, 236, 218] },
  liyue: { primary: [255, 198, 92], secondary: [255, 126, 54], mist: [246, 206, 152] },
  inazuma: { primary: [255, 208, 232], secondary: [198, 138, 255], mist: [204, 174, 238] },
  sumeru: { primary: [164, 246, 146], secondary: [244, 255, 194], mist: [176, 228, 178] },
  fontaine: { primary: [148, 232, 255], secondary: [232, 248, 255], mist: [176, 224, 248] },
  natlan: { primary: [255, 134, 62], secondary: [255, 214, 108], mist: [238, 136, 92] },
  snezhnaya: { primary: [224, 244, 255], secondary: [112, 236, 216], mist: [188, 220, 246] },
  nodkrai: { primary: [158, 240, 255], secondary: [212, 236, 255], mist: [144, 198, 232] },
};

const fxState = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  dpr: 1,
  nation: "default",
  dayPhase: "day",
  theme: "light",
  scenic: false,
  rafId: 0,
  lastTs: 0,
  elapsed: 0,
  fadeAlpha: 0,
  particles: [],
  bokeh: [],
  ribbons: [],
  specials: [],
  specialTimer: 1.5,
  resizeBound: false,
  samplerCanvas: null,
  samplerCtx: null,
  sampledSrcKey: "",
  photoAtmo: null,
  sprites: null,
};

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function isReducedMotion() {
  return Boolean(window.matchMedia?.(REDUCED_MOTION_RE)?.matches);
}

function mixRgb(rgbA, rgbB, t) {
  const f = clamp(t, 0, 1);
  return [
    Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * f),
    Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * f),
    Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * f),
  ];
}

function rgbStr(rgb, alpha = 1) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/**
 * 시간대·테마·풍경 감상(Scenic) 여부에 따라 대기 효과 명암/발광 가중치를 계산합니다.
 */
function getAtmosphereWeights() {
  const isNightLike = fxState.dayPhase === "night" || fxState.dayPhase === "dawn";
  const isSunset = fxState.dayPhase === "sunset";
  const isDark = fxState.theme === "dark";
  const scenicBoost = fxState.scenic ? 1.0 : 0.78;
  return {
    isNightLike,
    isSunset,
    isDark,
    scenicBoost,
    glowScale: (isDark || isNightLike ? 1.0 : isSunset ? 0.88 : 0.72) * scenicBoost,
    mistScale: (fxState.scenic ? 1.0 : 0.72) * (isNightLike ? 0.92 : isSunset ? 1.0 : 0.8),
  };
}

/* =========================================================
   배경 사진 광원·색감 샘플러 & 오프스크린 스프라이트 캐시
   ========================================================= */

function ensureSprites() {
  if (fxState.sprites) return fxState.sprites;

  const makeCanvas = (size, drawFn) => {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const cctx = c.getContext("2d");
    if (cctx) drawFn(cctx, size);
    return c;
  };

  // 부드러운 다중 정지점 글로우 디스크 (파티클 광륜 공용)
  const glowDisc = makeCanvas(64, (gctx, s) => {
    const half = s / 2;
    const g = gctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.24, "rgba(255, 255, 255, 0.72)");
    g.addColorStop(0.55, "rgba(255, 255, 255, 0.22)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, s, s);
  });

  // 아웃포커싱 전경 렌즈 보케 디스크 (가장자리가 미세하게 밝은 구면 수차 표현)
  const bokehDisc = makeCanvas(96, (bctx, s) => {
    const half = s / 2;
    const r = half * 0.92;
    const g = bctx.createRadialGradient(half, half, r * 0.1, half, half, r);
    g.addColorStop(0, "rgba(255, 255, 255, 0.18)");
    g.addColorStop(0.68, "rgba(255, 255, 255, 0.32)");
    g.addColorStop(0.88, "rgba(255, 255, 255, 0.56)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    bctx.fillStyle = g;
    bctx.beginPath();
    bctx.arc(half, half, r, 0, TAU);
    bctx.fill();
  });

  // 고디테일 6각 설결정 스프라이트 (스네즈나야 빙정 재사용)
  const snowCrystal = makeCanvas(72, (sctx, s) => {
    const half = s / 2;
    const r = half * 0.82;
    sctx.translate(half, half);
    sctx.strokeStyle = "rgba(244, 250, 255, 0.95)";
    sctx.shadowColor = "rgba(182, 232, 255, 0.85)";
    sctx.shadowBlur = 4;
    sctx.lineCap = "round";
    for (let arm = 0; arm < 6; arm++) {
      const ang = (arm * Math.PI) / 3;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      sctx.lineWidth = 1.8;
      sctx.beginPath();
      sctx.moveTo(0, 0);
      sctx.lineTo(cos * r, sin * r);
      sctx.stroke();

      sctx.lineWidth = 1.25;
      for (const frac of [0.42, 0.7]) {
        const bx = cos * r * frac;
        const by = sin * r * frac;
        const barb = r * (frac < 0.5 ? 0.34 : 0.24);
        sctx.beginPath();
        sctx.moveTo(bx, by);
        sctx.lineTo(bx + Math.cos(ang + 0.58) * barb, by + Math.sin(ang + 0.58) * barb);
        sctx.moveTo(bx, by);
        sctx.lineTo(bx + Math.cos(ang - 0.58) * barb, by + Math.sin(ang - 0.58) * barb);
        sctx.stroke();
      }
    }
    sctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    sctx.beginPath();
    sctx.arc(0, 0, 2.8, 0, TAU);
    sctx.fill();
  });

  fxState.sprites = { glowDisc, bokehDisc, snowCrystal };
  return fxState.sprites;
}

/**
 * 현재 활성화된 배경 이미지가 교체·로드될 때 32x18 축소 버퍼로 하늘색·지평선 안개·광원 피크를 추출합니다.
 */
function resolvePhotoAtmosphere() {
  const base = NATION_BASE_PALETTES[fxState.nation] || NATION_BASE_PALETTES.default;
  const fallback = {
    skyRgb: base.primary,
    horizonRgb: base.mist,
    lightRgb: mixRgb(base.secondary, [255, 250, 240], 0.45),
    accentRgb: base.primary,
    mistRgb: base.mist,
    lightX: fxState.nation === "nodkrai" ? 0.74 : fxState.dayPhase === "sunset" ? 0.32 : 0.64,
    lightY: fxState.dayPhase === "night" ? 0.19 : 0.24,
  };

  const activeImg = document.querySelector("#teyvat-scene-backdrop .teyvat-scene-img.is-active");
  if (!activeImg || !activeImg.complete || activeImg.naturalWidth <= 0) {
    return fxState.photoAtmo || fallback;
  }

  const srcKey = `${fxState.nation}:${fxState.dayPhase}:${activeImg.currentSrc || activeImg.src}`;
  if (fxState.sampledSrcKey === srcKey && fxState.photoAtmo) {
    return fxState.photoAtmo;
  }

  try {
    const sw = 32;
    const sh = 18;
    if (!fxState.samplerCanvas) {
      fxState.samplerCanvas = document.createElement("canvas");
      fxState.samplerCanvas.width = sw;
      fxState.samplerCanvas.height = sh;
      fxState.samplerCtx = fxState.samplerCanvas.getContext("2d", { willReadFrequently: true });
    }
    const sctx = fxState.samplerCtx;
    if (!sctx) return fallback;

    sctx.clearRect(0, 0, sw, sh);
    sctx.drawImage(activeImg, 0, 0, sw, sh);
    const data = sctx.getImageData(0, 0, sw, sh).data;

    let skyR = 0, skyG = 0, skyB = 0, skyN = 0;
    let horR = 0, horG = 0, horB = 0, horN = 0;
    let bestScore = -1;
    let bestX = sw * 0.65;
    let bestY = sh * 0.24;
    let bestRgb = fallback.lightRgb;

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const idx = (y * sw + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = r * 0.299 + g * 0.587 + b * 0.114;

        if (y < 6) {
          skyR += r;
          skyG += g;
          skyB += b;
          skyN += 1;
        } else if (y >= 6 && y <= 12) {
          horR += r;
          horG += g;
          horB += b;
          horN += 1;
        }

        // 상단 62% 영역에서 가장 밝은 태양/달/하늘 광원 좌표를 탐색
        if (y <= 11) {
          const edgePenalty = 1 - Math.abs(x / (sw - 1) - 0.5) * 0.18;
          const score = lum * edgePenalty;
          if (score > bestScore) {
            bestScore = score;
            bestX = x + 0.5;
            bestY = y + 0.5;
            bestRgb = [r, g, b];
          }
        }
      }
    }

    const skyRgb = skyN ? [Math.round(skyR / skyN), Math.round(skyG / skyN), Math.round(skyB / skyN)] : base.primary;
    const horRgb = horN ? [Math.round(horR / horN), Math.round(horG / horN), Math.round(horB / horN)] : base.mist;

    const atmo = {
      skyRgb,
      horizonRgb: horRgb,
      lightRgb: mixRgb(bestRgb, mixRgb(base.secondary, [255, 252, 245], 0.4), 0.35),
      accentRgb: mixRgb(base.primary, horRgb, 0.38),
      mistRgb: mixRgb(horRgb, base.mist, 0.45),
      lightX: clamp(bestX / sw, 0.14, 0.86),
      lightY: clamp(bestY / sh, 0.08, 0.46),
    };
    fxState.sampledSrcKey = srcKey;
    fxState.photoAtmo = atmo;
    return atmo;
  } catch {
    // file:// 환경 등에서 Canvas getImageData가 SecurityError를 내더라도 매 프레임 재시도하지 않도록 키 고정
    fxState.sampledSrcKey = srcKey;
    fxState.photoAtmo = fxState.photoAtmo || fallback;
    return fxState.photoAtmo;
  }
}

/* =========================================================
   공통 대기·광학·보케 · 4각 성광 렌더 헬퍼
   ========================================================= */

function drawFourPointStar(ctx, x, y, radius, alpha, colorRgb) {
  if (alpha <= 0.01 || radius <= 0.2) return;
  const sprites = ensureSprites();
  const haloSize = radius * 4.4;
  ctx.save();
  ctx.globalAlpha = clamp(alpha * 0.72, 0, 1);
  ctx.drawImage(sprites.glowDisc, x - haloSize * 0.5, y - haloSize * 0.5, haloSize, haloSize);

  ctx.translate(x, y);
  ctx.globalAlpha = 1;
  const inner = radius * 0.2;
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  grad.addColorStop(0, `rgba(255, 255, 255, ${clamp(alpha, 0, 1).toFixed(3)})`);
  grad.addColorStop(0.55, rgbStr(colorRgb, alpha * 0.82));
  grad.addColorStop(1, rgbStr(colorRgb, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(inner, -inner, radius, 0);
  ctx.quadraticCurveTo(inner, inner, 0, radius);
  ctx.quadraticCurveTo(-inner, inner, -radius, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * 배경 사진에서 탐지된 광원 좌표(lightX, lightY)를 중심으로 은은한 광륜과 볼류메트릭 빛내림을 그립니다.
 */
function drawPhotoLightAndRays(ctx, w, h, t, atmo, { rayAlpha = 0.08, haloAlpha = 0.16, tintRgb = null } = {}) {
  const lx = w * atmo.lightX;
  const ly = h * atmo.lightY;
  const rgb = tintRgb ? mixRgb(atmo.lightRgb, tintRgb, 0.35) : atmo.lightRgb;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  if (haloAlpha > 0.004) {
    const coronaR = Math.min(w, h) * 0.34;
    const corona = ctx.createRadialGradient(lx, ly, 0, lx, ly, coronaR);
    corona.addColorStop(0, rgbStr(mixRgb(rgb, [255, 252, 245], 0.45), haloAlpha));
    corona.addColorStop(0.32, rgbStr(rgb, haloAlpha * 0.46));
    corona.addColorStop(0.7, rgbStr(rgb, haloAlpha * 0.12));
    corona.addColorStop(1, rgbStr(rgb, 0));
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(lx, ly, coronaR, 0, TAU);
    ctx.fill();
  }

  if (rayAlpha > 0.004) {
    const dirBias = atmo.lightX < 0.5 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(t * 0.22 + i * 1.6) * w * 0.025;
      const topX = lx + (i - 1.5) * w * 0.045 + sway;
      const topHalf = w * (0.026 + i * 0.008);
      const botX = topX + dirBias * w * (0.14 + i * 0.05);
      const botHalf = w * (0.11 + i * 0.024);
      const beamH = h * 0.86;

      const grad = ctx.createLinearGradient(topX, Math.max(0, ly - 30), botX, beamH);
      const a = rayAlpha * (0.95 - i * 0.14);
      grad.addColorStop(0, rgbStr(rgb, a * 0.55));
      grad.addColorStop(0.28, rgbStr(rgb, a));
      grad.addColorStop(0.72, rgbStr(rgb, a * 0.28));
      grad.addColorStop(1, rgbStr(rgb, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - topHalf, Math.max(-10, ly - 40));
      ctx.lineTo(topX + topHalf, Math.max(-10, ly - 40));
      ctx.lineTo(botX + botHalf, beamH);
      ctx.lineTo(botX - botHalf, beamH);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * 지평선~하단 배경에 사진 색감을 머금은 다층 유동 안개/대기 산란 레이어를 깔아 원근감을 부여합니다.
 */
function drawHorizonMist(ctx, w, h, t, mistRgb, alpha) {
  if (alpha <= 0.004) return;
  ctx.save();
  const baseTop = h * 0.54;
  const grad = ctx.createLinearGradient(0, baseTop, 0, h);
  grad.addColorStop(0, rgbStr(mistRgb, 0));
  grad.addColorStop(0.42, rgbStr(mistRgb, alpha * 0.65));
  grad.addColorStop(0.78, rgbStr(mistRgb, alpha));
  grad.addColorStop(1, rgbStr(mistRgb, alpha * 0.42));
  ctx.fillStyle = grad;
  ctx.fillRect(0, baseTop, w, h - baseTop);

  // 좌우로 서서히 흐르는 안개 덩어리 2층
  for (let i = 0; i < 2; i++) {
    const cx = w * ((0.25 + i * 0.5 + Math.sin(t * 0.09 + i * 2.1) * 0.12));
    const cy = h * (0.76 + i * 0.09);
    const rx = w * 0.42;
    const ry = h * 0.14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    puff.addColorStop(0, rgbStr(mistRgb, alpha * 0.72));
    puff.addColorStop(1, rgbStr(mistRgb, 0));
    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * 화면 가장자리를 스치는 전경 아웃포커싱 보케 레이어 (카메라 렌즈 심도 효과).
 */
function updateAndDrawBokeh(ctx, w, h, dt, t, rgb, alphaScale) {
  const sprites = ensureSprites();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const b of fxState.bokeh) {
    b.x += (b.vx + Math.sin(t * 0.45 + b.phase) * 7) * dt;
    b.y += b.vy * dt;
    if (b.y < -b.size || b.y > h + b.size || b.x < -b.size || b.x > w + b.size) {
      b.x = Math.random() < 0.5 ? rand(-w * 0.04, w * 0.24) : rand(w * 0.76, w * 1.04);
      b.y = b.vy < 0 ? h + b.size * 0.8 : -b.size * 0.8;
    }
    const pulse = 0.72 + 0.28 * Math.sin(t * 1.2 + b.phase);
    const a = b.alpha * pulse * alphaScale;
    if (a <= 0.005) continue;

    // 틴트 효과를 위한 2단 보케: 중앙부 글로우 + 보케 디스크
    ctx.globalAlpha = a * 0.55;
    ctx.drawImage(sprites.bokehDisc, b.x - b.size * 0.5, b.y - b.size * 0.5, b.size, b.size);
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.size * 0.48);
    g.addColorStop(0, rgbStr(mixRgb(rgb, [255, 255, 255], 0.35), a * 0.5));
    g.addColorStop(0.7, rgbStr(rgb, a * 0.22));
    g.addColorStop(1, rgbStr(rgb, 0));
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size * 0.48, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* =========================================================
   국가별 심도 파티클 · 시그니처 스폰
   ========================================================= */

function createParticle(nation, w, h, scatterY = true) {
  const depth = rand(0.38, 1.15);
  const edgeBias = Math.random() < 0.56;
  const x = edgeBias
    ? (Math.random() < 0.5 ? rand(0, w * 0.3) : rand(w * 0.7, w))
    : rand(0, w);
  const y = scatterY ? rand(0, h) : -28;

  switch (nation) {
    case "mondstadt": {
      const isDandelion = Math.random() < 0.56;
      return {
        kind: isDandelion ? "dandelion" : "leaf",
        depth,
        x: scatterY ? rand(0, w) : rand(-60, w * 0.3),
        y: scatterY ? rand(0, h) : rand(h * 0.08, h * 0.88),
        vx: rand(22, 54) * (0.65 + depth * 0.45),
        vy: rand(-9, 13),
        size: (isDandelion ? rand(7, 12.5) : rand(5, 9)) * (0.7 + depth * 0.42),
        rot: rand(0, TAU),
        vRot: rand(-1.1, 1.1),
        pitch: rand(0, TAU),
        vPitch: rand(1.1, 2.2),
        phase: rand(0, TAU),
        alpha: rand(0.45, 0.85) * (0.58 + depth * 0.38),
      };
    }
    case "liyue": {
      const isLantern = Math.random() < 0.42;
      return {
        kind: isLantern ? "lantern" : "geo",
        depth,
        x,
        y: scatterY ? rand(h * 0.14, h) : h + rand(20, 90),
        vx: rand(-5, 5),
        vy: (isLantern ? -rand(14, 30) : -rand(9, 22)) * (0.65 + depth * 0.4),
        size: (isLantern ? rand(9, 18) : rand(2.5, 5.5)) * (0.62 + depth * 0.46),
        phase: rand(0, TAU),
        rot: rand(0, TAU),
        vRot: rand(-0.9, 0.9),
        alpha: (isLantern ? rand(0.68, 0.96) : rand(0.44, 0.84)) * (0.58 + depth * 0.38),
      };
    }
    case "inazuma": {
      const isSpark = Math.random() < 0.28;
      return {
        kind: isSpark ? "electroSpark" : "sakura",
        depth,
        x: scatterY ? rand(0, w) : rand(-40, w * 1.12),
        y: scatterY ? rand(0, h) : -22,
        vx: isSpark ? rand(-10, 10) : -rand(18, 42) * (0.7 + depth * 0.35),
        vy: isSpark ? -rand(7, 19) : rand(24, 50) * (0.7 + depth * 0.35),
        size: (isSpark ? rand(2.4, 4.8) : rand(6, 11)) * (0.68 + depth * 0.4),
        rot: rand(0, TAU),
        vRot: rand(-1.7, 1.7),
        pitch: rand(0, TAU),
        vPitch: rand(1.6, 3.2),
        phase: rand(0, TAU),
        alpha: rand(0.54, 0.92) * (0.6 + depth * 0.36),
      };
    }
    case "sumeru": {
      const isLeaf = Math.random() < 0.28;
      return {
        kind: isLeaf ? "leaf" : "firefly",
        depth,
        x,
        y: scatterY ? rand(0, h) : (isLeaf ? -20 : h + 18),
        vx: rand(-13, 15),
        vy: isLeaf ? rand(16, 30) : -rand(6, 16),
        size: (isLeaf ? rand(5.2, 8.8) : rand(2.4, 5.0)) * (0.7 + depth * 0.38),
        rot: rand(0, TAU),
        vRot: rand(-1.1, 1.1),
        phase: rand(0, TAU),
        alpha: rand(0.48, 0.92) * (0.6 + depth * 0.36),
        trail: [],
      };
    }
    case "fontaine": {
      const isBubble = Math.random() < 0.7;
      return {
        kind: isBubble ? "bubble" : "droplet",
        depth,
        x,
        y: scatterY ? rand(h * 0.1, h) : h + rand(12, 60),
        vx: rand(-5, 5),
        vy: -rand(15, 38) * (0.65 + depth * 0.42),
        size: (isBubble ? rand(5.0, 14.5) : rand(2.0, 3.8)) * (0.65 + depth * 0.42),
        phase: rand(0, TAU),
        tintMix: Math.random(),
        alpha: (isBubble ? rand(0.42, 0.78) : rand(0.35, 0.65)) * (0.6 + depth * 0.36),
      };
    }
    case "natlan": {
      return {
        kind: Math.random() < 0.66 ? "ember" : "phlogiston",
        depth,
        x,
        y: scatterY ? rand(h * 0.16, h) : h + rand(10, 60),
        vx: rand(-14, 22),
        vy: -rand(32, 84) * (0.72 + depth * 0.35),
        size: rand(2.0, 4.6) * (0.7 + depth * 0.38),
        phase: rand(0, TAU),
        alpha: rand(0.55, 0.95) * (0.6 + depth * 0.36),
        trail: [],
      };
    }
    case "snezhnaya": {
      const isCrystal = Math.random() < 0.42;
      return {
        kind: isCrystal ? "crystal" : "snow",
        depth,
        x: scatterY ? rand(0, w) : rand(-60, w * 1.08),
        y: scatterY ? rand(0, h) : -24,
        vx: -rand(9, 28) * (0.65 + depth * 0.4),
        vy: (isCrystal ? rand(20, 42) : rand(16, 36)) * (0.65 + depth * 0.4),
        size: (isCrystal ? rand(10, 18) : rand(2.2, 4.8)) * (0.68 + depth * 0.4),
        rot: rand(0, TAU),
        vRot: rand(-0.85, 0.85),
        phase: rand(0, TAU),
        alpha: (isCrystal ? rand(0.52, 0.88) : rand(0.38, 0.74)) * (0.58 + depth * 0.38),
      };
    }
    case "nodkrai": {
      const isKuuvahki = Math.random() < 0.42;
      return {
        kind: isKuuvahki ? "kuuvahki" : "moonMote",
        depth,
        x,
        y: scatterY ? rand(0, h) : h + rand(12, 60),
        vx: rand(-9, 9),
        vy: (isKuuvahki ? -rand(11, 24) : -rand(6, 15)) * (0.7 + depth * 0.36),
        size: (isKuuvahki ? rand(5.2, 9.2) : rand(2.4, 5.2)) * (0.7 + depth * 0.38),
        rot: rand(0, TAU),
        vRot: rand(-1.05, 1.05),
        phase: rand(0, TAU),
        alpha: rand(0.5, 0.92) * (0.6 + depth * 0.36),
      };
    }
    default: {
      return {
        kind: Math.random() < 0.44 ? "star4" : "mote",
        depth,
        x,
        y,
        vx: rand(-6, 6),
        vy: -rand(4, 13) * (0.7 + depth * 0.35),
        size: rand(2.5, 6.0) * (0.7 + depth * 0.38),
        phase: rand(0, TAU),
        alpha: rand(0.42, 0.88) * (0.6 + depth * 0.36),
      };
    }
  }
}

function seedSceneActors() {
  const { width: w, height: h, nation } = fxState;
  if (!w || !h) return;

  const counts = {
    default: 26,
    mondstadt: 28,
    liyue: 26,
    inazuma: 32,
    sumeru: 30,
    fontaine: 28,
    natlan: 34,
    snezhnaya: 36,
    nodkrai: 32,
  };
  const target = counts[nation] || 26;
  fxState.particles = Array.from({ length: target }, () => createParticle(nation, w, h, true))
    .sort((a, b) => a.depth - b.depth);
  fxState.specials = [];
  fxState.specialTimer = rand(0.7, 2.0);

  // 화면 양쪽 가장자리에 머무는 전경 아웃포커싱 보케 (6개)
  const fallingNation = nation === "inazuma" || nation === "snezhnaya";
  fxState.bokeh = Array.from({ length: 6 }, (_, i) => ({
    x: i % 2 === 0 ? rand(-w * 0.02, w * 0.22) : rand(w * 0.78, w * 1.02),
    y: rand(h * 0.1, h * 0.9),
    vx: nation === "mondstadt" ? rand(12, 24) : rand(-6, 6),
    vy: fallingNation ? rand(8, 18) : -rand(7, 16),
    size: rand(26, 56),
    phase: rand(0, TAU),
    alpha: rand(0.11, 0.22),
  }));

  if (nation === "mondstadt") {
    fxState.ribbons = Array.from({ length: 5 }, (_, i) => ({
      yRatio: 0.14 + i * 0.17,
      speed: rand(0.24, 0.44),
      amp: rand(16, 34),
      lenRatio: rand(0.26, 0.44),
      offset: rand(0, 1.4),
      alpha: rand(0.14, 0.26),
    }));
  } else if (nation === "fontaine") {
    fxState.ribbons = Array.from({ length: 3 }, (_, i) => ({
      yRatio: 0.56 + i * 0.14,
      speed: rand(0.4, 0.65),
      amp: rand(6, 14),
      offset: rand(0, TAU),
      alpha: rand(0.1, 0.18),
    }));
  } else {
    fxState.ribbons = [];
  }
}

/* =========================================================
   개별 국가 시그니처 렌더러 (배경 사진 광원·색감 동기화)
   ========================================================= */

function renderDefault(ctx, w, h, dt, t, weights, globalFade, atmo) {
  if (!weights.isNightLike || fxState.dayPhase === "dawn") {
    const rayAlpha = (fxState.dayPhase === "day" ? 0.075 : 0.095) * weights.scenicBoost * globalFade;
    drawPhotoLightAndRays(ctx, w, h, t, atmo, { rayAlpha, haloAlpha: rayAlpha * 1.8 });
  } else {
    drawPhotoLightAndRays(ctx, w, h, t, atmo, { rayAlpha: 0, haloAlpha: 0.14 * weights.scenicBoost * globalFade });
  }
  drawHorizonMist(ctx, w, h, t, atmo.mistRgb, 0.11 * weights.mistScale * globalFade);

  // 밤·새벽에는 사진 상공 광원 각도에 맞춰 기원 유성 스폰
  if (weights.isNightLike) {
    fxState.specialTimer -= dt;
    if (fxState.specialTimer <= 0 && fxState.specials.length < 2) {
      fxState.specials.push({
        x: rand(w * 0.18, w * 0.88),
        y: rand(h * 0.04, h * 0.24),
        vx: -rand(320, 480),
        vy: rand(120, 200),
        life: 0,
        maxLife: rand(0.85, 1.3),
        len: rand(120, 185),
      });
      fxState.specialTimer = rand(2.6, 5.2);
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const trailRgb = mixRgb(atmo.lightRgb, [178, 222, 255], 0.45);
    for (let i = fxState.specials.length - 1; i >= 0; i--) {
      const m = fxState.specials[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const p = m.life / m.maxLife;
      if (p >= 1) {
        fxState.specials.splice(i, 1);
        continue;
      }
      const env = Math.sin(p * Math.PI);
      const a = env * 0.88 * globalFade;
      const mag = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / mag) * m.len * env;
      const ty = m.y - (m.vy / mag) * m.len * env;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(255, 252, 232, ${a.toFixed(3)})`);
      grad.addColorStop(0.28, rgbStr(trailRgb, a * 0.65));
      grad.addColorStop(1, rgbStr(trailRgb, 0));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      drawFourPointStar(ctx, m.x, m.y, 5.8 * env, a, mixRgb(atmo.lightRgb, [255, 240, 186], 0.5));
    }
    ctx.restore();
  }

  // 원석 성광 모트
  const sprites = ensureSprites();
  const moteRgb = mixRgb(atmo.lightRgb, weights.isSunset ? [255, 212, 146] : [188, 228, 255], 0.52);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 6) * dt;
    p.y += p.vy * dt;
    if (p.y < -24 || p.x < -24 || p.x > w + 24) {
      Object.assign(p, createParticle("default", w, h, false), { y: h + 18 });
    }
    const pulse = 0.52 + 0.48 * Math.sin(t * 2.1 + p.phase);
    const a = p.alpha * pulse * weights.glowScale * globalFade;
    if (p.kind === "star4") {
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.15, a, moteRgb);
    } else {
      const d = p.size * 4.2;
      ctx.globalAlpha = a * 0.85;
      ctx.drawImage(sprites.glowDisc, p.x - d * 0.5, p.y - d * 0.5, d, d);
    }
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, moteRgb, weights.glowScale * globalFade * 0.72);
}

function renderMondstadt(ctx, w, h, dt, t, weights, globalFade, atmo) {
  drawPhotoLightAndRays(ctx, w, h, t, atmo, {
    rayAlpha: (weights.isNightLike ? 0.03 : 0.07) * weights.scenicBoost * globalFade,
    haloAlpha: 0.14 * weights.scenicBoost * globalFade,
    tintRgb: [176, 255, 224],
  });
  drawHorizonMist(ctx, w, h, t, atmo.mistRgb, 0.1 * weights.mistScale * globalFade);

  // 아네모 실크 기류 리본
  const windRgb = mixRgb(atmo.lightRgb, [142, 246, 216], 0.55);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const rb of fxState.ribbons) {
    rb.offset = (rb.offset + rb.speed * dt * 0.42) % 1.45;
    const startP = rb.offset - 0.35;
    const endP = startP + rb.lenRatio;
    const steps = 26;
    const pts = [];
    for (let s = 0; s <= steps; s++) {
      const u = startP + (endP - startP) * (s / steps);
      const px = u * w;
      const py = h * rb.yRatio + Math.sin(u * 6.5 + t * 1.35) * rb.amp - u * h * 0.08;
      pts.push([px, py, s / steps]);
    }
    for (let s = 0; s < pts.length - 1; s++) {
      const [x1, y1, f] = pts[s];
      const [x2, y2] = pts[s + 1];
      const env = Math.sin(f * Math.PI);
      const a = rb.alpha * env * weights.scenicBoost * globalFade * 0.65;
      if (a <= 0.005) continue;
      ctx.strokeStyle = rgbStr(windRgb, a);
      ctx.lineWidth = 1.0 + env * 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 역광 발광 민들레 홀씨와 3D 회전 바람 잎사귀
  const sprites = ensureSprites();
  const leafRgb = mixRgb(atmo.horizonRgb, [136, 232, 166], 0.62);
  const fluffRgb = mixRgb(atmo.lightRgb, [224, 255, 244], 0.55);
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 14) * dt;
    p.y += (p.vy + Math.cos(t * 1.1 + p.phase) * 12) * dt;
    p.rot += p.vRot * dt;
    p.pitch += p.vPitch * dt;
    if (p.x > w + 45 || p.y < -45 || p.y > h + 45) {
      Object.assign(p, createParticle("mondstadt", w, h, false));
    }
    const a = p.alpha * weights.scenicBoost * globalFade;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === "dandelion") {
      // 솜털 주변의 부드러운 역광 헤일로
      const haloD = p.size * 2.4;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a * 0.36;
      ctx.drawImage(sprites.glowDisc, -haloD * 0.5, -p.size * 0.25 - haloD * 0.5, haloD, haloD);
      ctx.restore();

      ctx.strokeStyle = rgbStr(fluffRgb, a * 0.88);
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(0, p.size * 0.56);
      ctx.lineTo(0, -p.size * 0.16);
      for (let f = -4; f <= 4; f++) {
        const ang = -Math.PI / 2 + f * 0.22;
        ctx.moveTo(0, -p.size * 0.16);
        ctx.lineTo(Math.cos(ang) * p.size * 0.72, -p.size * 0.16 + Math.sin(ang) * p.size * 0.72);
      }
      ctx.stroke();

      ctx.fillStyle = rgbStr(mixRgb(fluffRgb, [170, 255, 218], 0.45), a * 0.92);
      ctx.beginPath();
      ctx.arc(0, p.size * 0.58, 1.6, 0, TAU);
      ctx.fill();
    } else {
      const flip = Math.max(0.28, Math.abs(Math.cos(p.pitch)));
      ctx.scale(1, flip);
      const s = p.size;
      const g = ctx.createLinearGradient(-s, 0, s, 0);
      g.addColorStop(0, rgbStr(mixRgb(leafRgb, atmo.lightRgb, 0.3), a * 0.85));
      g.addColorStop(1, rgbStr(leafRgb, a * 0.65));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(0, -s * 0.56, s, 0);
      ctx.quadraticCurveTo(0, s * 0.56, -s, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, fluffRgb, weights.glowScale * globalFade * 0.68);
}

function renderLiyue(ctx, w, h, dt, t, weights, globalFade, atmo) {
  drawPhotoLightAndRays(ctx, w, h, t, atmo, {
    rayAlpha: (weights.isNightLike ? 0.025 : 0.07) * weights.scenicBoost * globalFade,
    haloAlpha: 0.15 * weights.scenicBoost * globalFade,
    tintRgb: [255, 206, 128],
  });
  drawHorizonMist(ctx, w, h, t, atmo.mistRgb, 0.12 * weights.mistScale * globalFade);

  const sprites = ensureSprites();
  const geoRgb = mixRgb(atmo.lightRgb, [255, 212, 114], 0.58);
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 0.85 + p.phase) * 9) * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;
    if (p.y < -55) {
      Object.assign(p, createParticle("liyue", w, h, false));
    }

    if (p.kind === "lantern") {
      const flicker = 0.86 + 0.14 * Math.sin(t * 4.4 + p.phase);
      const a = p.alpha * flicker * weights.scenicBoost * globalFade;
      const lw = p.size;
      const lh = p.size * 1.32;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(t * 1.15 + p.phase) * 0.07);

      // 따뜻한 비단등 주변부 광륜 (스프라이트)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a * 0.44;
      const haloD = lh * 3.1;
      ctx.drawImage(sprites.glowDisc, -haloD * 0.5, -haloD * 0.5, haloD, haloD);
      ctx.restore();

      // 사다리꼴 소등 실크 몸체 + 내부 촛불 심지 그라데이션
      const bodyGrad = ctx.createRadialGradient(0, lh * 0.12, lw * 0.06, 0, -lh * 0.05, lh * 0.72);
      bodyGrad.addColorStop(0, `rgba(255, 248, 198, ${a.toFixed(3)})`);
      bodyGrad.addColorStop(0.45, `rgba(255, 182, 74, ${(a * 0.94).toFixed(3)})`);
      bodyGrad.addColorStop(1, `rgba(210, 82, 28, ${(a * 0.86).toFixed(3)})`);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-lw * 0.44, -lh * 0.46);
      ctx.quadraticCurveTo(0, -lh * 0.56, lw * 0.44, -lh * 0.46);
      ctx.lineTo(lw * 0.34, lh * 0.42);
      ctx.lineTo(-lw * 0.34, lh * 0.42);
      ctx.closePath();
      ctx.fill();

      // 윗면 개구부 타원 및 실크 리브 프레임
      ctx.fillStyle = `rgba(255, 214, 126, ${(a * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, -lh * 0.46, lw * 0.42, lh * 0.08, 0, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = `rgba(122, 42, 14, ${(a * 0.68).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-lw * 0.14, -lh * 0.45);
      ctx.lineTo(-lw * 0.11, lh * 0.42);
      ctx.moveTo(lw * 0.14, -lh * 0.45);
      ctx.lineTo(lw * 0.11, lh * 0.42);
      ctx.stroke();

      // 바람에 흔들리는 하단 등불 술
      const swayX = Math.sin(t * 2.8 + p.phase) * lw * 0.18;
      ctx.strokeStyle = `rgba(255, 204, 110, ${(a * 0.84).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, lh * 0.42);
      ctx.quadraticCurveTo(swayX * 0.5, lh * 0.56, swayX, lh * 0.72);
      ctx.stroke();
      ctx.restore();
    } else {
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.8 + p.phase);
      const a = p.alpha * pulse * weights.glowScale * globalFade;
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.1, a, geoRgb);
    }
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, geoRgb, weights.glowScale * globalFade * 0.68);
}

function renderInazuma(ctx, w, h, dt, t, weights, globalFade, atmo) {
  drawPhotoLightAndRays(ctx, w, h, t, atmo, {
    rayAlpha: (weights.isNightLike ? 0.03 : 0.065) * weights.scenicBoost * globalFade,
    haloAlpha: 0.14 * weights.scenicBoost * globalFade,
    tintRgb: [212, 162, 255],
  });
  drawHorizonMist(ctx, w, h, t, atmo.mistRgb, 0.1 * weights.mistScale * globalFade);

  // 분기 가지를 포함한 상공 뇌전 아크 (부드러운 잔광 + 중심 코어)
  fxState.specialTimer -= dt;
  if (fxState.specialTimer <= 0 && fxState.specials.length < 1) {
    const startX = rand(w * 0.18, w * 0.82);
    const startY = rand(h * 0.04, h * 0.14);
    const mainSegs = [[startX, startY]];
    let branchSegs = null;
    let cx = startX;
    let cy = startY;
    for (let k = 0; k < 6; k++) {
      cx += rand(-24, 24);
      cy += rand(15, 28);
      mainSegs.push([cx, cy]);
      if (k === 2) {
        let bx = cx;
        let by = cy;
        branchSegs = [[bx, by]];
        for (let b = 0; b < 3; b++) {
          bx += rand(-22, 22);
          by += rand(12, 22);
          branchSegs.push([bx, by]);
        }
      }
    }
    fxState.specials.push({ mainSegs, branchSegs, life: 0, maxLife: 0.44 });
    fxState.specialTimer = rand(3.0, 6.2);
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const elecRgb = mixRgb(atmo.lightRgb, [196, 134, 255], 0.62);
  for (let i = fxState.specials.length - 1; i >= 0; i--) {
    const arc = fxState.specials[i];
    arc.life += dt;
    const p = arc.life / arc.maxLife;
    if (p >= 1) {
      fxState.specials.splice(i, 1);
      continue;
    }
    const env = Math.sin(p * Math.PI);
    const a = env * (weights.isNightLike ? 0.72 : 0.45) * weights.scenicBoost * globalFade;
    const drawBolt = (segs, widthMul) => {
      if (!segs) return;
      ctx.strokeStyle = rgbStr(elecRgb, a * 0.42 * widthMul);
      ctx.lineWidth = 4.4 * widthMul;
      ctx.lineJoin = "round";
      ctx.beginPath();
      segs.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 232, 255, ${(a * widthMul).toFixed(3)})`;
      ctx.lineWidth = 1.25 * widthMul;
      ctx.stroke();
    };
    drawBolt(arc.mainSegs, 1.0);
    drawBolt(arc.branchSegs, 0.68);
  }
  ctx.restore();

  // 사진 색온도와 어우러지는 3D 텀블링 벚꽃잎 + 번개 정전기 입자
  const sakuraTip = mixRgb(atmo.lightRgb, [255, 234, 244], 0.62);
  const sakuraBase = mixRgb(atmo.horizonRgb, [238, 152, 198], 0.68);
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.6 + p.phase) * 16) * dt;
    p.y += p.vy * dt;
    if (p.kind === "sakura") {
      p.rot += p.vRot * dt;
      p.pitch += p.vPitch * dt;
      if (p.y > h + 32 || p.x < -42) {
        Object.assign(p, createParticle("inazuma", w, h, false), { kind: "sakura" });
      }
      const flip = Math.max(0.24, Math.abs(Math.cos(p.pitch)));
      const a = p.alpha * weights.scenicBoost * globalFade;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flip);
      const s = p.size;
      const g = ctx.createLinearGradient(0, -s, 0, s);
      g.addColorStop(0, rgbStr(sakuraTip, a));
      g.addColorStop(1, rgbStr(sakuraBase, a * 0.92));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 0.95, s * 0.25, -s * 0.72, -s * 0.85, -s * 0.16, -s * 0.78);
      ctx.lineTo(0, -s * 0.45);
      ctx.lineTo(s * 0.16, -s * 0.78);
      ctx.bezierCurveTo(s * 0.72, -s * 0.85, s * 0.95, s * 0.25, 0, s * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      if (p.y < -20) {
        Object.assign(p, createParticle("inazuma", w, h, false), { kind: "electroSpark", y: h + 15 });
      }
      const pulse = 0.45 + 0.55 * Math.sin(t * 4.5 + p.phase);
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.15, p.alpha * pulse * weights.glowScale * globalFade, elecRgb);
    }
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, sakuraBase, weights.glowScale * globalFade * 0.64);
}

function renderSumeru(ctx, w, h, dt, t, weights, globalFade, atmo) {
  if (!weights.isNightLike || fxState.dayPhase === "dawn") {
    drawPhotoLightAndRays(ctx, w, h, t, atmo, {
      rayAlpha: 0.075 * weights.scenicBoost * globalFade,
      haloAlpha: 0.14 * weights.scenicBoost * globalFade,
      tintRgb: [216, 255, 198],
    });
  } else {
    drawPhotoLightAndRays(ctx, w, h, t, atmo, { rayAlpha: 0, haloAlpha: 0.12 * weights.scenicBoost * globalFade });
  }
  drawHorizonMist(ctx, w, h, t, atmo.mistRgb, 0.12 * weights.mistScale * globalFade);

  const sprites = ensureSprites();
  const flyRgb = mixRgb(atmo.lightRgb, [154, 250, 148], 0.54);
  const leafRgb = mixRgb(atmo.horizonRgb, [144, 228, 138], 0.65);

  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.2 + p.phase) * 15) * dt;
    p.y += (p.vy + Math.cos(t * 0.95 + p.phase) * 9) * dt;
    p.rot += p.vRot * dt;

    if (p.kind === "leaf") {
      if (p.y > h + 30) Object.assign(p, createParticle("sumeru", w, h, false), { kind: "leaf" });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = rgbStr(leafRgb, p.alpha * 0.8 * weights.scenicBoost * globalFade);
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.quadraticCurveTo(0, -p.size * 0.55, p.size, 0);
      ctx.quadraticCurveTo(0, p.size * 0.55, -p.size, 0);
      ctx.fill();
      ctx.restore();
    } else {
      if (p.y < -20) {
        Object.assign(p, createParticle("sumeru", w, h, false), { kind: "firefly", trail: [] });
      }
      // 반딧불 곡선 비행 궤적 기록
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 7) p.trail.shift();

      const pulse = 0.42 + 0.58 * Math.sin(t * 2.6 + p.phase);
      const a = p.alpha * pulse * weights.glowScale * globalFade;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (p.trail.length > 1) {
        for (let i = 0; i < p.trail.length - 1; i++) {
          const frac = (i + 1) / p.trail.length;
          ctx.strokeStyle = rgbStr(flyRgb, a * frac * 0.35);
          ctx.lineWidth = p.size * frac * 0.72;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.trail[i][0], p.trail[i][1]);
          ctx.lineTo(p.trail[i + 1][0], p.trail[i + 1][1]);
          ctx.stroke();
        }
      }
      const glowD = p.size * 5.2;
      ctx.globalAlpha = a * 0.92;
      ctx.drawImage(sprites.glowDisc, p.x - glowD * 0.5, p.y - glowD * 0.5, glowD, glowD);
      ctx.restore();
    }
  }

  updateAndDrawBokeh(ctx, w, h, dt, t, flyRgb, weights.glowScale * globalFade * 0.65);
}

function renderFontaine(ctx, w, h, dt, t, weights, globalFade, atmo) {
  drawPhotoLightAndRays(ctx, w, h, t, atmo, {
    rayAlpha: (weights.isNightLike ? 0.03 : 0.07) * weights.scenicBoost * globalFade,
    haloAlpha: 0.14 * weights.scenicBoost * globalFade,
    tintRgb: [164, 234, 255],
  });

  // 수면 부근 커스틱 간섭 물결 리본
  const causticRgb = mixRgb(atmo.lightRgb, [154, 234, 255], 0.56);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const rb of fxState.ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) {
      const y = h * rb.yRatio + Math.sin(x * 0.0055 + t * rb.speed + rb.offset) * rb.amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgbStr(causticRgb, rb.alpha * weights.scenicBoost * globalFade);
    ctx.lineWidth = 2.1;
    ctx.stroke();
  }
  ctx.restore();

  // 프네우마·우시아 이중 굴절 하이라이트 물방울 & 기포
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 11) * dt;
    p.y += p.vy * dt;
    if (p.y < -32) {
      Object.assign(p, createParticle("fontaine", w, h, false));
    }
    const a = p.alpha * weights.scenicBoost * globalFade;
    const rimRgb = p.tintMix < 0.72 ? causticRgb : mixRgb(atmo.lightRgb, [255, 234, 174], 0.55);
    if (p.kind === "bubble") {
      const r = p.size;
      const g = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, r * 0.1, p.x, p.y, r);
      g.addColorStop(0, "rgba(232, 250, 255, 0.06)");
      g.addColorStop(0.68, rgbStr(rimRgb, a * 0.18));
      g.addColorStop(1, rgbStr(rimRgb, a * 0.5));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = rgbStr(mixRgb(rimRgb, [255, 255, 255], 0.45), a * 0.78);
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // 상단 좌측 정반사 + 하단 우측 반대편 투과 굴절 림
      ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.94).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.66, -Math.PI * 0.85, -Math.PI * 0.35);
      ctx.stroke();

      ctx.strokeStyle = rgbStr(rimRgb, a * 0.65);
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.72, Math.PI * 0.18, Math.PI * 0.48);
      ctx.stroke();
    } else {
      ctx.fillStyle = rgbStr(rimRgb, a * 0.8);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, causticRgb, weights.glowScale * globalFade * 0.7);
}

function renderNatlan(ctx, w, h, dt, t, weights, globalFade, atmo) {
  drawPhotoLightAndRays(ctx, w, h, t, atmo, {
    rayAlpha: 0.055 * weights.scenicBoost * globalFade,
    haloAlpha: 0.14 * weights.scenicBoost * globalFade,
    tintRgb: [255, 168, 92],
  });
  // 하단 지열 · 열소 붉은 대기 아지랑이
  drawHorizonMist(ctx, w, h, t, mixRgb(atmo.horizonRgb, [255, 118, 54], 0.46), 0.14 * weights.mistScale * globalFade);

  // 다중 세그먼트 곡선 꼬리를 가진 열소/불씨
  const sprites = ensureSprites();
  const emberRgb = mixRgb(atmo.lightRgb, [255, 134, 58], 0.62);
  const phloRgb = mixRgb(atmo.lightRgb, [255, 214, 96], 0.58);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of fxState.particles) {
    const turbX = Math.sin(t * 2.5 + p.phase + p.y * 0.0085) * 34;
    p.x += (p.vx + turbX) * dt;
    p.y += p.vy * dt;
    if (p.y < -32) {
      Object.assign(p, createParticle("natlan", w, h, false), { trail: [] });
    }
    p.trail.push([p.x, p.y]);
    if (p.trail.length > 6) p.trail.shift();

    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2 + p.phase);
    const a = p.alpha * pulse * weights.glowScale * globalFade;
    const isPhlo = p.kind === "phlogiston";
    const tailRgb = isPhlo ? phloRgb : emberRgb;

    if (p.trail.length > 1) {
      for (let i = 0; i < p.trail.length - 1; i++) {
        const frac = (i + 1) / p.trail.length;
        ctx.strokeStyle = rgbStr(tailRgb, a * frac * 0.72);
        ctx.lineWidth = p.size * frac * 0.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.trail[i][0], p.trail[i][1]);
        ctx.lineTo(p.trail[i + 1][0], p.trail[i + 1][1]);
        ctx.stroke();
      }
    }

    const glowD = p.size * 4.8;
    ctx.globalAlpha = a * 0.9;
    ctx.drawImage(sprites.glowDisc, p.x - glowD * 0.5, p.y - glowD * 0.5, glowD, glowD);
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, phloRgb, weights.glowScale * globalFade * 0.65);
}

function renderSnezhnaya(ctx, w, h, dt, t, weights, globalFade, atmo) {
  // 연속 곡선 스트립 기반 극지 오로라 커튼 (밤·새벽·노을 강조)
  const auroraBase = (weights.isNightLike ? 0.24 : fxState.dayPhase === "sunset" ? 0.14 : 0.065) * weights.scenicBoost * globalFade;
  if (auroraBase > 0.005) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bands = [
      { y: h * 0.14, hBand: h * 0.19, rgbA: mixRgb(atmo.skyRgb, [84, 242, 212], 0.68), rgbB: [112, 174, 255], speed: 0.36 },
      { y: h * 0.2, hBand: h * 0.15, rgbA: [134, 208, 255], rgbB: mixRgb(atmo.lightRgb, [186, 146, 255], 0.6), speed: -0.28 },
    ];
    const stepX = 36;
    for (const band of bands) {
      const topPts = [];
      const botPts = [];
      for (let x = 0; x <= w + stepX; x += stepX) {
        const wave = Math.sin(x * 0.0036 + t * band.speed) * (h * 0.042) + Math.cos(x * 0.0078 - t * 0.26) * (h * 0.018);
        const topY = band.y + wave;
        const botY = topY + band.hBand * (0.76 + 0.24 * Math.sin(x * 0.0046 + t * 0.58));
        topPts.push([x, topY]);
        botPts.push([x, botY]);
      }
      ctx.beginPath();
      topPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, band.y - h * 0.05, 0, band.y + band.hBand * 1.15);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.32, rgbStr(band.rgbA, auroraBase * 0.52));
      g.addColorStop(0.72, rgbStr(band.rgbB, auroraBase * 0.28));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  drawHorizonMist(ctx, w, h, t, atmo.mistRgb, 0.13 * weights.mistScale * globalFade);

  // 고해상도 6각 눈결정 스프라이트 + 설화 모트
  const sprites = ensureSprites();
  const snowRgb = mixRgb(atmo.lightRgb, [232, 246, 255], 0.65);
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.1 + p.phase) * 14) * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;
    if (p.y > h + 30 || p.x < -38) {
      Object.assign(p, createParticle("snezhnaya", w, h, false));
    }
    const a = p.alpha * weights.scenicBoost * globalFade;
    if (p.kind === "crystal") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = a;
      ctx.drawImage(sprites.snowCrystal, -p.size * 0.5, -p.size * 0.5, p.size, p.size);
      ctx.restore();
    } else {
      const d = p.size * 3.2;
      ctx.globalAlpha = a * 0.85;
      ctx.drawImage(sprites.glowDisc, p.x - d * 0.5, p.y - d * 0.5, d, d);
    }
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, snowRgb, weights.glowScale * globalFade * 0.72);
}

function renderNodKrai(ctx, w, h, dt, t, weights, globalFade, atmo) {
  const lunarScale = (weights.isNightLike ? 1.0 : fxState.dayPhase === "sunset" ? 0.74 : 0.52) * weights.scenicBoost * globalFade;
  drawPhotoLightAndRays(ctx, w, h, t, atmo, {
    rayAlpha: 0.065 * lunarScale,
    haloAlpha: 0.22 * lunarScale,
    tintRgb: [164, 240, 255],
  });
  drawHorizonMist(ctx, w, h, t, mixRgb(atmo.mistRgb, [132, 208, 236], 0.42), 0.14 * weights.mistScale * globalFade);

  // 쿠바키(Kuuvahki) 회전 자기 룬 + 서리달 야광 포자
  const kuuRgb = mixRgb(atmo.lightRgb, [156, 242, 255], 0.6);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.1 + p.phase) * 12) * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;
    if (p.y < -30) {
      Object.assign(p, createParticle("nodkrai", w, h, false));
    }
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.6 + p.phase);
    const a = p.alpha * pulse * weights.glowScale * globalFade;
    if (p.kind === "kuuvahki") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const r = p.size;

      // 외곽 자기 플럭스 호선 링
      ctx.strokeStyle = rgbStr(kuuRgb, a * 0.55);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, -0.5, 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, Math.PI - 0.5, Math.PI + 1.3);
      ctx.stroke();

      // 은청빛 육각 자기 결정 + 중심 코어
      ctx.fillStyle = rgbStr(kuuRgb, a * 0.52);
      ctx.strokeStyle = `rgba(234, 252, 255, ${(a * 0.92).toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.62, -r * 0.32);
      ctx.lineTo(r * 0.62, r * 0.32);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.62, r * 0.32);
      ctx.lineTo(-r * 0.62, -r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${(a * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.2, r * 0.2), 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.15, a, kuuRgb);
    }
  }
  ctx.restore();

  updateAndDrawBokeh(ctx, w, h, dt, t, kuuRgb, weights.glowScale * globalFade * 0.72);
}

const RENDERERS = {
  default: renderDefault,
  mondstadt: renderMondstadt,
  liyue: renderLiyue,
  inazuma: renderInazuma,
  sumeru: renderSumeru,
  fontaine: renderFontaine,
  natlan: renderNatlan,
  snezhnaya: renderSnezhnaya,
  nodkrai: renderNodKrai,
};

/* =========================================================
   캔버스 라이프사이클 및 프레임 루프 제어
   ========================================================= */

function ensureCanvas() {
  if (fxState.canvas && fxState.canvas.isConnected && fxState.ctx) {
    return fxState.canvas;
  }
  const backdrop = document.getElementById("teyvat-scene-backdrop");
  if (!backdrop) return null;
  let canvas = document.getElementById(CANVAS_ID);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = CANVAS_ID;
    canvas.className = "teyvat-nation-fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    backdrop.appendChild(canvas);
  }
  fxState.canvas = canvas;
  fxState.ctx = canvas.getContext("2d");
  resizeCanvas();
  return canvas;
}

function resizeCanvas() {
  const { canvas, ctx } = fxState;
  if (!canvas || !ctx) return;
  const w = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 1280);
  const h = Math.max(240, window.innerHeight || document.documentElement.clientHeight || 720);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (fxState.width === w && fxState.height === h && fxState.dpr === dpr) return;
  const widthChanged = Math.abs(fxState.width - w) > 8;
  const heightMajorChanged = Math.abs(fxState.height - h) > 140;
  fxState.width = w;
  fxState.height = h;
  fxState.dpr = dpr;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (widthChanged || heightMajorChanged || fxState.particles.length === 0) {
    seedSceneActors();
  }
}

function renderFrame(ts) {
  fxState.rafId = 0;
  if (document.hidden || isReducedMotion()) return;
  const canvas = ensureCanvas();
  const ctx = fxState.ctx;
  if (!canvas || !ctx) return;

  if (!fxState.lastTs) fxState.lastTs = ts;
  const dt = Math.min(0.05, Math.max(0.001, (ts - fxState.lastTs) / 1000));
  fxState.lastTs = ts;
  fxState.elapsed += dt;
  fxState.fadeAlpha = clamp(fxState.fadeAlpha + dt * 2.6, 0, 1);

  ctx.clearRect(0, 0, fxState.width, fxState.height);
  const renderer = RENDERERS[fxState.nation] || RENDERERS.default;
  const weights = getAtmosphereWeights();
  const atmo = resolvePhotoAtmosphere();
  renderer(ctx, fxState.width, fxState.height, dt, fxState.elapsed, weights, fxState.fadeAlpha, atmo);
  canvas.classList.add("is-ready");

  fxState.rafId = requestAnimationFrame(renderFrame);
}

function ensureLoopRunning() {
  if (isReducedMotion()) {
    stopLoop();
    if (fxState.ctx) fxState.ctx.clearRect(0, 0, fxState.width, fxState.height);
    return;
  }
  if (!fxState.resizeBound) {
    fxState.resizeBound = true;
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopLoop();
      } else {
        fxState.lastTs = 0;
        ensureLoopRunning();
      }
    });
  }
  if (!document.hidden && !fxState.rafId) {
    fxState.lastTs = 0;
    fxState.rafId = requestAnimationFrame(renderFrame);
  }
}

function stopLoop() {
  if (fxState.rafId) {
    cancelAnimationFrame(fxState.rafId);
    fxState.rafId = 0;
  }
}

/**
 * 현재 국가·시간대·라이트/다크·풍경 모드 상태를 반영해 국가별 전용 이펙트를 동기화합니다.
 */
export function syncNationEffect({ nation = "default", dayPhase = "day", theme = "light", scenic = false } = {}) {
  const validNation = Object.prototype.hasOwnProperty.call(RENDERERS, nation) ? nation : "default";
  const nationChanged = fxState.nation !== validNation;
  const phaseChanged = fxState.dayPhase !== dayPhase;
  fxState.nation = validNation;
  fxState.dayPhase = dayPhase;
  fxState.theme = theme;
  fxState.scenic = Boolean(scenic);

  if (nationChanged || phaseChanged) {
    fxState.sampledSrcKey = "";
  }

  ensureCanvas();
  if (nationChanged || fxState.particles.length === 0) {
    fxState.fadeAlpha = 0;
    seedSceneActors();
  }
  ensureLoopRunning();
}
