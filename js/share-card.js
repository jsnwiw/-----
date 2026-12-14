/**
 * 기원 통계 공유 카드 캔버스 생성·내보내기 모듈
 * - 현재 기원 분석 결과(운 등급, 4대 KPI, 배너별 현재 천장 게이지, 최근 5성 6건, 5성 천장 구간 분포 차트)를
 *   1200x760(2x 레티나) PNG 카드로 렌더링하고 저장·클립보드 복사·공유 기능을 제공합니다.
 */
import { dom, setCloudFeedback, setWishFeedback } from "./dom.js";
import { hooks, state } from "./state.js";
import {
  drawRoundedRect,
  formatNumber,
  formatWishDateShort,
  getPoolMeta,
  serverLabelFromUid,
  truncateCanvasText
} from "./utils.js";
import { evaluateLuckGrade } from "./wish-engine.js";

// 카드 테마("starlight" 야간 / "parchment" 양피지)별 색상 팔레트 반환
function getShareCardPalette(theme) {
  if (theme === "starlight") {
    return {
      bgTop: "#13233a",
      bgBottom: "#233c58",
      outerBorder: "#c49f5e",
      innerBorder: "rgba(218, 189, 130, 0.32)",
      cardBg: "rgba(20, 35, 58, 0.78)",
      cardBorder: "rgba(182, 152, 99, 0.42)",
      inkMain: "#f5efe1",
      inkSub: "#b8c3d4",
      gold: "#e5bf75",
      trackBg: "rgba(255, 255, 255, 0.14)",
      barFill: "#5f93ba",
      barPeak: "#e5bf75",
      gradeBg: "#2b4363",
      winBg: "rgba(63, 148, 95, 0.25)",
      winInk: "#8ee6ad",
      loseBg: "rgba(214, 92, 74, 0.26)",
      loseInk: "#ffb2a6",
      guarBg: "rgba(229, 191, 117, 0.24)",
      guarInk: "#f4d799"
    };
  }
  return {
    bgTop: "#f5f0e5",
    bgBottom: "#e5dccb",
    outerBorder: "#8c744c",
    innerBorder: "rgba(140, 116, 76, 0.32)",
    cardBg: "#f9f6ee",
    cardBorder: "#cfc2a5",
    inkMain: "#2f3b4f",
    inkSub: "#696d6b",
    gold: "#a57631",
    trackBg: "#dfd6c2",
    barFill: "#3e6480",
    barPeak: "#a57631",
    gradeBg: "#394860",
    winBg: "#dcefe1",
    winInk: "#216236",
    loseBg: "#f6dfdc",
    loseInk: "#933128",
    guarBg: "#f3e6c7",
    guarInk: "#7d5313"
  };
}

/**
 * 현재 기원 분석 상태를 바탕으로 기원 통계 공유 카드를 2x 해상도 캔버스에 렌더링합니다.
 * 표시 옵션(UID, 천장 분포, 최근 5성)에 따라 하단 섹션 레이아웃을 유동적으로 배치합니다.
 */
