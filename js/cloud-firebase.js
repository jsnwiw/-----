/**
 * @file cloud-firebase.js
 * @description 개인 클라우드 백업(GitHub Gist · 통합 JSON 파일)과 Firebase Auth(이메일/Google 로그인·계정 연결)
 * 및 Firestore REST 기반 클라우드 동기화를 담당하는 모듈.
 */
import {
  CLOUD_BACKUP_FILENAME,
  DEFAULT_FIREBASE_CONFIG,
  FAVORITES_KEY,
  OWNED_STORAGE_KEY,
  WISHES_STORAGE_KEY
} from "./constants.js";
import { dom, setCloudFeedback } from "./dom.js";
import {
  getOwnedRosterMap,
  hooks,
  loadFirebaseState,
  saveCloudSettings,
  saveFirebaseState,
  state
} from "./state.js";
import { copyTextFromTextarea, detailElement, formatNumber } from "./utils.js";
import { dedupeWishItems } from "./wish-engine.js";

/* ---------------- 개인 클라우드 백업 & GitHub Gist ---------------- */

/** 로컬 기원 기록(sample 제외)·보유 캐릭터·명단을 통합 백업 JSON 객체로 직렬화 */
export function buildCloudBackupPayload() {
  const realAccounts = {};
  Object.entries(state.wishStore.accounts || {}).forEach(([uid, acc]) => {
    if (uid !== "sample" && acc && Array.isArray(acc.items)) {
      realAccounts[uid] = acc;
    }
  });
  const activeUid = state.wishStore.activeUid && state.wishStore.activeUid !== "sample"
    ? state.wishStore.activeUid
    : Object.keys(realAccounts)[0] || "";

  return {
    app: "Teyvat Station",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    wishes: { activeUid, accounts: realAccounts },
    owned: state.ownedStore,
    favorites: [...state.favorites]
  };
}

/** 백업 JSON 페이로드를 검증한 뒤 병합(merge) 또는 덮어쓰기 모드로 상태·localStorage에 반영 */
export function applyCloudBackupPayload(payload, { merge = true } = {}) {
  if (!payload || typeof payload !== "object") {
    throw new Error("백업 JSON 형식이 올바르지 않습니다.");
  }
  const hasAny = payload.wishes || payload.owned || Array.isArray(payload.favorites);
  if (!hasAny) {
    throw new Error("기원 기록, 보유 캐릭터 또는 명단 데이터가 없는 파일입니다.");
  }

  const prevWishes = state.wishStore;
  const prevOwned = state.ownedStore;
  const prevFavorites = new Set(state.favorites);

  if (merge) {
    /* 기원 기록: UID별로 기존 내역과 합친 뒤 중복 제거 */
    const incomingAccounts = payload.wishes?.accounts || {};
    Object.entries(incomingAccounts).forEach(([uid, acc]) => {
      if (uid === "sample" || !Array.isArray(acc?.items)) return;
      const existing = state.wishStore.accounts[uid]?.items || [];
      const sanitized = acc.items.map((it) => (it && typeof it === "object" ? { ...it, id: String(it.id || "") } : it));
      const merged = dedupeWishItems([...existing, ...sanitized]);
      state.wishStore.accounts[uid] = {
        uid,
        updatedAt: acc.updatedAt || new Date().toISOString(),
        items: merged
      };
    });
    if (!state.wishStore.activeUid || state.wishStore.activeUid === "sample") {
      state.wishStore.activeUid = payload.wishes?.activeUid || Object.keys(state.wishStore.accounts)[0] || "";
    }

    /* 보유 캐릭터 로스터: 계정별로 기존 데이터와 병합 */
    const incomingOwned = payload.owned || {};
    Object.entries(incomingOwned).forEach(([accountKey, roster]) => {
      if (!roster || typeof roster !== "object") return;
      const target = getOwnedRosterMap(accountKey);
      Object.entries(roster).forEach(([charKey, entry]) => {
        if (entry && typeof entry === "object") hooks.mergeOwnedCharacter?.(target, charKey, entry);
      });
    });

    if (Array.isArray(payload.favorites)) {
      payload.favorites.forEach((id) => {
        if (typeof id === "string") state.favorites.add(id);
      });
    }
  } else {
    /* 덮어쓰기 모드: 백업 파일 데이터로 로컬 상태 전체 교체 */
    state.wishStore = payload.wishes?.accounts
      ? { activeUid: payload.wishes.activeUid || "", accounts: payload.wishes.accounts }
      : { activeUid: "", accounts: {} };
    state.ownedStore = payload.owned && typeof payload.owned === "object" ? payload.owned : {};
    state.favorites = new Set(Array.isArray(payload.favorites) ? payload.favorites.filter((id) => typeof id === "string") : []);
  }

  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
    localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(state.wishStore));
    localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(state.ownedStore));
  } catch {
    state.wishStore = prevWishes;
    state.ownedStore = prevOwned;
    state.favorites = prevFavorites;
    throw new Error("브라우저 저장 공간이 부족해 백업을 저장하지 못했습니다.");
  }

  hooks.renderActiveAccountWishes?.();
  hooks.renderOwnedRoster?.();
  hooks.renderCharacters?.();
  updateCloudLocalSummary();
}

/** 클라우드 모달 상단의 로컬 보유 현황 요약 텍스트 갱신 */
export function updateCloudLocalSummary() {
  const wishCount = Object.entries(state.wishStore.accounts || {})
    .filter(([uid]) => uid !== "sample")
    .reduce((sum, [, acc]) => sum + (acc?.items?.length || 0), 0);
  const ownedCount = Object.keys(getOwnedRosterMap()).length;
  const syncNote = state.cloudSettings.lastSyncAt
    ? ` · 마지막 동기화: ${new Date(state.cloudSettings.lastSyncAt).toLocaleString("ko-KR")}`
    : "";
  dom.cloudLocalSummary.textContent = `로컬 현황: 기원 ${formatNumber(wishCount)}개 · 보유 ${ownedCount}명 · 명단 ${state.favorites.size}명${syncNote}`;
}

/** 저장된 GitHub Gist 설정값을 클라우드 모달 입력 필드에 동기화 */
export function syncCloudInputsFromState() {
  dom.ghTokenInput.value = state.cloudSettings.ghToken || "";
  dom.ghGistIdInput.value = state.cloudSettings.ghGistId || "";
  dom.ghAutoSync.checked = Boolean(state.cloudSettings.ghAutoSync);
  updateCloudLocalSummary();
}

/** GitHub REST API 요청 래퍼 (401/403/404 상태 코드별 안내 메시지 변환 포함) */
async function githubGistRequest(path, token, { method = "GET", body } = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    let detail = "";
    try { detail = (await res.json())?.message || ""; } catch {}
    if (res.status === 401) throw new Error("GitHub 토큰이 유효하지 않습니다. 토큰을 확인해 주세요.");
    if (res.status === 403) throw new Error(`GitHub 권한 부족 또는 API 제한 (${detail || "403"}). gist 권한이 있는지 확인하세요.`);
    if (res.status === 404) {
      const err = new Error("해당 GitHub Gist를 찾지 못했습니다.");
      err.status = 404;
      throw err;
    }
    throw new Error(`GitHub API 오류 (HTTP ${res.status}): ${detail}`);
  }
  return res.json();
}

