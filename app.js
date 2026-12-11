/**
 * @fileoverview 티바트 스테이션 메인 진입점.
 * 뷰 전환, 해시 라우팅, 모듈 간 훅(hooks) 연결, 이벤트 리스너 바인딩 및 초기 부트스트랩을 담당합니다.
 */

import {
  bindAccountRosterEvents,
  mergeOwnedCharacter,
  renderOwnedRoster,
  syncOwnedFromWishes
} from "./js/account-roster.js";
import {
  bindBannerCountdownEvents,
  renderBannerCountdown,
  startBannerCountdown
} from "./js/banner-countdown.js";
import { renderBirthdayWidget } from "./js/birthday-widget.js";
import {
  bindBuildCardEvents,
  openBuildCardDialog,
  refreshBuildCardCatalog,
  renderBuildCardCanvas
} from "./js/build-card.js";
import { bindCharacterEvents, loadCharacters, renderCharacters } from "./js/characters.js";
import { initCustomSelects } from "./js/custom-select.js";
import {
  applyCloudBackupPayload,
  bindCloudFirebaseEvents,
  ensureFirebaseSdkAuth,
  ensureFreshFirebaseIdToken,
  getActiveFirebaseConfig,
  isSiteWideFirebaseEnabled,
  loadSiteFirebaseConfig,
  openAuthDialog,
  openCloudDialog,
  saveIntegratedBackupFile,
  scheduleAutoCloudSync,
  updateAuthUiState
} from "./js/cloud-firebase.js";
import { dom } from "./js/dom.js";
import { bindLuckCompareEvents, renderLuckComparison } from "./js/luck-compare.js";
import { bindRedeemEvents, openRedeemDialog } from "./js/redeem.js";
import { bindRerunTrackerEvents, renderRerunTracker, switchCharactersSubView } from "./js/rerun-tracker.js";
import {
  bindSettingsMobileEvents,
  initPwaSupport,
  openMobileDialog,
  openSettingsDialog,
  syncSettingsUiFromState
} from "./js/settings-pwa.js";
import { bindShareCardEvents, openShareCardDialog, renderWishShareCardCanvas } from "./js/share-card.js";
import { hooks, loadFirebaseState, state } from "./js/state.js";
import { bindThemeEvents, initThemeSupport } from "./js/theme.js";
import { bindCalcEvents, openCalcDialog, syncCalcAutofillBanner } from "./js/wish-calc.js";
import {
  bindWishDashboardEvents,
  clearActiveWishHistory,
  renderActiveAccountWishes,
  renderBannerCards,
  renderPulledShowcase,
  renderWishHistoryTable,
  renderWishTimeline,
  saveAndDisplayWishGroups
} from "./js/wish-dashboard.js";
import {
  bindWishImportEvents,
  checkLocalServerSupport,
  closeImportDialog,
  openImportDialog,
  refreshWishPowerShellCommands
} from "./js/wish-import.js";

/**
 * 지정한 모달(`except`)을 제외한 열려 있는 모든 `<dialog>` 모달을 닫습니다.
 * @param {HTMLDialogElement|null} [except=null]
 */
function closeAllModalsExcept(except = null) {
  [
    dom.importDialog,
    dom.cloudDialog,
    dom.mobileDialog,
    dom.authDialog,
    dom.settingsDialog,
    dom.calcDialog,
    dom.shareCardDialog,
    dom.buildCardDialog,
    dom.redeemDialog,
    dom.dialog
  ].forEach((dlg) => {
    if (dlg && dlg !== except && dlg.open) dlg.close();
  });
}

/**
 * 메인 뷰(`wishes` | `characters` | `account`)를 전환하고 탭 ARIA 상태와 URL 해시를 갱신합니다.
 * @param {string} view
 * @param {{ updateHash?: boolean }} [options]
 */
function switchView(view, { updateHash = true } = {}) {
  const showWishes = view === "wishes";
  const showCharacters = view === "characters";
  const showAccount = view === "account";

  document.querySelector("#wishes-view").hidden = !showWishes;
  document.querySelector("#characters-view").hidden = !showCharacters;
  document.querySelector("#account-view").hidden = !showAccount;

  document.querySelector("#wishes-tab").setAttribute("aria-selected", String(showWishes));
  document.querySelector("#characters-tab").setAttribute("aria-selected", String(showCharacters));
  document.querySelector("#account-tab").setAttribute("aria-selected", String(showAccount));

  if (updateHash && window.location.hash !== `#${view}`) {
    history.replaceState(null, "", `#${view}`);
  }
}

/**
 * 현재 `window.location.hash` 값에 따라 해당 모달을 열거나 메인 뷰로 라우팅합니다.
 */