export async function renderWishShareCardCanvas() {
  if (!dom.shareCardCanvas || !state.currentAnalysis) return;
  try {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
    }
  } catch {
    // fonts.ready 거부 시 기본 폰트로 진행
  }

  const ctx = dom.shareCardCanvas.getContext("2d");
  if (!ctx) return;

  const SCALE = 2;
  const W = 1200;
  const H = 760;
  if (dom.shareCardCanvas.width !== W * SCALE) dom.shareCardCanvas.width = W * SCALE;
  if (dom.shareCardCanvas.height !== H * SCALE) dom.shareCardCanvas.height = H * SCALE;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const theme = state.shareCardTheme;
  const p = getShareCardPalette(theme);
  const g = state.currentAnalysis.global;
  const account = state.wishStore.accounts?.[state.wishStore.activeUid];
  const luck = evaluateLuckGrade(state.currentAnalysis);

  const showUid = Boolean(dom.shareCardShowUidInput?.checked ?? true);
  const showDist = Boolean(dom.shareCardShowDistInput?.checked ?? true);
  const showRecent = Boolean(dom.shareCardShowRecentInput?.checked ?? true);
  const customNick = (dom.shareCardNicknameInput?.value || "").trim();

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, p.bgTop);
  grad.addColorStop(1, p.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.86, 95, 20, W * 0.86, 95, 340);
  glow.addColorStop(0, theme === "starlight" ? "rgba(229, 191, 117, 0.16)" : "rgba(165, 118, 49, 0.12)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = p.outerBorder;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 18);
  ctx.stroke();

  ctx.strokeStyle = p.innerBorder;
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 14);
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.fillStyle = p.gold;
  ctx.font = '700 28px "Noto Serif KR", Georgia, serif';
  ctx.fillText("✦", 56, 78);

  ctx.fillStyle = p.inkMain;
  ctx.font = '700 28px "Noto Serif KR", "Noto Sans KR", sans-serif';
  ctx.fillText("티바트 스테이션", 92, 76);

  const dateStamp = new Date().toLocaleDateString("ko-KR");
  const uidText = account?.uid && account.uid !== "default" ? `UID ${account.uid} (${serverLabelFromUid(account.uid)})` : "기본 계정";
  let travelerLine = "";
  if (customNick && showUid) travelerLine = `${customNick}  ·  ${uidText}`;
  else if (customNick) travelerLine = customNick;
  else if (showUid) travelerLine = uidText;
  else travelerLine = "비공개 여행자";

  ctx.fillStyle = p.inkSub;
  ctx.font = '600 15px "Noto Sans KR", sans-serif';
  ctx.fillText(`원신 기원 통계 카드  ·  ${travelerLine}  ·  ${dateStamp}`, 56, 112);

  // 상단 우측 운 등급 배지 카드
  drawRoundedRect(ctx, 845, 52, 298, 78, 12);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.strokeStyle = p.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawRoundedRect(ctx, 859, 64, 54, 54, 10);
  ctx.fillStyle = p.gradeBg;
  ctx.fill();
  ctx.fillStyle = "#f5d38c";
  ctx.font = '700 26px "Noto Serif KR", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(luck.grade, 886, 92);

  ctx.textAlign = "left";
  ctx.fillStyle = p.inkMain;
  ctx.font = '700 17px "Noto Sans KR", sans-serif';
  ctx.fillText(luck.title, 926, 80);
  ctx.fillStyle = p.inkSub;
  ctx.font = '500 12.5px "Noto Sans KR", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, luck.detail, 206), 926, 104);

  // 4대 핵심 KPI 카드 (총 기원, 5성, 4성, 50/50 승률)
  const kpis = [
    { label: "총 기원 횟수", value: `${formatNumber(g.totalPulls)}회`, sub: `원석 ${formatNumber(g.totalPrimogems)}개` },
    { label: "5성 획득", value: `${formatNumber(g.totalFive)}개`, sub: `확률 ${g.fiveRate}% · 평균 ${g.avgFivePity}회` },
    { label: "4성 획득", value: `${formatNumber(g.totalFour)}개`, sub: `확률 ${g.fourRate}% · 평균 ${g.avgFourPity}회` },
    {
      label: "캐릭터 50/50 승률",
      value: g.winRate === "—" ? "—" : `${g.winRate}%`,
      sub: (g.fiftyWins + g.fiftyLosses) > 0
        ? `${g.fiftyWins + g.fiftyLosses}번 중 ${g.fiftyWins}번 승리`
        : "캐릭터 픽업 기록 없음"
    }
  ];

  const kpiW = 260;
  const kpiGap = 16;
  kpis.forEach((k, idx) => {
    const x = 56 + idx * (kpiW + kpiGap);
    const y = 148;
    drawRoundedRect(ctx, x, y, kpiW, 104, 12);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = p.inkSub;
    ctx.font = '600 13px "Noto Sans KR", sans-serif';
    ctx.fillText(k.label, x + 18, y + 26);

    ctx.fillStyle = idx === 1 ? p.gold : p.inkMain;
    ctx.font = '700 31px "Noto Serif KR", "Noto Sans KR", sans-serif';
    ctx.fillText(k.value, x + 18, y + 58);

    ctx.fillStyle = p.inkSub;
    ctx.font = '500 12.5px "Noto Sans KR", sans-serif';
    ctx.fillText(truncateCanvasText(ctx, k.sub, kpiW - 36), x + 18, y + 86);
  });

  // 4대 배너(301 이벤트, 302 무기, 200 상시, 500 묶음) 현재 천장 진행 바
  const bannerKeys = ["301", "302", "200", "500"];
  const bannerColors = {
    "301": "#3e6480",
    "302": "#795b4c",
    "200": "#615875",
    "500": "#4e6e68"
  };

  bannerKeys.forEach((key, idx) => {
    const x = 56 + idx * (kpiW + kpiGap);
    const y = 270;
    const meta = getPoolMeta(key);
    const ps = state.currentAnalysis.poolStateMap.get(key) || {
      currentPity5: 0,
      totalPulls: 0,
      fiveStars: [],
      guaranteed: false
    };

    drawRoundedRect(ctx, x, y, kpiW, 92, 12);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = p.inkMain;
    ctx.font = '700 14px "Noto Sans KR", sans-serif';
    ctx.fillText(meta.shortLabel || meta.label, x + 16, y + 24);

    if (key === "301" && ps.guaranteed) {
      ctx.fillStyle = p.gold;
      ctx.font = '700 12px "Noto Sans KR", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText("확정", x + kpiW - 16, y + 24);
      ctx.textAlign = "left";
    }

    ctx.fillStyle = p.inkMain;
    ctx.font = '700 22px "Noto Sans KR", sans-serif';
    ctx.fillText(`${ps.currentPity5} / ${meta.hardPity}`, x + 16, y + 52);

    ctx.fillStyle = p.inkSub;
    ctx.font = '500 12px "Noto Sans KR", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(`총 ${formatNumber(ps.totalPulls)}회 · 5★ ${ps.fiveStars.length}`, x + kpiW - 16, y + 52);
    ctx.textAlign = "left";

    const barX = x + 16;
    const barY = y + 72;
    const barW = kpiW - 32;
    drawRoundedRect(ctx, barX, barY, barW, 8, 4);
    ctx.fillStyle = p.trackBg;
    ctx.fill();

    const fillW = Math.max(ps.currentPity5 > 0 ? 8 : 0, Math.min(1, ps.currentPity5 / meta.hardPity) * barW);
    if (fillW > 0) {
      drawRoundedRect(ctx, barX, barY, fillW, 8, 4);
      ctx.fillStyle = bannerColors[key] || p.barFill;
      ctx.fill();
    }
  });

  const bottomTop = 382;
  const bottomH = 314;

  // 하단 좌측(또는 전체) 섹션: 최근 획득 5성 최대 6건 2열 그리드
  const drawRecentSection = (x, w) => {
    drawRoundedRect(ctx, x, bottomTop, w, bottomH, 14);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = p.inkMain;
    ctx.font = '700 16px "Noto Sans KR", sans-serif';
    ctx.fillText("✦ 최근 획득 5성", x + 20, bottomTop + 28);

    const recentFives = state.currentAnalysis.records.filter((r) => r.rank === 5).slice(0, 6);
    if (recentFives.length === 0) {
      ctx.fillStyle = p.inkSub;
      ctx.font = '500 14px "Noto Sans KR", sans-serif';
      ctx.fillText("아직 5성 획득 기록이 없습니다.", x + 20, bottomTop + 74);
      return;
    }

    const cols = 2;
    const cellGap = 12;
    const cellW = (w - 40 - cellGap * (cols - 1)) / cols;
    const cellH = 72;

    recentFives.forEach((rec, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = x + 20 + col * (cellW + cellGap);
      const cy = bottomTop + 52 + row * (cellH + 10);
      const meta = getPoolMeta(rec.poolKey);

      drawRoundedRect(ctx, cx, cy, cellW, cellH, 10);
      ctx.fillStyle = theme === "starlight" ? "rgba(38, 59, 90, 0.72)" : "#efe8d8";
      ctx.fill();
      ctx.strokeStyle = p.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = p.inkMain;
      ctx.font = '700 15px "Noto Sans KR", sans-serif';
      ctx.fillText(truncateCanvasText(ctx, rec.name, cellW - 92), cx + 14, cy + 25);

      ctx.fillStyle = p.inkSub;
      ctx.font = '500 12px "Noto Sans KR", sans-serif';
      ctx.fillText(`${meta.shortLabel || meta.label} · ${formatWishDateShort(rec.time)}`, cx + 14, cy + 50);

      const pityColor = rec.pity5 <= 40 ? p.winInk : rec.pity5 >= 74 ? p.loseInk : p.gold;
      ctx.fillStyle = pityColor;
      ctx.font = '700 16px "Noto Sans KR", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(`${rec.pity5}뽑`, cx + cellW - 14, cy + 25);

      if (rec.winStatus) {
        const tagText = rec.winStatus === "win" ? "승리" : rec.winStatus === "lose" ? "픽뚫" : "확정";
        const tagBg = rec.winStatus === "win" ? p.winBg : rec.winStatus === "lose" ? p.loseBg : p.guarBg;
        const tagInk = rec.winStatus === "win" ? p.winInk : rec.winStatus === "lose" ? p.loseInk : p.guarInk;
        drawRoundedRect(ctx, cx + cellW - 56, cy + 39, 42, 20, 6);
        ctx.fillStyle = tagBg;
        ctx.fill();
        ctx.fillStyle = tagInk;
        ctx.font = '700 11px "Noto Sans KR", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(tagText, cx + cellW - 35, cy + 50);
      }
      ctx.textAlign = "left";
    });
  };

  // 하단 우측(또는 전체) 섹션: 5성 천장 구간별 분포 막대 그래프
  const drawDistSection = (x, w) => {
    drawRoundedRect(ctx, x, bottomTop, w, bottomH, 14);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = p.inkMain;
    ctx.font = '700 16px "Noto Sans KR", sans-serif';
    ctx.fillText("✦ 5성 천장 구간 분포", x + 20, bottomTop + 28);

    ctx.fillStyle = p.gold;
    ctx.font = '700 14px "Noto Sans KR", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(`평균 ${g.avgFivePity === "—" ? "0.0" : g.avgFivePity}회`, x + w - 20, bottomTop + 28);
    ctx.textAlign = "left";

    const buckets = state.currentAnalysis.buckets;
    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    const chartLeft = x + 24;
    const chartBottom = bottomTop + bottomH - 42;
    const chartMaxH = 175;
    const slotW = (w - 48) / buckets.length;
    const barW = Math.min(34, slotW * 0.56);

    buckets.forEach((b, idx) => {
      const bx = chartLeft + idx * slotW + (slotW - barW) / 2;
      const barH = b.count === 0 ? 4 : Math.max(14, Math.round((b.count / maxCount) * chartMaxH));
      const by = chartBottom - barH;
      const isPeak = b.count > 0 && b.count === maxCount;

      drawRoundedRect(ctx, bx, by, barW, barH, 4);
      ctx.fillStyle = isPeak ? p.barPeak : p.barFill;
      ctx.fill();

      if (b.count > 0) {
        ctx.fillStyle = p.inkMain;
        ctx.font = '700 12px "Noto Sans KR", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(String(b.count), bx + barW / 2, by - 12);
      }

      ctx.fillStyle = p.inkSub;
      ctx.font = '600 12px "Noto Sans KR", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(b.label, bx + barW / 2, chartBottom + 20);
      ctx.textAlign = "left";
    });
  };

  if (showRecent && showDist) {
    drawRecentSection(56, 650);
    drawDistSection(724, 420);
  } else if (showRecent) {
    drawRecentSection(56, 1088);
  } else if (showDist) {
    drawDistSection(56, 1088);
  } else {
    drawRoundedRect(ctx, 56, bottomTop, 1088, bottomH, 14);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = p.inkSub;
    ctx.font = '600 16px "Noto Sans KR", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("표시 옵션을 켜면 최근 획득 5성 및 천장 분포 그래프가 카드에 포함됩니다.", W / 2, bottomTop + bottomH / 2);
    ctx.textAlign = "left";
  }

  ctx.fillStyle = p.inkSub;
  ctx.font = '600 12.5px "Noto Sans KR", sans-serif';
  ctx.fillText("TEYVAT STATION  ·  https://jsnwiw.github.io/genshin_tracker/", 56, 720);
  ctx.textAlign = "right";
  ctx.fillText(`총 ${formatNumber(g.totalPulls)}회 기원 · 원석 ${formatNumber(g.totalPrimogems)}개 소모`, W - 56, 720);
  ctx.textAlign = "left";
}

