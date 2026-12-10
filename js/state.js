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

export const hooks = {};

export function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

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

export function loadBannerArtCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(BANNER_ART_CACHE_KEY) || "null");
    return raw && typeof raw === "object" ? raw : null;
  } catch {
    return null;
  }
}

export function saveBannerArtCache() {
  if (!state.bannerArtCache) return;
  try {
    localStorage.setItem(BANNER_ART_CACHE_KEY, JSON.stringify(state.bannerArtCache));
  } catch {
    // Ignore storage quota failure
  }
}

export const state = {
  characters: [],
  characterIconMap: new Map(),
  weaponIconMap: new Map(),
  weaponById: new Map(),
  latestWeapons: [],
  bannerArtCache: loadBannerArtCache(),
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
  favorites: loadFavorites(),
  showFavoritesOnly: false,
  wishStore: loadWishStore(),
  ownedStore: loadOwnedStore(),
  cloudSettings: loadCloudSettings(),
  firebaseState: null,
  siteFirebaseConfig: null,
  autoCloudSyncTimer: null,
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

export function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
    hooks.scheduleAutoCloudSync?.();
  } catch (error) {
    console.error("명단 저장 실패", error);
  }
}

export function saveWishStore() {
  try {
    localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(state.wishStore));
    hooks.scheduleAutoCloudSync?.();
  } catch (error) {
    console.error("기원 기록 로컬 저장 실패", error);
    setWishFeedback("브라우저 저장 공간이 부족하여 일부 기록을 저장하지 못했습니다.", "error");
  }
}

export function saveOwnedStore() {
  try {
    localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(state.ownedStore));
    hooks.scheduleAutoCloudSync?.();
  } catch (error) {
    console.error("보유 캐릭터 저장 실패", error);
  }
}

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

export function saveFirebaseState() {
  if (!state.firebaseState) return;
  try {
    localStorage.setItem(FIREBASE_STORAGE_KEY, JSON.stringify(state.firebaseState));
  } catch {
    // Ignore storage quota errors for auth metadata
  }
}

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

export function saveCalcState() {
  try {
    localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(state.calcState));
  } catch {
    // Ignore storage quota issues
  }
}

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

export function saveRedeemState() {
  try {
    localStorage.setItem(REDEEM_STORAGE_KEY, JSON.stringify(state.redeemState));
  } catch {
    // Ignore storage quota failure
  }
}

export function activeOwnedAccountKey() {
  const uid = state.wishStore.activeUid;
  if (uid && uid !== "sample") return uid;
  return "default";
}

export function getOwnedRosterMap(accountKey = activeOwnedAccountKey()) {
  if (!state.ownedStore[accountKey] || typeof state.ownedStore[accountKey] !== "object") {
    state.ownedStore[accountKey] = {};
  }
  return state.ownedStore[accountKey];
}
