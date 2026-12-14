/**
 * 통합 설정 모달, 모바일 연결/PWA 설치 및 서비스 워커 관리 모듈
 * - 일반/계정·동기화/데이터 관리/정보 탭 전환, 런타임 환경 감지, 로컬 백업·초기화, PWA 설치 프롬프트 및 SW 업데이트를 처리합니다.
 */
import {
  BANNER_ART_CACHE_KEY,
  CALC_STORAGE_KEY,
  CLOUD_STORAGE_KEY,
  DAYPHASE_STORAGE_KEY,
  FAVORITES_KEY,
  FIREBASE_STORAGE_KEY,
  NATION_STORAGE_KEY,
  OWNED_STORAGE_KEY,
  REDEEM_STORAGE_KEY,
  THEME_STORAGE_KEY,
  WISHES_STORAGE_KEY
} from "./constants.js";
/**
 * 통합 설정 모달, 모바일 연결/PWA 설치 및 서비스 워커 관리 모듈
 * - 일반/계정·동기화/데이터 관리/정보 탭 전환, 런타임 환경 감지, 로컬 백업·초기화, PWA 설치 프롬프트 및 SW 업데이트를 처리합니다.
 */
import { dom, setCloudFeedback, setWishFeedback } from "./dom.js";
/**
 * 통합 설정 모달, 모바일 연결/PWA 설치 및 서비스 워커 관리 모듈
 * - 일반/계정·동기화/데이터 관리/정보 탭 전환, 런타임 환경 감지, 로컬 백업·초기화, PWA 설치 프롬프트 및 SW 업데이트를 처리합니다.
 */
import {
  activeOwnedAccountKey,
  getOwnedRosterMap,
  hooks,
  loadCloudSettings,
  loadFirebaseState,
  saveCloudSettings,
  saveFirebaseState,
  saveOwnedStore,
  state
} from "./state.js";
/**
 * 통합 설정 모달, 모바일 연결/PWA 설치 및 서비스 워커 관리 모듈
 * - 일반/계정·동기화/데이터 관리/정보 탭 전환, 런타임 환경 감지, 로컬 백업·초기화, PWA 설치 프롬프트 및 SW 업데이트를 처리합니다.
 */
import {
  copyTextFromTextarea,
  formatNumber,
  isIosSafariBrowser,
  isStandaloneApp,
  isTouchMobileDevice
} from "./utils.js";

/**
 * 설정 모달 내 탭 버튼과 패널의 선택/표시 상태를 전환합니다.
 */
export function switchSettingsTab(tabName) {
  document.querySelectorAll(".settings-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.settingsTab === tabName));
  });
  document.querySelectorAll(".settings-panel").forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== tabName;
  });
}

/**
 * 현재 앱이 실행 중인 환경(.exe, 로컬 PowerShell 서버, PWA, file://, 모바일/PC 웹) 레이블을 반환합니다.
 */
export function getRuntimeEnvironmentLabel() {
  if (state.detectedServerMode === "desktop-app") return "Windows 데스크톱 앱 (.exe)";
  if (state.detectedServerMode === "local-ps") return "로컬 PowerShell 서버";
  if (isStandaloneApp()) return "설치된 웹 앱 (PWA)";
  if (window.location.protocol === "file:") return "로컬 파일 (file://)";
  if (isTouchMobileDevice()) return "모바일 웹 브라우저";
  return "웹 브라우저";
}

/**
 * 전역 상태(`state`)의 클라우드·Firebase·데이터 용량 정보를 설정 모달 UI 요소에 동기화합니다.
 */