/** 계정 내 기존 백업 파일명(CLOUD_BACKUP_FILENAME)을 가진 Gist ID 탐색 */
async function findExistingBackupGistId(token) {
  const gists = await githubGistRequest("/gists?per_page=50", token);
  const match = Array.isArray(gists)
    ? gists.find((g) => g?.files && Boolean(g.files[CLOUD_BACKUP_FILENAME]))
    : null;
  return match?.id || "";
}

let ghSyncBusy = false;
let fbSyncBusy = false;

async function safeParseJsonResponse(res) {
  const raw = await res.text();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** 현재 로컬 데이터를 GitHub 비공개 Gist에 저장(기존 Gist 갱신, 404 또는 미지정 시 신규 생성) */
export async function saveToGitHubGist({ silent = false } = {}) {
  if (ghSyncBusy) return;
  const token = (dom.ghTokenInput.value || state.cloudSettings.ghToken || "").trim();
  if (!token) {
    if (!silent) setCloudFeedback(dom.ghFeedback, "먼저 GitHub Personal Access Token을 입력해 주세요.", "error");
    return;
  }

  ghSyncBusy = true;
  state.cloudSettings.ghToken = token;
  state.cloudSettings.ghAutoSync = dom.ghAutoSync.checked;
  let gistId = (dom.ghGistIdInput.value || state.cloudSettings.ghGistId || "").trim();

  if (!silent) {
    dom.ghSaveBtn.disabled = true;
    dom.ghLoadBtn.disabled = true;
    setCloudFeedback(dom.ghFeedback, "GitHub 비공개 Gist에 저장하는 중...", "");
  }

  try {
    const payload = buildCloudBackupPayload();
    const filesBody = {
      description: "Teyvat Station - 원신 기원 & 보유 캐릭터 비공개 백업",
      files: {
        [CLOUD_BACKUP_FILENAME]: {
          content: JSON.stringify(payload, null, 2)
        }
      }
    };

    if (!gistId) {
      gistId = await findExistingBackupGistId(token);
    }

    let result;
    if (gistId) {
      try {
        result = await githubGistRequest(`/gists/${encodeURIComponent(gistId)}`, token, {
          method: "PATCH",
          body: filesBody
        });
      } catch (err) {
        if (err?.status === 404) {
          result = await githubGistRequest("/gists", token, {
            method: "POST",
            body: { ...filesBody, public: false }
          });
        } else {
          throw err;
        }
      }
    } else {
      result = await githubGistRequest("/gists", token, {
        method: "POST",
        body: { ...filesBody, public: false }
      });
    }

    state.cloudSettings.ghGistId = result.id;
    state.cloudSettings.lastSyncAt = new Date().toISOString();
    dom.ghGistIdInput.value = result.id;
    saveCloudSettings();
    updateCloudLocalSummary();

    if (!silent) {
      setCloudFeedback(dom.ghFeedback, `비공개 Gist(${result.id})에 안전하게 저장했습니다!`, "success");
    }
  } catch (error) {
    if (!silent) {
      setCloudFeedback(dom.ghFeedback, error instanceof Error ? error.message : "GitHub 클라우드 저장에 실패했습니다.", "error");
    }
  } finally {
    ghSyncBusy = false;
    dom.ghSaveBtn.disabled = false;
    dom.ghLoadBtn.disabled = false;
  }
}

/** GitHub 비공개 Gist에서 백업 JSON을 불러와 로컬 상태에 복원 (truncated 시 raw_url 추가 요청) */
export async function loadFromGitHubGist() {
  if (ghSyncBusy) return;
  const token = dom.ghTokenInput.value.trim();
  if (!token) {
    setCloudFeedback(dom.ghFeedback, "먼저 GitHub Personal Access Token을 입력해 주세요.", "error");
    return;
  }

  ghSyncBusy = true;
  state.cloudSettings.ghToken = token;
  let gistId = dom.ghGistIdInput.value.trim();

  dom.ghSaveBtn.disabled = true;
  dom.ghLoadBtn.disabled = true;
  setCloudFeedback(dom.ghFeedback, "GitHub 클라우드에서 백업을 찾는 중...", "");

  try {
    if (!gistId) {
      gistId = await findExistingBackupGistId(token);
      if (!gistId) throw new Error("이 GitHub 계정에서 'teyvat-station-backup.json' 비공개 Gist를 찾지 못했습니다.");
    }

    const gist = await githubGistRequest(`/gists/${encodeURIComponent(gistId)}`, token);
    const file = gist?.files?.[CLOUD_BACKUP_FILENAME];
    if (!file) throw new Error("Gist 안에 백업 파일이 없습니다.");

    let contentText = file.content || "";
    if (file.truncated && file.raw_url) {
      const rawRes = await fetch(file.raw_url);
      if (!rawRes.ok) throw new Error("대용량 Gist 원문을 불러오지 못했습니다.");
      contentText = await rawRes.text();
    }

    const parsed = JSON.parse(contentText);
    applyCloudBackupPayload(parsed, { merge: dom.cloudMergeToggle.checked });

    state.cloudSettings.ghGistId = gist.id;
    state.cloudSettings.lastSyncAt = new Date().toISOString();
    dom.ghGistIdInput.value = gist.id;
    saveCloudSettings();
    updateCloudLocalSummary();
    setCloudFeedback(dom.ghFeedback, `GitHub Gist(${gist.id})에서 데이터를 불러와 반영했습니다!`, "success");
  } catch (error) {
    setCloudFeedback(dom.ghFeedback, error instanceof Error ? error.message : "GitHub 백업을 불러오지 못했습니다.", "error");
  } finally {
    ghSyncBusy = false;
    dom.ghSaveBtn.disabled = false;
    dom.ghLoadBtn.disabled = false;
  }
}

/** 데이터 변경 시 활성화된 클라우드(GitHub Gist / Firebase)로 1.5초 디바운스 자동 동기화 예약 */
export function scheduleAutoCloudSync() {
  const canGh = Boolean(state.cloudSettings.ghAutoSync && state.cloudSettings.ghToken);
  const canFb = Boolean(state.firebaseState?.autoSync && state.firebaseState?.session?.refreshToken && getActiveFirebaseConfig()?.apiKey);
  if (!canGh && !canFb) return;
  clearTimeout(state.autoCloudSyncTimer);
  state.autoCloudSyncTimer = setTimeout(() => {
    if (canGh && !ghSyncBusy) saveToGitHubGist({ silent: true });
    if (canFb && !fbSyncBusy) saveToFirebaseCloud({ silent: true });
  }, 1500);
}

/* ---------------- Firebase Auth (Web Compat SDK) & Firestore 동기화 ---------------- */

let firebaseSdkApp = null;
let firebaseSdkAuth = null;
let firebaseSdkConfigKey = "";
let firebaseSdkRedirectHandled = false;

/** 사이트 전역 Firebase 설정(정적 설정 파일 또는 기본 내장 설정) 활성화 여부 확인 */
export function isSiteWideFirebaseEnabled() {
  if (state.siteFirebaseConfig?.apiKey && state.siteFirebaseConfig?.projectId) return true;
  if (DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.projectId) return true;
  return false;
}

/** 우선순위(사이트 전역 설정 → 사용자 지정 설정 → 기본 설정)에 따라 유효한 Firebase 설정 반환 */
export function getActiveFirebaseConfig() {
  if (state.siteFirebaseConfig?.apiKey && state.siteFirebaseConfig?.projectId) return state.siteFirebaseConfig;
  const cfg = state.firebaseState?.config;
  if (cfg?.apiKey && cfg?.projectId && cfg.projectId !== DEFAULT_FIREBASE_CONFIG.projectId) return cfg;
  if (DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.projectId) return DEFAULT_FIREBASE_CONFIG;
  if (cfg?.apiKey && cfg?.projectId) return cfg;
  return null;
}

/** Firebase Auth User 객체에서 ID 토큰과 로그인 제공자(이메일/Google) 목록을 추출해 세션 갱신 */
async function syncSessionFromFirebaseUser(user, explicitIdToken = "") {
  if (!user) return null;
  const idToken = explicitIdToken || (await user.getIdToken());
  const extractedProviders = [
    ...new Set((user.providerData || []).map((p) => p?.providerId).filter(Boolean))
  ];
  if (!state.firebaseState) state.firebaseState = loadFirebaseState();
  const providers = extractedProviders.length
    ? extractedProviders
    : Array.isArray(state.firebaseState.session?.providers)
      ? state.firebaseState.session.providers
      : [];
  state.firebaseState.session = {
    uid: user.uid,
    email: user.email || state.firebaseState.session?.email || "",
    displayName: user.displayName || state.firebaseState.session?.displayName || "",
    idToken,
    refreshToken: user.refreshToken || state.firebaseState.session?.refreshToken || "",
    expiresAt: Date.now() + 50 * 60 * 1000,
    providers
  };
  saveFirebaseState();
  updateAuthUiState();
  return state.firebaseState.session;
}

/** Firebase Compat Auth 인스턴스를 초기화(또는 재사용)하고 리다이렉트 로그인 결과를 처리 */
export function ensureFirebaseSdkAuth() {
  const cfg = getActiveFirebaseConfig();
  if (!cfg?.apiKey || !cfg?.projectId) return null;
  if (!window.firebase || typeof window.firebase.initializeApp !== "function" || typeof window.firebase.auth !== "function") {
    return null;
  }

  const authDomain = cfg.authDomain || `${cfg.projectId}.firebaseapp.com`;
  const configKey = `${cfg.apiKey}|${authDomain}|${cfg.projectId}`;
  if (firebaseSdkAuth && firebaseSdkConfigKey === configKey) {
    return firebaseSdkAuth;
  }

  const appName = `teyvat-station-${cfg.projectId}`;
  const existingApp = Array.isArray(window.firebase.apps)
    ? window.firebase.apps.find((a) => a.name === appName)
    : null;
  firebaseSdkApp = existingApp || window.firebase.initializeApp(
    { apiKey: cfg.apiKey, authDomain, projectId: cfg.projectId },
    appName
  );
  firebaseSdkAuth = firebaseSdkApp.auth();
  firebaseSdkConfigKey = configKey;

  /* 인증 상태 변화 시 로컬 세션과 UI를 최신 상태로 유지 */
  firebaseSdkAuth.onAuthStateChanged(async (user) => {
    if (!user) return;
    try {
      await syncSessionFromFirebaseUser(user);
    } catch {
      // 백그라운드 세션 동기화 오류 무시
    }
  });

  /* 팝업 차단 등으로 리다이렉트 로그인을 거친 경우 앱당 1회만 결과 회수 */
  if (!firebaseSdkRedirectHandled) {
    firebaseSdkRedirectHandled = true;
    firebaseSdkAuth
      .getRedirectResult()
      .then(async (result) => {
        let mode = "";
        try {
          mode = sessionStorage.getItem("teyvat-google-redirect-mode") || "";
          sessionStorage.removeItem("teyvat-google-redirect-mode");
        } catch {
          // Ignore sessionStorage restrictions
        }
        if (!result?.user) return;
        await syncSessionFromFirebaseUser(result.user);
        setCloudFeedback(dom.authFeedback, "", "");
        setCloudFeedback(
          dom.fbSyncFeedback,
          mode === "link"
            ? "Google 계정을 현재 계정에 연결했습니다! 이제 이메일과 Google 모두로 로그인할 수 있습니다."
            : result?.additionalUserInfo?.isNewUser
              ? "Google 계정으로 가입 및 로그인했습니다! 'Firebase에 저장'으로 기록을 백업하세요."
              : "Google 계정으로 로그인했습니다! '불러오기'로 다른 기기의 기록을 가져올 수 있습니다.",
          "success"
        );
      })
      .catch((err) => {
        try {
          sessionStorage.removeItem("teyvat-google-redirect-mode");
        } catch {
          // Ignore sessionStorage restrictions
        }
        const targetFeedback = state.firebaseState?.session ? dom.fbSyncFeedback : dom.authFeedback;
        setCloudFeedback(
          targetFeedback,
          mapFirebaseErrorMessage(err?.code || err?.message),
          "error"
        );
      });
  }

  return firebaseSdkAuth;
}

/** HTTP(S) 환경에서 선택적 사이트 공용 설정 파일(./firebase-config.json) 로드 */
export async function loadSiteFirebaseConfig() {
  if (window.location.protocol === "file:") return;
  try {
    const res = await fetch("./firebase-config.json", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const apiKey = String(data?.apiKey || "").trim();
    const projectId = String(data?.projectId || "").trim();
    const authDomain = String(data?.authDomain || (projectId ? `${projectId}.firebaseapp.com` : "")).trim();
    const googleClientId = String(data?.googleClientId || "").trim();
    if (apiKey && projectId) {
      state.siteFirebaseConfig = { apiKey, authDomain, projectId, googleClientId };
      ensureFirebaseSdkAuth();
      updateAuthUiState();
      if (dom.settingsDialog?.open) hooks.syncSettingsUiFromState?.();
    }
  } catch {
    // Optional site-wide config file
  }
}

/** 사용자가 붙여넣은 JSON 또는 JS 객체 형태의 Firebase 설정 텍스트에서 필수 키 파싱 */
function parseFirebaseConfigText(rawText) {
  const text = String(rawText || "").trim();
  if (!text) {
    throw new Error("Firebase 설정 내용을 붙여넣어 주세요.");
  }

  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    const extract = (key) => {
      const m = text.match(new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`));
      return m ? m[1].trim() : "";
    };
    parsed = {
      apiKey: extract("apiKey"),
      authDomain: extract("authDomain"),
      projectId: extract("projectId"),
      googleClientId: extract("googleClientId")
    };
  }

  const apiKey = String(parsed?.apiKey || "").trim();
  const projectId = String(parsed?.projectId || "").trim();
  const authDomain = String(parsed?.authDomain || (projectId ? `${projectId}.firebaseapp.com` : "")).trim();
  const googleClientId = String(parsed?.googleClientId || dom.fbGoogleClientIdInput?.value || state.firebaseState?.config?.googleClientId || "").trim();
  if (!apiKey || !projectId) {
    throw new Error("apiKey와 projectId를 찾지 못했습니다. Firebase Console의 firebaseConfig 전체를 붙여넣어 주세요.");
  }
  return { apiKey, authDomain, projectId, googleClientId };
}

/** Firebase REST API 및 Compat SDK 오류 코드를 사용자 친화적 한국어 안내로 변환 */
function mapFirebaseErrorMessage(code) {
  const domainLabel = window.location.hostname || window.location.origin;
  const map = {
    EMAIL_EXISTS: "이미 가입된 이메일 주소입니다. 로그인을 진행해 주세요.",
    EMAIL_NOT_FOUND: "가입되지 않은 이메일입니다. 먼저 회원가입을 눌러 주세요.",
    INVALID_PASSWORD: "비밀번호가 올바르지 않습니다.",
    INVALID_LOGIN_CREDENTIALS: "이메일 또는 비밀번호가 올바르지 않습니다.",
    INVALID_EMAIL: "이메일 주소 형식이 올바르지 않습니다.",
    WEAK_PASSWORD: "비밀번호는 6자 이상으로 입력해 주세요.",
    OPERATION_NOT_ALLOWED: "Firebase Console → Authentication에서 해당 로그인 방법(이메일/비밀번호 및 Google)을 활성화해 주세요.",
    TOO_MANY_ATTEMPTS_TRY_LATER: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    USER_DISABLED: "비활성화된 계정입니다.",
    TOKEN_EXPIRED: "로그인 세션이 만료되었습니다. 다시 로그인해 주세요.",
    FEDERATED_USER_ID_ALREADY_LINKED: "이 Google 계정은 이미 다른 Firebase 계정에 연결되어 있습니다.",
    CREDENTIAL_ALREADY_IN_USE_ERROR: "이 Google 계정은 이미 다른 계정에 연결되어 있습니다.",
    INVALID_IDP_RESPONSE: "Google 인증 응답이 유효하지 않습니다. Firebase의 Google 웹 클라이언트 ID와 승인된 원본을 확인해 주세요.",
    "auth/email-already-in-use": "이미 가입된 이메일 주소입니다. 로그인을 진행해 주세요.",
    "auth/user-not-found": "가입되지 않은 이메일입니다. 먼저 회원가입을 눌러 주세요.",
    "auth/wrong-password": "비밀번호가 올바르지 않습니다.",
    "auth/invalid-credential": "이메일 또는 비밀번호가 올바르지 않습니다.",
    "auth/invalid-email": "이메일 주소 형식이 올바르지 않습니다.",
    "auth/weak-password": "비밀번호는 6자 이상으로 입력해 주세요.",
    "auth/operation-not-allowed": "Firebase Console → Authentication에서 이메일/비밀번호 및 Google 로그인을 활성화해 주세요.",
    "auth/too-many-requests": "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    "auth/user-disabled": "비활성화된 계정입니다.",
    "auth/popup-closed-by-user": "Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.",
    "auth/cancelled-popup-request": "이전 Google 로그인 요청이 취소되었습니다. 다시 시도해 주세요.",
    "auth/popup-blocked": "브라우저 팝업이 차단되었습니다. 팝업을 허용하거나 리다이렉트 로그인을 진행해 주세요.",
    "auth/unauthorized-domain": `현재 도메인(${domainLabel})이 Firebase 승인된 도메인에 등록되지 않았습니다.`,
    "auth/credential-already-in-use": "이 Google 계정은 이미 다른 계정에 연결되어 있습니다.",
    "auth/provider-already-linked": "이미 Google 계정이 연결되어 있습니다.",
    "auth/account-exists-with-different-credential": "같은 이메일로 가입된 다른 로그인 방식의 계정이 있습니다. 먼저 이메일로 로그인한 뒤 'Google 계정 연결하기'를 이용해 주세요.",
    "auth/requires-recent-login": "보안을 위해 다시 로그인한 뒤 Google 계정을 연결해 주세요.",
    "auth/network-request-failed": "네트워크 연결을 확인한 뒤 다시 시도해 주세요."
  };
  const trimmed = String(code || "").trim();
  if (map[trimmed]) return map[trimmed];
  const key = trimmed.split(":")[0].trim();
  return map[key] || `Firebase 인증 오류: ${code || "알 수 없는 오류"}`;
}

/** 로그인 세션, Google 연결 상태, 상단 계정 버튼 및 연결 배지 UI 일괄 갱신 */
export function updateAuthUiState() {
  const cfg = getActiveFirebaseConfig();
  const siteWide = isSiteWideFirebaseEnabled();
  const session = state.firebaseState?.session;
  const loggedIn = Boolean(cfg && session?.email && session?.uid && (session?.idToken || session?.refreshToken));

  if (dom.fbConfigDetails) {
    dom.fbConfigDetails.hidden = siteWide;
    if (!siteWide && !cfg && dom.authDialog?.open) {
      dom.fbConfigDetails.open = true;
    }
  }
  if (dom.fbConfigStatus) {
    dom.fbConfigStatus.textContent = cfg ? `연결됨 (${cfg.projectId})` : "미설정";
  }
  if (!siteWide && dom.fbConfigInput && cfg && !dom.fbConfigInput.value.trim()) {
    dom.fbConfigInput.value = JSON.stringify({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId }, null, 2);
  }
  if (!siteWide && dom.fbGoogleClientIdInput && cfg?.googleClientId && !dom.fbGoogleClientIdInput.value.trim()) {
    dom.fbGoogleClientIdInput.value = cfg.googleClientId;
  }
  if (dom.fbCurrentOrigin) {
    dom.fbCurrentOrigin.textContent = window.location.origin === "null" ? "http://localhost:8765 (file:// 미지원)" : window.location.origin;
  }
  if (dom.fbAutoSync) {
    dom.fbAutoSync.checked = Boolean(state.firebaseState?.autoSync);
  }

  const providers = Array.isArray(session?.providers) ? session.providers : [];
  const hasGoogleLinked = providers.includes("google.com");

  if (dom.authForm) dom.authForm.hidden = loggedIn;
  if (dom.authSignedInPanel) dom.authSignedInPanel.hidden = !loggedIn;
  if (dom.authLinkGoogleBtn) dom.authLinkGoogleBtn.hidden = !loggedIn || hasGoogleLinked;

  if (dom.authAccountBadge) {
    if (!loggedIn) {
      dom.authAccountBadge.hidden = true;
      dom.authAccountBadge.replaceChildren();
    } else {
      dom.authAccountBadge.hidden = false;
      const providerLabels = [];
      if (providers.includes("password")) providerLabels.push("이메일");
      if (hasGoogleLinked) providerLabels.push("Google");
      const providerNote = providerLabels.length ? ` · 연결: ${providerLabels.join(" + ")}` : "";
      const syncText = state.firebaseState.lastSyncAt
        ? `마지막 동기화: ${new Date(state.firebaseState.lastSyncAt).toLocaleString("ko-KR")}${providerNote}`
        : `UID: ${session.uid}${providerNote}`;
      const meta = detailElement("div", "account-connected-meta");
      meta.append(
        detailElement("span", "", `✉ ${session.email} (로그인됨)`),
        detailElement("small", "", syncText)
      );
      dom.authAccountBadge.replaceChildren(meta);
    }
  }
}

/** Firebase 로그인/동기화 모달 열기 */
export function openAuthDialog({ updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.authDialog);
  if (!state.firebaseState) state.firebaseState = loadFirebaseState();
  updateAuthUiState();
  if (!isSiteWideFirebaseEnabled() && !getActiveFirebaseConfig() && dom.fbConfigDetails) {
    dom.fbConfigDetails.open = true;
  }
  if (dom.authDialog && !dom.authDialog.open) {
    dom.authDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#login") {
    history.replaceState(null, "", "#login");
  }
}

/** Firebase 로그인/동기화 모달 닫기 및 URL 해시 복원 */
export function closeAuthDialog() {
  if (dom.authDialog && dom.authDialog.open) {
    dom.authDialog.close();
  }
  if (window.location.hash === "#login" || window.location.hash === "#auth") {
    history.replaceState(null, "", "#wishes");
  }
}

/** Firebase Identity Toolkit REST API 직접 호출 (SDK 미로드 환경 폴백용) */
async function firebaseIdentityRequest(endpoint, body) {
  const cfg = getActiveFirebaseConfig();
  if (!cfg) {
    if (dom.fbConfigDetails) dom.fbConfigDetails.open = true;
    throw new Error("먼저 아래 'Firebase 연결 설정'에 apiKey와 projectId를 저장해 주세요.");
  }
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await safeParseJsonResponse(res);
  if (!res.ok) {
    throw new Error(mapFirebaseErrorMessage(data?.error?.message));
  }
  return data;
}

/** 만료 임박 시 SDK 또는 refreshToken 엔드포인트로 유효한 Firebase ID 토큰 확보 */
export async function ensureFreshFirebaseIdToken() {
  const cfg = getActiveFirebaseConfig();
  const sdkAuth = ensureFirebaseSdkAuth();
  if (cfg && sdkAuth?.currentUser) {
    try {
      const freshToken = await sdkAuth.currentUser.getIdToken();
      await syncSessionFromFirebaseUser(sdkAuth.currentUser, freshToken);
      return freshToken;
    } catch {
      // Fall back to stored REST token if SDK refresh fails
    }
  }
  const session = state.firebaseState?.session;
  if (!cfg || !session) {
    throw new Error("먼저 이메일로 로그인해 주세요.");
  }
  if (session.idToken && Number(session.expiresAt || 0) > Date.now() + 60000) {
    return session.idToken;
  }
  if (!session.refreshToken) {
    state.firebaseState.session = null;
    saveFirebaseState();
    updateAuthUiState();
    throw new Error("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
  }

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: session.refreshToken
  });
  const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });
  const data = await safeParseJsonResponse(res);
  if (!res.ok || !data?.id_token) {
    state.firebaseState.session = null;
    saveFirebaseState();
    updateAuthUiState();
    throw new Error("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
  }

  state.firebaseState.session = {
    ...session,
    idToken: data.id_token,
    refreshToken: data.refresh_token || session.refreshToken,
    uid: data.user_id || session.uid,
    expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000)
  };
  saveFirebaseState();
  return state.firebaseState.session.idToken;
}

/** 인증 요청 진행 중 중복 클릭 방지를 위한 버튼 비활성화 토글 */
function setAuthBusy(busy) {
  if (dom.authLoginBtn) dom.authLoginBtn.disabled = busy;
  if (dom.authSignupBtn) dom.authSignupBtn.disabled = busy;
  if (dom.authResetBtn) dom.authResetBtn.disabled = busy;
  if (dom.authGoogleBtn) dom.authGoogleBtn.disabled = busy;
  if (dom.authLinkGoogleBtn) dom.authLinkGoogleBtn.disabled = busy;
}

/** REST 로그인 시 계정에 연결된 인증 제공자(password/google.com 등) 목록 조회 */
async function refreshFirebaseProviders(idToken) {
  try {
    const lookup = await firebaseIdentityRequest("lookup", { idToken });
    const info = lookup?.users?.[0]?.providerUserInfo;
    if (Array.isArray(info)) {
      return [...new Set(info.map((p) => p?.providerId).filter(Boolean))];
    }
  } catch {
    // Provider lookup is optional metadata
  }
  return null;
}

/** Google OAuth 팝업 로그인 또는 기존 계정에 Google 제공자 연결 (팝업 차단 시 리다이렉트 폴백) */
export async function handleFirebaseGoogleAuth({ linkMode = false } = {}) {
  const feedbackEl = linkMode ? dom.fbSyncFeedback : dom.authFeedback;
  const cfg = getActiveFirebaseConfig();
  if (!cfg) {
    if (dom.fbConfigDetails) dom.fbConfigDetails.open = true;
    setCloudFeedback(feedbackEl, "먼저 아래 'Firebase 연결 설정'에 apiKey와 projectId를 저장해 주세요.", "error");
    return;
  }
  if (window.location.protocol === "file:") {
    setCloudFeedback(feedbackEl, "Google 로그인은 file:// 에서 동작하지 않습니다. 티바트 스테이션.exe, 실행하기.bat 또는 GitHub Pages에서 열어주세요.", "error");
    return;
  }

  const sdkAuth = ensureFirebaseSdkAuth();
  if (!sdkAuth) {
    setCloudFeedback(
      feedbackEl,
      "Firebase 인증 SDK를 불러오지 못했습니다. 페이지를 새로고침(Ctrl+F5)하거나 네트워크·광고 차단기를 확인해 주세요.",
      "error"
    );
    return;
  }

  if (linkMode && !sdkAuth.currentUser) {
    setCloudFeedback(
      feedbackEl,
      "기존 로그인 세션이 구버전 방식입니다. 한 번 '로그아웃' 후 이메일로 다시 로그인한 뒤 'Google 계정 연결하기'를 눌러 주세요.",
      "error"
    );
    return;
  }

  const provider = new window.firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  setAuthBusy(true);
  setCloudFeedback(feedbackEl, linkMode ? "연결할 Google 계정 선택 창을 여는 중..." : "Google 로그인 창을 여는 중...", "");

  try {
    const result = linkMode
      ? await sdkAuth.currentUser.linkWithPopup(provider)
      : await sdkAuth.signInWithPopup(provider);
    await syncSessionFromFirebaseUser(result.user);
    setCloudFeedback(dom.authFeedback, "", "");
    setCloudFeedback(
      dom.fbSyncFeedback,
      linkMode
        ? "Google 계정을 현재 계정에 연결했습니다! 이제 이메일과 Google 모두로 로그인할 수 있습니다."
        : result?.additionalUserInfo?.isNewUser
          ? "Google 계정으로 가입 및 로그인했습니다! 'Firebase에 저장'으로 기록을 백업하세요."
          : "Google 계정으로 로그인했습니다! '불러오기'로 다른 기기의 기록을 가져올 수 있습니다.",
      "success"
    );
  } catch (error) {
    const code = error?.code || "";
    if (code === "auth/popup-blocked") {
      try {
        try {
          sessionStorage.setItem("teyvat-google-redirect-mode", linkMode ? "link" : "signin");
        } catch {
          // Ignore sessionStorage restrictions
        }
        setCloudFeedback(feedbackEl, "팝업이 차단되어 Google 로그인 페이지로 이동합니다...", "");
        if (linkMode && sdkAuth.currentUser) {
          await sdkAuth.currentUser.linkWithRedirect(provider);
        } else {
          await sdkAuth.signInWithRedirect(provider);
        }
        return;
      } catch (redirectError) {
        const redirectCode = redirectError?.code || "";
        setCloudFeedback(
          feedbackEl,
          redirectCode ? mapFirebaseErrorMessage(redirectCode) : (redirectError instanceof Error ? redirectError.message : "Google 로그인에 실패했습니다."),
          "error"
        );
        return;
      }
    }
    setCloudFeedback(
      feedbackEl,
      code ? mapFirebaseErrorMessage(code) : (error instanceof Error ? error.message : "Google 연결에 실패했습니다."),
      "error"
    );
  } finally {
    setAuthBusy(false);
  }
}

/** 이메일 기반 로그인·회원가입·비밀번호 재설정 처리 (Compat SDK 우선, 미사용 시 REST API 폴백) */
export async function handleFirebaseAuthSubmit(mode) {
  const email = (dom.authEmailInput?.value || "").trim();
  const password = dom.authPasswordInput?.value || "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setCloudFeedback(dom.authFeedback, "올바른 이메일 주소를 입력해 주세요.", "error");
    dom.authEmailInput?.focus();
    return;
  }
  if (mode !== "reset" && password.length < 6) {
    setCloudFeedback(dom.authFeedback, "비밀번호는 6자 이상 입력해 주세요.", "error");
    dom.authPasswordInput?.focus();
    return;
  }

  setAuthBusy(true);
  setCloudFeedback(
    dom.authFeedback,
    mode === "signup" ? "회원가입 진행 중..." : mode === "reset" ? "비밀번호 재설정 메일 전송 중..." : "로그인 중...",
    ""
  );

  try {
    const sdkAuth = ensureFirebaseSdkAuth();
    if (sdkAuth) {
      if (mode === "reset") {
        await sdkAuth.sendPasswordResetEmail(email);
        setCloudFeedback(dom.authFeedback, `${email} 로 비밀번호 재설정 메일을 보냈습니다.`, "success");
        return;
      }
      const cred = mode === "signup"
        ? await sdkAuth.createUserWithEmailAndPassword(email, password)
        : await sdkAuth.signInWithEmailAndPassword(email, password);
      await syncSessionFromFirebaseUser(cred.user);
      if (dom.authPasswordInput) dom.authPasswordInput.value = "";
      setCloudFeedback(dom.authFeedback, "", "");
      setCloudFeedback(
        dom.fbSyncFeedback,
        mode === "signup"
          ? "회원가입 및 로그인 완료! 'Firebase에 저장'으로 현재 기록을 백업하세요."
          : "로그인되었습니다! '불러오기'로 다른 기기의 기록을 가져올 수 있습니다.",
        "success"
      );
      return;
    }

    if (mode === "reset") {
      await firebaseIdentityRequest("sendOobCode", { requestType: "PASSWORD_RESET", email });
      setCloudFeedback(dom.authFeedback, `${email} 로 비밀번호 재설정 메일을 보냈습니다.`, "success");
      return;
    }

    const endpoint = mode === "signup" ? "signUp" : "signInWithPassword";
    const data = await firebaseIdentityRequest(endpoint, {
      email,
      password,
      returnSecureToken: true
    });
    const lookedProviders = mode === "login" ? await refreshFirebaseProviders(data.idToken) : null;
    state.firebaseState.session = {
      uid: data.localId,
      email: data.email || email,
      displayName: data.displayName || "",
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + (Number(data.expiresIn || 3600) * 1000),
      providers: lookedProviders || ["password"]
    };
    saveFirebaseState();
    if (dom.authPasswordInput) dom.authPasswordInput.value = "";
    updateAuthUiState();
    setCloudFeedback(dom.authFeedback, "", "");
    setCloudFeedback(
      dom.fbSyncFeedback,
      mode === "signup"
        ? "회원가입 및 로그인 완료! 'Firebase에 저장'으로 현재 기록을 백업하세요."
        : "로그인되었습니다! '불러오기'로 다른 기기의 기록을 가져올 수 있습니다.",
      "success"
    );
  } catch (error) {
    setCloudFeedback(
      dom.authFeedback,
      error?.code ? mapFirebaseErrorMessage(error.code) : (error instanceof Error ? error.message : "이메일 인증에 실패했습니다."),
      "error"
    );
  } finally {
    setAuthBusy(false);
  }
}

/** Firestore REST API(PATCH)로 users/{uid} 문서에 로컬 백업 JSON 저장 및 403 권한 오류 안내 */
export async function saveToFirebaseCloud({ silent = false } = {}) {
  if (fbSyncBusy) return;
  const cfg = getActiveFirebaseConfig();
  const session = state.firebaseState?.session;
  if (!cfg || !session?.uid) return;

  fbSyncBusy = true;
  if (dom.fbSaveBtn) dom.fbSaveBtn.disabled = true;
  if (dom.fbLoadBtn) dom.fbLoadBtn.disabled = true;
  if (!silent) setCloudFeedback(dom.fbSyncFeedback, "Firebase 클라우드에 저장하는 중...", "");

  try {
    const idToken = await ensureFreshFirebaseIdToken();
    const uid = state.firebaseState.session.uid;
    const nowIso = new Date().toISOString();
    const payloadJson = JSON.stringify(buildCloudBackupPayload());
    if (payloadJson.length > 945000) {
      throw new Error("백업 크기가 Firestore 단일 문서 제한(약 950KB)을 초과했습니다. 클라우드 파일(.json) 백업을 이용해 주세요.");
    }
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}?updateMask.fieldPaths=payloadJson&updateMask.fieldPaths=updatedAt`;
    const res = await fetch(docUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fields: {
          payloadJson: { stringValue: payloadJson },
          updatedAt: { stringValue: nowIso }
        }
      })
    });
    const data = await safeParseJsonResponse(res);
    if (!res.ok) {
      if (res.status === 403) {
        throw new Error("Firestore 권한 거부(403). Firebase 설정 아래의 '보안 규칙'을 Firestore에 게시해 주세요.");
      }
      throw new Error(data?.error?.message || `Firebase 저장 실패 (HTTP ${res.status})`);
    }
    state.firebaseState.lastSyncAt = nowIso;
    saveFirebaseState();
    updateAuthUiState();
    if (!silent) {
      setCloudFeedback(dom.fbSyncFeedback, "Firebase 클라우드에 저장했습니다! 다른 기기에서 로그인해 바로 불러올 수 있습니다.", "success");
    }
  } catch (error) {
    if (!silent) {
      setCloudFeedback(dom.fbSyncFeedback, error instanceof Error ? error.message : "Firebase 저장 실패", "error");
    }
  } finally {
    fbSyncBusy = false;
    if (dom.fbSaveBtn) dom.fbSaveBtn.disabled = false;
    if (dom.fbLoadBtn) dom.fbLoadBtn.disabled = false;
  }
}