// 공유 카드 캔버스를 PNG Blob으로 변환
function getShareCardPngBlob() {
  return new Promise((resolve, reject) => {
    if (!dom.shareCardCanvas) {
      reject(new Error("카드 캔버스를 찾지 못했습니다."));
      return;
    }
    dom.shareCardCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG 이미지를 생성하지 못했습니다."));
    }, "image/png");
  });
}

/** 기원 통계 공유 카드를 PNG 파일로 다운로드합니다. */
export async function downloadWishShareCard() {
  try {
    await renderWishShareCardCanvas();
    const blob = await getShareCardPngBlob();
    const uid = state.wishStore.activeUid || "teyvat";
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fileName = `teyvat-wish-card-${uid}-${stamp}.png`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.display = "none";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    setCloudFeedback(dom.shareCardFeedback, `${fileName} PNG 이미지를 저장했습니다!`, "success");
  } catch (err) {
    setCloudFeedback(dom.shareCardFeedback, err instanceof Error ? err.message : "이미지 저장에 실패했습니다.", "error");
  }
}

/** 기원 통계 공유 카드 PNG 이미지를 클립보드에 복사합니다. */
export async function copyWishShareCard() {
  try {
    await renderWishShareCardCanvas();
    const blob = await getShareCardPngBlob();
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      throw new Error("이 브라우저에서는 클립보드 이미지 복사가 지원되지 않습니다. 'PNG 이미지 저장'을 이용해 주세요.");
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setCloudFeedback(dom.shareCardFeedback, "기원 통계 카드 이미지를 복사했습니다! 디스코드나 카카오톡에 바로 붙여넣으세요.", "success");
  } catch (err) {
    setCloudFeedback(dom.shareCardFeedback, err instanceof Error ? err.message : "이미지 복사에 실패했습니다.", "error");
  }
}

