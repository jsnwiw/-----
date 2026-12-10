/**
 * @fileoverview 전역 상태(state), 모듈 간 순환 참조 방지용 훅(hooks), localStorage 읽기/쓰기 함수 관리 모듈.
 */

import {
  BANNER_ART_CACHE_KEY,
  CALC_STORAGE_KEY,
  CLOUD_STORAGE_KEY,
  DEFAULT_FIREBASE_CONFIG,
  FAVORITES_KEY,
  FIREBASE_STORAGE_KEY,
  OWNED_STORAGE_KEY,
  REDEEM_STORAGE_KEY,
  WISHES_STORAGE_KEY
} from "./constants.js";
import { dom, setWishFeedback } from "./dom.js";
import { repairMojibakeText } from "./utils.js";

/** 모듈 간 지연 바인딩을 위한 콜백 레지스트리 (app.js에서 초기화 시 등록) */
export const hooks = {};

/**
 * localStorage에서 즐겨찾기 캐릭터 ID 목록을 불러옵니다.
 * @returns {Set<string>}
 */
export function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

/**
 * localStorage에서 계정별 기원 기록 저장소를 불러옵니다.
 * 레거시 `sample` 계정을 제거하고 인코딩이 깨진(Mojibake) 이름/아이템 유형 문자열을 자동 복구합니다.
 * @returns {{ activeUid: string, accounts: Record<string, any> }}
 */
