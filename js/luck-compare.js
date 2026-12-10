/**
 * 기원 운(Luck) 비교 및 커뮤니티 통계 모듈
 * - 사용자의 기원 분석 결과(5성 평균 천장, 5성 획득률, 50/50 승률)를 공식 확률 기반 이론 정규분포 및
 *   Firebase Firestore의 익명 커뮤니티 표본(`luck_stats`)과 결합해 상위 백분위(%)와 등급을 산출·표시합니다.
 */
import { dom, setCloudFeedback } from "./dom.js";
import { hooks, state } from "./state.js";
import { detailElement, formatNumber } from "./utils.js";
import { evaluateLuckGrade } from "./wish-engine.js";

// 정규분포 CDF 계산을 위한 오차함수(erf) 수치 근사 (Abramowitz & Stegun 근사식)
function erfApprox(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

// 표준정규분포 누적분포함수 Φ(z)
function normalCdf(z) {
  return 0.5 * (1 + erfApprox(z / Math.SQRT2));
}

// 상위 백분위 표시 범위를 0.1% ~ 99.9%로 제한
function clampTopPct(val) {
  return Number(Math.min(99.9, Math.max(0.1, val)).toFixed(1));
}

// 표본 배열 내 사용자 값의 경험적 상위 백분위 계산 (lowerIsBetter가 true면 낮을수록 상위)
function empiricalTopPct(values, userVal, lowerIsBetter = true) {
  if (!values.length) return null;
  let better = 0;
  let equal = 0;
  values.forEach((v) => {
    if (lowerIsBetter ? v < userVal : v > userVal) better += 1;
    else if (Math.abs(v - userVal) < 1e-6) equal += 1;
  });
  return clampTopPct(((better + equal * 0.5) / values.length) * 100);
}

/**
 * 개인 기원 분석 데이터와 커뮤니티 표본을 바탕으로 종합·지표별 상위 백분위 및 기준 평균을 계산합니다.
 * 표본이 5개 이상이면 표본 수(최대 20개 가중치 1)에 비례해 이론치와 실측 백분위를 혼합합니다.
 */
export function computeLuckComparison(analysis, communitySamples = []) {
  const g = analysis?.global || {};
  const totalPulls = Number(g.totalPulls || 0);
  const totalFive = Number(g.totalFive || 0);
  const avgFivePity = totalFive > 0 ? Number(g.avgFivePity) : 62.5;
  const fiveRate = totalPulls > 0 ? Number(g.fiveRate) : 1.60;
  const fiftyWins = Number(g.fiftyWins || 0);
  const fiftyLosses = Number(g.fiftyLosses || 0);
  const fiftyTotal = fiftyWins + fiftyLosses;
  const winRate = fiftyTotal > 0 ? (fiftyWins / fiftyTotal) * 100 : null;

  // 공식 호요버스 확률 기반 이론적 기준치 (평균 천장 62.5회, 5성 확률 1.60%, 픽뚫 방어 50%)
  const sigmaAvg = Math.max(4.5, 19.5 / Math.sqrt(Math.max(1, totalFive)));
  const theoAvgPct = totalFive > 0 ? clampTopPct(normalCdf((avgFivePity - 62.5) / sigmaAvg) * 100) : 50.0;

  const sigmaRate = Math.max(0.18, 0.72 / Math.sqrt(Math.max(1, totalFive)));
  const theoRatePct = totalFive > 0 ? clampTopPct((1 - normalCdf((fiveRate - 1.60) / sigmaRate)) * 100) : 50.0;

  const theoWinPct = winRate !== null
    ? clampTopPct((1 - normalCdf((winRate - 50) / (50 / Math.sqrt(fiftyTotal)))) * 100)
    : null;

  const validSamples = (Array.isArray(communitySamples) ? communitySamples : []).filter(
    (s) => s && Number(s.avgFivePity) >= 1 && Number(s.avgFivePity) <= 90 && Number(s.totalFive) >= 1
  );

  let avgPityTopPct = theoAvgPct;
  let fiveRateTopPct = theoRatePct;
  let winRateTopPct = theoWinPct;
  let benchmarkAvgPity = 62.5;
  let benchmarkFiveRate = 1.60;
  let benchmarkWinRate = 50.0;
  let modeLabel = "공식 확률 모델 기준";

  if (validSamples.length >= 5) {
    const w = validSamples.length >= 20 ? 1 : validSamples.length / 20;
    const avgArr = validSamples.map((s) => Number(s.avgFivePity));
    const rateArr = validSamples.map((s) => Number(s.fiveRate));
    const winArr = validSamples.filter((s) => Number(s.winRate) >= 0).map((s) => Number(s.winRate));

    benchmarkAvgPity = Number((avgArr.reduce((a, b) => a + b, 0) / avgArr.length).toFixed(1));
    benchmarkFiveRate = Number((rateArr.reduce((a, b) => a + b, 0) / rateArr.length).toFixed(2));
    if (winArr.length > 0) {
      benchmarkWinRate = Number((winArr.reduce((a, b) => a + b, 0) / winArr.length).toFixed(1));
    }

    const empAvg = empiricalTopPct(avgArr, avgFivePity, true);
    const empRate = empiricalTopPct(rateArr, fiveRate, false);
    if (empAvg !== null && totalFive > 0) avgPityTopPct = clampTopPct(theoAvgPct * (1 - w) + empAvg * w);
    if (empRate !== null && totalFive > 0) fiveRateTopPct = clampTopPct(theoRatePct * (1 - w) + empRate * w);
    if (winRate !== null && winArr.length >= 3) {
      const empWin = empiricalTopPct(winArr, winRate, false);
      if (empWin !== null) winRateTopPct = clampTopPct(theoWinPct * (1 - w) + empWin * w);
    }

    modeLabel = validSamples.length >= 20
      ? `전체 참여 유저 ${formatNumber(validSamples.length)}명 실측 기준`
      : `공식 확률 + 참여 유저 ${formatNumber(validSamples.length)}명 혼합 기준`;
  }

  // 50/50 기록 유무에 따라 가중 평균으로 종합 상위 백분위 산출
  let overallTopPct;
  if (winRateTopPct !== null) {
    overallTopPct = clampTopPct(avgPityTopPct * 0.45 + fiveRateTopPct * 0.30 + winRateTopPct * 0.25);
  } else {
    overallTopPct = clampTopPct(avgPityTopPct * 0.60 + fiveRateTopPct * 0.40);
  }

  const gradeInfo = evaluateLuckGrade(analysis);
  return {
    overallTopPct,
    avgPityTopPct,
    fiveRateTopPct,
    winRateTopPct,
    avgFivePity,
    fiveRate,
    winRate,
    totalFive,
    fiftyTotal,
    benchmarkAvgPity,
    benchmarkFiveRate,
    benchmarkWinRate,
    sampleCount: validSamples.length,
    modeLabel,
    gradeInfo
  };
}

// Firestore REST API 응답 필드(doubleValue / integerValue)에서 숫자 추출
function parseFirestoreNumber(field) {
  if (!field) return NaN;
  if (field.doubleValue !== undefined) return Number(field.doubleValue);
  if (field.integerValue !== undefined) return Number(field.integerValue);
  return NaN;
}

/**
 * Firestore `luck_stats` 컬렉션에서 최대 200개의 익명 통계 표본을 조회합니다(5분 캐시 적용).
 */
export async function fetchCommunityLuckSamples({ force = false } = {}) {
  const cache = state.luckCommunityCache;
  if (!force && cache && Date.now() - cache.fetchedAt < 300000) {
    return cache.samples;
  }
  const cfg = hooks.getActiveFirebaseConfig?.();
  if (!cfg?.projectId || window.location.protocol === "file:") {
    return [];
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/luck_stats?pageSize=200`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = await res.json();
    const docs = Array.isArray(data?.documents) ? data.documents : [];
    const samples = docs
      .map((doc) => {
        const f = doc?.fields || {};
        return {
          avgFivePity: parseFirestoreNumber(f.avgFivePity),
          fiveRate: parseFirestoreNumber(f.fiveRate),
          winRate: parseFirestoreNumber(f.winRate),
          totalPulls: parseFirestoreNumber(f.totalPulls),
          totalFive: parseFirestoreNumber(f.totalFive)
        };
      })
      .filter((s) => !Number.isNaN(s.avgFivePity) && s.totalFive >= 1);

    state.luckCommunityCache = { fetchedAt: Date.now(), samples };
    return samples;
  } catch {
    return state.luckCommunityCache?.samples || [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 로그인된 사용자의 UID 문서에 개인정보 없이 익명 운 수치만 Firestore에 PATCH 등록합니다.
 */
export async function submitAnonymousLuckStats() {
  if (!state.currentAnalysis || Number(state.currentAnalysis.global?.totalFive || 0) < 1) {
    setCloudFeedback(dom.luckCompareFeedback, "5성 기원 기록이 1개 이상 있어야 통계를 등록할 수 있습니다.", "error");
    return;
  }
  const cfg = hooks.getActiveFirebaseConfig?.();
  const session = state.firebaseState?.session;
  if (!cfg?.projectId || !session?.uid) {
    setCloudFeedback(dom.luckCompareFeedback, "익명 통계 등록은 ⚙ 설정 → 계정 · 동기화에서 로그인 후 이용할 수 있습니다.", "error");
    hooks.openAuthDialog?.();
    return;
  }

  if (dom.luckSubmitBtn) dom.luckSubmitBtn.disabled = true;
  setCloudFeedback(dom.luckCompareFeedback, "익명 운 통계를 등록하는 중...", "");

  try {
    const idToken = await hooks.ensureFreshFirebaseIdToken?.();
    if (!idToken) throw new Error("로그인 토큰을 확인하지 못했습니다.");
    const g = state.currentAnalysis.global;
    const fiftyTotal = (g.fiftyWins || 0) + (g.fiftyLosses || 0);
    const avgVal = Math.min(90, Math.max(1, Number(g.avgFivePity)));
    const rateVal = Math.min(100, Math.max(0, Number(g.fiveRate)));
    const winVal = fiftyTotal > 0 ? Math.min(100, Math.max(0, Number(g.winRate))) : -1;
    const totalPullsInt = Math.min(200000, Math.max(1, Math.round(Number(g.totalPulls))));
    const totalFiveInt = Math.min(5000, Math.max(1, Math.round(Number(g.totalFive))));
    const nowIso = new Date().toISOString();

    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/luck_stats/${encodeURIComponent(session.uid)}?updateMask.fieldPaths=avgFivePity&updateMask.fieldPaths=fiveRate&updateMask.fieldPaths=winRate&updateMask.fieldPaths=totalPulls&updateMask.fieldPaths=totalFive&updateMask.fieldPaths=updatedAt`;
    const res = await fetch(docUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fields: {
          avgFivePity: { doubleValue: avgVal },
          fiveRate: { doubleValue: rateVal },
          winRate: { doubleValue: winVal },
          totalPulls: { integerValue: String(totalPullsInt) },
          totalFive: { integerValue: String(totalFiveInt) },
          updatedAt: { stringValue: nowIso }
        }
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(res.status === 403 ? "Firestore 보안 규칙(luck_stats)을 먼저 게시해 주세요." : (data?.error?.message || `등록 실패 (${res.status})`));
    }
    await fetchCommunityLuckSamples({ force: true });
    renderLuckComparison();
    setCloudFeedback(dom.luckCompareFeedback, "익명 수치(개인정보 제외)만 전체 비교 통계에 반영했습니다!", "success");
  } catch (err) {
    setCloudFeedback(dom.luckCompareFeedback, err instanceof Error ? err.message : "통계 등록에 실패했습니다.", "error");
  } finally {
    if (dom.luckSubmitBtn) dom.luckSubmitBtn.disabled = false;
  }
}

/**
 * 운 비교 섹션의 등급, 전체 상위 백분위 바 마커 및 3종 지표 카드를 렌더링합니다.
 * 캐시된 표본으로 먼저 그린 뒤, 최신 커뮤니티 표본을 비동기 조회해 화면을 갱신합니다.
 */
export async function renderLuckComparison() {
  if (!dom.wishLuckCompareSection || !state.currentAnalysis) return;
  const g = state.currentAnalysis.global;
  if (!g || g.totalPulls === 0) {
    dom.wishLuckCompareSection.hidden = true;
    return;
  }
  dom.wishLuckCompareSection.hidden = false;

  const paint = (samples) => {
    const cmp = computeLuckComparison(state.currentAnalysis, samples);
    if (dom.luckOverallGrade) dom.luckOverallGrade.textContent = `${cmp.gradeInfo.grade} · ${cmp.gradeInfo.title}`;
    if (dom.luckOverallPct) {
      dom.luckOverallPct.textContent = cmp.totalFive > 0
        ? `전체 여행자 중 상위 ${cmp.overallTopPct}%`
        : "5성 1개 이상 획득 시 백분위 산출";
    }
    if (dom.luckOverallMarker) {
      const markerPos = cmp.totalFive > 0 ? Math.min(97, Math.max(3, 100 - cmp.overallTopPct)) : 50;
      dom.luckOverallMarker.style.left = `${markerPos}%`;
    }
    if (dom.luckCompareSource) dom.luckCompareSource.textContent = cmp.modeLabel;

    if (dom.luckCompareCards) {
      const cardsData = [
        {
          label: "5성 평균 천장",
          mine: cmp.totalFive > 0 ? `${cmp.avgFivePity.toFixed(1)}회` : "—",
          bench: `기준 평균 ${cmp.benchmarkAvgPity}회`,
          pct: cmp.totalFive > 0 ? `상위 ${cmp.avgPityTopPct}%` : "기록 대기"
        },
        {
          label: "5성 획득률",
          mine: `${cmp.fiveRate.toFixed(2)}%`,
          bench: `기준 평균 ${cmp.benchmarkFiveRate}%`,
          pct: cmp.totalFive > 0 ? `상위 ${cmp.fiveRateTopPct}%` : "기록 대기"
        },
        {
          label: "캐릭터 50/50 승률",
          mine: cmp.winRate !== null ? `${cmp.winRate.toFixed(1)}%` : "—",
          bench: `기준 평균 ${cmp.benchmarkWinRate}%`,
          pct: cmp.winRateTopPct !== null ? `상위 ${cmp.winRateTopPct}%` : "기록 없음"
        }
      ];

      dom.luckCompareCards.replaceChildren(
        ...cardsData.map((c) => {
          const article = detailElement("article", "luck-metric-card");
          const top = detailElement("div", "luck-metric-top");
          top.append(detailElement("span", "luck-metric-label", c.label), detailElement("span", "luck-metric-badge", c.pct));
          article.append(top, detailElement("strong", "luck-metric-value", c.mine), detailElement("span", "luck-metric-bench", c.bench));
          return article;
        })
      );
    }
  };

  paint(state.luckCommunityCache?.samples || []);
  const liveSamples = await fetchCommunityLuckSamples();
  if (liveSamples.length > 0 && state.currentAnalysis) {
    paint(liveSamples);
  }
}

/**
 * 익명 통계 등록 버튼 이벤트를 바인딩합니다.
 */
export function bindLuckCompareEvents() {
  dom.luckSubmitBtn?.addEventListener("click", submitAnonymousLuckStats);
}