export function syncSettingsUiFromState() {
  if (dom.settingsInstallPath) dom.settingsInstallPath.value = state.cloudSettings.installPath || "";
  if (dom.settingsProxyUrl) dom.settingsProxyUrl.value = state.cloudSettings.wishProxyUrl || "";
  if (dom.settingsMergeWishes) dom.settingsMergeWishes.checked = state.cloudSettings.mergeWishes !== false;
  if (dom.settingsAutoSyncOwned) dom.settingsAutoSyncOwned.checked = state.cloudSettings.autoSyncOwned !== false;
  if (dom.settingsFbAutoSync) dom.settingsFbAutoSync.checked = Boolean(state.firebaseState?.autoSync);
  if (dom.settingsGhAutoSync) dom.settingsGhAutoSync.checked = Boolean(state.cloudSettings.ghAutoSync);

  if (dom.settingsFirebaseStatus) {
    const cfg = hooks.getActiveFirebaseConfig?.();
    const siteWide = hooks.isSiteWideFirebaseEnabled?.();
    const email = state.firebaseState?.session?.email;
    dom.settingsFirebaseStatus.textContent = email
      ? `${email} 로그인됨 (프로젝트: ${cfg?.projectId || "설정됨"})`
      : siteWide
        ? "사이트 기본 Firebase 연결됨 · 로그인하여 PC·휴대폰 동기화"
        : cfg
          ? `프로젝트 연결됨 (${cfg.projectId}) · 로그아웃 상태`
          : "미설정 · 로그인 창에서 Firebase 설정 가능";
  }
  if (dom.settingsGithubStatus) {
    dom.settingsGithubStatus.textContent = state.cloudSettings.ghToken
      ? (state.cloudSettings.ghGistId ? `토큰 연결됨 · Gist ${state.cloudSettings.ghGistId.slice(0, 8)}...` : "토큰 연결됨")
      : "미연결 · GitHub 토큰 입력 필요";
  }
  if (dom.settingsMobileStatus) {
    dom.settingsMobileStatus.textContent = isStandaloneApp()
      ? "현재 독립 앱(PWA) 모드로 실행 중입니다."
      : "휴대폰 접속 주소 복사 및 홈 화면 앱 설치 안내";
  }

  if (dom.settingsDataSummary) {
    const wishCount = Object.values(state.wishStore.accounts || {}).reduce((sum, a) => sum + (a?.items?.length || 0), 0);
    const ownedCount = Object.keys(getOwnedRosterMap()).length;
    let totalBytes = 0;
    [WISHES_STORAGE_KEY, OWNED_STORAGE_KEY, CLOUD_STORAGE_KEY, FIREBASE_STORAGE_KEY, FAVORITES_KEY].forEach((k) => {
      totalBytes += (localStorage.getItem(k) || "").length * 2;
    });
    const kb = (totalBytes / 1024).toFixed(1);
    dom.settingsDataSummary.textContent = `기원 ${formatNumber(wishCount)}개 · 보유 캐릭터 ${ownedCount}명 · 내 명단 ${state.favorites.size}명 · 사용 용량 약 ${kb} KB`;
  }
  if (dom.settingsEnvLabel) dom.settingsEnvLabel.textContent = getRuntimeEnvironmentLabel();
  if (dom.settingsCatalogLabel) dom.settingsCatalogLabel.textContent = `${formatNumber(state.characters.length)}명`;
}

/**
 * 설정 모달을 열고 UI 상태를 동기화한 뒤 필요 시 지정된 탭과 URL 해시(`#settings`)를 적용합니다.
 */
export function openSettingsDialog({ updateHash = true, tab = "" } = {}) {
  hooks.closeAllModalsExcept?.(dom.settingsDialog);
  syncSettingsUiFromState();
  if (tab) switchSettingsTab(tab);
  if (dom.settingsGeneralFeedback) dom.settingsGeneralFeedback.textContent = "";
  if (dom.settingsAccountFeedback) dom.settingsAccountFeedback.textContent = "";
  if (dom.settingsDataFeedback) dom.settingsDataFeedback.textContent = "";
  if (dom.settingsDialog && !dom.settingsDialog.open) {
    dom.settingsDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#settings") {
    history.replaceState(null, "", "#settings");
  }
}

/**
 * 설정 모달을 닫고 해시가 `#settings`인 경우 기본 해시(`#wishes`)로 복원합니다.
 */
export function closeSettingsDialog() {
  if (dom.settingsDialog && dom.settingsDialog.open) {
    dom.settingsDialog.close();
  }
  if (window.location.hash === "#settings") {
    history.replaceState(null, "", "#wishes");
  }
}

/**
 * 모바일 접속 주소 및 홈 화면 설치 안내 모달을 엽니다.
 */
