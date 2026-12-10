/**
 * 티바트 7개국(+기본) 지평선 캔버스 풍경 렌더러
 * - 낮/밤 테마 팔레트에 맞춰 원경·중경·근경 능선, 수면 반짝임, 창문 불빛 및 각국 랜드마크 실루엣을 2D 캔버스에 그립니다.
 */
// 낮/밤 캔버스용 원신 7개국 다층 지평선 풍경 팔레트 (인덱스 0: 낮, 인덱스 1: 밤)

const NATION_LANDSCAPE_PALETTES = {
  default: {
    far: ["#9abde0", "#112442"],
    mid: ["#789cc2", "#0c1b33"],
    near: ["#527599", "#071122"],
    water: ["rgba(182, 222, 248, 0.35)", "rgba(22, 52, 92, 0.42)"],
    glow: "#ffe49e"
  },
  mondstadt: {
    far: ["#84c4be", "#0e2f36"],
    mid: ["#5ea698", "#0a2429"],
    near: ["#367d6a", "#05181c"],
    water: ["rgba(176, 242, 232, 0.36)", "rgba(18, 72, 78, 0.42)"],
    glow: "#a8ffe4"
  },
  liyue: {
    far: ["#d9a16c", "#2d1a0d"],
    mid: ["#b87a46", "#211208"],
    near: ["#7d4a22", "#140a04"],
    water: ["rgba(248, 206, 134, 0.36)", "rgba(72, 42, 16, 0.45)"],
    glow: "#ffcf66"
  },
  inazuma: {
    far: ["#a882cf", "#23123d"],
    mid: ["#825aa8", "#180c2b"],
    near: ["#523175", "#0e061b"],
    water: ["rgba(218, 174, 245, 0.34)", "rgba(52, 24, 88, 0.45)"],
    glow: "#f4b8ff"
  },
  sumeru: {
    far: ["#7ec296", "#0d2b1c"],
    mid: ["#58a074", "#081f14"],
    near: ["#32704a", "#04140c"],
    water: ["rgba(182, 238, 198, 0.32)", "rgba(18, 62, 42, 0.42)"],
    glow: "#b2ff8a"
  },
  fontaine: {
    far: ["#7db6eb", "#0d254d"],
    mid: ["#558ec7", "#081a38"],
    near: ["#2f6399", "#051024"],
    water: ["rgba(170, 224, 255, 0.42)", "rgba(16, 48, 96, 0.48)"],
    glow: "#9cdbff"
  },
  natlan: {
    far: ["#d97d54", "#33110c"],
    mid: ["#b35632", "#240b07"],
    near: ["#7a2f1a", "#140504"],
    water: ["rgba(255, 168, 98, 0.35)", "rgba(84, 24, 14, 0.48)"],
    glow: "#ff994a"
  },
  snezhnaya: {
    far: ["#98c8e2", "#0f2940"],
    mid: ["#71a5c4", "#0a1d2e"],
    near: ["#477899", "#06121f"],
    water: ["rgba(214, 244, 255, 0.42)", "rgba(18, 54, 84, 0.48)"],
    glow: "#8ee6ff"
  }
};

// 정규화된 [x, y] 좌표 배열로 화면 하단까지 채워지는 산맥/능선 폴리곤 그리기
function drawRidge(ctx, w, h, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  pts.forEach(([px, py]) => ctx.lineTo(px * w, py * h));
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

// 지평선 아래 수면 그라데이션 및 시간에 따라 흔들리는 물결 반사선 렌더링
function drawWaterShimmer(ctx, w, h, topY, waterColor, glowColor, now) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, topY, 0, h);
  grad.addColorStop(0, waterColor);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, w, h - topY);

  ctx.strokeStyle = glowColor;
  for (let i = 0; i < 16; i++) {
    const ry = topY + ((i + 0.5) / 16) * (h - topY);
    const shift = Math.sin(now * 0.0012 + i * 1.3) * 14;
    const rx = ((i * 0.137 + 0.06) % 0.92) * w + shift;
    const rw = 26 + (i % 4) * 18;
    ctx.globalAlpha = 0.14 + (i % 3) * 0.06;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }
  ctx.restore();
}

