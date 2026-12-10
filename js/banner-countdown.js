import { resolveDynamicBannerArt } from "./characters.js";
import { dom } from "./dom.js";
import { state } from "./state.js";

const V6_ANCHOR_MS = Date.parse("2025-09-10T03:00:00Z");
const CYCLE_MS = 42 * 86400 * 1000;
const HALF_MS = 21 * 86400 * 1000;
const MAINT_GAP_MS = 5 * 3600 * 1000;

const SERVER_OFFSETS = {
  asia: 0,
  eu: 7 * 3600 * 1000,
  na: 13 * 3600 * 1000
};

let countdownTimerId = 0;
let listenersBound = false;

export function computeBannerSchedule(nowMs = Date.now(), serverKey = state.bannerCountdownServer || "asia") {
  const offsetMs = SERVER_OFFSETS[serverKey] ?? 0;
  const elapsedSinceV6 = Math.max(0, nowMs - V6_ANCHOR_MS);
  const versionIndex = Math.floor(elapsedSinceV6 / CYCLE_MS);

  const cycleStart = V6_ANCHOR_MS + versionIndex * CYCLE_MS;
  const nextCycleStart = cycleStart + CYCLE_MS;
  const phase1End = cycleStart + HALF_MS - MAINT_GAP_MS + offsetMs;

  const isPhase1 = nowMs < phase1End;
  const phase = isPhase1 ? 1 : 2;
  const phaseStart = isPhase1 ? cycleStart : phase1End;
  const phaseEnd = isPhase1 ? phase1End : nextCycleStart;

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

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `D-${days}일 ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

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

export function bindBannerCountdownEvents() {
  dom.countdownServerSelect?.addEventListener("change", () => {
    state.bannerCountdownServer = dom.countdownServerSelect.value || "asia";
    renderBannerCountdown();
  });
}