function handleHashRoute() {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if (hash === "import") {
    openImportDialog({ updateHash: false });
  } else if (hash === "cloud") {
    openCloudDialog({ updateHash: false });
  } else if (hash === "login" || hash === "auth") {
    openAuthDialog({ updateHash: false });
  } else if (hash === "mobile") {
    openMobileDialog({ updateHash: false });
  } else if (hash === "settings") {
    openSettingsDialog({ updateHash: false });
  } else if (hash === "calc") {
    openCalcDialog({ updateHash: false });
  } else if (hash === "share-card") {
    openShareCardDialog({ updateHash: false });
  } else if (hash === "build-card") {
    openBuildCardDialog({ updateHash: false });
  } else if (hash === "redeem") {
    openRedeemDialog({ updateHash: false });
  } else if (hash === "reruns") {
    closeAllModalsExcept();
    switchView("characters", { updateHash: false });
    switchCharactersSubView("reruns");
  } else if (hash === "characters") {
    closeAllModalsExcept();
    switchView("characters", { updateHash: false });
  } else if (hash === "account") {
    closeAllModalsExcept();
    switchView("account", { updateHash: false });
  } else {
    closeAllModalsExcept();
    switchView("wishes", { updateHash: false });
  }
}

// 순환 의존성 없이 하위 모듈들이 서로의 렌더/모달/동기화 함수를 호출할 수 있도록 훅 등록
Object.assign(hooks, {
  scheduleAutoCloudSync,
  closeAllModalsExcept,
  switchView,
  renderCharacters,
  renderOwnedRoster,
  syncOwnedFromWishes,
  mergeOwnedCharacter,
  renderBannerCards,
  renderPulledShowcase,
  renderWishTimeline,
  renderWishHistoryTable,
  renderActiveAccountWishes,
  saveAndDisplayWishGroups,
  clearActiveWishHistory,
  openImportDialog,
  closeImportDialog,
  refreshWishPowerShellCommands,
  openCloudDialog,
  openAuthDialog,
  ensureFreshFirebaseIdToken,
  updateAuthUiState,
  getActiveFirebaseConfig,
  isSiteWideFirebaseEnabled,
  saveIntegratedBackupFile,
  applyCloudBackupPayload,
  syncSettingsUiFromState,
  syncCalcAutofillBanner,
  renderWishShareCardCanvas,
  renderBannerCountdown,
  renderBirthdayWidget,
  renderLuckComparison,
  renderRerunTracker,
  renderBuildCardCanvas,
  openBuildCardDialog,
  openCalcDialog,
  refreshBuildCardCatalog
});

// 상단 메인 뷰 탭 클릭 시 뷰 전환
document.querySelectorAll(".view-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchView(tab.dataset.view));
});

// 상단 로고/홈 버튼 클릭 시 열린 모달을 닫고 기원 대시보드 기본 상태로 복귀
dom.topbarResetBtn?.addEventListener("click", () => {
  if (dom.importDialog?.open) {
    closeImportDialog();
    return;
  }
  const openModal = [
    dom.cloudDialog,
    dom.mobileDialog,
    dom.authDialog,
    dom.settingsDialog,
    dom.calcDialog,
    dom.shareCardDialog,
    dom.redeemDialog,
    dom.dialog
  ].find((dlg) => dlg?.open);

  if (openModal) {
    openModal.close();
    if (window.location.hash && window.location.hash !== "#wishes" && window.location.hash !== "#characters" && window.location.hash !== "#account") {
      history.replaceState(null, "", "#wishes");
    }
    return;
  }

  dom.wishPoolFilter.value = "";
  switchView("wishes");
  renderBannerCards();
  renderPulledShowcase();
  renderWishTimeline();
  renderWishHistoryTable();
});

// 브라우저 해시 변경 감지 및 각 기능 모듈별 DOM 이벤트 바인딩
window.addEventListener("hashchange", handleHashRoute);

bindThemeEvents();
bindBannerCountdownEvents();
bindLuckCompareEvents();
bindRedeemEvents();
bindCalcEvents();
bindShareCardEvents();
bindBuildCardEvents();
bindCharacterEvents();
bindRerunTrackerEvents();
bindAccountRosterEvents();
bindWishDashboardEvents();
bindWishImportEvents();
bindCloudFirebaseEvents();
bindSettingsMobileEvents();

/* ---------------- Init ---------------- */

// Firebase 세션 및 테마/인증 상태 복원
state.firebaseState = loadFirebaseState();
initThemeSupport();
updateAuthUiState();
ensureFirebaseSdkAuth();
loadSiteFirebaseConfig();
// 저장된 설치 경로·병합 옵션·최근 조회 UID를 입력 UI에 미리 채움
if (dom.wishInstallPath && state.cloudSettings.installPath) dom.wishInstallPath.value = state.cloudSettings.installPath;
if (dom.wishMergeToggle) dom.wishMergeToggle.checked = state.cloudSettings.mergeWishes !== false;
const prefillUid = state.cloudSettings.lastEnkaUid ||
  (/^\d{6,10}$/.test(state.wishStore.activeUid || "") ? state.wishStore.activeUid : "");
if (prefillUid) {
  if (dom.accountUid && !dom.accountUid.value) dom.accountUid.value = prefillUid;
  if (dom.buildCardUidInput && !dom.buildCardUidInput.value) dom.buildCardUidInput.value = prefillUid;
}
// PWA·커스텀 셀렉트·PowerShell 명령·로컬 서버 지원 여부 및 초기 화면 데이터 렌더링
initPwaSupport();
initCustomSelects();
refreshWishPowerShellCommands();
checkLocalServerSupport();
startBannerCountdown();
renderBirthdayWidget();
renderActiveAccountWishes();
handleHashRoute();
renderCharacters();
loadCharacters();