// 건축물 창문/등불 위치에 시간 기반 깜빡임 효과가 있는 발광 점 렌더링
function drawGlowingWindowDots(ctx, pts, glowColor, now, isDark) {
  ctx.save();
  ctx.fillStyle = glowColor;
  pts.forEach(([x, y, r = 2], idx) => {
    const flicker = 0.65 + 0.35 * Math.sin(now * 0.002 + idx * 1.7);
    ctx.globalAlpha = (isDark ? 0.88 : 0.45) * flicker;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

// 몬드: 바람이 시작되는 곳의 거목과 대성당 첨탑·회전 풍차 실루엣
function drawMondstadt(ctx, w, h, p, isDark, now) {
  drawRidge(ctx, w, h, [[0, 0.78], [0.16, 0.71], [0.34, 0.76], [0.58, 0.69], [0.82, 0.75], [1, 0.72]], p.far);
  drawRidge(ctx, w, h, [[0, 0.84], [0.22, 0.78], [0.46, 0.83], [0.7, 0.77], [1, 0.82]], p.mid);

  // 왼쪽 바람이 시작되는 곳 거목(대형 떡갈나무) 실루엣
  const tx = w * 0.18;
  const ty = h * 0.84;
  const sc = Math.max(0.75, Math.min(1.3, w / 1000));
  ctx.save();
  ctx.fillStyle = p.near;
  ctx.fillRect(tx - 8 * sc, ty - 68 * sc, 16 * sc, 72 * sc);
  [
    [0, -82, 54, 28],
    [-34, -72, 34, 22],
    [36, -74, 38, 24],
    [0, -100, 38, 22]
  ].forEach(([ox, oy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(tx + ox * sc, ty + oy * sc, rx * sc, ry * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 오른쪽 몬드 대성당 첨탑 및 회전하는 풍차 날개
  const wx = w * 0.82;
  const wy = h * 0.81;
  ctx.beginPath();
  ctx.moveTo(wx - 14 * sc, wy);
  ctx.lineTo(wx - 8 * sc, wy - 76 * sc);
  ctx.lineTo(wx, wy - 90 * sc);
  ctx.lineTo(wx + 8 * sc, wy - 76 * sc);
  ctx.lineTo(wx + 14 * sc, wy);
  ctx.closePath();
  ctx.fill();

  const hubX = wx;
  const hubY = wy - 64 * sc;
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.rotate((now * 0.00032) % (Math.PI * 2));
  ctx.strokeStyle = p.near;
  ctx.lineWidth = 2.6 * sc;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -42 * sc);
    ctx.stroke();
    ctx.fillRect(2 * sc, -40 * sc, 9 * sc, 28 * sc);
  }
  ctx.restore();
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.89], [0.25, 0.84], [0.55, 0.91], [0.85, 0.86], [1, 0.9]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.91, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[wx, wy - 36 * sc, 2.2], [wx - 42 * sc, wy + 4 * sc, 1.8], [tx, ty - 52 * sc, 2.2]], p.glow, now, isDark);
}

// 리월: 절운간 기암 봉우리, 부유하는 군옥각 및 리월항 누각 실루엣
function drawLiyue(ctx, w, h, p, isDark, now) {
  // 절운간 뾰족한 석주 봉우리들
  ctx.save();
  ctx.fillStyle = p.far;
  [
    [0.08, 0.56, 0.045],
    [0.14, 0.49, 0.036],
    [0.24, 0.62, 0.05],
    [0.74, 0.58, 0.042],
    [0.86, 0.52, 0.048],
    [0.93, 0.63, 0.04]
  ].forEach(([cx, topY, halfW]) => {
    ctx.beginPath();
    ctx.moveTo((cx - halfW) * w, h);
    ctx.lineTo((cx - halfW * 0.45) * w, topY * h);
    ctx.lineTo(cx * w, (topY - 0.025) * h);
    ctx.lineTo((cx + halfW * 0.5) * w, topY * h);
    ctx.lineTo((cx + halfW) * w, h);
    ctx.closePath();
    ctx.fill();
  });

  // 중앙 상단에 부유하는 군옥각 실루엣 (상하 부유 애니메이션)
  const jx = w * 0.52;
  const jy = h * 0.56 + Math.sin(now * 0.001) * 4;
  ctx.fillStyle = p.mid;
  ctx.beginPath();
  ctx.moveTo(jx - 32, jy);
  ctx.lineTo(jx + 32, jy);
  ctx.lineTo(jx + 16, jy + 18);
  ctx.lineTo(jx, jy + 26);
  ctx.lineTo(jx - 16, jy + 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(jx - 26, jy);
  ctx.lineTo(jx, jy - 18);
  ctx.lineTo(jx + 26, jy);
  ctx.closePath();
  ctx.fill();

  drawRidge(ctx, w, h, [[0, 0.84], [0.2, 0.77], [0.5, 0.84], [0.78, 0.76], [1, 0.82]], p.mid);

  // 오른쪽 곡선 지붕 리월항 누각
  const px = w * 0.82;
  const py = h * 0.83;
  ctx.fillStyle = p.near;
  ctx.fillRect(px - 34, py - 24, 68, 36);
  for (let tier = 0; tier < 2; tier++) {
    const ry = py - 24 - tier * 18;
    const rw = 48 - tier * 11;
    ctx.beginPath();
    ctx.moveTo(px - rw, ry);
    ctx.quadraticCurveTo(px, ry - 8, px + rw, ry);
    ctx.lineTo(px + rw * 0.65, ry - 14);
    ctx.lineTo(px - rw * 0.65, ry - 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.9], [0.3, 0.86], [0.65, 0.91], [1, 0.87]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.9, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[px - 14, py - 12, 2.2], [px + 14, py - 12, 2.2], [jx, jy - 4, 2.2], [w * 0.14, h * 0.76, 2]], p.glow, now, isDark);
}

// 이나즈마: 요고우 산 능선, 나루카미 다이샤 토리이 및 천수각 3층 누각 실루엣
function drawInazuma(ctx, w, h, p, isDark, now) {
  // 요고우 산 능선
  drawRidge(ctx, w, h, [[0, 0.83], [0.16, 0.66], [0.3, 0.78], [0.68, 0.79], [0.84, 0.69], [1, 0.82]], p.far);
  drawRidge(ctx, w, h, [[0, 0.87], [0.22, 0.8], [0.52, 0.86], [0.8, 0.78], [1, 0.85]], p.mid);

  const sc = Math.max(0.75, Math.min(1.25, w / 1000));
  ctx.save();
  ctx.fillStyle = p.near;

  // 왼쪽 능선 위 나루카미 다이샤 토리이 문
  const gx = w * 0.17;
  const gy = h * 0.78;
  ctx.fillRect(gx - 22 * sc, gy - 46 * sc, 6 * sc, 54 * sc);
  ctx.fillRect(gx + 16 * sc, gy - 46 * sc, 6 * sc, 54 * sc);
  ctx.fillRect(gx - 30 * sc, gy - 36 * sc, 60 * sc, 5 * sc);
  ctx.beginPath();
  ctx.moveTo(gx - 38 * sc, gy - 50 * sc);
  ctx.quadraticCurveTo(gx, gy - 43 * sc, gx + 38 * sc, gy - 50 * sc);
  ctx.lineTo(gx + 34 * sc, gy - 43 * sc);
  ctx.quadraticCurveTo(gx, gy - 38 * sc, gx - 34 * sc, gy - 43 * sc);
  ctx.closePath();
  ctx.fill();

  // 오른쪽 천수각 다층 누각 실루엣
  const cx = w * 0.84;
  const cy = h * 0.84;
  for (let tier = 0; tier < 3; tier++) {
    const y = cy - tier * 20 * sc;
    const rw = (42 - tier * 10) * sc;
    ctx.fillRect(cx - rw * 0.65, y - 16 * sc, rw * 1.3, 18 * sc);
    ctx.beginPath();
    ctx.moveTo(cx - rw, y - 15 * sc);
    ctx.lineTo(cx, y - 28 * sc);
    ctx.lineTo(cx + rw, y - 15 * sc);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.9], [0.35, 0.88], [0.7, 0.91], [1, 0.88]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.9, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[gx, gy - 20 * sc, 2.2], [cx, cy - 26 * sc, 2.2], [cx - 12 * sc, cy - 8 * sc, 2]], p.glow, now, isDark);
}

