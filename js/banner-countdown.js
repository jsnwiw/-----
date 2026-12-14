/**
 * 픽업 배너 카운트다운 모듈
 * - 원신 6.0 기준 42일 주기(전/후반기 각 21일, 서버별 시차 및 점검 5시간 반영)로 현재 버전·페이즈 일정을 계산하고 실시간 타이머를 렌더링합니다.
 */
import { resolveDynamicBannerArt } from "./characters.js";
import { dom } from "./dom.js";
import { state } from "./state.js";

// 버전 일정 계산 기준 상수 (v6.0 시작 UTC 시각, 42일 주기, 21일 반기, 점검 5시간)
const V6_ANCHOR_MS = Date.parse("2025-09-10T03:00:00Z");
const CYCLE_MS = 42 * 86400 * 1000;
const HALF_MS = 21 * 86400 * 1000;
const PHASE1_ASIA_OFFSET_FROM_HALF_MS = 17 * 3600 * 1000;
const BANNER_SERVER_KEY = "teyvat-station-banner-server-v1";

// 서버별 전반기 종료/후반기 시작 시간 보정치 (Asia 기준 0시간, EU +7시간, NA +13시간)
const SERVER_OFFSETS = {
  asia: 0,
  eu: 7 * 3600 * 1000,
  na: 13 * 3600 * 1000
};

let countdownTimerId = 0;
let listenersBound = false;

/**
 * 현재 시각과 선택된 서버를 기준으로 버전 라벨, 픽업 페이즈(1/2), 남은 시간 및 진행률을 계산합니다.
 */
export function computeBannerSchedule(nowMs = Date.now(), serverKey = state.bannerCountdownServer || "asia") {
  const offsetMs = SERVER_OFFSETS[serverKey] ?? 0;
  const elapsedSinceV6 = Math.max(0, nowMs - V6_ANCHOR_MS);
  const versionIndex = Math.floor(elapsedSinceV6 / CYCLE_MS);

  const cycleStart = V6_ANCHOR_MS + versionIndex * CYCLE_MS;
  const nextCycleStart = cycleStart + CYCLE_MS;
  // 전반기 종료: Asia 화요일 18:00(UTC+8, 10:00Z = HALF_MS - 17시간) 기준 서버 시차 반영
  const phase1End = cycleStart + HALF_MS - PHASE1_ASIA_OFFSET_FROM_HALF_MS + offsetMs;

  const isPhase1 = nowMs < phase1End;
  const phase = isPhase1 ? 1 : 2;
  const phaseStart = isPhase1 ? cycleStart : phase1End;
  const phaseEnd = isPhase1 ? phase1End : nextCycleStart;

  // 9개 마이너 버전(vX.0 ~ vX.8) 단위로 메이저 버전 번호 증가
  const major = 6 + Math.floor(versionIndex / 9);
  const minor = versionIndex % 9;
  const versionLabel = `v${major}.${minor}`;

  const nextMajor = 6 + Math.floor((versionIndex + 1) / 9);
  const nextMinor = (versionIndex + 1) % 9;
  const nextVersionLabel = `v${nextMajor}.${nextMinor}`;

  const phaseRemainingMs = Math.max(0, phaseEnd - nowMs);
  const nextVersionRemainingMs = Math.max(0, nextCycleStart - nowMs);
  const progressPct = Math.min(100, Math.max(0, ((nowMs - phaseStart) / Math.max(1, phaseEnd - phaseStart)) * 100));

  return {
    versionLabel,
    nextVersionLabel,
    phase,
    phaseRemainingMs,
    nextVersionRemainingMs,
    progressPct
  };
}

/**
 * 밀리초 단위의 남은 시간을 "D-일 HH:MM:SS" 형식 문자열로 포매팅합니다.
 */
function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `D-${days}일 ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

/**
 * 계산된 배너 일정과 현재 픽업 캐릭터 이름을 DOM 위젯에 반영합니다.
 */
export function renderBannerCountdown() {
  if (!dom.countdownBannerTimer) return;
  const sched = computeBannerSchedule(Date.now(), state.bannerCountdownServer || "asia");
  const featured = resolveDynamicBannerArt("301")?.featuredName || "";
  const nextDays = Math.max(0, Math.ceil(sched.nextVersionRemainingMs / 86400000));

  if (dom.countdownVersionBadge) dom.countdownVersionBadge.textContent = sched.versionLabel;
  if (dom.countdownPhaseLabel) dom.countdownPhaseLabel.textContent = sched.phase === 1 ? "전반기 픽업" : "후반기 픽업";
  dom.countdownBannerTimer.textContent = formatCountdown(sched.phaseRemainingMs);
  if (dom.countdownBannerSub) {
    dom.countdownBannerSub.textContent = featured
      ? `현재 픽업 · ${featured} · 다음 버전까지 약 ${nextDays}일`
      : `다음 버전 업데이트(${sched.nextVersionLabel})까지 약 ${nextDays}일`;
  }
  if (dom.countdownBannerBar) dom.countdownBannerBar.style.width = `${sched.progressPct.toFixed(1)}%`;
  if (dom.countdownNextVer) dom.countdownNextVer.textContent = `${sched.nextVersionLabel} 업데이트 D-${nextDays}`;
}

// 탭이 보이는 동안 1초 간격으로 카운트다운을 갱신하는 타이머 시작/중지 헬퍼
function startTicking() {
  if (countdownTimerId || document.hidden) return;
  countdownTimerId = setInterval(renderBannerCountdown, 1000);
}

function stopTicking() {
  if (countdownTimerId) {
    clearInterval(countdownTimerId);
    countdownTimerId = 0;
  }
}

/**
 * 카운트다운 표시를 초기화하고 페이지 가시성(visibilitychange)에 따라 타이머를 자동 제어합니다.
 */
export function startBannerCountdown() {
  renderBannerCountdown();
  if (!listenersBound) {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopTicking();
      } else {
        renderBannerCountdown();
        startTicking();
      }
    });
    listenersBound = true;
  }
  startTicking();
}

/**
 * 서버 선택 셀렉트 박스 변경 이벤트를 연결합니다.
 */
export function bindBannerCountdownEvents() {
  try {
    const saved = localStorage.getItem(BANNER_SERVER_KEY);
    if (saved && Object.prototype.hasOwnProperty.call(SERVER_OFFSETS, saved)) {
      state.bannerCountdownServer = saved;
      if (dom.countdownServerSelect) dom.countdownServerSelect.value = saved;
    }
  } catch {
    // Ignore storage read failure
  }
  dom.countdownServerSelect?.addEventListener("change", () => {
    state.bannerCountdownServer = dom.countdownServerSelect.value || "asia";
    try {
      localStorage.setItem(BANNER_SERVER_KEY, state.bannerCountdownServer);
    } catch {
      // Ignore storage write failure
    }
    renderBannerCountdown();
  });
}