/** 모바일 등 Web Share API 지원 브라우저에서 기원 통계 카드 PNG를 공유합니다. */
export async function nativeShareWishShareCard() {
  try {
    await renderWishShareCardCanvas();
    const blob = await getShareCardPngBlob();
    const uid = state.wishStore.activeUid || "teyvat";
    const file = new File([blob], `teyvat-wish-card-${uid}.png`, { type: "image/png" });
    if (typeof navigator.share !== "function" || !navigator.canShare?.({ files: [file] })) {
      throw new Error("현재 브라우저에서 파일 공유가 지원되지 않습니다.");
    }
    await navigator.share({
      title: "티바트 스테이션 기원 통계 카드",
      files: [file]
    });
    setCloudFeedback(dom.shareCardFeedback, "기원 통계 카드를 공유했습니다!", "success");
  } catch (err) {
    if (err?.name === "AbortError") return;
    setCloudFeedback(dom.shareCardFeedback, err instanceof Error ? err.message : "이미지 공유에 실패했습니다.", "error");
  }
}

/** 기원 통계 카드 모달을 열고 현재 분석 데이터로 캔버스를 렌더링합니다. */
export function openShareCardDialog({ updateHash = true } = {}) {
  if (!state.currentAnalysis) {
    setWishFeedback("먼저 기원 기록을 불러와 주세요.", "error");
    return;
  }
  hooks.closeAllModalsExcept?.(dom.shareCardDialog);
  if (dom.shareCardNativeShareBtn) {
    const canNativeFileShare = typeof navigator.share === "function" && typeof navigator.canShare === "function" && typeof File !== "undefined";
    dom.shareCardNativeShareBtn.hidden = !canNativeFileShare;
  }
  setCloudFeedback(dom.shareCardFeedback, "", "");
  renderWishShareCardCanvas();
  if (dom.shareCardDialog && !dom.shareCardDialog.open) {
    dom.shareCardDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#share-card") {
    history.replaceState(null, "", "#share-card");
  }
}