// 수메르: 거대 성수와 수라스타나 성소 돔 실루엣
function drawSumeru(ctx, w, h, p, isDark, now) {
  drawRidge(ctx, w, h, [[0, 0.82], [0.2, 0.72], [0.48, 0.78], [0.74, 0.7], [1, 0.8]], p.far);
  drawRidge(ctx, w, h, [[0, 0.87], [0.3, 0.81], [0.64, 0.85], [1, 0.82]], p.mid);

  // 수메르 거대 신목 + 수라스타나 성소 돔
  const tx = w * 0.8;
  const ty = h * 0.86;
  const sc = Math.max(0.75, Math.min(1.25, w / 1000));
  ctx.save();
  ctx.fillStyle = p.near;
  ctx.fillRect(tx - 16 * sc, ty - 88 * sc, 32 * sc, 94 * sc);
  [
    [0, -98, 72, 30],
    [-46, -84, 42, 24],
    [44, -82, 44, 24]
  ].forEach(([ox, oy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(tx + ox * sc, ty + oy * sc, rx * sc, ry * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 왼쪽 능선 위 수라스타나 성소 돔
  const dx = w * 0.16;
  const dy = h * 0.83;
  ctx.beginPath();
  ctx.arc(dx, dy - 18 * sc, 26 * sc, Math.PI, 0);
  ctx.lineTo(dx + 32 * sc, dy + 10 * sc);
  ctx.lineTo(dx - 32 * sc, dy + 10 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(dx - 2 * sc, dy - 56 * sc, 4 * sc, 16 * sc);
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.9], [0.4, 0.88], [0.75, 0.91], [1, 0.89]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.91, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[dx, dy - 10 * sc, 2.5], [tx, ty - 62 * sc, 2.4], [tx - 24 * sc, ty - 42 * sc, 2]], p.glow, now, isDark);
}

// 폰타인: 수선 버스 아치형 고가 수로교, 에피클레스 오페라 하우스 및 멜모니아 궁 실루엣
function drawFontaine(ctx, w, h, p, isDark, now) {
  drawRidge(ctx, w, h, [[0, 0.82], [0.22, 0.74], [0.48, 0.81], [0.78, 0.73], [1, 0.81]], p.far);

  // 지평선을 가로지르는 아쿠아버스 아치형 수로교
  ctx.save();
  ctx.fillStyle = p.mid;
  const bridgeY = h * 0.81;
  ctx.fillRect(0, bridgeY, w, 10);
  const archCount = 9;
  const archW = w / archCount;
  for (let i = 0; i < archCount; i++) {
    const ax = i * archW;
    ctx.fillRect(ax + archW * 0.44, bridgeY, archW * 0.12, h * 0.12);
    ctx.beginPath();
    ctx.moveTo(ax, bridgeY + 8);
    ctx.lineTo(ax + archW * 0.45, bridgeY + 8);
    ctx.quadraticCurveTo(ax + archW * 0.22, bridgeY + 28, ax, bridgeY + 8);
    ctx.fill();
  }

  // 에피클레스 오페라 하우스 및 멜모니아 궁 돔·첨탑
  const ox = w * 0.81;
  const oy = h * 0.83;
  ctx.fillStyle = p.near;
  ctx.beginPath();
  ctx.arc(ox, oy - 22, 34, Math.PI, 0);
  ctx.lineTo(ox + 44, oy + 18);
  ctx.lineTo(ox - 44, oy + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(ox - 3, oy - 78, 6, 26);

  const lx = w * 0.14;
  const ly = h * 0.83;
  ctx.fillRect(lx - 10, ly - 56, 20, 62);
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly - 56);
  ctx.lineTo(lx, ly - 76);
  ctx.lineTo(lx + 14, ly - 56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.9], [0.3, 0.87], [0.7, 0.89], [1, 0.87]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.89, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[ox, oy - 14, 2.6], [lx, ly - 50, 2.8], [ox - 20, oy - 2, 2], [ox + 20, oy - 2, 2]], p.glow, now, isDark);
}

