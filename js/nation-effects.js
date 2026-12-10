/**
 * @fileoverview 티바트 7개국(+기본) 전용 고품질 대기·원소 캔버스 이펙트 엔진.
 * - 배경 4K 풍경 위(#teyvat-scene-backdrop 내부)에 가벼운 Canvas 2D 레이어로 각 나라 고유의 대기 효과를 렌더링합니다.
 * - 저전력 탭 백그라운드 정지, 저모션 접근성(`prefers-reduced-motion`) 준수, 국가 전환 크로스페이드를 지원합니다.
 */

const CANVAS_ID = "teyvat-nation-fx-canvas";
const TAU = Math.PI * 2;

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
  ribbons: [],
  specials: [],
  specialTimer: 1.5,
  resizeBound: false,
};

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function isReducedMotion() {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
}

/**
 * 효과 강도와 시간대 명암 가중치를 반환합니다.
 * UI가 닫힌 Scenic 모드에서는 약간 더 선명하게, 기본 모드에서는 UI 가독성을 해치지 않게 절제합니다.
 */
function getAtmosphereWeights() {
  const isNightLike = fxState.dayPhase === "night" || fxState.dayPhase === "dawn";
  const isSunset = fxState.dayPhase === "sunset";
  const isDark = fxState.theme === "dark";
  const scenicBoost = fxState.scenic ? 1.0 : 0.76;
  return {
    isNightLike,
    isSunset,
    isDark,
    scenicBoost,
    glowScale: (isDark || isNightLike ? 1.0 : isSunset ? 0.85 : 0.68) * scenicBoost,
  };
}

/* =========================================================
   기본 도형 · 4각 성광 · 빛내림 헬퍼
   ========================================================= */