export function openMobileDialog({ updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.mobileDialog);
  if (dom.mobileAppUrlInput) {
    dom.mobileAppUrlInput.value = window.location.protocol === "https:"
      ? `${window.location.origin}${window.location.pathname}`
      : "https://jsnwiw.github.io/genshin_tracker/";
  }
  if (dom.mobileCopyFeedback) {
    dom.mobileCopyFeedback.textContent = "";
    dom.mobileCopyFeedback.className = "wish-feedback compact-feedback";
  }
  if (dom.mobileInstallBtn) {
    dom.mobileInstallBtn.hidden = isStandaloneApp() || (!state.deferredInstallPrompt && !isIosSafariBrowser());
  }
  if (dom.mobileDialog && !dom.mobileDialog.open) {
    dom.mobileDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#mobile") {
    history.replaceState(null, "", "#mobile");
  }
}

/**
 * 모바일 안내 모달을 닫고 해시를 `#wishes`로 복원합니다.
 */
export function closeMobileDialog() {
  if (dom.mobileDialog && dom.mobileDialog.open) {
    dom.mobileDialog.close();
  }
  if (window.location.hash === "#mobile") {
    history.replaceState(null, "", "#wishes");
  }
}

/**
 * Service Worker 등록·새 버전 자동 새로고침 및 PWA `beforeinstallprompt` / `appinstalled` 설치 흐름을 초기화합니다.
 */
export function initPwaSupport() {
  if ("serviceWorker" in navigator &&
      (window.location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(window.location.hostname))) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !swReloaded && !state.activeImportAbortController) {
        swReloaded = true;
        window.location.reload();
      }
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
        .then((reg) => reg.update().catch(() => {}))
        .catch((err) => {
          console.warn("Service Worker 등록 생략:", err);
        });
    });
  }

  if (!dom.installAppBtn || isStandaloneApp()) return;

  if (isIosSafariBrowser()) {
    dom.installAppBtn.hidden = false;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    dom.installAppBtn.hidden = false;
    if (dom.mobileInstallBtn) dom.mobileInstallBtn.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null;
    dom.installAppBtn.hidden = true;
    if (dom.mobileInstallBtn) dom.mobileInstallBtn.hidden = true;
    setWishFeedback("앱이 기기에 설치되었습니다!", "success");
  });

  dom.installAppBtn.addEventListener("click", async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        dom.installAppBtn.hidden = true;
      }
      state.deferredInstallPrompt = null;
      return;
    }
    if (isIosSafariBrowser()) {
      setWishFeedback("Safari 하단 공유 버튼(□↑)을 누른 뒤 '홈 화면에 추가'를 선택하면 앱으로 설치됩니다.", "success");
    } else {
      setWishFeedback("브라우저 주소창 우측의 '앱 설치(⊕)' 아이콘을 눌러 설치할 수 있습니다.", "");
    }
  });
}

/**
 * 모바일 모달, 설정 모달(경로/프록시/Worker 코드 복사/동기화 토글/백업 복원/캐시 초기화/전체 초기화) 이벤트를 바인딩합니다.
 */