// 나타: 계단식 협곡 메사, 성화 경기장 및 흑요석 열소 기둥 실루엣
function drawNatlan(ctx, w, h, p, isDark, now) {
  // 계단식 협곡 메사 지형 + 화산 봉우리
  drawRidge(ctx, w, h, [[0, 0.82], [0.1, 0.68], [0.22, 0.68], [0.28, 0.78], [0.56, 0.8], [0.72, 0.62], [0.85, 0.62], [0.92, 0.76], [1, 0.78]], p.far);
  drawRidge(ctx, w, h, [[0, 0.87], [0.18, 0.8], [0.42, 0.85], [0.68, 0.79], [1, 0.86]], p.mid);

  // 오른쪽 계단식 성화 경기장 외곽
  const sx = w * 0.8;
  const sy = h * 0.86;
  ctx.save();
  ctx.fillStyle = p.near;
  ctx.fillRect(sx - 56, sy - 22, 112, 28);
  ctx.fillRect(sx - 44, sy - 38, 88, 18);
  // 왼쪽 열소 흑요석 기둥들
  [
    [0.12, 0.66, 10],
    [0.17, 0.6, 13],
    [0.21, 0.7, 9]
  ].forEach(([px, py, pw]) => {
    ctx.beginPath();
    ctx.moveTo(px * w - pw, h * 0.9);
    ctx.lineTo(px * w - pw * 0.4, py * h);
    ctx.lineTo(px * w + pw * 0.5, (py - 0.02) * h);
    ctx.lineTo(px * w + pw, h * 0.9);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.91], [0.3, 0.88], [0.7, 0.91], [1, 0.88]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.91, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[sx, sy - 36, 3], [sx - 28, sy - 14, 2.2], [sx + 28, sy - 14, 2.2], [w * 0.17, h * 0.64, 2.4]], p.glow, now, isDark);
}