/** 기원 통계 카드 모달을 닫고 URL 해시를 `#wishes`로 복원합니다. */
export function closeShareCardDialog() {
  if (dom.shareCardDialog && dom.shareCardDialog.open) {
    dom.shareCardDialog.close();
  }
  if (window.location.hash === "#share-card") {
    history.replaceState(null, "", "#wishes");
  }
}

/** 공유 카드 모달 열기/닫기, 테마·표시 옵션 토글 및 저장/복사/공유 버튼 이벤트를 바인딩합니다. */
export function bindShareCardEvents() {
  dom.openShareCardBtn?.addEventListener("click", () => openShareCardDialog());
  dom.shareCardDialogClose?.addEventListener("click", closeShareCardDialog);
  dom.shareCardDialog?.addEventListener("click", (event) => {
    if (event.target === dom.shareCardDialog) closeShareCardDialog();
  });
  dom.shareCardDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeShareCardDialog();
  });
  document.querySelectorAll(".share-theme-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.shareCardTheme = pill.dataset.cardTheme === "starlight" ? "starlight" : "parchment";
      document.querySelectorAll(".share-theme-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      renderWishShareCardCanvas();
    });
  });
  [
    dom.shareCardNicknameInput,
    dom.shareCardShowUidInput,
    dom.shareCardShowDistInput,
    dom.shareCardShowRecentInput
  ].forEach((el) => {
    if (!el) return;
    el.addEventListener(el.type === "checkbox" ? "change" : "input", renderWishShareCardCanvas);
  });
  dom.shareCardDownloadBtn?.addEventListener("click", downloadWishShareCard);
  dom.shareCardCopyBtn?.addEventListener("click", copyWishShareCard);
  dom.shareCardNativeShareBtn?.addEventListener("click", nativeShareWishShareCard);
}
