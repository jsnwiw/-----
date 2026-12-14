/**
 * @fileoverview 기원 확률 계산기 모달 UI 컨트롤러.
 * 보유 재화(원석/인연/스타글리터/예상 일수)와 현재 천장 스택을 입력받아
 * `computeGoalDistribution` 결과(달성 확률, 마일스톤, SVG 누적 확률 곡선)를 렌더링합니다.
 */

import { dom } from "./dom.js";
import { hooks, loadCalcState, saveCalcState, state } from "./state.js";
import { clampInt, formatNumber } from "./utils.js";
import { computeGoalDistribution } from "./wish-engine.js";

/**
 * 누적 분포 함수(CDF)와 현재 보유 뽑기 수를 기반으로 SVG 확률 곡선을 렌더링합니다.
 * @param {Float64Array} cdf
 * @param {number} hardCap
 * @param {number} availablePulls
 */
function buildCalcCurveSvg(cdf, hardCap, availablePulls) {
  if (!dom.calcCurveWrap) return;
  const maxX = Math.max(10, hardCap);
  const w = 640;
  const h = 164;
  const padL = 36;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (pulls) => padL + (Math.min(maxX, Math.max(0, pulls)) / maxX) * plotW;
  const toY = (prob) => padT + (1 - Math.min(1, Math.max(0, prob))) * plotH;

  const sampleStep = Math.max(1, Math.floor(maxX / 80));
  const points = [];
  for (let x = 0; x <= maxX; x += sampleStep) {
    const p = x < cdf.length ? cdf[x] : 1;
    points.push([toX(x), toY(p)]);
  }
  if (maxX % sampleStep !== 0) {
    const pLast = maxX < cdf.length ? cdf[maxX] : 1;
    points.push([toX(maxX), toY(pLast)]);
  }

  const lineD = points.map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L${points[points.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)} L${points[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const availClamped = Math.min(maxX, availablePulls);
  const availX = toX(availClamped);
  const availProb = availablePulls >= cdf.length - 1 ? 1 : cdf[availablePulls];
  const availY = toY(availProb);
  const midTick = Math.round(maxX / 2);

  const isDark = document.documentElement.dataset.theme === "dark";
  const gridStroke = isDark ? "rgba(154, 184, 224, 0.28)" : "rgba(116, 148, 186, 0.42)";
  const axisStroke = isDark ? "rgba(154, 184, 224, 0.55)" : "rgba(92, 128, 170, 0.65)";
  const tickFill = isDark ? "#b2c5df" : "#4b627f";
  const curveColor = isDark ? "#7ab8f5" : "#2f5f94";
  const markerColor = isDark ? "#f0c66c" : "#b87414";
  const markerTextFill = isDark ? "#f6dc9b" : "#8b5a0b";
  const markerDotStroke = isDark ? "#132032" : "#f8fbff";

  const yGrid = [0.5, 0.8, 1].map((g) => {
    const y = toY(g).toFixed(1);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="${gridStroke}" stroke-dasharray="${g === 1 ? "none" : "4 4"}" stroke-width="1" />
      <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="${tickFill}">${Math.round(g * 100)}%</text>
    `;
  }).join("");

  dom.calcCurveWrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="투입 뽑기 횟수에 따른 목표 달성 누적 확률 곡선">
      <defs>
        <linearGradient id="calcCurveFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${curveColor}" stop-opacity="0.34" />
          <stop offset="100%" stop-color="${curveColor}" stop-opacity="0.03" />
        </linearGradient>
      </defs>
      ${yGrid}
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="${axisStroke}" stroke-width="1" />
      <path d="${areaD}" fill="url(#calcCurveFill)" />
      <path d="${lineD}" fill="none" stroke="${curveColor}" stroke-width="2.5" stroke-linejoin="round" />
      <line x1="${availX.toFixed(1)}" y1="${padT}" x2="${availX.toFixed(1)}" y2="${padT + plotH}" stroke="${markerColor}" stroke-width="2" stroke-dasharray="3 3" />
      <circle cx="${availX.toFixed(1)}" cy="${availY.toFixed(1)}" r="4.5" fill="${markerColor}" stroke="${markerDotStroke}" stroke-width="1.5" />
      <text x="${Math.min(w - padR - 4, Math.max(padL + 4, availX)).toFixed(1)}" y="${padT + 10}" text-anchor="${availX > w - 120 ? "end" : "start"}" font-size="10.5" font-weight="700" fill="${markerTextFill}">보유 ${formatNumber(availablePulls)}회 (${(availProb * 100).toFixed(1)}%)</text>
      <text x="${padL}" y="${h - 6}" font-size="10" fill="${tickFill}">0뽑</text>
      <text x="${toX(midTick).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="10" fill="${tickFill}">${formatNumber(midTick)}뽑</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" font-size="10" fill="${tickFill}">${formatNumber(maxX)}뽑</text>
    </svg>
  `;
}

/** 마일스톤(평균/80%/90%/100%) 셀에 필요 뽑기 수와 보유량 대비 여유·부족분을 표시합니다. */
function updateCalcMilestoneCell(pullsEl, diffEl, targetPulls, availablePulls) {
  if (!pullsEl || !diffEl) return;
  pullsEl.textContent = `${formatNumber(targetPulls)}회`;
  const delta = availablePulls - targetPulls;
  if (delta >= 0) {
    diffEl.className = "calc-diff surplus";
    diffEl.textContent = delta === 0 ? "딱 맞음" : `+${formatNumber(delta)}뽑 여유`;
  } else {
    const need = Math.abs(delta);
    diffEl.className = "calc-diff deficit";
    diffEl.textContent = `${formatNumber(need)}뽑 (${formatNumber(need * 160)}원석) 부족`;
  }
}

/** `state.calcState`의 현재 값을 계산기 모달 입력 요소에 반영합니다. */
export function syncCalcInputsFromState() {
  const cs = state.calcState;
  document.querySelectorAll(".calc-mode-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", String(pill.dataset.calcMode === cs.mode));
  });
  if (dom.calcCharSection) dom.calcCharSection.hidden = cs.mode === "weapon";
  if (dom.calcWeaponSection) dom.calcWeaponSection.hidden = cs.mode === "char";

  if (dom.calcPrimogemsInput) dom.calcPrimogemsInput.value = String(cs.primogems);
  if (dom.calcFatesInput) dom.calcFatesInput.value = String(cs.fates);
  if (dom.calcStarglitterInput) dom.calcStarglitterInput.value = String(cs.starglitter);
  if (dom.calcDaysInput) dom.calcDaysInput.value = String(cs.days);
  if (dom.calcWelkinInput) dom.calcWelkinInput.checked = Boolean(cs.welkin);
  if (dom.calcCharTargetSelect) dom.calcCharTargetSelect.value = String(cs.charTarget);
  if (dom.calcCharPityInput) dom.calcCharPityInput.value = String(cs.charPity);
  if (dom.calcCharGuaranteedInput) dom.calcCharGuaranteedInput.checked = Boolean(cs.charGuaranteed);
  if (dom.calcCharCrSelect) dom.calcCharCrSelect.value = String(Number(cs.charCr) >= 0 ? clampInt(cs.charCr, 0, 3) : -1);
  if (dom.calcWeaponTargetSelect) dom.calcWeaponTargetSelect.value = String(cs.weaponTarget);
  if (dom.calcWeaponPityInput) dom.calcWeaponPityInput.value = String(cs.weaponPity);
  if (dom.calcWeaponFateInput) dom.calcWeaponFateInput.checked = Boolean(cs.weaponFate);
  if (dom.calcWeaponPromoGuarInput) dom.calcWeaponPromoGuarInput.checked = Boolean(cs.weaponPromoGuaranteed);
}

/** 계산기 모달 입력 요소 값을 읽어 `state.calcState`에 유효 범위로 저장합니다. */
export function readCalcStateFromInputs() {
  const cs = state.calcState;
  cs.primogems = clampInt(dom.calcPrimogemsInput?.value, 0, 9999999);
  cs.fates = clampInt(dom.calcFatesInput?.value, 0, 99999);
  cs.starglitter = clampInt(dom.calcStarglitterInput?.value, 0, 99999);
  cs.days = clampInt(dom.calcDaysInput?.value, 0, 365);
  cs.welkin = Boolean(dom.calcWelkinInput?.checked);
  cs.charTarget = clampInt(dom.calcCharTargetSelect?.value || 1, 1, 7);
  cs.charPity = clampInt(dom.calcCharPityInput?.value, 0, 89);
  cs.charGuaranteed = Boolean(dom.calcCharGuaranteedInput?.checked);
  const rawCr = Number(dom.calcCharCrSelect?.value ?? -1);
  cs.charCr = rawCr >= 0 ? clampInt(rawCr, 0, 3) : -1;
  cs.weaponTarget = clampInt(dom.calcWeaponTargetSelect?.value || 1, 1, 5);
  cs.weaponPity = clampInt(dom.calcWeaponPityInput?.value, 0, 79);
  cs.weaponFate = Boolean(dom.calcWeaponFateInput?.checked);
  cs.weaponPromoGuaranteed = Boolean(dom.calcWeaponPromoGuarInput?.checked);
}

/**
 * 보유 재화 및 일일 수급량을 합산해 목표 달성 확률, 등급 배지, 마일스톤, 확률 곡선을 갱신합니다.
 */
export function renderWishCalculator() {
  const cs = state.calcState;
  const primoPulls = Math.floor(cs.primogems / 160);
  const glitterPulls = Math.floor(cs.starglitter / 5);
  // 공월 축복 적용 시 일일 수급 150원석(일퀘 60 + 공월 90), 미적용 시 60원석
  const dailyRate = cs.welkin ? 150 : 60;
  const incomePrimos = cs.days * dailyRate;
  const totalPrimos = cs.primogems + incomePrimos;
  const availablePulls = Math.floor(totalPrimos / 160) + cs.fates + glitterPulls;

  const dist = computeGoalDistribution(cs);
  const prob = availablePulls >= dist.cdf.length - 1 ? 1 : dist.cdf[availablePulls];
  const probPct = (prob * 100).toFixed(1);

  if (dom.calcProbValue) dom.calcProbValue.textContent = `${probPct}%`;
  if (dom.calcProbBarFill) dom.calcProbBarFill.style.width = `${Math.min(100, Math.max(0, prob * 100)).toFixed(1)}%`;

  if (dom.calcProbBadge) {
    let label = "재화 부족";
    let tier = "tier-short";
    if (prob >= 0.9995) {
      label = "확실 (100%)";
      tier = "tier-sure";
    } else if (prob >= 0.8) {
      label = "유력 (안정권)";
      tier = "tier-high";
    } else if (prob >= 0.5) {
      label = "반반 도전";
      tier = "tier-mid";
    } else if (prob >= 0.15) {
      label = "운 시험";
      tier = "tier-low";
    }
    dom.calcProbBadge.textContent = label;
    dom.calcProbBadge.className = `calc-prob-badge ${tier}`;
  }

  if (dom.calcAvailableSummary) {
    const parts = [`보유 ${formatNumber(primoPulls + cs.fates)}뽑`];
    if (glitterPulls > 0) parts.push(`스타글리터 +${formatNumber(glitterPulls)}`);
    if (incomePrimos > 0) parts.push(`기간 수급 +${formatNumber(incomePrimos)}원석`);
    dom.calcAvailableSummary.textContent = `총 ${formatNumber(availablePulls)}회 기원 가능 (${parts.join(" · ")})`;
  }

  updateCalcMilestoneCell(dom.calcMsAvgPulls, dom.calcMsAvgDiff, dist.expectedPulls, availablePulls);
  updateCalcMilestoneCell(dom.calcMs80Pulls, dom.calcMs80Diff, dist.p80, availablePulls);
  updateCalcMilestoneCell(dom.calcMs90Pulls, dom.calcMs90Diff, dist.p90, availablePulls);
  updateCalcMilestoneCell(dom.calcMs100Pulls, dom.calcMs100Diff, dist.hardCap, availablePulls);

  buildCalcCurveSvg(dist.cdf, dist.hardCap, availablePulls);
}

/** 현재 활성 계정의 분석 기록(`state.currentAnalysis`)이 있으면 스택 자동 채우기 안내 배너를 표시합니다. */
export function syncCalcAutofillBanner() {
  if (!dom.calcAutofillNote || !dom.calcAutofillBtn) return;
  if (!state.currentAnalysis) {
    dom.calcAutofillNote.textContent = "보유 원석과 천장 스택을 입력하면 목표 달성 확률을 정확히 계산합니다.";
    dom.calcAutofillBtn.hidden = true;
    return;
  }
  const charSt = state.currentAnalysis.poolStateMap.get("301");
  const weapSt = state.currentAnalysis.poolStateMap.get("302");
  const charPity = charSt?.currentPity5 || 0;
  const weapPity = weapSt?.currentPity5 || 0;
  const charLabel = charSt?.guaranteed ? "확정" : "50/50";
  const crSuffix = charSt?.crTracked ? ` · 별빛포착 ${charSt.crCount}/3` : "";
  dom.calcAutofillNote.textContent = `현재 기록 스택 · 캐릭터 ${charPity}/90 (${charLabel}${crSuffix}) · 무기 ${weapPity}/80`;
  dom.calcAutofillBtn.hidden = false;
}

/** 현재 계정의 캐릭터/무기 천장, 반천장 확정 여부, 별빛 포착 스택을 계산기에 자동 입력합니다. */
export function autofillCalcFromActiveAccount() {
  if (!state.currentAnalysis) return;
  const charSt = state.currentAnalysis.poolStateMap.get("301");
  const weapSt = state.currentAnalysis.poolStateMap.get("302");
  state.calcState.charPity = clampInt(charSt?.currentPity5 || 0, 0, 89);
  state.calcState.charGuaranteed = Boolean(charSt?.guaranteed);
  state.calcState.charCr = charSt?.crTracked ? clampInt(charSt.crCount, 0, 3) : -1;
  state.calcState.weaponPity = clampInt(weapSt?.currentPity5 || 0, 0, 79);
  saveCalcState();
  syncCalcInputsFromState();
  renderWishCalculator();
}

/** 기원 확률 계산기 모달을 열고 상태를 복원·렌더링합니다. */
export function openCalcDialog({ updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.calcDialog);
  loadCalcState();
  syncCalcInputsFromState();
  syncCalcAutofillBanner();
  renderWishCalculator();
  if (dom.calcDialog && !dom.calcDialog.open) {
    dom.calcDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#calc") {
    history.replaceState(null, "", "#calc");
  }
}

/** 기원 확률 계산기 모달을 닫고 URL 해시를 `#wishes`로 복귀합니다. */
export function closeCalcDialog() {
  if (dom.calcDialog && dom.calcDialog.open) {
    dom.calcDialog.close();
  }
  if (window.location.hash === "#calc") {
    history.replaceState(null, "", "#wishes");
  }
}

/** 계산기 모달 열기/닫기, 모드 전환, 기간 프리셋, 입력 변경 이벤트를 바인딩합니다. */
export function bindCalcEvents() {
  [dom.openCalcBtn, dom.emptyCalcBtn].forEach((btn) => {
    btn?.addEventListener("click", () => openCalcDialog());
  });
  dom.calcDialogClose?.addEventListener("click", closeCalcDialog);
  dom.calcDialog?.addEventListener("click", (event) => {
    if (event.target === dom.calcDialog) closeCalcDialog();
  });
  dom.calcDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeCalcDialog();
  });
  dom.calcAutofillBtn?.addEventListener("click", autofillCalcFromActiveAccount);
  document.querySelectorAll(".calc-mode-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.calcState.mode = pill.dataset.calcMode || "char";
      saveCalcState();
      syncCalcInputsFromState();
      renderWishCalculator();
    });
  });
  document.querySelectorAll(".calc-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.calcState.days = clampInt(btn.dataset.days, 0, 365);
      saveCalcState();
      syncCalcInputsFromState();
      renderWishCalculator();
    });
  });
  [
    dom.calcPrimogemsInput,
    dom.calcFatesInput,
    dom.calcStarglitterInput,
    dom.calcDaysInput,
    dom.calcWelkinInput,
    dom.calcCharTargetSelect,
    dom.calcCharPityInput,
    dom.calcCharGuaranteedInput,
    dom.calcCharCrSelect,
    dom.calcWeaponTargetSelect,
    dom.calcWeaponPityInput,
    dom.calcWeaponFateInput,
    dom.calcWeaponPromoGuarInput
  ].forEach((el) => {
    if (!el) return;
    const evName = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evName, () => {
      readCalcStateFromInputs();
      saveCalcState();
      renderWishCalculator();
    });
  });
}