// 스네즈나야: 하늘을 수놓는 오로라 리본과 설산·겨울 궁전(자폴랴르니 궁) 첨탑 실루엣
function drawSnezhnaya(ctx, w, h, p, isDark, now) {
  // 상단 하늘을 가로질러 일렁이는 오로라 빛띠
  ctx.save();
  const auroraGrad = ctx.createLinearGradient(w * 0.1, h * 0.12, w * 0.9, h * 0.42);
  auroraGrad.addColorStop(0, "rgba(116, 238, 255, 0)");
  auroraGrad.addColorStop(0.35, isDark ? "rgba(104, 236, 214, 0.24)" : "rgba(176, 244, 255, 0.22)");
  auroraGrad.addColorStop(0.68, isDark ? "rgba(126, 188, 255, 0.22)" : "rgba(218, 246, 255, 0.2)");
  auroraGrad.addColorStop(1, "rgba(116, 238, 255, 0)");
  ctx.fillStyle = auroraGrad;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.34);
  for (let x = 0; x <= w; x += Math.max(24, w / 24)) {
    const wave = Math.sin(x * 0.006 + now * 0.0008) * 26;
    ctx.lineTo(x, h * 0.22 + wave);
  }
  ctx.lineTo(w, h * 0.44);
  ctx.lineTo(0, h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 설산 봉우리 및 겨울 궁전 첨탑 돔 실루엣
  drawRidge(ctx, w, h, [[0, 0.82], [0.12, 0.63], [0.24, 0.77], [0.4, 0.67], [0.58, 0.79], [0.76, 0.64], [0.9, 0.76], [1, 0.72]], p.far);
  drawRidge(ctx, w, h, [[0, 0.87], [0.22, 0.78], [0.5, 0.85], [0.8, 0.77], [1, 0.85]], p.mid);

  const cx = w * 0.81;
  const cy = h * 0.84;
  ctx.save();
  ctx.fillStyle = p.near;
  [[-26, 44], [0, 68], [26, 48]].forEach(([ox, hgt]) => {
    ctx.fillRect(cx + ox - 8, cy - hgt, 16, hgt + 12);
    ctx.beginPath();
    ctx.arc(cx + ox, cy - hgt, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + ox - 1.5, cy - hgt - 22, 3, 14);
  });
  ctx.restore();

  drawRidge(ctx, w, h, [[0, 0.9], [0.35, 0.88], [0.7, 0.91], [1, 0.88]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.9, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[cx, cy - 34, 2.4], [cx - 26, cy - 22, 2], [cx + 26, cy - 22, 2]], p.glow, now, isDark);
}