function drawFourPointStar(ctx, x, y, radius, alpha, colorRgb) {
  if (alpha <= 0.01 || radius <= 0.2) return;
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.2);
  glow.addColorStop(0, `rgba(${colorRgb}, ${(alpha * 0.65).toFixed(3)})`);
  glow.addColorStop(0.45, `rgba(${colorRgb}, ${(alpha * 0.16).toFixed(3)})`);
  glow.addColorStop(1, `rgba(${colorRgb}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.2, 0, TAU);
  ctx.fill();

  const inner = radius * 0.22;
  ctx.fillStyle = `rgba(255, 255, 255, ${clamp(alpha * 0.95, 0, 1).toFixed(3)})`;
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

function drawGodRays(ctx, w, h, t, rgb, baseAlpha) {
  if (baseAlpha <= 0.005) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(t * 0.24 + i * 1.9) * w * 0.035;
    const x0 = w * (0.14 + i * 0.26) + sway;
    const topHalf = w * (0.045 + i * 0.012);
    const botHalf = w * (0.13 + i * 0.025);
    const botX = x0 + w * 0.24;
    const beamH = h * 0.78;
    const grad = ctx.createLinearGradient(x0, 0, botX, beamH);
    const a = baseAlpha * (0.85 - i * 0.14);
    grad.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${rgb}, ${(a * 0.35).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0 - topHalf, -10);
    ctx.lineTo(x0 + topHalf, -10);
    ctx.lineTo(botX + botHalf, beamH);
    ctx.lineTo(botX - botHalf, beamH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* =========================================================
   국가별 파티클·시그니처 요소 초기화
   ========================================================= */

function createParticle(nation, w, h, scatterY = true) {
  const edgeBias = Math.random() < 0.52;
  const x = edgeBias
    ? (Math.random() < 0.5 ? rand(0, w * 0.28) : rand(w * 0.72, w))
    : rand(0, w);
  const y = scatterY ? rand(0, h) : -24;

  switch (nation) {
    case "mondstadt": {
      const isDandelion = Math.random() < 0.52;
      return {
        kind: isDandelion ? "dandelion" : "leaf",
        x: scatterY ? rand(0, w) : rand(-60, w * 0.35),
        y: scatterY ? rand(0, h) : rand(h * 0.08, h * 0.88),
        vx: rand(24, 58),
        vy: rand(-10, 14),
        size: isDandelion ? rand(7, 12.5) : rand(4.5, 8.5),
        rot: rand(0, TAU),
        vRot: rand(-1.2, 1.2),
        phase: rand(0, TAU),
        alpha: rand(0.45, 0.85),
      };
    }
    case "liyue": {
      const isLantern = Math.random() < 0.36;
      return {
        kind: isLantern ? "lantern" : "geo",
        x,
        y: scatterY ? rand(h * 0.15, h) : h + rand(20, 90),
        vx: rand(-6, 6),
        vy: isLantern ? -rand(16, 34) : -rand(10, 24),
        size: isLantern ? rand(9, 17) : rand(2.5, 6),
        phase: rand(0, TAU),
        rot: rand(0, TAU),
        vRot: rand(-0.9, 0.9),
        alpha: isLantern ? rand(0.68, 0.96) : rand(0.42, 0.82),
      };
    }
    case "inazuma": {
      const isSpark = Math.random() < 0.24;
      return {
        kind: isSpark ? "electroSpark" : "sakura",
        x: scatterY ? rand(0, w) : rand(-40, w * 1.1),
        y: scatterY ? rand(0, h) : -20,
        vx: isSpark ? rand(-12, 12) : -rand(18, 44),
        vy: isSpark ? -rand(8, 22) : rand(26, 54),
        size: isSpark ? rand(2.2, 4.5) : rand(5.5, 10.5),
        rot: rand(0, TAU),
        vRot: rand(-1.8, 1.8),
        pitch: rand(0, TAU),
        vPitch: rand(1.6, 3.4),
        phase: rand(0, TAU),
        alpha: rand(0.55, 0.92),
      };
    }
    case "sumeru": {
      const isLeaf = Math.random() < 0.25;
      return {
        kind: isLeaf ? "leaf" : "firefly",
        x,
        y: scatterY ? rand(0, h) : (isLeaf ? -20 : h + 15),
        vx: rand(-14, 16),
        vy: isLeaf ? rand(18, 34) : -rand(6, 18),
        size: isLeaf ? rand(5, 8.5) : rand(2.2, 5.2),
        rot: rand(0, TAU),
        vRot: rand(-1.1, 1.1),
        phase: rand(0, TAU),
        alpha: rand(0.45, 0.92),
      };
    }
    case "fontaine": {
      const isBubble = Math.random() < 0.68;
      return {
        kind: isBubble ? "bubble" : "droplet",
        x,
        y: scatterY ? rand(h * 0.1, h) : h + rand(12, 60),
        vx: rand(-6, 6),
        vy: -rand(16, 42),
        size: isBubble ? rand(4.5, 13.5) : rand(1.8, 3.6),
        phase: rand(0, TAU),
        alpha: isBubble ? rand(0.36, 0.76) : rand(0.35, 0.65),
      };
    }
    case "natlan": {
      return {
        kind: Math.random() < 0.72 ? "ember" : "phlogiston",
        x,
        y: scatterY ? rand(h * 0.18, h) : h + rand(10, 60),
        vx: rand(-14, 22),
        vy: -rand(34, 88),
        size: rand(1.8, 4.4),
        phase: rand(0, TAU),
        alpha: rand(0.55, 0.95),
      };
    }
    case "snezhnaya": {
      const isCrystal = Math.random() < 0.44;
      return {
        kind: isCrystal ? "crystal" : "snow",
        x: scatterY ? rand(0, w) : rand(-60, w * 1.08),
        y: scatterY ? rand(0, h) : -24,
        vx: -rand(10, 32),
        vy: isCrystal ? rand(22, 46) : rand(18, 38),
        size: isCrystal ? rand(5.5, 10.5) : rand(2.0, 4.6),
        rot: rand(0, TAU),
        vRot: rand(-0.9, 0.9),
        phase: rand(0, TAU),
        alpha: isCrystal ? rand(0.48, 0.84) : rand(0.35, 0.72),
      };
    }
    case "nodkrai": {
      const isKuuvahki = Math.random() < 0.42;
      return {
        kind: isKuuvahki ? "kuuvahki" : "moonMote",
        x,
        y: scatterY ? rand(0, h) : h + rand(12, 60),
        vx: rand(-10, 10),
        vy: isKuuvahki ? -rand(12, 26) : -rand(6, 16),
        size: isKuuvahki ? rand(4.5, 8.5) : rand(2.2, 5.0),
        rot: rand(0, TAU),
        vRot: rand(-1.1, 1.1),
        phase: rand(0, TAU),
        alpha: rand(0.48, 0.9),
      };
    }
    default: {
      return {
        kind: Math.random() < 0.42 ? "star4" : "mote",
        x,
        y,
        vx: rand(-7, 7),
        vy: -rand(4, 14),
        size: rand(2.4, 6.2),
        phase: rand(0, TAU),
        alpha: rand(0.4, 0.88),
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
    natlan: 36,
    snezhnaya: 38,
    nodkrai: 32,
  };
  const target = counts[nation] || 26;
  fxState.particles = Array.from({ length: target }, () => createParticle(nation, w, h, true));
  fxState.specials = [];
  fxState.specialTimer = rand(0.8, 2.2);

  if (nation === "mondstadt") {
    fxState.ribbons = Array.from({ length: 4 }, (_, i) => ({
      yRatio: 0.16 + i * 0.2,
      speed: rand(0.24, 0.42),
      amp: rand(18, 36),
      lenRatio: rand(0.28, 0.44),
      offset: rand(0, 1.4),
      alpha: rand(0.16, 0.28),
    }));
  } else if (nation === "fontaine") {
    fxState.ribbons = Array.from({ length: 3 }, (_, i) => ({
      yRatio: 0.18 + i * 0.28,
      speed: rand(0.35, 0.58),
      amp: rand(10, 22),
      offset: rand(0, TAU),
      alpha: rand(0.11, 0.2),
    }));
  } else {
    fxState.ribbons = [];
  }
}

/* =========================================================
   개별 국가 시그니처 렌더러
   ========================================================= */

function renderDefault(ctx, w, h, dt, t, weights, globalFade) {
  // 낮·새벽·노을에는 대각선 햇살 빛내림
  if (!weights.isNightLike || fxState.dayPhase === "dawn") {
    const rayRgb = fxState.dayPhase === "sunset" ? "255, 198, 132" : fxState.dayPhase === "dawn" ? "226, 214, 255" : "245, 250, 255";
    const rayAlpha = (fxState.dayPhase === "day" ? 0.08 : 0.1) * weights.scenicBoost * globalFade;
    drawGodRays(ctx, w, h, t, rayRgb, rayAlpha);
  }

  // 밤·새벽에는 상공을 가로지르는 유성 스폰
  if (weights.isNightLike) {
    fxState.specialTimer -= dt;
    if (fxState.specialTimer <= 0 && fxState.specials.length < 2) {
      fxState.specials.push({
        x: rand(w * 0.15, w * 0.85),
        y: rand(h * 0.04, h * 0.26),
        vx: -rand(320, 480),
        vy: rand(120, 210),
        life: 0,
        maxLife: rand(0.85, 1.25),
        len: rand(110, 175),
      });
      fxState.specialTimer = rand(2.8, 5.6);
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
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
      const a = env * 0.85 * globalFade;
      const mag = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / mag) * m.len * env;
      const ty = m.y - (m.vy / mag) * m.len * env;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(255, 250, 224, ${a.toFixed(3)})`);
      grad.addColorStop(0.35, `rgba(170, 216, 255, ${(a * 0.55).toFixed(3)})`);
      grad.addColorStop(1, "rgba(170, 216, 255, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      drawFourPointStar(ctx, m.x, m.y, 5.2 * env, a, "255, 244, 198");
    }
    ctx.restore();
  }

  // 원석 별빛 모트
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const moteRgb = weights.isSunset ? "255, 210, 146" : "186, 226, 255";
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 6) * dt;
    p.y += p.vy * dt;
    if (p.y < -20 || p.x < -20 || p.x > w + 20) {
      Object.assign(p, createParticle("default", w, h, false), { y: h + 16 });
    }
    const pulse = 0.52 + 0.48 * Math.sin(t * 2.1 + p.phase);
    const a = p.alpha * pulse * weights.glowScale * globalFade;
    if (p.kind === "star4") {
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.15, a, moteRgb);
    } else {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 1.8);
      g.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${moteRgb}, ${(a * 0.45).toFixed(3)})`);
      g.addColorStop(1, `rgba(${moteRgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.8, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function renderMondstadt(ctx, w, h, dt, t, weights, globalFade) {
  // 유려한 바람결 스트림라인 (베지어 곡선 궤적)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const windRgb = weights.isSunset ? "168, 245, 218" : "138, 246, 216";
  for (const rb of fxState.ribbons) {
    rb.offset = (rb.offset + rb.speed * dt * 0.45) % 1.45;
    const startP = rb.offset - 0.35;
    const endP = startP + rb.lenRatio;
    const steps = 28;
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
      const a = rb.alpha * env * weights.scenicBoost * globalFade * 0.72;
      if (a <= 0.005) continue;
      ctx.strokeStyle = `rgba(${windRgb}, ${a.toFixed(3)})`;
      ctx.lineWidth = 1.1 + env * 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 민들레 홀씨와 바람 잎사귀
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 14) * dt;
    p.y += (p.vy + Math.cos(t * 1.1 + p.phase) * 12) * dt;
    p.rot += p.vRot * dt;
    if (p.x > w + 40 || p.y < -40 || p.y > h + 40) {
      Object.assign(p, createParticle("mondstadt", w, h, false));
    }
    const a = p.alpha * weights.scenicBoost * globalFade;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === "dandelion") {
      // 씨앗 줄기와 부채꼴 솜털 관모
      ctx.strokeStyle = `rgba(235, 255, 248, ${(a * 0.85).toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, p.size * 0.55);
      ctx.lineTo(0, -p.size * 0.15);
      for (let f = -3; f <= 3; f++) {
        const ang = -Math.PI / 2 + f * 0.25;
        ctx.moveTo(0, -p.size * 0.15);
        ctx.lineTo(Math.cos(ang) * p.size * 0.72, -p.size * 0.15 + Math.sin(ang) * p.size * 0.72);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(170, 255, 224, ${(a * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, p.size * 0.58, 1.5, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = weights.isNightLike
        ? `rgba(118, 232, 186, ${(a * 0.72).toFixed(3)})`
        : `rgba(130, 226, 152, ${(a * 0.82).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.44, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function renderLiyue(ctx, w, h, dt, t, weights, globalFade) {
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 0.85 + p.phase) * 9) * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;
    if (p.y < -50) {
      Object.assign(p, createParticle("liyue", w, h, false));
    }

    if (p.kind === "lantern") {
      const flicker = 0.88 + 0.12 * Math.sin(t * 4.2 + p.phase);
      const a = p.alpha * flicker * weights.scenicBoost * globalFade;
      const lw = p.size;
      const lh = p.size * 1.28;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(t * 1.1 + p.phase) * 0.06);

      // 등불 주변부 따뜻한 빛 번짐
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, lh * 1.55);
      halo.addColorStop(0, `rgba(255, 196, 86, ${(a * 0.42).toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(246, 128, 36, ${(a * 0.14).toFixed(3)})`);
      halo.addColorStop(1, "rgba(246, 128, 36, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, lh * 1.55, 0, TAU);
      ctx.fill();
      ctx.restore();

      // 사다리꼴 소등 몸체 그라데이션
      const bodyGrad = ctx.createLinearGradient(0, -lh * 0.5, 0, lh * 0.5);
      bodyGrad.addColorStop(0, `rgba(218, 92, 34, ${(a * 0.92).toFixed(3)})`);
      bodyGrad.addColorStop(0.55, `rgba(255, 178, 62, ${(a * 0.95).toFixed(3)})`);
      bodyGrad.addColorStop(1, `rgba(255, 242, 168, ${a.toFixed(3)})`);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-lw * 0.44, -lh * 0.48);
      ctx.lineTo(lw * 0.44, -lh * 0.48);
      ctx.lineTo(lw * 0.34, lh * 0.42);
      ctx.lineTo(-lw * 0.34, lh * 0.42);
      ctx.closePath();
      ctx.fill();

      // 등불 테두리 리브 및 하단 술
      ctx.strokeStyle = `rgba(116, 42, 14, ${(a * 0.72).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, lh * 0.42);
      ctx.lineTo(0, lh * 0.68);
      ctx.strokeStyle = `rgba(255, 206, 108, ${(a * 0.8).toFixed(3)})`;
      ctx.stroke();
      ctx.restore();
    } else {
      // 황금 바위 결정 조각
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.8 + p.phase);
      const a = p.alpha * pulse * weights.glowScale * globalFade;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const s = p.size;
      ctx.fillStyle = `rgba(255, 214, 112, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.58, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.58, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function renderInazuma(ctx, w, h, dt, t, weights, globalFade) {
  // 상공 번개 실선 아크 (간헐적 스폰, 눈부신 플래시 없이 보라빛 잔광만 표현)
  fxState.specialTimer -= dt;
  if (fxState.specialTimer <= 0 && fxState.specials.length < 1) {
    const startX = rand(w * 0.18, w * 0.82);
    const startY = rand(h * 0.04, h * 0.14);
    const segs = [[startX, startY]];
    let cx = startX;
    let cy = startY;
    for (let k = 0; k < 6; k++) {
      cx += rand(-26, 26);
      cy += rand(16, 30);
      segs.push([cx, cy]);
    }
    fxState.specials.push({ segs, life: 0, maxLife: 0.42 });
    fxState.specialTimer = rand(3.2, 6.4);
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = fxState.specials.length - 1; i >= 0; i--) {
    const arc = fxState.specials[i];
    arc.life += dt;
    const p = arc.life / arc.maxLife;
    if (p >= 1) {
      fxState.specials.splice(i, 1);
      continue;
    }
    const env = Math.sin(p * Math.PI);
    const a = env * (weights.isNightLike ? 0.72 : 0.42) * weights.scenicBoost * globalFade;
    ctx.strokeStyle = `rgba(196, 134, 255, ${(a * 0.42).toFixed(3)})`;
    ctx.lineWidth = 4.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    arc.segs.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    ctx.strokeStyle = `rgba(248, 228, 255, ${a.toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();

  // 3D 텀블링 벚꽃잎 + 번개 정전기 입자
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.6 + p.phase) * 16) * dt;
    p.y += p.vy * dt;
    if (p.kind === "sakura") {
      p.rot += p.vRot * dt;
      p.pitch += p.vPitch * dt;
      if (p.y > h + 30 || p.x < -40) {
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
      g.addColorStop(0, `rgba(255, 228, 240, ${a.toFixed(3)})`);
      g.addColorStop(1, `rgba(242, 160, 204, ${(a * 0.92).toFixed(3)})`);
      ctx.fillStyle = g;
      // 끝이 갈라진 벚꽃 1잎 실루엣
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
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.1, p.alpha * pulse * weights.glowScale * globalFade, "204, 146, 255");
    }
  }
  ctx.restore();
}

function renderSumeru(ctx, w, h, dt, t, weights, globalFade) {
  // 낮·새벽 수관 빛기둥
  if (!weights.isNightLike || fxState.dayPhase === "dawn") {
    drawGodRays(ctx, w, h, t * 0.8, "216, 255, 198", 0.065 * weights.scenicBoost * globalFade);
  }

  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.15 + p.phase) * 14) * dt;
    p.y += (p.vy + Math.cos(t * 0.9 + p.phase) * 8) * dt;
    p.rot += p.vRot * dt;
    if (p.kind === "leaf") {
      if (p.y > h + 30) Object.assign(p, createParticle("sumeru", w, h, false), { kind: "leaf" });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = `rgba(146, 232, 138, ${(p.alpha * 0.78 * weights.scenicBoost * globalFade).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.quadraticCurveTo(0, -p.size * 0.55, p.size, 0);
      ctx.quadraticCurveTo(0, p.size * 0.55, -p.size, 0);
      ctx.fill();
      ctx.restore();
    } else {
      if (p.y < -20) Object.assign(p, createParticle("sumeru", w, h, false), { kind: "firefly" });
      const pulse = 0.4 + 0.6 * Math.sin(t * 2.5 + p.phase);
      const a = p.alpha * pulse * weights.glowScale * globalFade;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const r = p.size * 2.5;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(246, 255, 196, ${a.toFixed(3)})`);
      g.addColorStop(0.35, `rgba(132, 245, 136, ${(a * 0.55).toFixed(3)})`);
      g.addColorStop(1, "rgba(132, 245, 136, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
}

function renderFontaine(ctx, w, h, dt, t, weights, globalFade) {
  // 잔잔한 수면 커스틱 빛 물결 리본
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const rb of fxState.ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 36) {
      const y = h * rb.yRatio + Math.sin(x * 0.0055 + t * rb.speed + rb.offset) * rb.amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(148, 232, 255, ${(rb.alpha * weights.scenicBoost * globalFade).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }
  ctx.restore();

  // 굴절 하이라이트가 적용된 폰타인 물방울·기포
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 11) * dt;
    p.y += p.vy * dt;
    if (p.y < -30) {
      Object.assign(p, createParticle("fontaine", w, h, false));
    }
    const a = p.alpha * weights.scenicBoost * globalFade;
    if (p.kind === "bubble") {
      const r = p.size;
      const g = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, r * 0.1, p.x, p.y, r);
      g.addColorStop(0, `rgba(220, 248, 255, ${(a * 0.14).toFixed(3)})`);
      g.addColorStop(0.7, `rgba(128, 218, 255, ${(a * 0.16).toFixed(3)})`);
      g.addColorStop(1, `rgba(198, 244, 255, ${(a * 0.45).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = `rgba(218, 248, 255, ${(a * 0.72).toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // 상단 좌측 초승달 반사 하이라이트
      ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.92).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.66, -Math.PI * 0.85, -Math.PI * 0.35);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(196, 240, 255, ${(a * 0.75).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function renderNatlan(ctx, w, h, dt, t, weights, globalFade) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of fxState.particles) {
    const turbX = Math.sin(t * 2.4 + p.phase + p.y * 0.008) * 32;
    const stepVx = p.vx + turbX;
    p.x += stepVx * dt;
    p.y += p.vy * dt;
    if (p.y < -30) {
      Object.assign(p, createParticle("natlan", w, h, false));
    }
    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2 + p.phase);
    const a = p.alpha * pulse * weights.glowScale * globalFade;
    const isPhlogiston = p.kind === "phlogiston";
    const tailRgb = isPhlogiston ? "255, 198, 72" : "255, 118, 52";
    const coreRgb = isPhlogiston ? "255, 244, 186" : "255, 188, 108";

    // 속도 방향을 따른 열소 불씨 꼬리 스트릭
    const tx = p.x - stepVx * 0.065;
    const ty = p.y - p.vy * 0.065;
    const grad = ctx.createLinearGradient(p.x, p.y, tx, ty);
    grad.addColorStop(0, `rgba(${coreRgb}, ${a.toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(${tailRgb}, ${(a * 0.65).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${tailRgb}, 0)`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = p.size * 0.95;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.4);
    halo.addColorStop(0, `rgba(${coreRgb}, ${(a * 0.85).toFixed(3)})`);
    halo.addColorStop(1, `rgba(${tailRgb}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function renderSnezhnaya(ctx, w, h, dt, t, weights, globalFade) {
  // 상공 극지 오로라 리본 (밤·새벽에는 또렷하게, 낮에는 극지 빙정 광막처럼 은은하게)
  const auroraBase = (weights.isNightLike ? 0.24 : fxState.dayPhase === "sunset" ? 0.14 : 0.07) * weights.scenicBoost * globalFade;
  if (auroraBase > 0.005) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bands = [
      { y: h * 0.16, hBand: h * 0.17, rgbA: "88, 242, 212", rgbB: "118, 174, 255", speed: 0.42 },
      { y: h * 0.21, hBand: h * 0.14, rgbA: "136, 206, 255", rgbB: "184, 146, 255", speed: -0.32 },
    ];
    for (const band of bands) {
      const colStep = 32;
      for (let x = 0; x <= w; x += colStep) {
        const wave = Math.sin(x * 0.0038 + t * band.speed) * (h * 0.04) + Math.cos(x * 0.0082 - t * 0.28) * (h * 0.018);
        const topY = band.y + wave;
        const botY = topY + band.hBand * (0.75 + 0.25 * Math.sin(x * 0.005 + t * 0.6));
        const colAlpha = auroraBase * (0.55 + 0.45 * Math.sin(x * 0.0042 + t * 0.7));
        const g = ctx.createLinearGradient(x, topY, x, botY);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.35, `rgba(${band.rgbA}, ${(colAlpha * 0.52).toFixed(3)})`);
        g.addColorStop(0.75, `rgba(${band.rgbB}, ${(colAlpha * 0.28).toFixed(3)})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x, topY, colStep + 1, botY - topY);
      }
    }
    ctx.restore();
  }

  // 6각 결정 눈송이와 설화
  ctx.save();
  for (const p of fxState.particles) {
    p.x += (p.vx + Math.sin(t * 1.1 + p.phase) * 14) * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;
    if (p.y > h + 28 || p.x < -36) {
      Object.assign(p, createParticle("snezhnaya", w, h, false));
    }
    const a = p.alpha * weights.scenicBoost * globalFade;
    if (p.kind === "crystal") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.strokeStyle = `rgba(228, 246, 255, ${a.toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      const r = p.size;
      for (let arm = 0; arm < 6; arm++) {
        const ang = (arm * Math.PI) / 3;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(cos * r, sin * r);
        const bx = cos * r * 0.58;
        const by = sin * r * 0.58;
        const barb = r * 0.32;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang + 0.55) * barb, by + Math.sin(ang + 0.55) * barb);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang - 0.55) * barb, by + Math.sin(ang - 0.55) * barb);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 1.4);
      g.addColorStop(0, `rgba(244, 250, 255, ${a.toFixed(3)})`);
      g.addColorStop(1, "rgba(216, 238, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function renderNodKrai(ctx, w, h, dt, t, weights, globalFade) {
  // 상공 서리달(Frostmoon) 은청색 광륜 & 은빛 월광 샤프트
  const lunarScale = (weights.isNightLike ? 1.0 : fxState.dayPhase === "sunset" ? 0.72 : 0.48) * weights.scenicBoost * globalFade;
  drawGodRays(ctx, w, h, t * 0.75, "186, 240, 255", 0.065 * lunarScale);

  const moonX = w * 0.76;
  const moonY = h * 0.19;
  const coronaR = Math.min(w, h) * 0.24;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const corona = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, coronaR);
  corona.addColorStop(0, `rgba(220, 252, 255, ${(0.22 * lunarScale).toFixed(3)})`);
  corona.addColorStop(0.38, `rgba(128, 224, 246, ${(0.11 * lunarScale).toFixed(3)})`);
  corona.addColorStop(1, "rgba(128, 224, 246, 0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(moonX, moonY, coronaR, 0, TAU);
  ctx.fill();

  // 쿠바키(Kuuvahki) 회전 자기 결정 & 달맞이 반딧불 모트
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
      // 은청빛 쿠바키 육각 자기 결정
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const r = p.size;
      ctx.fillStyle = `rgba(146, 238, 255, ${(a * 0.72).toFixed(3)})`;
      ctx.strokeStyle = `rgba(232, 252, 255, ${(a * 0.92).toFixed(3)})`;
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
      ctx.restore();
    } else {
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.15, a, "164, 240, 255");
    }
  }
  ctx.restore();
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
  fxState.width = w;
  fxState.height = h;
  fxState.dpr = dpr;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedSceneActors();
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
  fxState.fadeAlpha = clamp(fxState.fadeAlpha + dt * 2.2, 0, 1);

  ctx.clearRect(0, 0, fxState.width, fxState.height);
  const renderer = RENDERERS[fxState.nation] || RENDERERS.default;
  const weights = getAtmosphereWeights();
  renderer(ctx, fxState.width, fxState.height, dt, fxState.elapsed, weights, fxState.fadeAlpha);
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
  fxState.nation = validNation;
  fxState.dayPhase = dayPhase;
  fxState.theme = theme;
  fxState.scenic = Boolean(scenic);

  ensureCanvas();
  if (nationChanged || fxState.particles.length === 0) {
    fxState.fadeAlpha = 0;
    seedSceneActors();
  }
  ensureLoopRunning();
}