export function loadWishStore() {
  try {
    const raw = localStorage.getItem(WISHES_STORAGE_KEY);
    if (!raw) return { activeUid: "", accounts: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.accounts) {
      return { activeUid: "", accounts: {} };
    }
    let changed = false;
    if (parsed.accounts.sample) {
      delete parsed.accounts.sample;
      if (parsed.activeUid === "sample") {
        parsed.activeUid = Object.keys(parsed.accounts)[0] || "";
      }
      changed = true;
    }
    Object.values(parsed.accounts).forEach((account) => {
      [account?.items, account?.list].forEach((arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((item) => {
          if (!item || typeof item !== "object") return;
          const fixedName = repairMojibakeText(item.name);
          if (fixedName !== item.name) {
            item.name = fixedName;
            changed = true;
          }
          const fixedType = repairMojibakeText(item.itemType);
          if (fixedType !== item.itemType) {
            item.itemType = fixedType;
            changed = true;
          }
          const fixedRawType = repairMojibakeText(item.item_type);
          if (fixedRawType !== item.item_type) {
            item.item_type = fixedRawType;
            changed = true;
          }
        });
      });
    });
    if (changed) {
      localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return { activeUid: "", accounts: {} };
  }
}

/**
 * localStorage에서 계정별 보유 캐릭터 로스터 데이터를 불러옵니다.
 * @returns {Record<string, Record<string, any>>}
 */
export function loadOwnedStore() {
  try {
    const raw = localStorage.getItem(OWNED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * localStorage에서 클라우드(GitHub Gist)·프록시·설치 경로·동기화 옵션을 불러옵니다.
 * @returns {object}
 */
export function loadCloudSettings() {
  try {
    const raw = localStorage.getItem(CLOUD_STORAGE_KEY);
    if (!raw) {
      return { ghToken: "", ghGistId: "", ghAutoSync: false, wishProxyUrl: "", installPath: "", lastEnkaUid: "", mergeWishes: true, autoSyncOwned: true, lastSyncAt: "" };
    }
    const parsed = JSON.parse(raw);
    return {
      ghToken: String(parsed?.ghToken || ""),
      ghGistId: String(parsed?.ghGistId || ""),
      ghAutoSync: Boolean(parsed?.ghAutoSync),
      wishProxyUrl: String(parsed?.wishProxyUrl || ""),
      installPath: String(parsed?.installPath || ""),
      lastEnkaUid: String(parsed?.lastEnkaUid || ""),
      mergeWishes: parsed?.mergeWishes !== undefined ? Boolean(parsed.mergeWishes) : true,
      autoSyncOwned: parsed?.autoSyncOwned !== undefined ? Boolean(parsed.autoSyncOwned) : true,
      lastSyncAt: String(parsed?.lastSyncAt || "")
    };
  } catch {
    return { ghToken: "", ghGistId: "", ghAutoSync: false, wishProxyUrl: "", installPath: "", lastEnkaUid: "", mergeWishes: true, autoSyncOwned: true, lastSyncAt: "" };
  }
}

/**
 * localStorage에서 Firebase 인증 세션 및 프로젝트 설정 상태를 불러옵니다.
 * 설정이 없으면 기본 프로젝트 설정(DEFAULT_FIREBASE_CONFIG)으로 폴백합니다.
 * @returns {object}
 */
export function loadFirebaseState() {
  try {
    const raw = JSON.parse(localStorage.getItem(FIREBASE_STORAGE_KEY) || "null");
    if (!raw || typeof raw !== "object") {
      return { config: { ...DEFAULT_FIREBASE_CONFIG }, autoSync: true, session: null, lastSyncAt: "" };
    }
    return {
      config: raw.config?.apiKey && raw.config?.projectId
        ? {
            apiKey: String(raw.config.apiKey || ""),
            authDomain: String(raw.config.authDomain || `${raw.config.projectId}.firebaseapp.com`),
            projectId: String(raw.config.projectId || ""),
            googleClientId: String(raw.config.googleClientId || "")
          }
        : { ...DEFAULT_FIREBASE_CONFIG },
      autoSync: raw.autoSync !== undefined ? Boolean(raw.autoSync) : true,
      session: raw.session?.email && raw.session?.uid ? raw.session : null,
      lastSyncAt: String(raw.lastSyncAt || "")
    };
  } catch {
    return { config: { ...DEFAULT_FIREBASE_CONFIG }, autoSync: true, session: null, lastSyncAt: "" };
  }
}

/**
 * localStorage에서 동적 배너 아트워크 캐시를 불러옵니다.
 * @returns {object|null}
 */
export function loadBannerArtCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(BANNER_ART_CACHE_KEY) || "null");
    return raw && typeof raw === "object" ? raw : null;
  } catch {
    return null;
  }
}

/**
 * 현재 state.bannerArtCache를 localStorage에 저장합니다.
 */
export function saveBannerArtCache() {
  if (!state.bannerArtCache) return;
  try {
    localStorage.setItem(BANNER_ART_CACHE_KEY, JSON.stringify(state.bannerArtCache));
  } catch {
    // Ignore storage quota failure
  }
}

/** 애플리케이션 전역 런타임 상태 객체 */
export const state = {
  // 도감·아이콘·배너 아트 캐시
  characters: [],
  characterIconMap: new Map(),
  weaponIconMap: new Map(),
  weaponById: new Map(),
  latestWeapons: [],
  bannerArtCache: loadBannerArtCache(),
  // Enka 프로필 및 위젯/빌드 카드 상태
  enkaProfile: null,
  bannerCountdownServer: "asia",
  luckCommunityCache: null,
  buildCardState: {
    mode: "manual",
    theme: "starlight",
    charId: "",
    enkaIndex: 0,
    nickname: "",
    level: 90,
    constellation: 0,
    weaponName: "",
    weaponLevel: 90,
    weaponRefine: 1,
    hp: 18500,
    atk: 2150,
    def: 780,
    em: 120,
    cr: 72.5,
    cd: 185.0,
    er: 135.0,
    elemDmg: 46.6,
    artifactSet: "4세트",
    artifacts: []
  },
  // 영속화 저장소 및 동기화 상태
  favorites: loadFavorites(),
  showFavoritesOnly: false,
  wishStore: loadWishStore(),
  ownedStore: loadOwnedStore(),
  cloudSettings: loadCloudSettings(),
  firebaseState: null,
  siteFirebaseConfig: null,
  autoCloudSyncTimer: null,
  // 보유 로스터 & 기원 대시보드 UI 필터/페이지네이션 상태
  ownedViewMode: "owned",
  ownedRankFilter: "",
  enAvatarKeyMap: null,
  currentAnalysis: null,
  selectedRankFilter: "",
  pulledViewMode: "five",
  timelineViewMode: "month",
  selectedTimelineKey: "",
  wishCurrentPage: 1,
  activeImportAbortController: null,
  deferredInstallPrompt: null,
  detectedServerMode: "",
  // 테마 및 공유 카드·계산기·리딤 코드 상태
  shareCardTheme: "parchment",
  themePreference: "light",
  nationPreference: "default",
  dayPhasePreference: "auto",
  calcState: {
    mode: "char",
    primogems: 1600,
    fates: 10,
    starglitter: 0,
    days: 0,
    welkin: false,
    charTarget: 1,
    charPity: 0,
    charGuaranteed: false,
    charCr: -1,
    weaponTarget: 1,
    weaponPity: 0,
    weaponFate: false,
    weaponPromoGuaranteed: false
  },
  redeemState: {
    usedCodes: [],
    customCodes: [],
    cachedLive: [],
    fetchedAt: ""
  }
};

/** 즐겨찾기 목록을 저장하고 자동 클라우드 동기화를 예약합니다. */
export function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
    hooks.scheduleAutoCloudSync?.();
  } catch (error) {
    console.error("명단 저장 실패", error);
  }
}