// 기본(티바트 전역): 범용 3단 산맥 및 수면 반짝임 렌더링
function drawDefaultTeyvat(ctx, w, h, p, isDark, now) {
  drawRidge(ctx, w, h, [[0, 0.82], [0.18, 0.72], [0.38, 0.79], [0.64, 0.7], [0.84, 0.78], [1, 0.75]], p.far);
  drawRidge(ctx, w, h, [[0, 0.87], [0.24, 0.81], [0.56, 0.86], [0.82, 0.8], [1, 0.86]], p.mid);
  drawRidge(ctx, w, h, [[0, 0.92], [0.3, 0.88], [0.7, 0.91], [1, 0.89]], p.near);
  drawWaterShimmer(ctx, w, h, h * 0.91, p.water, p.glow, now);
  drawGlowingWindowDots(ctx, [[w * 0.18, h * 0.81, 2], [w * 0.82, h * 0.81, 2]], p.glow, now, isDark);
}

// 국가 키와 렌더러 함수 매핑 테이블
const LANDSCAPE_RENDERERS = {
  default: drawDefaultTeyvat,
  mondstadt: drawMondstadt,
  liyue: drawLiyue,
  inazuma: drawInazuma,
  sumeru: drawSumeru,
  fontaine: drawFontaine,
  natlan: drawNatlan,
  snezhnaya: drawSnezhnaya
};

/**
 * 지정된 국가(`nation`)와 주야간 모드(`isDark`)에 맞는 팔레트를 선택해 캔버스에 풍경을 그립니다.
 */
export function drawNationLandscape(ctx, w, h, nation, isDark, now) {
  const paletteSet = NATION_LANDSCAPE_PALETTES[nation] || NATION_LANDSCAPE_PALETTES.default;
  const idx = isDark ? 1 : 0;
  const p = {
    far: paletteSet.far[idx],
    mid: paletteSet.mid[idx],
    near: paletteSet.near[idx],
    water: paletteSet.water[idx],
    glow: paletteSet.glow
  };
  const render = LANDSCAPE_RENDERERS[nation] || drawDefaultTeyvat;
  ctx.save();
  render(ctx, w, h, p, isDark, now);
  ctx.restore();
}