/** Firestore REST API(GET)로 users/{uid} 문서에서 백업 JSON 조회 및 로컬 반영 (404/403 처리) */
export async function loadFromFirebaseCloud({ silent = false } = {}) {
  if (fbSyncBusy) return;
  const cfg = getActiveFirebaseConfig();
  const session = state.firebaseState?.session;
  if (!cfg || !session?.uid) return;

  fbSyncBusy = true;
  if (dom.fbSaveBtn) dom.fbSaveBtn.disabled = true;
  if (dom.fbLoadBtn) dom.fbLoadBtn.disabled = true;
  if (!silent) setCloudFeedback(dom.fbSyncFeedback, "Firebase 클라우드에서 기록을 불러오는 중...", "");

  try {
    const idToken = await ensureFreshFirebaseIdToken();
    const uid = state.firebaseState.session.uid;
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    const res = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${idToken}` }
    });
    if (res.status === 404) {
      throw new Error("이 이메일 계정에 아직 저장된 클라우드 기록이 없습니다. 먼저 'Firebase에 저장'을 눌러 주세요.");
    }
    const data = await safeParseJsonResponse(res);
    if (!res.ok) {
      if (res.status === 403) {
        throw new Error("Firestore 권한 거부(403). Firebase 설정 아래의 '보안 규칙'을 Firestore에 게시해 주세요.");
      }
      throw new Error(data?.error?.message || `Firebase 불러오기 실패 (HTTP ${res.status})`);
    }
    const rawJson = data?.fields?.payloadJson?.stringValue;
    if (!rawJson) {
      throw new Error("저장된 기원 데이터 형식을 찾을 수 없습니다.");
    }
    const parsed = JSON.parse(rawJson);
    applyCloudBackupPayload(parsed, { merge: dom.fbMergeToggle?.checked !== false });
    state.firebaseState.lastSyncAt = data?.fields?.updatedAt?.stringValue || new Date().toISOString();
    saveFirebaseState();
    updateAuthUiState();
    if (!silent) {
      setCloudFeedback(dom.fbSyncFeedback, "Firebase 클라우드에서 기록을 불러와 반영했습니다!", "success");
    }
  } catch (error) {
    if (!silent) {
      setCloudFeedback(dom.fbSyncFeedback, error instanceof Error ? error.message : "Firebase 불러오기 실패", "error");
    }
  } finally {
    fbSyncBusy = false;
    if (dom.fbSaveBtn) dom.fbSaveBtn.disabled = false;
    if (dom.fbLoadBtn) dom.fbLoadBtn.disabled = false;
  }
}

/** 로컬 Firebase 세션 제거 및 Compat Auth SDK 로그아웃 */
export function logoutFirebaseUser() {
  if (!state.firebaseState) state.firebaseState = loadFirebaseState();
  state.firebaseState.session = null;
  saveFirebaseState();
  ensureFirebaseSdkAuth()?.signOut().catch(() => {});
  updateAuthUiState();
  setCloudFeedback(dom.fbSyncFeedback, "", "");
  setCloudFeedback(dom.authFeedback, "로그아웃되었습니다.", "");
}

/* ---------------- 통합 파일 백업 & 클라우드 모달 ---------------- */

/** 통합 백업 JSON을 파일 시스템 선택기(미지원 시 Blob 다운로드)로 로컬 저장 */
export async function saveIntegratedBackupFile({ feedbackEl = dom.cloudFileFeedback } = {}) {
  const payload = buildCloudBackupPayload();
  const jsonText = JSON.stringify(payload, null, 2);

  try {
    if (typeof window.showSaveFilePicker === "function") {
      const handle = await window.showSaveFilePicker({
        suggestedName: CLOUD_BACKUP_FILENAME,
        types: [{ description: "Teyvat Station Backup JSON", accept: { "application/json": [".json"] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(jsonText);
      await writable.close();
      setCloudFeedback(feedbackEl, "선택한 폴더(클라우드 드라이브 포함)에 통합 백업을 저장했습니다!", "success");
      return;
    }
  } catch (err) {
    if (err?.name === "AbortError") return;
  }

  const blob = new Blob([jsonText], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = CLOUD_BACKUP_FILENAME;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
  setCloudFeedback(feedbackEl, "통합 백업 파일(teyvat-station-backup.json)을 다운로드했습니다.", "success");
}

/** 사용자가 선택한 통합 백업 JSON 파일을 파싱해 로컬 데이터 복원 */
export async function loadIntegratedBackupFile(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    applyCloudBackupPayload(parsed, { merge: dom.cloudMergeToggle.checked });
    setCloudFeedback(dom.cloudFileFeedback, `${file.name} 백업을 성공적으로 복원했습니다!`, "success");
  } catch (error) {
    setCloudFeedback(
      dom.cloudFileFeedback,
      error instanceof SyntaxError ? "JSON 파일을 읽지 못했습니다." : error.message,
      "error"
    );
  } finally {
    dom.cloudFileLoadInput.value = "";
  }
}

/** 클라우드 모달 내부 탭(GitHub Gist / 파일 백업 등) 전환 */
export function switchCloudTab(tabName) {
  document.querySelectorAll(".cloud-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.cloudTab === tabName));
  });
  document.querySelectorAll(".cloud-panel").forEach((panel) => {
    panel.hidden = panel.dataset.cloudPanel !== tabName;
  });
}

/** 개인 클라우드 백업 모달 열기 */
export function openCloudDialog({ updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.cloudDialog);
  syncCloudInputsFromState();
  if (!dom.cloudDialog.open) {
    dom.cloudDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#cloud") {
    history.replaceState(null, "", "#cloud");
  }
}

/** 개인 클라우드 백업 모달 닫기 */
export function closeCloudDialog() {
  if (dom.cloudDialog.open) {
    dom.cloudDialog.close();
  }
  if (window.location.hash === "#cloud") {
    history.replaceState(null, "", "#wishes");
  }
}

/** 인증 모달, Firebase 설정/동기화, 클라우드 모달(Gist·파일 백업) 관련 DOM 이벤트 바인딩 */
export function bindCloudFirebaseEvents() {
  dom.authDialogClose?.addEventListener("click", closeAuthDialog);
  dom.authDialog?.addEventListener("click", (event) => {
    if (event.target === dom.authDialog) closeAuthDialog();
  });
  dom.authDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeAuthDialog();
  });
  dom.authForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    handleFirebaseAuthSubmit("login");
  });
  dom.authSignupBtn?.addEventListener("click", () => handleFirebaseAuthSubmit("signup"));
  dom.authResetBtn?.addEventListener("click", () => handleFirebaseAuthSubmit("reset"));
  dom.authGoogleBtn?.addEventListener("click", () => handleFirebaseGoogleAuth({ linkMode: false }));
  dom.authLinkGoogleBtn?.addEventListener("click", () => handleFirebaseGoogleAuth({ linkMode: true }));
  dom.authLogoutBtn?.addEventListener("click", logoutFirebaseUser);
  dom.fbSaveBtn?.addEventListener("click", () => saveToFirebaseCloud());
  dom.fbLoadBtn?.addEventListener("click", () => loadFromFirebaseCloud());
  dom.fbAutoSync?.addEventListener("change", () => {
    if (!state.firebaseState) state.firebaseState = loadFirebaseState();
    state.firebaseState.autoSync = dom.fbAutoSync.checked;
    saveFirebaseState();
  });
  dom.fbGoogleClientIdInput?.addEventListener("input", () => {
    if (!state.firebaseState) state.firebaseState = loadFirebaseState();
    state.firebaseState.config = {
      ...(state.firebaseState.config || { ...DEFAULT_FIREBASE_CONFIG }),
      googleClientId: dom.fbGoogleClientIdInput.value.trim()
    };
    saveFirebaseState();
  });
  dom.copyFbOriginBtn?.addEventListener("click", async () => {
    const originText = dom.fbCurrentOrigin?.textContent?.trim() || window.location.origin;
    try {
      await navigator.clipboard.writeText(originText);
      setCloudFeedback(dom.fbConfigFeedback, `승인된 원본 주소(${originText})를 복사했습니다!`, "success");
    } catch {
      setCloudFeedback(dom.fbConfigFeedback, `아래 주소를 직접 복사해 주세요: ${originText}`, "");
    }
  });
  dom.fbSaveConfigBtn?.addEventListener("click", () => {
    try {
      const parsed = parseFirebaseConfigText(dom.fbConfigInput?.value);
      if (!state.firebaseState) state.firebaseState = loadFirebaseState();
      state.firebaseState.config = parsed;
      saveFirebaseState();
      updateAuthUiState();
      setCloudFeedback(dom.fbConfigFeedback, `Firebase(${parsed.projectId}) 연결 설정을 저장했습니다! 이제 이메일 또는 Google 로그인을 사용할 수 있습니다.`, "success");
      if (dom.fbConfigDetails) dom.fbConfigDetails.open = false;
    } catch (error) {
      setCloudFeedback(dom.fbConfigFeedback, error instanceof Error ? error.message : "설정을 해석하지 못했습니다.", "error");
    }
  });
  dom.fbClearConfigBtn?.addEventListener("click", () => {
    state.firebaseState = { config: { ...DEFAULT_FIREBASE_CONFIG }, autoSync: true, session: null, lastSyncAt: "" };
    saveFirebaseState();
    if (dom.fbConfigInput) dom.fbConfigInput.value = "";
    if (dom.fbGoogleClientIdInput) dom.fbGoogleClientIdInput.value = "";
    updateAuthUiState();
    setCloudFeedback(dom.fbConfigFeedback, "저장된 Firebase 설정을 초기화했습니다.", "");
  });
  dom.copyFbRulesBtn?.addEventListener("click", () => {
    copyTextFromTextarea(dom.fbRulesCode, dom.copyFbRulesBtn, dom.fbRulesFeedback, "Firestore 보안 규칙을 복사했습니다!");
  });

  dom.openCloudBtn.addEventListener("click", () => openCloudDialog());
  document.getElementById("cloud-goto-auth-btn")?.addEventListener("click", () => openAuthDialog());
  dom.cloudDialogClose.addEventListener("click", closeCloudDialog);
  dom.cloudDialog.addEventListener("click", (event) => {
    if (event.target === dom.cloudDialog) closeCloudDialog();
  });
  dom.cloudDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeCloudDialog();
  });
  document.querySelectorAll(".cloud-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchCloudTab(tab.dataset.cloudTab));
  });
  dom.ghTokenToggleBtn.addEventListener("click", () => {
    const hidden = dom.ghTokenInput.type === "password";
    dom.ghTokenInput.type = hidden ? "text" : "password";
    dom.ghTokenToggleBtn.textContent = hidden ? "숨기기" : "보기";
  });
  dom.ghRememberToken.addEventListener("change", () => {
    state.cloudSettings.ghToken = dom.ghTokenInput.value.trim();
    saveCloudSettings();
  });
  dom.ghAutoSync.addEventListener("change", () => {
    state.cloudSettings.ghAutoSync = dom.ghAutoSync.checked;
    state.cloudSettings.ghToken = dom.ghTokenInput.value.trim();
    if (dom.settingsGhAutoSync) dom.settingsGhAutoSync.checked = state.cloudSettings.ghAutoSync;
    saveCloudSettings();
  });
  dom.ghSaveBtn.addEventListener("click", () => saveToGitHubGist());
  dom.ghLoadBtn.addEventListener("click", loadFromGitHubGist);
  dom.ghDisconnectBtn.addEventListener("click", () => {
    state.cloudSettings.ghToken = "";
    state.cloudSettings.ghGistId = "";
    state.cloudSettings.ghAutoSync = false;
    dom.ghTokenInput.value = "";
    dom.ghGistIdInput.value = "";
    dom.ghAutoSync.checked = false;
    if (dom.settingsGhAutoSync) dom.settingsGhAutoSync.checked = false;
    saveCloudSettings();
    setCloudFeedback(dom.ghFeedback, "저장된 GitHub 토큰과 Gist 연결 정보를 지웠습니다.", "");
  });
  dom.cloudFileSaveBtn.addEventListener("click", () => saveIntegratedBackupFile());
  dom.cloudFileLoadInput.addEventListener("change", () => loadIntegratedBackupFile(dom.cloudFileLoadInput.files[0]));
}