/** 기원 기록 저장소를 저장하고 자동 클라우드 동기화를 예약합니다. */
export function saveWishStore() {
  try {
    localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(state.wishStore));
    hooks.scheduleAutoCloudSync?.();
  } catch (error) {
    console.error("기원 기록 로컬 저장 실패", error);
    setWishFeedback("브라우저 저장 공간이 부족하여 일부 기록을 저장하지 못했습니다.", "error");
  }
}

/** 보유 캐릭터 로스터를 저장하고 자동 클라우드 동기화를 예약합니다. */
export function saveOwnedStore() {
  try {
    localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(state.ownedStore));
    hooks.scheduleAutoCloudSync?.();
  } catch (error) {
    console.error("보유 캐릭터 저장 실패", error);
  }
}

/** 클라우드/프록시/설치 경로 설정을 localStorage에 저장합니다. */
export function saveCloudSettings() {
  try {
    const toStore = {
      ghToken: dom.ghRememberToken?.checked ? state.cloudSettings.ghToken : "",
      ghGistId: state.cloudSettings.ghGistId,
      ghAutoSync: state.cloudSettings.ghAutoSync,
      wishProxyUrl: state.cloudSettings.wishProxyUrl,
      installPath: state.cloudSettings.installPath,
      lastEnkaUid: state.cloudSettings.lastEnkaUid,
      mergeWishes: state.cloudSettings.mergeWishes,
      autoSyncOwned: state.cloudSettings.autoSyncOwned,
      lastSyncAt: state.cloudSettings.lastSyncAt
    };
    localStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage error for optional settings
  }
}

/** Firebase 인증 및 동기화 메타데이터를 localStorage에 저장합니다. */
export function saveFirebaseState() {
  if (!state.firebaseState) return;
  try {
    localStorage.setItem(FIREBASE_STORAGE_KEY, JSON.stringify(state.firebaseState));
  } catch {
    // Ignore storage quota errors for auth metadata
  }
}

/** 기원 확률 계산기 입력 상태를 localStorage에서 복원합니다. */
export function loadCalcState() {
  try {
    const saved = JSON.parse(localStorage.getItem(CALC_STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      state.calcState = {
        ...state.calcState,
        ...saved,
        mode: ["char", "weapon", "both"].includes(saved.mode) ? saved.mode : "char"
      };
    }
  } catch {
    // Ignore malformed calculator cache
  }
}

/** 기원 확률 계산기 입력 상태를 localStorage에 저장합니다. */
export function saveCalcState() {
  try {
    localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(state.calcState));
  } catch {
    // Ignore storage quota issues
  }
}

/** 리딤 코드 사용 이력 및 사용자 추가 코드를 localStorage에서 복원합니다. */
export function loadRedeemState() {
  try {
    const raw = JSON.parse(localStorage.getItem(REDEEM_STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      state.redeemState = {
        usedCodes: Array.isArray(raw.usedCodes) ? raw.usedCodes : [],
        customCodes: Array.isArray(raw.customCodes) ? raw.customCodes : [],
        cachedLive: Array.isArray(raw.cachedLive) ? raw.cachedLive : [],
        fetchedAt: String(raw.fetchedAt || "")
      };
    }
  } catch {
    // Ignore malformed redeem store
  }
}

/** 리딤 코드 상태를 localStorage에 저장합니다. */
export function saveRedeemState() {
  try {
    localStorage.setItem(REDEEM_STORAGE_KEY, JSON.stringify(state.redeemState));
  } catch {
    // Ignore storage quota failure
  }
}

/**
 * 현재 활성화된 보유 캐릭터 계정 키를 반환합니다. (활성 UID가 없거나 sample이면 "default")
 * @returns {string}
 */
export function activeOwnedAccountKey() {
  const uid = state.wishStore.activeUid;
  if (uid && uid !== "sample") return uid;
  return "default";
}

/**
 * 지정한 계정의 보유 캐릭터 맵 객체를 반환하며, 없으면 빈 객체로 초기화합니다.
 * @param {string} [accountKey]
 * @returns {Record<string, any>}
 */
export function getOwnedRosterMap(accountKey = activeOwnedAccountKey()) {
  if (!state.ownedStore[accountKey] || typeof state.ownedStore[accountKey] !== "object") {
    state.ownedStore[accountKey] = {};
  }
  return state.ownedStore[accountKey];
}