export function bindSettingsMobileEvents() {
  dom.openMobileBtn?.addEventListener("click", () => openMobileDialog());
  dom.mobileDialogClose?.addEventListener("click", closeMobileDialog);
  dom.mobileDialog?.addEventListener("click", (event) => {
    if (event.target === dom.mobileDialog) closeMobileDialog();
  });
  dom.mobileDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeMobileDialog();
  });
  dom.copyMobileUrlBtn?.addEventListener("click", () => {
    copyTextFromTextarea(
      dom.mobileAppUrlInput,
      dom.copyMobileUrlBtn,
      dom.mobileCopyFeedback,
      "모바일 접속 주소를 복사했습니다! 카카오톡 나에게 보내기 등으로 휴대폰에서 열어 주세요."
    );
  });
  dom.shareMobileUrlBtn?.addEventListener("click", async () => {
    const shareUrl = dom.mobileAppUrlInput?.value || "https://jsnwiw.github.io/genshin_tracker/";
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "티바트 스테이션 — 원신 기원 트래커",
          text: "휴대폰에서 설치하고 기원 기록을 확인해 보세요.",
          url: shareUrl
        });
        if (dom.mobileCopyFeedback) {
          dom.mobileCopyFeedback.textContent = "모바일 링크를 공유했습니다.";
          dom.mobileCopyFeedback.className = "wish-feedback compact-feedback success";
        }
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }
    copyTextFromTextarea(
      dom.mobileAppUrlInput,
      dom.copyMobileUrlBtn,
      dom.mobileCopyFeedback,
      "주소를 복사했습니다! 휴대폰 메신저에 붙여넣어 여세요."
    );
  });
  dom.mobileInstallBtn?.addEventListener("click", () => {
    dom.installAppBtn?.click();
  });

  dom.openSettingsBtn?.addEventListener("click", () => openSettingsDialog());
  dom.settingsDialogClose?.addEventListener("click", closeSettingsDialog);
  dom.settingsDialog?.addEventListener("click", (event) => {
    if (event.target === dom.settingsDialog) closeSettingsDialog();
  });
  dom.settingsDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeSettingsDialog();
  });
  document.querySelectorAll(".settings-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchSettingsTab(tab.dataset.settingsTab));
  });
  dom.settingsInstallPath?.addEventListener("input", () => {
    state.cloudSettings.installPath = dom.settingsInstallPath.value.trim();
    if (dom.wishInstallPath) dom.wishInstallPath.value = state.cloudSettings.installPath;
    saveCloudSettings();
    hooks.refreshWishPowerShellCommands?.();
  });
  dom.settingsProxyUrl?.addEventListener("input", () => {
    state.cloudSettings.wishProxyUrl = dom.settingsProxyUrl.value.trim();
    if (dom.wishProxyUrlInput) dom.wishProxyUrlInput.value = state.cloudSettings.wishProxyUrl;
    saveCloudSettings();
  });
  // Cloudflare Worker CORS 프록시 템플릿 코드 복사 (Enka.Network / HoYoverse API 전용)
  document.getElementById("copy-enka-worker-btn")?.addEventListener("click", async () => {
    const workerCode = [
      'export default {',
      '  async fetch(request) {',
      '    if (request.method === "OPTIONS") {',
      '      return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });',
      '    }',
      '    const u = new URL(request.url).searchParams.get("url") || "";',
      '    let target;',
      '    try { target = new URL(u); } catch { return new Response("Bad Request", { status: 400 }); }',
      '    const okHosts = ["enka.network", "public-operation-hk4e-sg.hoyoverse.com", "public-operation-hk4e.mihoyo.com", "hk4e-api-os.hoyoverse.com", "hk4e-api.mihoyo.com"];',
      '    if (target.protocol !== "https:" || !okHosts.includes(target.hostname.toLowerCase())) {',
      '      return new Response("Forbidden", { status: 403 });',
      '    }',
      '    const resp = await fetch(target.href, { headers: { "User-Agent": "TeyvatStation/2.0", "Accept": "application/json" } });',
      '    const headers = new Headers(resp.headers);',
      '    headers.set("Access-Control-Allow-Origin", "*");',
      '    return new Response(resp.body, { status: resp.status, headers });',
      '  }',
      '};'
    ].join("\n");
    try {
      await navigator.clipboard.writeText(workerCode);
      if (dom.settingsGeneralFeedback) {
        dom.settingsGeneralFeedback.textContent = "Cloudflare Worker 코드를 복사했습니다! 무료 Worker에 붙여넣고 발급된 주소를 위 칸에 입력해 주세요.";
        dom.settingsGeneralFeedback.className = "wish-feedback compact-feedback success";
      }
    } catch {
      if (dom.settingsGeneralFeedback) {
        dom.settingsGeneralFeedback.textContent = "클립보드 복사를 사용할 수 없습니다. 브라우저 권한을 허용해 주세요.";
        dom.settingsGeneralFeedback.className = "wish-feedback compact-feedback error";
      }
    }
  });
  dom.settingsMergeWishes?.addEventListener("change", () => {
    state.cloudSettings.mergeWishes = dom.settingsMergeWishes.checked;
    if (dom.wishMergeToggle) dom.wishMergeToggle.checked = state.cloudSettings.mergeWishes;
    saveCloudSettings();
    setCloudFeedback(dom.settingsGeneralFeedback, "가져오기 기본 병합 설정을 저장했습니다.", "success");
  });
  dom.settingsAutoSyncOwned?.addEventListener("change", () => {
    state.cloudSettings.autoSyncOwned = dom.settingsAutoSyncOwned.checked;
    saveCloudSettings();
    setCloudFeedback(dom.settingsGeneralFeedback, "보유 캐릭터 자동 반영 설정을 저장했습니다.", "success");
  });
  dom.settingsGotoAuthBtn?.addEventListener("click", () => hooks.openAuthDialog?.());
  dom.settingsGotoCloudBtn?.addEventListener("click", () => hooks.openCloudDialog?.());
  dom.settingsGotoMobileBtn?.addEventListener("click", () => openMobileDialog());
  dom.settingsFbAutoSync?.addEventListener("change", () => {
    if (!state.firebaseState) state.firebaseState = loadFirebaseState();
    state.firebaseState.autoSync = dom.settingsFbAutoSync.checked;
    if (dom.fbAutoSync) dom.fbAutoSync.checked = state.firebaseState.autoSync;
    saveFirebaseState();
    setCloudFeedback(dom.settingsAccountFeedback, "Firebase 자동 동기화 설정을 변경했습니다.", "success");
  });
  dom.settingsGhAutoSync?.addEventListener("change", () => {
    state.cloudSettings.ghAutoSync = dom.settingsGhAutoSync.checked;
    if (dom.ghAutoSync) dom.ghAutoSync.checked = state.cloudSettings.ghAutoSync;
    saveCloudSettings();
    setCloudFeedback(dom.settingsAccountFeedback, "GitHub 자동 동기화 설정을 변경했습니다.", "success");
  });
  dom.settingsExportBackupBtn?.addEventListener("click", () => hooks.saveIntegratedBackupFile?.({ feedbackEl: dom.settingsDataFeedback }));
  dom.settingsImportBackupInput?.addEventListener("change", async () => {
    const file = dom.settingsImportBackupInput.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      hooks.applyCloudBackupPayload?.(parsed, { merge: state.cloudSettings.mergeWishes !== false });
      syncSettingsUiFromState();
      setCloudFeedback(dom.settingsDataFeedback, `${file.name} 통합 백업을 복원했습니다!`, "success");
    } catch (error) {
      setCloudFeedback(dom.settingsDataFeedback, error instanceof Error ? error.message : "백업 복원에 실패했습니다.", "error");
    } finally {
      dom.settingsImportBackupInput.value = "";
    }
  });
  dom.settingsRefreshSwBtn?.addEventListener("click", async () => {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
      setCloudFeedback(dom.settingsDataFeedback, "앱 캐시를 비우고 최신 버전 확인을 완료했습니다. 새로고침하면 적용됩니다.", "success");
    } catch {
      setCloudFeedback(dom.settingsDataFeedback, "캐시 갱신 중 오류가 발생했습니다.", "error");
    }
  });
  dom.settingsClearWishesBtn?.addEventListener("click", () => {
    hooks.clearActiveWishHistory?.();
    syncSettingsUiFromState();
  });
  dom.settingsClearOwnedBtn?.addEventListener("click", () => {
    if (!window.confirm("현재 계정의 보유 캐릭터 목록을 모두 비울까요?")) return;
    const key = activeOwnedAccountKey();
    delete state.ownedStore[key];
    saveOwnedStore();
    hooks.renderOwnedRoster?.();
    syncSettingsUiFromState();
    setCloudFeedback(dom.settingsDataFeedback, "현재 계정의 보유 캐릭터 목록을 비웠습니다.", "success");
  });
  dom.settingsResetAllBtn?.addEventListener("click", () => {
    if (!window.confirm("기원 기록, 보유 캐릭터, 명단, 클라우드/Firebase 연결 설정을 이 브라우저에서 모두 초기화할까요?")) return;
    [
      WISHES_STORAGE_KEY,
      OWNED_STORAGE_KEY,
      CLOUD_STORAGE_KEY,
      FIREBASE_STORAGE_KEY,
      FAVORITES_KEY,
      CALC_STORAGE_KEY,
      REDEEM_STORAGE_KEY,
      BANNER_ART_CACHE_KEY,
      THEME_STORAGE_KEY,
      NATION_STORAGE_KEY,
      DAYPHASE_STORAGE_KEY
    ].forEach((k) => {
      localStorage.removeItem(k);
    });
    state.wishStore = { activeUid: "", accounts: {} };
    state.ownedStore = {};
    state.favorites = new Set();
    state.cloudSettings = loadCloudSettings();
    state.firebaseState = loadFirebaseState();
    state.currentAnalysis = null;
    hooks.logoutFirebaseUser?.();
    hooks.renderActiveAccountWishes?.();
    hooks.renderOwnedRoster?.();
    hooks.renderCharacters?.();
    hooks.renderBirthdayWidget?.();
    syncSettingsUiFromState();
    setCloudFeedback(dom.settingsDataFeedback, "이 브라우저의 모든 앱 데이터를 초기화했습니다.", "success");
  });
}
