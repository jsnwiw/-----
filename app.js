const YATTA_API_BASE = "https://gi.yatta.moe/api/v2/kr";
const YATTA_ASSET_BASE = "https://gi.yatta.moe/assets/UI";
const ENKA_ASSET_BASE = "https://enka.network/ui";
const PRIMARY_API_BASE = "https://genshin-db-api.vercel.app/api/v5";
const FALLBACK_API_BASE = "https://genshin.jmp.blue";
const LANG = "ko";

const YATTA_ELEMENTS = {
  Ice: "얼음",
  Wind: "바람",
  Electric: "번개",
  Water: "물",
  Fire: "불",
  Rock: "바위",
  Grass: "풀"
};

const YATTA_WEAPONS = {
  WEAPON_SWORD_ONE_HAND: "한손검",
  WEAPON_CATALYST: "법구",
  WEAPON_CLAYMORE: "양손검",
  WEAPON_BOW: "활",
  WEAPON_POLE: "장병기"
};

const YATTA_REGIONS = {
  MONDSTADT: "몬드",
  LIYUE: "리월",
  INAZUMA: "이나즈마",
  SUMERU: "수메르",
  FONTAINE: "폰타인",
  NATLAN: "나타",
  SNEZHNAYA: "스네즈나야",
  SNEZHNAYA_STAR: "스네즈나야",
  NODKRAI: "노드크라이",
  NODKRAI_ZIBAI: "노드크라이",
  FATUI: "우인단",
  RANGER: "이세계",
  OMNI_SCOURGE: "심연",
  MAINACTOR: "티바트",
  HVISION: "티바트"
};
const FAVORITES_KEY = "teyvat-archive-favorites";
const WISHES_STORAGE_KEY = "teyvat-station-wishes-v1";
const OWNED_STORAGE_KEY = "teyvat-station-owned-v1";
const CLOUD_STORAGE_KEY = "teyvat-station-cloud-v1";
const FIREBASE_STORAGE_KEY = "teyvat-station-firebase-v1";
const CALC_STORAGE_KEY = "teyvat-station-calc-v1";
const THEME_STORAGE_KEY = "teyvat-station-theme-v1";
const REDEEM_STORAGE_KEY = "teyvat-station-redeem-v1";
const CAPTURING_RADIANCE_START = "2024-08-28 00:00:00";

const GENSHIN_VERSION_DATES = [
  { version: "1.0", start: "2020-09-28" },
  { version: "1.1", start: "2020-11-11" },
  { version: "1.2", start: "2020-12-23" },
  { version: "1.3", start: "2021-02-03" },
  { version: "1.4", start: "2021-03-17" },
  { version: "1.5", start: "2021-04-28" },
  { version: "1.6", start: "2021-06-09" },
  { version: "2.0", start: "2021-07-21" },
  { version: "2.1", start: "2021-09-01" },
  { version: "2.2", start: "2021-10-13" },
  { version: "2.3", start: "2021-11-24" },
  { version: "2.4", start: "2022-01-05" },
  { version: "2.5", start: "2022-02-16" },
  { version: "2.6", start: "2022-03-30" },
  { version: "2.7", start: "2022-05-31" },
  { version: "2.8", start: "2022-07-13" },
  { version: "3.0", start: "2022-08-24" },
  { version: "3.1", start: "2022-09-28" },
  { version: "3.2", start: "2022-11-02" },
  { version: "3.3", start: "2022-12-07" },
  { version: "3.4", start: "2023-01-18" },
  { version: "3.5", start: "2023-03-01" },
  { version: "3.6", start: "2023-04-12" },
  { version: "3.7", start: "2023-05-24" },
  { version: "3.8", start: "2023-07-05" },
  { version: "4.0", start: "2023-08-16" },
  { version: "4.1", start: "2023-09-27" },
  { version: "4.2", start: "2023-11-08" },
  { version: "4.3", start: "2023-12-20" },
  { version: "4.4", start: "2024-01-31" },
  { version: "4.5", start: "2024-03-13" },
  { version: "4.6", start: "2024-04-24" },
  { version: "4.7", start: "2024-06-05" },
  { version: "4.8", start: "2024-07-17" },
  { version: "5.0", start: "2024-08-28" },
  { version: "5.1", start: "2024-10-09" },
  { version: "5.2", start: "2024-11-20" },
  { version: "5.3", start: "2025-01-01" },
  { version: "5.4", start: "2025-02-12" },
  { version: "5.5", start: "2025-03-26" },
  { version: "5.6", start: "2025-05-07" },
  { version: "5.7", start: "2025-06-18" },
  { version: "5.8", start: "2025-07-30" }
];
const CLOUD_BACKUP_FILENAME = "teyvat-station-backup.json";
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyA345FG2Kzx5Q6M62lN-4UOAafnQnJySAY",
  authDomain: "genshin-tracker-384f3.firebaseapp.com",
  projectId: "genshin-tracker-384f3",
  googleClientId: "906500222679-me0adln7org5eb18sri63b9mp7nj9b6i.apps.googleusercontent.com"
};
const PAGE_SIZE = 10;

const WISH_POOLS = {
  "301": {
    label: "캐릭터 이벤트 기원",
    shortLabel: "캐릭터 이벤트",
    sub: "캐릭터 이벤트 기원",
    bannerImage: "./assets/banner-char.png",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 1
  },
  "302": {
    label: "무기 이벤트 기원",
    shortLabel: "무기 이벤트",
    sub: "신의 주조",
    bannerImage: "./assets/banner-weapon.png",
    hardPity: 80,
    softPity: 63,
    costPerPull: 160,
    order: 2
  },
  "200": {
    label: "상시 기원",
    shortLabel: "상시 기원",
    sub: "세상 여행",
    bannerImage: "./assets/banner-standard.png",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 3
  },
  "500": {
    label: "묶음 기원",
    shortLabel: "묶음 기원",
    sub: "아득한 바람의 시",
    bannerImage: "./assets/banner-chronicled.png",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 4
  },
  "100": {
    label: "초보자 기원",
    shortLabel: "초보자 기원",
    sub: "초행자의 추천",
    bannerImage: "./assets/banner-standard.png",
    hardPity: 20,
    softPity: 10,
    costPerPull: 128,
    order: 5
  }
};

const STANDARD_5STAR_NAMES = new Set([
  "진", "다이루크", "모나", "각청", "치치", "타이나리", "데히야", "유메미즈키 미즈키", "미즈키",
  "jean", "diluc", "mona", "keqing", "qiqi", "tighnari", "dehya", "yumemizuki mizuki"
]);

const WISH_API_HOSTS = {
  "hk4e-api-os.hoyoverse.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "hk4e-api-os.mihoyo.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "public-operation-hk4e-sg.hoyoverse.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "hk4e-api.mihoyo.com": "https://public-operation-hk4e.mihoyo.com/",
  "public-operation-hk4e.mihoyo.com": "https://public-operation-hk4e.mihoyo.com/"
};

const WISH_WEBVIEW_HOSTS = new Set([
  "gs.hoyoverse.com",
  "webstatic-sea.hoyoverse.com",
  "webstatic.hoyoverse.com",
  "webstatic.mihoyo.com",
  "webstatic-sea.mihoyo.com"
]);

const WISH_API_QUERY_KEYS = [
  "authkey", "authkey_ver", "sign_type", "auth_appid", "game_biz", "region",
  "game_uid", "device_type", "plat_type", "platform", "lang", "timezone", "timestamp"
];
const WISH_GACHA_TYPES = ["301", "302", "200", "500", "100"];

// DOM references — Characters & Account
const grid = document.querySelector("#character-grid");
const searchInput = document.querySelector("#search");
const elementFilter = document.querySelector("#element-filter");
const weaponFilter = document.querySelector("#weapon-filter");
const favoriteToggle = document.querySelector("#favorites-toggle");
const resultsLabel = document.querySelector("#results-label");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyCopy = document.querySelector("#empty-copy");
const retryButton = document.querySelector("#retry-button");
const dialog = document.querySelector("#character-dialog");
const dialogContent = document.querySelector("#dialog-content");
const apiStatus = document.querySelector("#api-status");
const statusDot = document.querySelector(".status-dot");
const accountForm = document.querySelector("#account-form");
const accountUid = document.querySelector("#account-uid");
const accountSubmit = document.querySelector("#account-submit");
const accountFeedback = document.querySelector("#account-feedback");
const accountProfile = document.querySelector("#account-profile");
const accountCharacterGrid = document.querySelector("#account-character-grid");
const accountEmpty = document.querySelector("#account-empty");

// DOM references — Owned Account Roster
const syncOwnedFromWishesBtn = document.querySelector("#sync-owned-from-wishes");
const goodImportFile = document.querySelector("#good-import-file");
const clearOwnedBtn = document.querySelector("#clear-owned-btn");
const ownedFeedback = document.querySelector("#owned-feedback");
const ownedElementFilter = document.querySelector("#owned-element-filter");
const ownedSearch = document.querySelector("#owned-search");
const ownedCharacterGrid = document.querySelector("#owned-character-grid");
const ownedEmptyState = document.querySelector("#owned-empty-state");
const ownedGotoImportBtn = document.querySelector("#owned-goto-import-btn");
const ownedShowAllBtn = document.querySelector("#owned-show-all-btn");

// DOM references — Cloud Backup Modal
const openCloudBtn = document.querySelector("#open-cloud-btn");
const openSettingsBtn = document.querySelector("#open-settings-btn");
const settingsDialog = document.querySelector("#settings-dialog");
const settingsDialogClose = document.querySelector("#settings-dialog-close");
const settingsInstallPath = document.querySelector("#settings-install-path");
const settingsProxyUrl = document.querySelector("#settings-proxy-url");
const settingsMergeWishes = document.querySelector("#settings-merge-wishes");
const settingsAutoSyncOwned = document.querySelector("#settings-auto-sync-owned");
const settingsGeneralFeedback = document.querySelector("#settings-general-feedback");
const settingsFirebaseStatus = document.querySelector("#settings-firebase-status");
const settingsGithubStatus = document.querySelector("#settings-github-status");
const settingsMobileStatus = document.querySelector("#settings-mobile-status");
const settingsGotoAuthBtn = document.querySelector("#settings-goto-auth-btn");
const settingsGotoCloudBtn = document.querySelector("#settings-goto-cloud-btn");
const settingsGotoMobileBtn = document.querySelector("#settings-goto-mobile-btn");
const settingsFbAutoSync = document.querySelector("#settings-fb-auto-sync");
const settingsGhAutoSync = document.querySelector("#settings-gh-auto-sync");
const settingsAccountFeedback = document.querySelector("#settings-account-feedback");
const settingsDataSummary = document.querySelector("#settings-data-summary");
const settingsExportBackupBtn = document.querySelector("#settings-export-backup-btn");
const settingsImportBackupInput = document.querySelector("#settings-import-backup-input");
const settingsRefreshSwBtn = document.querySelector("#settings-refresh-sw-btn");
const settingsEnvLabel = document.querySelector("#settings-env-label");
const settingsCatalogLabel = document.querySelector("#settings-catalog-label");
const settingsClearWishesBtn = document.querySelector("#settings-clear-wishes-btn");
const settingsClearOwnedBtn = document.querySelector("#settings-clear-owned-btn");
const settingsResetAllBtn = document.querySelector("#settings-reset-all-btn");
const settingsDataFeedback = document.querySelector("#settings-data-feedback");
const openAuthBtn = document.querySelector("#open-auth-btn");
const authBtnLabel = document.querySelector("#auth-btn-label");
const authDialog = document.querySelector("#auth-dialog");
const authDialogClose = document.querySelector("#auth-dialog-close");
const authForm = document.querySelector("#auth-form");
const authEmailInput = document.querySelector("#auth-email");
const authPasswordInput = document.querySelector("#auth-password");
const authLoginBtn = document.querySelector("#auth-login-btn");
const authSignupBtn = document.querySelector("#auth-signup-btn");
const authResetBtn = document.querySelector("#auth-reset-btn");
const authGoogleBtn = document.querySelector("#auth-google-btn");
const authFeedback = document.querySelector("#auth-feedback");
const authSignedInPanel = document.querySelector("#auth-signed-in-panel");
const authAccountBadge = document.querySelector("#auth-account-badge");
const fbMergeToggle = document.querySelector("#fb-merge-toggle");
const fbAutoSync = document.querySelector("#fb-auto-sync");
const fbSaveBtn = document.querySelector("#fb-save-btn");
const fbLoadBtn = document.querySelector("#fb-load-btn");
const authLinkGoogleBtn = document.querySelector("#auth-link-google-btn");
const authLogoutBtn = document.querySelector("#auth-logout-btn");
const fbSyncFeedback = document.querySelector("#fb-sync-feedback");
const fbConfigDetails = document.querySelector("#fb-config-details");
const fbConfigStatus = document.querySelector("#fb-config-status");
const fbCurrentOrigin = document.querySelector("#fb-current-origin");
const copyFbOriginBtn = document.querySelector("#copy-fb-origin-btn");
const fbConfigInput = document.querySelector("#fb-config-input");
const fbGoogleClientIdInput = document.querySelector("#fb-google-client-id");
const fbSaveConfigBtn = document.querySelector("#fb-save-config-btn");
const fbClearConfigBtn = document.querySelector("#fb-clear-config-btn");
const fbConfigFeedback = document.querySelector("#fb-config-feedback");
const fbRulesCode = document.querySelector("#fb-rules-code");
const copyFbRulesBtn = document.querySelector("#copy-fb-rules-btn");
const fbRulesFeedback = document.querySelector("#fb-rules-feedback");
const installAppBtn = document.querySelector("#install-app-btn");
const openMobileBtn = document.querySelector("#open-mobile-btn");
const mobileDialog = document.querySelector("#mobile-dialog");
const mobileDialogClose = document.querySelector("#mobile-dialog-close");
const mobileAppUrlInput = document.querySelector("#mobile-app-url");
const copyMobileUrlBtn = document.querySelector("#copy-mobile-url-btn");
const shareMobileUrlBtn = document.querySelector("#share-mobile-url-btn");
const mobileInstallBtn = document.querySelector("#mobile-install-btn");
const mobileCopyFeedback = document.querySelector("#mobile-copy-feedback");
const cloudDialog = document.querySelector("#cloud-dialog");
const cloudDialogClose = document.querySelector("#cloud-dialog-close");
const cloudLocalSummary = document.querySelector("#cloud-local-summary");
const cloudMergeToggle = document.querySelector("#cloud-merge-toggle");
const ghTokenInput = document.querySelector("#gh-token");
const ghTokenToggleBtn = document.querySelector("#gh-token-toggle");
const ghGistIdInput = document.querySelector("#gh-gist-id");
const ghRememberToken = document.querySelector("#gh-remember-token");
const ghAutoSync = document.querySelector("#gh-auto-sync");
const ghSaveBtn = document.querySelector("#gh-save-btn");
const ghLoadBtn = document.querySelector("#gh-load-btn");
const ghDisconnectBtn = document.querySelector("#gh-disconnect-btn");
const ghFeedback = document.querySelector("#gh-feedback");
const cloudFileSaveBtn = document.querySelector("#cloud-file-save-btn");
const cloudFileLoadInput = document.querySelector("#cloud-file-load-input");
const cloudFileFeedback = document.querySelector("#cloud-file-feedback");

// DOM references — Wish Tracker & #import Modal
const importDialog = document.querySelector("#import-dialog");
const importDialogClose = document.querySelector("#import-dialog-close");
const topbarResetBtn = document.querySelector("#topbar-reset-btn");
const openImportBtn = document.querySelector("#open-import-btn");
const emptyImportBtn = document.querySelector("#empty-import-btn");
const fileOriginNotice = document.querySelector("#file-origin-notice");
const httpsCorsNotice = document.querySelector("#https-cors-notice");
const localServerBox = document.querySelector("#local-server-box");
const autoExtractImportBtn = document.querySelector("#auto-extract-import-btn");

const wishProfileBar = document.querySelector("#wish-profile-bar");
const wishUidBadge = document.querySelector("#wish-uid-badge");
const wishAccountSelectWrap = document.querySelector("#wish-account-select-wrap");
const wishAccountSelect = document.querySelector("#wish-account-select");
const wishLastUpdated = document.querySelector("#wish-last-updated");
const wishStatusCaption = document.querySelector("#wish-status-caption");
const wishFeedback = document.querySelector("#wish-feedback");
const wishEmptyState = document.querySelector("#wish-empty-state");
const wishContent = document.querySelector("#wish-content");
const exportUigfBtn = document.querySelector("#export-uigf-btn");
const clearWishesBtn = document.querySelector("#clear-wishes");
const footerSep = document.querySelector("#footer-sep");

const wishPoolSummary = document.querySelector("#wish-pool-summary");
const wishPulledCount = document.querySelector("#wish-pulled-count");
const wishPulledGrid = document.querySelector("#wish-pulled-grid");
const wishPulledEmpty = document.querySelector("#wish-pulled-empty");
const wishPityDist = document.querySelector("#wish-pity-dist");
const wishDistAvg = document.querySelector("#wish-dist-avg");
const wishDistPeak = document.querySelector("#wish-dist-peak");
const wishPoolFilter = document.querySelector("#wish-pool-filter");
const wishTypeFilter = document.querySelector("#wish-type-filter");
const wishSearch = document.querySelector("#wish-search");
const wishFilteredCount = document.querySelector("#wish-filtered-count");
const wishRows = document.querySelector("#wish-rows");
const wishEmptyResults = document.querySelector("#wish-empty-results");
const wishPagination = document.querySelector("#wish-pagination");
const wishPrevPage = document.querySelector("#wish-prev-page");
const wishNextPage = document.querySelector("#wish-next-page");
const wishPageInfo = document.querySelector("#wish-page-info");

// DOM references — Import Controls
const wishInstallPath = document.querySelector("#wish-install-path");
const wishUrlPowerShellCommand = document.querySelector("#wish-url-powershell-command");
const copyWishUrlPowerShellButton = document.querySelector("#copy-wish-url-powershell");
const wishUrlCopyFeedback = document.querySelector("#wish-url-copy-feedback");
const wishPowerShellCommand = document.querySelector("#wish-powershell-command");
const copyWishPowerShellButton = document.querySelector("#copy-wish-powershell");
const powerShellCopyFeedback = document.querySelector("#powershell-copy-feedback");

const wishUrl = document.querySelector("#wish-url");
const pcStep2Desc = document.querySelector("#pc-step2-desc");
const wishUrlSharedBox = document.querySelector("#wish-url-shared-box");
const wishProxyUrlInput = document.querySelector("#wish-proxy-url");
const corsProxyDetails = document.querySelector("#cors-proxy-details");
const cfWorkerCode = document.querySelector("#cf-worker-code");
const copyCfWorkerBtn = document.querySelector("#copy-cf-worker");
const cfWorkerFeedback = document.querySelector("#cf-worker-feedback");
const macWishCommand = document.querySelector("#mac-wish-command");
const copyMacCommandBtn = document.querySelector("#copy-mac-command");
const macCopyFeedback = document.querySelector("#mac-copy-feedback");
const importGotoCloudBtn = document.querySelector("#import-goto-cloud-btn");
const wishMergeToggle = document.querySelector("#wish-merge-toggle");
const importWishUrlButton = document.querySelector("#import-wish-url");
const pasteWishUrlButton = document.querySelector("#paste-wish-url-btn");
const cancelWishUrlButton = document.querySelector("#cancel-wish-url");
const inappBrowserNotice = document.querySelector("#inapp-browser-notice");
const wishUrlFeedback = document.querySelector("#wish-url-feedback");
const wishImportProgress = document.querySelector("#wish-import-progress");
const wishProgressLabel = document.querySelector("#wish-progress-label");
const wishProgressCount = document.querySelector("#wish-progress-count");
const wishProgressBar = document.querySelector("#wish-progress-bar");

const wishDropzone = document.querySelector("#wish-dropzone");
const wishFile = document.querySelector("#wish-file");
const wishFileFeedback = document.querySelector("#wish-file-feedback");
const wishJson = document.querySelector("#wish-json");
const importPasteBtn = document.querySelector("#import-paste");

// DOM references — Wish Calculator & Share Card Modals
const openCalcBtn = document.querySelector("#open-calc-btn");
const emptyCalcBtn = document.querySelector("#empty-calc-btn");
const openShareCardBtn = document.querySelector("#open-share-card-btn");
const calcDialog = document.querySelector("#calc-dialog");
const calcDialogClose = document.querySelector("#calc-dialog-close");
const calcAutofillNote = document.querySelector("#calc-autofill-note");
const calcAutofillBtn = document.querySelector("#calc-autofill-btn");
const calcPrimogemsInput = document.querySelector("#calc-primogems");
const calcFatesInput = document.querySelector("#calc-fates");
const calcStarglitterInput = document.querySelector("#calc-starglitter");
const calcDaysInput = document.querySelector("#calc-days");
const calcWelkinInput = document.querySelector("#calc-welkin");
const calcCharSection = document.querySelector("#calc-char-section");
const calcCharTargetSelect = document.querySelector("#calc-char-target");
const calcCharPityInput = document.querySelector("#calc-char-pity");
const calcCharGuaranteedInput = document.querySelector("#calc-char-guaranteed");
const calcWeaponSection = document.querySelector("#calc-weapon-section");
const calcWeaponTargetSelect = document.querySelector("#calc-weapon-target");
const calcWeaponPityInput = document.querySelector("#calc-weapon-pity");
const calcWeaponFateInput = document.querySelector("#calc-weapon-fate");
const calcWeaponPromoGuarInput = document.querySelector("#calc-weapon-promo-guar");
const calcProbValue = document.querySelector("#calc-prob-value");
const calcProbBadge = document.querySelector("#calc-prob-badge");
const calcAvailableSummary = document.querySelector("#calc-available-summary");
const calcProbBarFill = document.querySelector("#calc-prob-bar-fill");
const calcMsAvgPulls = document.querySelector("#calc-ms-avg-pulls");
const calcMsAvgDiff = document.querySelector("#calc-ms-avg-diff");
const calcMs80Pulls = document.querySelector("#calc-ms-80-pulls");
const calcMs80Diff = document.querySelector("#calc-ms-80-diff");
const calcMs90Pulls = document.querySelector("#calc-ms-90-pulls");
const calcMs90Diff = document.querySelector("#calc-ms-90-diff");
const calcMs100Pulls = document.querySelector("#calc-ms-100-pulls");
const calcMs100Diff = document.querySelector("#calc-ms-100-diff");
const calcCurveWrap = document.querySelector("#calc-curve-wrap");

const shareCardDialog = document.querySelector("#share-card-dialog");
const shareCardDialogClose = document.querySelector("#share-card-dialog-close");
const shareCardNicknameInput = document.querySelector("#share-card-nickname");
const shareCardShowUidInput = document.querySelector("#share-card-show-uid");
const shareCardShowDistInput = document.querySelector("#share-card-show-dist");
const shareCardShowRecentInput = document.querySelector("#share-card-show-recent");
const shareCardCanvas = document.querySelector("#share-card-canvas");
const shareCardDownloadBtn = document.querySelector("#share-card-download-btn");
const shareCardCopyBtn = document.querySelector("#share-card-copy-btn");
const shareCardNativeShareBtn = document.querySelector("#share-card-native-share-btn");
const shareCardFeedback = document.querySelector("#share-card-feedback");

// DOM references — Timeline (3), Capturing Radiance (4), Theme (8), Redeem Codes (10)
const openRedeemBtn = document.querySelector("#open-redeem-btn");
const themeToggleBtn = document.querySelector("#theme-toggle-btn");
const themeToggleIcon = document.querySelector("#theme-toggle-icon");
const wishTimelineCount = document.querySelector("#wish-timeline-count");
const wishTimelineSummary = document.querySelector("#wish-timeline-summary");
const wishTimelineChart = document.querySelector("#wish-timeline-chart");
const wishTimelineDetail = document.querySelector("#wish-timeline-detail");
const calcCharCrSelect = document.querySelector("#calc-char-cr");
const redeemDialog = document.querySelector("#redeem-dialog");
const redeemDialogClose = document.querySelector("#redeem-dialog-close");
const redeemRefreshBtn = document.querySelector("#redeem-refresh-btn");
const redeemStatus = document.querySelector("#redeem-status");
const redeemAddForm = document.querySelector("#redeem-add-form");
const redeemCustomCodeInput = document.querySelector("#redeem-custom-code");
const redeemCustomRewardInput = document.querySelector("#redeem-custom-reward");
const redeemList = document.querySelector("#redeem-list");
const redeemFeedback = document.querySelector("#redeem-feedback");

// State
let characters = [];
let characterIconMap = new Map();
let weaponIconMap = new Map();
let favorites = loadFavorites();
let showFavoritesOnly = false;

let wishStore = loadWishStore();
let ownedStore = loadOwnedStore();
let cloudSettings = loadCloudSettings();
let firebaseState = null;
let siteFirebaseConfig = null;
let autoCloudSyncTimer = null;
let ownedViewMode = "owned";
let ownedRankFilter = "";
let enAvatarKeyMap = null;
let currentAnalysis = null;
let selectedRankFilter = "";
let pulledViewMode = "five";
let wishCurrentPage = 1;
let activeImportAbortController = null;
let deferredInstallPrompt = null;
let detectedServerMode = "";

/* ---------------- Favorites & Storage ---------------- */

function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
    scheduleAutoCloudSync();
  } catch (error) {
    console.error("명단 저장 실패", error);
  }
}

function repairMojibakeText(value) {
  const str = String(value ?? "");
  if (!str || !/[\u0080-\u00FF]/.test(str)) return str;
  const win1252Map = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85,
    0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
    0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
    0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C,
    0x017E: 0x9E, 0x0178: 0x9F
  };
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0xFF) {
      bytes[i] = code;
    } else if (win1252Map[code] !== undefined) {
      bytes[i] = win1252Map[code];
    } else {
      return str;
    }
  }
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (/[\uAC00-\uD7A3\u3131-\u318E\u3040-\u30FF\u4E00-\u9FFF]/.test(decoded)) {
      return decoded;
    }
  } catch {
    // Ignore strings that are not valid UTF-8 sequences
  }
  return str;
}

function loadWishStore() {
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

function saveWishStore() {
  try {
    localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(wishStore));
    scheduleAutoCloudSync();
  } catch (error) {
    console.error("기원 기록 로컬 저장 실패", error);
    setWishFeedback("브라우저 저장 공간이 부족하여 일부 기록을 저장하지 못했습니다.", "error");
  }
}

function loadOwnedStore() {
  try {
    const raw = localStorage.getItem(OWNED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveOwnedStore() {
  try {
    localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(ownedStore));
    scheduleAutoCloudSync();
  } catch (error) {
    console.error("보유 캐릭터 저장 실패", error);
  }
}

function loadCloudSettings() {
  try {
    const raw = localStorage.getItem(CLOUD_STORAGE_KEY);
    if (!raw) {
      return { ghToken: "", ghGistId: "", ghAutoSync: false, wishProxyUrl: "", installPath: "", mergeWishes: true, autoSyncOwned: true, lastSyncAt: "" };
    }
    const parsed = JSON.parse(raw);
    return {
      ghToken: String(parsed?.ghToken || ""),
      ghGistId: String(parsed?.ghGistId || ""),
      ghAutoSync: Boolean(parsed?.ghAutoSync),
      wishProxyUrl: String(parsed?.wishProxyUrl || ""),
      installPath: String(parsed?.installPath || ""),
      mergeWishes: parsed?.mergeWishes !== undefined ? Boolean(parsed.mergeWishes) : true,
      autoSyncOwned: parsed?.autoSyncOwned !== undefined ? Boolean(parsed.autoSyncOwned) : true,
      lastSyncAt: String(parsed?.lastSyncAt || "")
    };
  } catch {
    return { ghToken: "", ghGistId: "", ghAutoSync: false, wishProxyUrl: "", installPath: "", mergeWishes: true, autoSyncOwned: true, lastSyncAt: "" };
  }
}

function saveCloudSettings() {
  try {
    const toStore = {
      ghToken: ghRememberToken?.checked ? cloudSettings.ghToken : "",
      ghGistId: cloudSettings.ghGistId,
      ghAutoSync: cloudSettings.ghAutoSync,
      wishProxyUrl: cloudSettings.wishProxyUrl,
      installPath: cloudSettings.installPath,
      mergeWishes: cloudSettings.mergeWishes,
      autoSyncOwned: cloudSettings.autoSyncOwned,
      lastSyncAt: cloudSettings.lastSyncAt
    };
    localStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage error for optional settings
  }
}

function activeOwnedAccountKey() {
  const uid = wishStore.activeUid;
  if (uid && uid !== "sample") return uid;
  return "default";
}

function getOwnedRosterMap(accountKey = activeOwnedAccountKey()) {
  if (!ownedStore[accountKey] || typeof ownedStore[accountKey] !== "object") {
    ownedStore[accountKey] = {};
  }
  return ownedStore[accountKey];
}

function setOwnedFeedback(message, type = "") {
  ownedFeedback.textContent = message;
  ownedFeedback.className = type ? `wish-feedback ${type}` : "wish-feedback";
}

/* ---------------- Status & Helpers ---------------- */

function setStatus(message, state) {
  apiStatus.textContent = message;
  statusDot.className = `status-dot ${state}`;
}

function setWishFeedback(message, type = "") {
  wishFeedback.textContent = message;
  wishFeedback.className = type ? `wish-feedback ${type}` : "wish-feedback";
}

function detailElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined && text !== null && text !== "") element.textContent = text;
  return element;
}

function titleCase(value) {
  return String(value || "")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function serverLabelFromUid(uid) {
  const s = String(uid || "");
  if (s === "sample") return "샘플 미리보기";
  if (s.startsWith("18")) return "Asia";
  const map = {
    "6": "America",
    "7": "Europe",
    "8": "Asia",
    "9": "TW / HK / MO",
    "1": "CN",
    "2": "CN",
    "3": "CN",
    "5": "CN"
  };
  return map[s[0]] || "Global";
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("ko-KR");
}

function getPoolMeta(poolKey) {
  return WISH_POOLS[poolKey] || {
    label: `기원 ${poolKey}`,
    sub: "기타 기원",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 99
  };
}

function isStandard5Star(name) {
  return STANDARD_5STAR_NAMES.has(String(name || "").trim().toLowerCase());
}

/* ---------------- Character Database ---------------- */

function cleanGameRichText(text) {
  return String(text || "")
    .replace(/\\n/g, "\n")
    .replace(/<\/?color(?:=[^>]*)?>/gi, "")
    .replace(/\{LINK#[^}]*\}/gi, "")
    .replace(/\{\/LINK\}/gi, "");
}

function collectImageCandidates(item) {
  const iconName = item.icon || item.images?.filename_icon || "";
  const slug = iconName.startsWith("UI_AvatarIcon_") ? iconName.slice("UI_AvatarIcon_".length) : "";
  const raw = [
    item.image,
    slug ? `${YATTA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
    slug ? `${ENKA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
    iconName ? `${YATTA_ASSET_BASE}/${encodeURIComponent(iconName)}.png` : "",
    iconName ? `${ENKA_ASSET_BASE}/${encodeURIComponent(iconName)}.png` : "",
    item.images?.hoyowiki_icon,
    item.images?.mihoyo_icon,
    item.images?.["hoyolab-avatar"],
    item.images?.portrait,
    item.images?.image
  ];
  return [...new Set(raw.filter((u) => typeof u === "string" && /^https?:\/\//i.test(u)))];
}

function smallIconUrl(item) {
  const iconName = item.icon || item.images?.filename_icon || "";
  if (iconName) return `${YATTA_ASSET_BASE}/${encodeURIComponent(iconName)}.png`;
  return item.images?.hoyowiki_icon || item.image || "";
}

function normalizeYattaAvatars(payload) {
  const itemsObj = payload?.data?.items;
  if (!itemsObj || typeof itemsObj !== "object") {
    throw new Error("Yatta 캐릭터 목록 형식이 올바르지 않습니다.");
  }
  return Object.values(itemsObj)
    .filter((item) => item && item.id !== undefined && item.name)
    .map((item) => {
      const id = String(item.id);
      const baseId = id.split("-")[0];
      const vision = YATTA_ELEMENTS[item.element] || item.element || "";
      const isTraveler = baseId === "10000005" || baseId === "10000007";
      const displayName = isTraveler && vision
        ? `${item.name} (${baseId === "10000005" ? "남" : "여"} · ${vision})`
        : item.name;
      const imageCandidates = collectImageCandidates(item);
      return {
        id,
        baseId,
        name: displayName,
        rawName: item.name,
        rarity: item.rank,
        vision,
        weapon: YATTA_WEAPONS[item.weaponType] || item.weaponType || "",
        nation: YATTA_REGIONS[item.region] || item.region || "",
        release: Number(item.release || 0),
        icon: item.icon || "",
        smallIcon: smallIconUrl(item),
        image: imageCandidates[0] || "",
        imageCandidates,
        source: "yatta"
      };
    })
    .sort((a, b) => b.release - a.release || a.name.localeCompare(b.name, "ko"));
}

function normalizeList(data) {
  if (!Array.isArray(data)) {
    throw new Error("캐릭터 목록 응답 형식이 올바르지 않습니다.");
  }
  return data
    .filter((item) => item && (typeof item.id === "string" || typeof item.id === "number"))
    .map((item) => {
      const imageCandidates = collectImageCandidates(item);
      return {
        ...item,
        id: String(item.id),
        baseId: String(item.id).split("-")[0],
        name: item.name || titleCase(item.id),
        rawName: item.name || titleCase(item.id),
        vision: item.vision || item.elementText || item.element || "",
        weapon: item.weapon || item.weaponText || item.weapontype || "",
        nation: item.nation || item.region || "",
        image: imageCandidates[0] || "",
        imageCandidates,
        source: item.source || "genshin-db"
      };
    });
}

function rebuildCharacterIconMap() {
  characterIconMap = new Map();
  characters.forEach((c) => {
    const img = c.smallIcon || characterImage(c);
    if (!img) return;
    if (c.name) characterIconMap.set(c.name.trim().toLowerCase(), img);
    if (c.rawName) characterIconMap.set(c.rawName.trim().toLowerCase(), img);
  });
}

async function loadYattaWeapons() {
  try {
    const payload = await fetchJson(`${YATTA_API_BASE}/weapon`);
    const items = Object.values(payload?.data?.items || {});
    weaponIconMap = new Map();
    items.forEach((w) => {
      if (w?.name && w?.icon) {
        weaponIconMap.set(w.name.trim().toLowerCase(), `${YATTA_ASSET_BASE}/${encodeURIComponent(w.icon)}.png`);
      }
    });
    if (currentAnalysis) {
      renderBannerCards();
      renderPulledShowcase();
      renderWishHistoryTable();
    }
  } catch {
    // Optional enhancement for wish weapon icons
  }
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`API 요청 실패 (${response.status})`);
  }
  return response.json();
}

async function loadCharacters() {
  retryButton.hidden = true;
  emptyState.hidden = true;
  resultsLabel.textContent = "캐릭터 데이터를 불러오고 있어요...";
  setStatus("API 연결 중", "");
  loadYattaWeapons();
  try {
    const payload = await fetchJson(`${YATTA_API_BASE}/avatar`);
    characters = normalizeYattaAvatars(payload);
    rebuildCharacterIconMap();
    document.querySelector("#total-count").textContent = characters.length;
    setStatus("도감 연결됨", "online");
    populateFilters();
    render();
    if (characters.length && wishStore.activeUid && wishStore.activeUid !== "sample") {
      syncOwnedFromWishes({ silent: true, autoOnlyIfEmpty: true });
    }
    renderOwnedRoster();
    if (currentAnalysis) {
      renderBannerCards();
      renderPulledShowcase();
      renderWishHistoryTable();
    }
  } catch (yattaError) {
    console.warn("Yatta API 연결 실패, genshin-db API를 시도합니다.", yattaError);
    try {
      const url = `${PRIMARY_API_BASE}/characters?query=names&matchCategories=true&verboseCategories=true&resultLanguage=korean`;
      const data = await fetchJson(url);
      characters = normalizeList(data).map((character) => ({ ...character, source: "genshin-db" }));
      rebuildCharacterIconMap();
      document.querySelector("#total-count").textContent = characters.length;
      setStatus("대체 데이터 연결됨", "online");
      populateFilters();
      render();
      renderOwnedRoster();
      if (currentAnalysis) {
        renderBannerCards();
        renderPulledShowcase();
        renderWishHistoryTable();
      }
    } catch (error) {
      console.warn("genshin-db API 연결 실패, genshin.dev API를 시도합니다.", error);
      try {
        const data = await fetchJson(`${FALLBACK_API_BASE}/characters/all?lang=${LANG}`);
        characters = normalizeList(data).map((character) => ({ ...character, source: "genshin.dev" }));
        rebuildCharacterIconMap();
        document.querySelector("#total-count").textContent = characters.length;
        setStatus("대체 데이터 연결됨", "online");
        populateFilters();
        render();
        renderOwnedRoster();
        if (currentAnalysis) {
          renderBannerCards();
          renderPulledShowcase();
          renderWishHistoryTable();
        }
      } catch (fallbackError) {
        console.error("모든 캐릭터 API 연결에 실패했습니다.", fallbackError);
        characters = [];
        grid.replaceChildren();
        resultsLabel.textContent = "";
        emptyTitle.textContent = "데이터에 연결할 수 없습니다";
        emptyCopy.textContent = "네트워크 상태를 확인한 뒤 다시 시도해 주세요.";
        retryButton.hidden = false;
        emptyState.hidden = false;
        setStatus("도감 오프라인", "offline");
      }
    }
  }
}

function populateFilters() {
  const elements = new Set();
  const weapons = new Set();
  characters.forEach((character) => {
    if (character.vision) elements.add(character.vision);
    if (character.weapon) weapons.add(character.weapon);
  });
  fillSelect(elementFilter, elements, "모든 원소");
  fillSelect(weaponFilter, weapons, "모든 무기");
  fillSelect(ownedElementFilter, elements, "모든 원소");
}

function fillSelect(select, values, placeholder) {
  const previous = select.value;
  select.replaceChildren(new Option(placeholder, ""));
  [...values].sort((a, b) => a.localeCompare(b, "ko")).forEach((value) => {
    select.add(new Option(value, value));
  });
  if (values.has(previous)) select.value = previous;
}

function getVisibleCharacters() {
  const query = searchInput.value.trim().toLocaleLowerCase("ko");
  return characters.filter((character) => {
    const name = String(character.name || character.id).toLocaleLowerCase("ko");
    const matchesSearch = name.includes(query) || character.id.toLocaleLowerCase("ko").includes(query);
    const matchesElement = !elementFilter.value || character.vision === elementFilter.value;
    const matchesWeapon = !weaponFilter.value || character.weapon === weaponFilter.value;
    const matchesFavorite = !showFavoritesOnly || favorites.has(character.id);
    return matchesSearch && matchesElement && matchesWeapon && matchesFavorite;
  });
}

function imageUrl(id, type = "portrait") {
  return `${FALLBACK_API_BASE}/characters/${encodeURIComponent(id)}/${type}`;
}

function characterImages(character) {
  if (Array.isArray(character.imageCandidates) && character.imageCandidates.length) {
    return character.imageCandidates;
  }
  if (character.image) return [character.image];
  return character.source === "genshin-db" ? [] : [imageUrl(character.id)];
}

function characterImage(character) {
  return characterImages(character)[0] || "";
}

function attachImageWithFallback(image, candidates, { onLoad, onFail } = {}) {
  const queue = [...candidates];
  if (!queue.length) {
    onFail?.();
    return false;
  }
  image.referrerPolicy = "no-referrer";
  const tryNext = () => {
    const nextUrl = queue.shift();
    if (!nextUrl) {
      image.remove();
      onFail?.();
      return;
    }
    image.src = nextUrl;
  };
  image.addEventListener("load", () => onLoad?.(), { once: true });
  image.addEventListener("error", tryNext);
  tryNext();
  return true;
}

function getWishAvatarUrl(name) {
  const key = String(name || "").trim().toLowerCase();
  return characterIconMap.get(key) || weaponIconMap.get(key) || "";
}

function createCard(character) {
  const card = document.createElement("article");
  card.className = "character-card";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${character.name || titleCase(character.id)} 상세 정보 보기`);

  const portrait = document.createElement("div");
  portrait.className = "portrait";
  const placeholder = document.createElement("span");
  placeholder.className = "portrait-placeholder";
  placeholder.textContent = "✦";
  portrait.append(placeholder);

  const candidates = characterImages(character);
  if (candidates.length) {
    const image = document.createElement("img");
    image.alt = character.name || titleCase(character.id);
    image.loading = "lazy";
    attachImageWithFallback(image, candidates, { onLoad: () => placeholder.remove() });
    portrait.append(image);
  }

  if (character.rarity) {
    const rarity = document.createElement("span");
    rarity.className = "rarity";
    rarity.textContent = `${character.rarity}★`;
    portrait.append(rarity);
  }

  const favorite = document.createElement("button");
  favorite.className = "favorite";
  favorite.type = "button";
  favorite.setAttribute("aria-label", favorites.has(character.id) ? "명단에서 제거" : "명단에 추가");
  favorite.setAttribute("aria-pressed", String(favorites.has(character.id)));
  favorite.textContent = favorites.has(character.id) ? "♥" : "♡";
  favorite.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFavorite(character.id);
  });
  portrait.append(favorite);

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const name = document.createElement("h3");
  name.textContent = character.name || titleCase(character.id);
  const tags = document.createElement("div");
  tags.className = "card-tags";
  [character.vision, character.weapon].filter(Boolean).forEach((tag) => {
    const item = document.createElement("span");
    item.textContent = tag;
    tags.append(item);
  });
  meta.append(name, tags);
  card.append(portrait, meta);
  card.addEventListener("click", () => openCharacter(character));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCharacter(character);
    }
  });
  return card;
}

function render() {
  const visible = getVisibleCharacters();
  grid.replaceChildren(...visible.map(createCard));
  document.querySelector("#favorite-count").textContent = favorites.size;
  resultsLabel.textContent = `${visible.length}명의 캐릭터`;
  emptyTitle.textContent = "캐릭터가 없습니다";
  emptyCopy.textContent = showFavoritesOnly && favorites.size === 0
    ? "하트 버튼을 눌러 마음에 드는 캐릭터를 명단에 추가해 보세요."
    : "검색어나 필터를 바꿔 다시 찾아보세요.";
  retryButton.hidden = true;
  emptyState.hidden = visible.length > 0;
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  saveFavorites();
  render();
}

async function openCharacter(character) {
  if (character.source === "genshin-db") {
    renderDetail(character, character.id);
    dialog.showModal();
    return;
  }
  dialogContent.replaceChildren(detailElement("p", "detail-description", "캐릭터 정보를 불러오고 있어요..."));
  dialog.showModal();
  try {
    if (character.source === "yatta") {
      const payload = await fetchJson(`${YATTA_API_BASE}/avatar/${encodeURIComponent(character.id)}`);
      if (!dialog.open) return;
      const d = payload?.data || {};
      const fetter = d.fetter || {};
      const bday = Array.isArray(d.birthday) && d.birthday.length === 2 && d.birthday[0] > 0
        ? `${d.birthday[0]}월 ${d.birthday[1]}일`
        : "";
      const talents = Object.values(d.talent || {})
        .filter((t) => t && t.name)
        .map((t) => ({
          name: t.name,
          unlock: t.type === 0 ? "전투 특성" : t.type === 1 ? "고유 특성" : "",
          description: cleanGameRichText(t.description)
        }));
      const detail = {
        ...character,
        title: fetter.title || character.title || "",
        affiliation: fetter.native || "",
        birthday: bday,
        description: cleanGameRichText(fetter.detail || ""),
        skillTalents: talents
      };
      renderDetail(detail, character.id);
      return;
    }

    const rawDetail = await fetchJson(`${FALLBACK_API_BASE}/characters/${encodeURIComponent(character.id)}?lang=${LANG}`);
    if (!dialog.open) return;
    const [detail] = normalizeList([{ ...rawDetail, id: character.id }]);
    renderDetail(detail, character.id);
  } catch (error) {
    console.error(`캐릭터 상세 정보를 불러오지 못했습니다 (${character.id}).`, error);
    if (!dialog.open) return;
    renderDetail(character, character.id);
  }
}

function renderDetail(detail, id) {
  const hero = detailElement("div", "detail-hero");
  const title = detailElement("div", "detail-title");
  const characterName = detailElement("h2", "", detail.name || titleCase(id));
  title.append(
    detailElement("p", "eyebrow", detail.title || "CHARACTER PROFILE"),
    characterName
  );
  const candidates = characterImages({ ...detail, id });
  if (candidates.length) {
    const image = document.createElement("img");
    image.alt = "";
    attachImageWithFallback(image, candidates);
    hero.append(image);
  }
  hero.append(title);

  const content = detailElement("div", "detail-content");
  const facts = detailElement("div", "detail-facts");
  [
    ["원소", detail.vision],
    ["무기", detail.weapon],
    ["등급", detail.rarity ? `${detail.rarity}성` : ""],
    ["지역", detail.nation],
    ["소속", detail.affiliation],
    ["생일", detail.birthday]
  ].filter(([, value]) => value).forEach(([label, value]) => {
    const fact = detailElement("div", "fact");
    fact.append(detailElement("span", "", label), detailElement("strong", "", value));
    facts.append(fact);
  });
  content.append(facts);
  if (detail.description) content.append(detailElement("p", "detail-description", detail.description));

  if (Array.isArray(detail.skillTalents) && detail.skillTalents.length) {
    content.append(detailElement("h3", "", "특성"));
    detail.skillTalents.forEach((talent) => {
      const item = detailElement("section", "talent");
      item.append(detailElement("strong", "", talent.name || "특성"));
      if (talent.unlock) item.append(detailElement("span", "", talent.unlock));
      if (talent.description) item.append(detailElement("p", "", talent.description));
      content.append(item);
    });
  }
  dialogContent.replaceChildren(hero, content);
}

/* ---------------- Wish Data Normalization & Analysis ---------------- */

function extractWishGroups(data) {
  if (Array.isArray(data)) {
    return [{ uid: String(data[0]?.uid || "default"), list: data }];
  }
  if (Array.isArray(data?.list)) {
    return [{ uid: String(data.uid || data.list[0]?.uid || "default"), list: data.list }];
  }
  if (Array.isArray(data?.hk4e)) {
    return data.hk4e
      .filter((entry) => entry && Array.isArray(entry.list))
      .map((entry) => ({
        uid: String(entry.uid || entry.list[0]?.uid || "default"),
        list: entry.list
      }));
  }
  throw new Error("UIGF 또는 원신 기원 기록 JSON 형식을 인식하지 못했습니다.");
}

function normalizeRawWishItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("가져올 원신 기원 기록이 없습니다.");
  }

  return items.map((item, index) => {
    const time = String(item?.time || "").trim();
    const rawPoolType = String(item?.uigf_gacha_type || item?.gacha_type || "").trim();
    const rank = Number(item?.rank_type ?? item?.rank);
    const name = repairMojibakeText(item?.name || item?.item_name || "").trim();

    if (!name || !time || !rawPoolType || !Number.isInteger(rank) || rank < 3 || rank > 5) {
      throw new Error(`${index + 1}번째 기록의 이름, 날짜, 기원 종류 또는 등급 정보가 올바르지 않습니다.`);
    }
    if (Number.isNaN(Date.parse(time.replace(" ", "T")))) {
      throw new Error(`${index + 1}번째 기록의 날짜 형식을 확인해 주세요.`);
    }

    const poolKey = rawPoolType === "400" ? "301" : rawPoolType;
    return {
      id: String(item.id || `${poolKey}-${time}-${name}-${index}`),
      uid: String(item.uid || ""),
      gacha_type: String(item.gacha_type || rawPoolType),
      uigf_gacha_type: poolKey,
      item_id: String(item.item_id || ""),
      count: String(item.count || "1"),
      name,
      itemType: repairMojibakeText(item.item_type || item.itemType || "").trim(),
      rank,
      time,
      poolKey
    };
  });
}

function dedupeWishItems(items) {
  const map = new Map();
  items.forEach((item) => {
    const key = item.id || `${item.poolKey}|${item.time}|${item.name}|${item.rank}`;
    map.set(key, item);
  });
  return [...map.values()];
}

function analyzeWishRecords(rawItems) {
  const chronological = [...rawItems].sort((a, b) => {
    const timeCmp = a.time.localeCompare(b.time);
    if (timeCmp !== 0) return timeCmp;
    return a.id.padStart(24, "0").localeCompare(b.id.padStart(24, "0"));
  });

  const poolStateMap = new Map();
  let totalFive = 0;
  let totalFour = 0;
  let totalPrimogems = 0;
  let fiftyWins = 0;
  let fiftyLosses = 0;
  const fivePitiesAll = [];
  const fourPitiesAll = [];
  const buckets = [
    { label: "10", rangeLabel: "1–10회", min: 1, max: 10, count: 0 },
    { label: "20", rangeLabel: "11–20회", min: 11, max: 20, count: 0 },
    { label: "30", rangeLabel: "21–30회", min: 21, max: 30, count: 0 },
    { label: "40", rangeLabel: "31–40회", min: 31, max: 40, count: 0 },
    { label: "50", rangeLabel: "41–50회", min: 41, max: 50, count: 0 },
    { label: "60", rangeLabel: "51–60회", min: 51, max: 60, count: 0 },
    { label: "70", rangeLabel: "61–70회", min: 61, max: 70, count: 0 },
    { label: "80", rangeLabel: "71–80회", min: 71, max: 80, count: 0 },
    { label: "90", rangeLabel: "81–90회", min: 81, max: 90, count: 0 }
  ];

  chronological.forEach((record) => {
    const poolKey = record.poolKey;
    const meta = getPoolMeta(poolKey);
    if (!poolStateMap.has(poolKey)) {
      poolStateMap.set(poolKey, {
        poolKey,
        meta,
        totalPulls: 0,
        currentPity5: 0,
        currentPity4: 0,
        fiveStars: [],
        fourCount: 0,
        guaranteed: false,
        fiftyWins: 0,
        fiftyLosses: 0,
        crCount: poolKey === "301" ? 1 : 0,
        crTracked: false
      });
    }

    const st = poolStateMap.get(poolKey);
    st.totalPulls += 1;
    st.currentPity5 += 1;
    st.currentPity4 += 1;
    totalPrimogems += meta.costPerPull;

    record.pullIndex = st.totalPulls;
    record.pity5 = st.currentPity5;
    record.pity4 = st.currentPity4;
    record.winStatus = "";
    record.crTriggered = false;

    if (record.rank === 5) {
      totalFive += 1;
      fivePitiesAll.push(record.pity5);

      const bIdx = Math.min(8, Math.max(0, Math.floor((record.pity5 - 1) / 10)));
      buckets[bIdx].count += 1;

      if (poolKey === "301") {
        if (isStandard5Star(record.name)) {
          record.winStatus = "lose";
          st.fiftyLosses += 1;
          fiftyLosses += 1;
          st.guaranteed = true;
        } else if (st.guaranteed) {
          record.winStatus = "guaranteed";
          st.guaranteed = false;
        } else {
          record.winStatus = "win";
          st.fiftyWins += 1;
          fiftyWins += 1;
          st.guaranteed = false;
        }

        if (String(record.time || "") >= CAPTURING_RADIANCE_START) {
          st.crTracked = true;
          if (record.winStatus === "lose") {
            st.crCount = Math.min(3, st.crCount + 1);
          } else if (record.winStatus === "win") {
            if (st.crCount >= 3) {
              record.crTriggered = true;
              st.crCount = 1;
            } else {
              st.crCount = Math.max(0, st.crCount - 1);
            }
          }
        }
      }

      st.fiveStars.push({
        name: record.name,
        pity: record.pity5,
        time: record.time,
        winStatus: record.winStatus,
        crTriggered: record.crTriggered
      });
      st.currentPity5 = 0;
    } else if (record.rank === 4) {
      totalFour += 1;
      st.fourCount += 1;
      fourPitiesAll.push(record.pity4);
      st.currentPity4 = 0;
    }
  });

  const poolStats = [...poolStateMap.values()].sort((a, b) => a.meta.order - b.meta.order);
  const avgFivePity = fivePitiesAll.length
    ? (fivePitiesAll.reduce((sum, v) => sum + v, 0) / fivePitiesAll.length).toFixed(1)
    : "—";
  const avgFourPity = fourPitiesAll.length
    ? (fourPitiesAll.reduce((sum, v) => sum + v, 0) / fourPitiesAll.length).toFixed(1)
    : "—";

  const charPool = poolStateMap.get("301");
  const fiftyTotal = fiftyWins + fiftyLosses;
  const winRate = fiftyTotal ? ((fiftyWins / fiftyTotal) * 100).toFixed(1) : "—";

  return {
    records: chronological.reverse(),
    poolStats,
    poolStateMap,
    buckets,
    global: {
      totalPulls: chronological.length,
      totalPrimogems,
      totalFive,
      totalFour,
      fiveRate: chronological.length ? ((totalFive / chronological.length) * 100).toFixed(2) : "0.00",
      fourRate: chronological.length ? ((totalFour / chronological.length) * 100).toFixed(2) : "0.00",
      avgFivePity,
      avgFourPity,
      winRate,
      fiftyWins,
      fiftyLosses,
      charGuaranteed: charPool ? charPool.guaranteed : false,
      charCrCount: charPool && charPool.crTracked ? charPool.crCount : 0,
      charCrTracked: Boolean(charPool?.crTracked),
      latestTime: chronological[chronological.length - 1]?.time || "—"
    }
  };
}

function saveAndDisplayWishGroups(groups, { merge = true, sourceLabel = "" } = {}) {
  let addedTotal = 0;
  let lastUid = wishStore.activeUid;

  groups.forEach((group) => {
    const normalized = normalizeRawWishItems(group.list);
    const resolvedUid = (group.uid && group.uid !== "default" ? group.uid : normalized[0]?.uid) || "default";
    const existing = merge && wishStore.accounts[resolvedUid]?.items ? wishStore.accounts[resolvedUid].items : [];
    const beforeCount = existing.length;
    const merged = dedupeWishItems([...existing, ...normalized]);
    addedTotal += Math.max(0, merged.length - beforeCount);

    wishStore.accounts[resolvedUid] = {
      uid: resolvedUid,
      updatedAt: new Date().toISOString(),
      items: merged
    };
    lastUid = resolvedUid;
  });

  wishStore.activeUid = lastUid;
  saveWishStore();
  renderActiveAccountWishes();
  if (lastUid && lastUid !== "sample" && cloudSettings.autoSyncOwned !== false) {
    syncOwnedFromWishes({ silent: true, targetUid: lastUid });
  }
  renderOwnedRoster();

  const activeCount = wishStore.accounts[lastUid]?.items?.length || 0;
  const prefix = sourceLabel ? `${sourceLabel} · ` : "";
  setWishFeedback(
    merge && addedTotal > 0
      ? `${prefix}새 기록 ${formatNumber(addedTotal)}개를 추가해 총 ${formatNumber(activeCount)}개 기록이 반영되었습니다.`
      : `${prefix}총 ${formatNumber(activeCount)}개의 기원 기록을 표시하고 있습니다.`,
    "success"
  );
}

/* ---------------- Render Wish Dashboard ---------------- */

function pityLuckTier(pity, hardPity) {
  const ratio = pity / hardPity;
  if (ratio <= 0.45) return "early";
  if (ratio <= 0.84) return "mid";
  return "late";
}

function pityProgressTier(pity, softPity, hardPity) {
  if (pity >= hardPity - 8) return "tier-high";
  if (pity >= softPity) return "tier-mid";
  return "tier-low";
}

function renderActiveAccountWishes() {
  const accountKeys = Object.keys(wishStore.accounts || {});
  if (accountKeys.length === 0) {
    currentAnalysis = null;
    wishProfileBar.hidden = true;
    wishEmptyState.hidden = false;
    wishContent.hidden = true;
    exportUigfBtn.hidden = true;
    if (openShareCardBtn) openShareCardBtn.hidden = true;
    clearWishesBtn.hidden = true;
    if (footerSep) footerSep.hidden = true;
    if (wishStatusCaption) wishStatusCaption.textContent = "가져온 기원 기록은 브라우저에만 안전하게 보관됩니다";
    if (calcDialog?.open) syncCalcAutofillBanner();
    return;
  }

  if (!wishStore.activeUid || !wishStore.accounts[wishStore.activeUid]) {
    wishStore.activeUid = accountKeys[0];
  }

  const account = wishStore.accounts[wishStore.activeUid];
  const items = account?.items || [];
  if (items.length === 0) {
    wishEmptyState.hidden = false;
    wishContent.hidden = true;
    exportUigfBtn.hidden = true;
    if (openShareCardBtn) openShareCardBtn.hidden = true;
    clearWishesBtn.hidden = true;
    if (footerSep) footerSep.hidden = true;
    if (calcDialog?.open) syncCalcAutofillBanner();
    return;
  }

  currentAnalysis = analyzeWishRecords(items);
  wishEmptyState.hidden = true;
  wishContent.hidden = false;
  exportUigfBtn.hidden = false;
  if (openShareCardBtn) openShareCardBtn.hidden = false;
  clearWishesBtn.hidden = false;
  if (footerSep) footerSep.hidden = false;

  if (wishStatusCaption) {
    wishStatusCaption.textContent = account.uid === "default"
      ? "브라우저 로컬 저장소에 안전하게 보관 중"
      : `UID ${account.uid} · 브라우저 로컬 저장소에 안전하게 보관 중`;
  }

  // Profile bar
  wishProfileBar.hidden = false;
  const uidText = account.uid === "default" ? "UID 미지정" : `UID ${account.uid}`;
  wishUidBadge.textContent = `${uidText} · ${serverLabelFromUid(account.uid)}`;
  wishLastUpdated.textContent = account.updatedAt
    ? `업데이트: ${new Date(account.updatedAt).toLocaleString("ko-KR")}`
    : "";

  if (accountKeys.length > 1) {
    wishAccountSelectWrap.hidden = false;
    wishAccountSelect.replaceChildren(
      ...accountKeys.map((uid) => {
        const count = wishStore.accounts[uid]?.items?.length || 0;
        const label = `${uid === "default" ? "기본 계정" : `UID ${uid}`} (${count}개)`;
        return new Option(label, uid);
      })
    );
    wishAccountSelect.value = wishStore.activeUid;
  } else {
    wishAccountSelectWrap.hidden = true;
  }

  // Global KPIs (Figma 4:6)
  const g = currentAnalysis.global;
  document.querySelector("#wish-total-pulls").textContent = formatNumber(g.totalPulls);
  document.querySelector("#wish-total-primogems").textContent = `소모 원석 ${formatNumber(g.totalPrimogems)}개`;
  document.querySelector("#wish-five").textContent = formatNumber(g.totalFive);
  document.querySelector("#wish-five-meta").textContent = `획득률 ${g.fiveRate}% · 평균 ${g.avgFivePity}회`;
  document.querySelector("#wish-four").textContent = formatNumber(g.totalFour);
  document.querySelector("#wish-four-meta").textContent = `획득률 ${g.fourRate}% · 평균 ${g.avgFourPity}회`;
  document.querySelector("#wish-winrate").textContent = g.winRate;
  const winrateUnit = document.querySelector("#wish-winrate-unit");
  if (winrateUnit) winrateUnit.hidden = g.winRate === "—";
  const fiftyTotal = g.fiftyWins + g.fiftyLosses;
  document.querySelector("#wish-guarantee-status").textContent = fiftyTotal > 0
    ? `${fiftyTotal}번 중 ${g.fiftyWins}번 픽업 획득${g.charGuaranteed ? " · 다음 확정" : ""}`
    : "캐릭터 이벤트 5성 기록 없음";

  // Update pool filter options
  const prevPool = wishPoolFilter.value;
  wishPoolFilter.replaceChildren(new Option("모든 기원", ""));
  currentAnalysis.poolStats.forEach((ps) => {
    wishPoolFilter.add(new Option(`${ps.meta.shortLabel || ps.meta.label} (${ps.totalPulls})`, ps.poolKey));
  });
  if ([...wishPoolFilter.options].some((o) => o.value === prevPool)) {
    wishPoolFilter.value = prevPool;
  }

  renderBannerCards();
  renderPulledShowcase();
  renderWishTimeline();
  renderPityDistribution();
  wishCurrentPage = 1;
  renderWishHistoryTable();
  if (calcDialog?.open) syncCalcAutofillBanner();
  if (shareCardDialog?.open) renderWishShareCardCanvas();
}

function isCharacterWishRecord(record) {
  const t = String(record?.itemType || "");
  if (/무기|weapon/i.test(t)) return false;
  if (/캐릭터|character|avatar/i.test(t)) return true;
  return Boolean(findCharacterByNameOrId(record?.name));
}

function isWeaponWishRecord(record) {
  const t = String(record?.itemType || "");
  if (/무기|weapon/i.test(t)) return true;
  if (/캐릭터|character|avatar/i.test(t)) return false;
  return !findCharacterByNameOrId(record?.name);
}

function createPulledAvatarBox(name, rank) {
  const wrap = detailElement("div", "pulled-avatar-wrap");
  const fallback = detailElement("span", "", rank === 5 ? "★" : "✦");
  wrap.append(fallback);
  const avatarUrl = getWishAvatarUrl(name);
  if (avatarUrl) {
    const img = document.createElement("img");
    img.src = avatarUrl;
    img.alt = name;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("load", () => fallback.remove(), { once: true });
    img.addEventListener("error", () => img.remove(), { once: true });
    wrap.append(img);
  }
  return wrap;
}

function pulledPityClass(pity, rank) {
  if (rank === 5) {
    if (pity <= 40) return "lucky";
    if (pity >= 74) return "high";
    return "normal";
  }
  if (pity <= 5) return "lucky";
  if (pity >= 9) return "high";
  return "normal";
}

function attachCharacterModalTrigger(card, characterName) {
  const matched = findCharacterByNameOrId(characterName);
  if (!matched) return;
  card.classList.add("is-clickable");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${matched.name} 상세 정보 보기`);
  card.addEventListener("click", () => openCharacter(matched));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCharacter(matched);
    }
  });
}

function renderPulledShowcase() {
  if (!currentAnalysis || !wishPulledGrid || !wishPulledCount || !wishPulledEmpty) return;
  const activePool = wishPoolFilter.value;
  const poolRecords = activePool
    ? currentAnalysis.records.filter((r) => r.poolKey === activePool)
    : currentAnalysis.records;

  if (pulledViewMode === "five" || pulledViewMode === "four") {
    const targetRank = pulledViewMode === "five" ? 5 : 4;
    const list = poolRecords.filter((r) => r.rank === targetRank);
    wishPulledCount.textContent = formatNumber(list.length);
    wishPulledEmpty.hidden = list.length > 0;
    wishPulledGrid.replaceChildren(
      ...list.map((record) => {
        const meta = getPoolMeta(record.poolKey);
        const pity = record.rank === 5 ? record.pity5 : record.pity4;
        const card = detailElement("article", `pulled-card rank-${record.rank}`);
        const info = detailElement("div", "pulled-info");
        const nameRow = detailElement("div", "pulled-name-row");
        nameRow.append(detailElement("span", "pulled-name", record.name));
        if (record.winStatus === "win") nameRow.append(detailElement("span", "chip-tag win", "승리"));
        else if (record.winStatus === "lose") nameRow.append(detailElement("span", "chip-tag lose", "픽뚫"));
        else if (record.winStatus === "guaranteed") nameRow.append(detailElement("span", "chip-tag guar", "확정"));

        info.append(
          nameRow,
          detailElement("span", "pulled-meta", `${meta.shortLabel || meta.label} · ${formatWishDateShort(record.time)}`)
        );
        const pityBadge = detailElement("span", `pulled-pity ${pulledPityClass(pity, record.rank)}`, `${pity}뽑`);
        card.append(createPulledAvatarBox(record.name, record.rank), info, pityBadge);
        if (isCharacterWishRecord(record)) {
          attachCharacterModalTrigger(card, record.name);
        }
        return card;
      })
    );
    return;
  }

  const wantChar = pulledViewMode === "char";
  const grouped = new Map();
  poolRecords.forEach((record) => {
    if (record.rank < 4) return;
    if (wantChar ? !isCharacterWishRecord(record) : !isWeaponWishRecord(record)) return;
    const key = record.name;
    const prev = grouped.get(key);
    if (prev) {
      prev.count += 1;
    } else {
      grouped.set(key, {
        name: record.name,
        rank: record.rank,
        count: 1,
        latestTime: record.time,
        latestPool: record.poolKey
      });
    }
  });

  const summaryList = [...grouped.values()].sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank;
    return b.count - a.count;
  });

  wishPulledCount.textContent = formatNumber(summaryList.length);
  wishPulledEmpty.hidden = summaryList.length > 0;
  wishPulledGrid.replaceChildren(
    ...summaryList.map((entry) => {
      const card = detailElement("article", `pulled-card rank-${entry.rank}`);
      const info = detailElement("div", "pulled-info");
      const nameRow = detailElement("div", "pulled-name-row");
      nameRow.append(detailElement("span", "pulled-name", entry.name));

      const meta = getPoolMeta(entry.latestPool);
      const constText = wantChar
        ? (entry.count === 1 ? "명함" : `${Math.min(6, entry.count - 1)}돌`)
        : `${entry.rank}★ 무기`;
      info.append(
        nameRow,
        detailElement("span", "pulled-meta", `${constText} · 최근 ${formatWishDateShort(entry.latestTime)} (${meta.shortLabel || meta.label})`)
      );
      const countBadge = detailElement("span", "pulled-pity count-badge", `${entry.count}회`);
      card.append(createPulledAvatarBox(entry.name, entry.rank), info, countBadge);
      if (wantChar) {
        attachCharacterModalTrigger(card, entry.name);
      }
      return card;
    })
  );
}

function renderBannerCards() {
  if (!currentAnalysis) return;
  const activePoolFilter = wishPoolFilter.value;
  const coreKeys = ["301", "302", "200", "500"];
  const extraKeys = currentAnalysis.poolStats.map((p) => p.poolKey).filter((k) => !coreKeys.includes(k));
  const displayKeys = [...coreKeys, ...extraKeys];

  wishPoolSummary.replaceChildren(
    ...displayKeys.map((poolKey) => {
      const meta = getPoolMeta(poolKey);
      const ps = currentAnalysis.poolStateMap.get(poolKey) || {
        poolKey,
        meta,
        totalPulls: 0,
        currentPity5: 0,
        currentPity4: 0,
        fiveStars: [],
        fourCount: 0,
        guaranteed: false
      };

      const card = document.createElement("article");
      card.className = `banner-card${activePoolFilter === poolKey ? " active-filter" : ""}`;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${meta.shortLabel || meta.label} 필터 전환`);

      // Visual header (Figma 4:74)
      const visual = detailElement("div", `banner-visual theme-${poolKey}`);
      if (meta.bannerImage) {
        const img = document.createElement("img");
        img.src = meta.bannerImage;
        img.alt = "";
        img.className = "banner-visual-img";
        visual.append(img);
      }
      const vText = detailElement("div", "banner-visual-text");
      vText.append(
        detailElement("h3", "", meta.shortLabel || meta.label),
        detailElement("p", "", meta.sub)
      );
      const stars = detailElement("span", "banner-stars", "✦ ✦ ✦ ✦ ✦");
      visual.append(vText, stars);

      // Pity body (Figma 4:79)
      const body = detailElement("div", "banner-body");
      const pityRow = detailElement("div", "banner-pity-row");
      const statusText = poolKey === "301"
        ? (ps.guaranteed ? "확정 픽업" : "50/50 반천장")
        : "현재 천장";
      pityRow.append(
        detailElement("strong", "banner-pity-num", String(ps.currentPity5)),
        detailElement("span", "banner-pity-cap", `/ ${meta.hardPity}`),
        detailElement("span", `banner-pity-status${poolKey === "301" && ps.guaranteed ? " guaranteed" : ""}`, statusText)
      );

      const pct5 = Math.min(100, (ps.currentPity5 / meta.hardPity) * 100);
      const gaugeTrack = detailElement("div", "banner-gauge-track");
      const gaugeFill = detailElement("div", `banner-gauge-fill theme-${poolKey}`);
      gaugeFill.style.width = `${pct5}%`;
      gaugeTrack.append(gaugeFill);

      const remaining = Math.max(0, meta.hardPity - ps.currentPity5);
      const remRow = detailElement("div", "banner-rem-row");
      remRow.append(
        detailElement("span", "", `5성까지 최대 ${remaining}회`),
        detailElement("span", "view-link", poolKey === "301" || activePoolFilter === poolKey ? "기록 보기 ›" : "›")
      );

      const totalRow = detailElement("p", "banner-total-row", `총 ${formatNumber(ps.totalPulls)}회 · 5성 ${ps.fiveStars.length}개`);

      body.append(pityRow, gaugeTrack, remRow, totalRow);
      if (poolKey === "301" && ps.crTracked) {
        const crRow = detailElement("div", "banner-cr-row");
        const crVal = clampInt(ps.crCount, 0, 3);
        const badgeText = crVal >= 3
          ? "✦ 다음 50/50 확정!"
          : crVal === 2
            ? "상승 (~75%)"
            : "기본 50%";
        const badgeCls = crVal >= 3 ? "banner-cr-badge cr-max" : crVal === 2 ? "banner-cr-badge cr-hot" : "banner-cr-badge";
        crRow.append(
          detailElement("span", "", `별빛 포착 ${crVal}/3`),
          detailElement("span", badgeCls, badgeText)
        );
        body.append(crRow);
      }
      card.append(visual, body);

      const toggleFilter = () => {
        wishPoolFilter.value = wishPoolFilter.value === poolKey ? "" : poolKey;
        wishCurrentPage = 1;
        renderBannerCards();
        renderPulledShowcase();
        renderWishTimeline();
        renderWishHistoryTable();
      };
      card.addEventListener("click", toggleFilter);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleFilter();
        }
      });
      return card;
    })
  );
}

function renderPityDistribution() {
  if (!currentAnalysis) return;
  const maxCount = Math.max(1, ...currentAnalysis.buckets.map((b) => b.count));
  const totalFives = currentAnalysis.global.totalFive;

  wishDistAvg.textContent = currentAnalysis.global.avgFivePity === "—" ? "0.0" : currentAnalysis.global.avgFivePity;

  let peakBucket = null;
  currentAnalysis.buckets.forEach((b) => {
    if (b.count > 0 && (!peakBucket || b.count >= peakBucket.count)) {
      peakBucket = b;
    }
  });
  wishDistPeak.textContent = peakBucket ? `최다 구간 ${peakBucket.rangeLabel}` : "데이터 없음";

  wishPityDist.replaceChildren(
    ...currentAnalysis.buckets.map((b) => {
      const col = detailElement("div", "dist-col");
      col.title = `${b.rangeLabel}: ${b.count}회`;
      const track = detailElement("div", "dist-col-track");
      const barHeight = totalFives === 0 || b.count === 0 ? 2 : Math.max(6, Math.round((b.count / maxCount) * 105));
      const isPeak = Boolean(peakBucket && b === peakBucket && b.count > 0);
      const bar = detailElement("div", `dist-col-bar${isPeak ? " peak" : ""}`);
      bar.style.height = `${barHeight}px`;
      track.append(bar);
      col.append(track, detailElement("span", "dist-col-label", b.label));
      return col;
    })
  );
}

function formatWishDateShort(timeStr) {
  const datePart = String(timeStr || "").split(" ")[0];
  return datePart ? datePart.replace(/-/g, ".") : "—";
}

function getFilteredWishRecords() {
  if (!currentAnalysis) return [];
  const query = wishSearch.value.trim().toLocaleLowerCase("ko");
  const pool = wishPoolFilter.value;
  const type = wishTypeFilter.value;

  return currentAnalysis.records.filter((record) => {
    if (pool && record.poolKey !== pool) return false;
    if (selectedRankFilter && String(record.rank) !== selectedRankFilter) return false;
    if (type && record.itemType !== type) return false;
    if (query) {
      const nameMatch = record.name.toLocaleLowerCase("ko").includes(query);
      const typeMatch = record.itemType.toLocaleLowerCase("ko").includes(query);
      if (!nameMatch && !typeMatch) return false;
    }
    return true;
  });
}

function renderWishHistoryTable() {
  const filtered = getFilteredWishRecords();
  wishFilteredCount.textContent = formatNumber(filtered.length);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (wishCurrentPage > totalPages) wishCurrentPage = totalPages;
  const start = (wishCurrentPage - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  wishRows.replaceChildren(
    ...slice.map((record) => {
      const row = document.createElement("tr");
      const meta = getPoolMeta(record.poolKey);

      const rankTd = detailElement("td", `stars-${record.rank}`, "★".repeat(record.rank));

      const nameTd = document.createElement("td");
      if (record.rank === 5) nameTd.className = "name-5";
      else if (record.rank === 4) nameTd.className = "name-4";
      const nameWrap = detailElement("span", "wish-name-cell");
      const avatarUrl = getWishAvatarUrl(record.name);
      if (avatarUrl) {
        const avatar = document.createElement("img");
        avatar.src = avatarUrl;
        avatar.alt = "";
        avatar.className = "wish-inline-avatar";
        avatar.loading = "lazy";
        avatar.referrerPolicy = "no-referrer";
        avatar.addEventListener("error", () => avatar.remove(), { once: true });
        nameWrap.append(avatar);
      }
      nameWrap.append(detailElement("span", "", record.name));
      if (record.winStatus === "win") nameWrap.append(detailElement("span", "chip-tag win", "승리"));
      else if (record.winStatus === "lose") nameWrap.append(detailElement("span", "chip-tag lose", "픽뚫"));
      else if (record.winStatus === "guaranteed") nameWrap.append(detailElement("span", "chip-tag guar", "확정"));
      nameTd.append(nameWrap);

      const typeTd = detailElement("td", "", record.itemType || "—");
      const poolTd = detailElement("td", "", meta.shortLabel || meta.label);
      const timeTd = detailElement("td", "", formatWishDateShort(record.time));
      timeTd.title = record.time;

      const pityText = record.rank === 5 ? String(record.pity5) : record.rank === 4 ? String(record.pity4) : "—";
      const pityTd = detailElement("td", "num-col", pityText);

      row.append(rankTd, nameTd, typeTd, poolTd, timeTd, pityTd);
      return row;
    })
  );

  wishEmptyResults.hidden = filtered.length > 0;
  wishPagination.hidden = filtered.length <= PAGE_SIZE;
  wishPageInfo.textContent = `${wishCurrentPage}  /  ${totalPages}`;
  wishPrevPage.disabled = wishCurrentPage <= 1;
  wishNextPage.disabled = wishCurrentPage >= totalPages;
}

/* ---------------- PowerShell Script Builders ---------------- */

function buildGameDataPathPowerShell() {
  return String.raw`$gameDataPath = ''
if (-not [string]::IsNullOrWhiteSpace($providedInstallPath)) {
  $providedInstallPath = [Environment]::ExpandEnvironmentVariables($providedInstallPath.Trim().Trim('"'))
  if (-not (Test-Path -LiteralPath $providedInstallPath -PathType Container)) { throw '입력한 원신 설치 위치를 찾지 못했습니다. 폴더 경로를 확인하세요.' }
  $resolvedInstallPath = (Resolve-Path -LiteralPath $providedInstallPath).Path
  if ((Split-Path -Leaf $resolvedInstallPath) -eq 'StarRail_Data') { throw '스타레일 경로입니다. 원신의 GenshinImpact_Data 또는 YuanShen_Data 경로를 입력하세요.' }
  if ((Split-Path -Leaf $resolvedInstallPath) -in @('GenshinImpact_Data', 'YuanShen_Data')) {
    $gameDataPath = $resolvedInstallPath
  } else {
    $gameDataDirectory = Get-ChildItem -LiteralPath $resolvedInstallPath -Directory -Recurse -Force -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -in @('GenshinImpact_Data', 'YuanShen_Data') } |
      Select-Object -First 1
    if ($gameDataDirectory) { $gameDataPath = $gameDataDirectory.FullName }
  }
  if (-not $gameDataPath) { throw '입력한 폴더 안에서 GenshinImpact_Data 또는 YuanShen_Data 폴더를 찾지 못했습니다.' }
} else {
  $logPaths = @(
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\HoYoverse\Genshin Impact\output_log.txt'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt.last'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\HoYoverse\Genshin Impact\output_log.txt.last'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\原神\output_log.txt'),
    (Join-Path $env:USERPROFILE 'AppData\LocalLow\HoYoverse\原神\output_log.txt')
  )
  $logFile = $logPaths | Where-Object { Test-Path -LiteralPath $_ } |
    ForEach-Object { Get-Item -LiteralPath $_ -ErrorAction SilentlyContinue } |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $logFile) { throw '게임 로그를 찾지 못했습니다. 원신에서 기원 기록 화면을 연 뒤 다시 시도하세요.' }
  $logText = Get-Content -LiteralPath $logFile.FullName -Raw -Encoding UTF8
  $gamePaths = [regex]::Matches($logText, '(?i)[A-Z]:[\\/][^\r\n"]*?[\\/](?:GenshinImpact_Data|YuanShen_Data)(?=[\\/])')
  if ($gamePaths.Count -eq 0) { throw '로그에서 게임 설치 위치를 찾지 못했습니다. 기원 기록 화면을 연 뒤 다시 시도하세요.' }
  $gameDataPath = $gamePaths[$gamePaths.Count - 1].Value -replace '/', '\'
}`;
}

function buildWishCacheReadPowerShell() {
  return String.raw`$cacheRoot = Join-Path $gameDataPath 'webCaches'
$cacheFiles = @(Get-ChildItem -LiteralPath $cacheRoot -Filter 'data_2' -File -Recurse -Force -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending)
if ($cacheFiles.Count -eq 0) { throw '게임 캐시를 찾지 못했습니다. 게임에서 기원 기록 화면을 연 뒤 다시 시도하세요.' }
$cacheBytes = $null
$cacheShare = [IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete
foreach ($cacheFile in $cacheFiles) {
  $cacheStream = $null
  $cacheMemory = $null
  try {
    $cacheStream = [IO.File]::Open($cacheFile.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Read, $cacheShare)
    $cacheMemory = New-Object System.IO.MemoryStream
    $cacheStream.CopyTo($cacheMemory)
    $cacheBytes = $cacheMemory.ToArray()
  } catch [System.IO.IOException] {
    continue
  } finally {
    if ($cacheMemory) { $cacheMemory.Dispose() }
    if ($cacheStream) { $cacheStream.Dispose() }
  }
  if ($cacheBytes -and $cacheBytes.Length -gt 0) { break }
}
if (-not $cacheBytes -or $cacheBytes.Length -eq 0) { throw '게임 캐시를 읽을 수 없습니다. 게임을 종료한 뒤 다시 시도하세요.' }
$cacheText = [Text.Encoding]::GetEncoding(28591).GetString($cacheBytes)`;
}

function quotePowerShellArgument(value) {
  return `'${String(value || "").replace(/'/g, "''")}'`;
}

function escapePowerShellDoubleQuotedString(value) {
  return String(value).replace(/`/g, "``").replace(/\$/g, "`$").replace(/"/g, '`"');
}

function buildWishPowerShellCommand(installPath) {
  const script = String.raw`param([string]$providedInstallPath)
$ErrorActionPreference = 'Stop'
${buildGameDataPathPowerShell()}
${buildWishCacheReadPowerShell()}
$pattern = 'https?://[^\x00-\x20"''<>]+?/(?:event/)?gacha_info/api/getGachaLog\?[^\x00-\x20"''<>]+'
$candidates = [regex]::Matches($cacheText, $pattern, [Text.RegularExpressions.RegexOptions]::IgnoreCase)
$links = @()
foreach ($candidate in $candidates) {
  $candidateUrl = $candidate.Value.Replace('\u0026', '&').TrimEnd([char[]]@('"', [char]39, ')', ']', '}', ',', ';'))
  if ($candidateUrl -match '(?i)[?&]auth_appid=webview_gacha(?:&|$)' -and
      $candidateUrl -match '(?i)[?&]authkey=[^&]+' -and
      $candidateUrl -match '(?i)[?&]game_biz=hk4e_[a-z0-9_]+') {
    $links += $candidateUrl
  }
}
if ($links.Count -eq 0) { throw '기원 링크를 찾지 못했습니다. 게임에서 기원 기록 화면을 다시 연 뒤 재시도하세요.' }
$wishUri = [Uri]$links[$links.Count - 1]
$apiHosts = @{
  'hk4e-api-os.hoyoverse.com' = 'https://public-operation-hk4e-sg.hoyoverse.com/'
  'public-operation-hk4e-sg.hoyoverse.com' = 'https://public-operation-hk4e-sg.hoyoverse.com/'
  'hk4e-api.mihoyo.com' = 'https://public-operation-hk4e.mihoyo.com/'
  'public-operation-hk4e.mihoyo.com' = 'https://public-operation-hk4e.mihoyo.com/'
}
if ($wishUri.Scheme -ne 'https' -or $wishUri.AbsolutePath -notmatch '^/(?:event/)?gacha_info/api/getGachaLog/?$') { throw '기원 링크 형식이 올바르지 않습니다.' }
$apiBase = $apiHosts[$wishUri.Host.ToLowerInvariant()]
if (-not $apiBase) { throw '허용되지 않은 공식 API 주소입니다.' }
Add-Type -AssemblyName System.Web
$query = [System.Web.HttpUtility]::ParseQueryString($wishUri.Query)
if (-not $query.Get('authkey') -or $query.Get('auth_appid') -ne 'webview_gacha' -or -not $query.Get('game_biz')) {
  throw '기원 인증 정보를 확인할 수 없습니다. 게임에서 기원 기록을 다시 여세요.'
}
$queryKeys = @('authkey', 'authkey_ver', 'sign_type', 'auth_appid', 'game_biz', 'region', 'game_uid', 'device_type', 'plat_type', 'platform', 'lang', 'timezone', 'timestamp')
$lang = $query.Get('lang')
if (-not $lang) { $lang = 'ko-kr' }
$allItems = New-Object System.Collections.ArrayList
$uid = ''
foreach ($gachaType in @('301', '302', '200', '500', '100')) {
  $page = 1
  $endId = ''
  while ($page -le 250) {
    $requestParams = @{}
    foreach ($key in $queryKeys) {
      $value = $query.Get($key)
      if (-not [string]::IsNullOrWhiteSpace($value)) { $requestParams[$key] = $value }
    }
    $requestParams['gacha_type'] = $gachaType
    $requestParams['page'] = [string]$page
    $requestParams['size'] = '20'
    $requestParams['lang'] = $lang
    if ($endId) { $requestParams['end_id'] = $endId } else { $null = $requestParams.Remove('end_id') }
    $requestQuery = ($requestParams.Keys | Sort-Object | ForEach-Object {
      [Uri]::EscapeDataString([string]$_) + '=' + [Uri]::EscapeDataString([string]$requestParams[$_])
    }) -join '&'
    $apiUrl = $apiBase + 'gacha_info/api/getGachaLog?' + $requestQuery
    $resp = Invoke-WebRequest -Uri $apiUrl -Method Get -TimeoutSec 30 -MaximumRedirection 0 -UseBasicParsing -ErrorAction Stop
    $resp.RawContentStream.Position = 0
    $sr = New-Object System.IO.StreamReader($resp.RawContentStream, [Text.Encoding]::UTF8)
    $rawJson = $sr.ReadToEnd()
    $sr.Dispose()
    $result = $rawJson | ConvertFrom-Json
    if ([string]$result.retcode -ne '0') {
      if ([string]$result.message -match '(?i)authkey') { throw '인증 링크가 만료되었습니다. 게임에서 기원 기록을 다시 여세요.' }
      throw '원신 API에서 기원 기록을 가져오지 못했습니다.'
    }
    $pageItems = @($result.data.list)
    if ($pageItems.Count -eq 0) { break }
    if (-not $uid) { $uid = [string]$pageItems[0].uid }
    foreach ($item in $pageItems) {
      $count = [string]$item.count
      if (-not $count) { $count = '1' }
      $null = $allItems.Add([pscustomobject][ordered]@{
        uigf_gacha_type = $gachaType
        gacha_type = [string]$item.gacha_type
        item_id = [string]$item.item_id
        count = $count
        time = [string]$item.time
        name = [string]$item.name
        item_type = [string]$item.item_type
        rank_type = [string]$item.rank_type
        id = [string]$item.id
      })
    }
    $nextEndId = [string]$pageItems[$pageItems.Count - 1].id
    if ($pageItems.Count -lt 20) { break }
    if (-not $nextEndId -or $nextEndId -eq $endId) { break }
    $endId = $nextEndId
    $page += 1
    Start-Sleep -Milliseconds 450
  }
  Start-Sleep -Milliseconds 450
}
if ($allItems.Count -eq 0) { throw '기원 기록을 찾지 못했습니다.' }
$uigf = [ordered]@{
  info = [ordered]@{
    export_timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    export_app = 'Teyvat Station'
    export_app_version = '2.0.0'
    version = 'v4.1'
  }
  hk4e = @([ordered]@{ uid = $uid; timezone = 8; lang = $lang; list = @($allItems.ToArray()) })
}
$outputName = 'genshin-wish-history-{0}.json' -f (Get-Date -Format 'yyyyMMdd-HHmmss')
$outputPath = Join-Path ([Environment]::GetFolderPath('Desktop')) $outputName
$uigf | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $outputPath -Encoding UTF8
Write-Host ("기원 기록 {0}개를 {1}에 저장했습니다." -f $allItems.Count, $outputPath) -ForegroundColor Green`;
  return `& {\n${script}\n} ${quotePowerShellArgument(installPath)}`;
}

function isExternalHttpsWeb() {
  return window.location.protocol === "https:" && !["localhost", "127.0.0.1"].includes(window.location.hostname);
}

function buildWishUrlPowerShellCommand(installPath) {
  const scriptFile = isExternalHttpsWeb() ? "get-genshin-wishes.ps1" : "get-genshin-wish-url.ps1";
  const helperUrl = new URL(scriptFile, window.location.href);
  let scriptExpression;
  if (helperUrl.protocol === "file:") {
    const helperPath = decodeURIComponent(helperUrl.pathname)
      .replace(/^\/([A-Za-z]:)/, "$1")
      .replace(/\//g, "\\");
    scriptExpression = `(Get-Content -Raw -Encoding UTF8 ${escapePowerShellDoubleQuotedString(quotePowerShellArgument(helperPath))})`;
  } else {
    scriptExpression = `(&{$w=New-Object Net.WebClient;$w.Encoding=[Text.Encoding]::UTF8;$w.DownloadString(${escapePowerShellDoubleQuotedString(quotePowerShellArgument(helperUrl.href))})})`;
  }
  const installPathArgument = escapePowerShellDoubleQuotedString(quotePowerShellArgument(installPath));
  const invocation = installPath
    ? `&{$(${scriptExpression})} ${installPathArgument}`
    : `&{$(${scriptExpression})}`;
  return `[Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12; Invoke-Expression "${invocation}"`;
}

function refreshWishPowerShellCommands() {
  const installPath = wishInstallPath.value.trim();
  wishPowerShellCommand.value = buildWishPowerShellCommand(installPath);
  wishUrlPowerShellCommand.value = buildWishUrlPowerShellCommand(installPath);
}

async function copyTextFromTextarea(textarea, button, feedback, successMessage) {
  if (button.disabled) return;
  const origLabel = button.textContent;
  try {
    await navigator.clipboard.writeText(textarea.value);
    feedback.textContent = successMessage;
    feedback.className = "wish-feedback compact-feedback success";
    button.textContent = "복사됨 ✓";
    setTimeout(() => { button.textContent = origLabel; }, 1600);
  } catch {
    textarea.focus();
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    feedback.textContent = copied
      ? successMessage
      : "자동 복사를 사용할 수 없습니다. 명령을 직접 선택해 복사해 주세요.";
    feedback.className = copied
      ? "wish-feedback compact-feedback success"
      : "wish-feedback compact-feedback error";
  }
}

/* ---------------- Direct HoYoverse API Import (All Devices) ---------------- */

function extractWishUrlFromText(rawText) {
  const cleaned = String(rawText || "").replace(/\\u0026/gi, "&");
  const candidates = cleaned.match(/https?:\/\/[^\s"'<>()[\]{}]+/gi) || [];
  const preferred = candidates.find((u) => /authkey=/i.test(u)) || candidates[0] || cleaned.trim();
  const qIndex = preferred.indexOf("?");
  if (qIndex === -1) return preferred;
  const hashIndex = preferred.indexOf("#", qIndex);
  const head = preferred.slice(0, qIndex + 1);
  const queryPart = hashIndex === -1 ? preferred.slice(qIndex + 1) : preferred.slice(qIndex + 1, hashIndex);
  const tail = hashIndex === -1 ? "" : preferred.slice(hashIndex);
  // Preserve literal '+' characters in base64 authkeys when copied across mobile apps
  return head + queryPart.replace(/\+/g, "%2B") + tail;
}

function resolveWishApiBase(sourceUrl) {
  const host = sourceUrl.hostname.toLowerCase();
  if (WISH_API_HOSTS[host]) {
    if (!/^\/(?:event\/)?gacha_info\/api\/getGachaLog\/?$/.test(sourceUrl.pathname)) {
      throw new Error("공식 기원 API 경로(/gacha_info/api/getGachaLog)가 아닙니다.");
    }
    return WISH_API_HOSTS[host];
  }
  if (WISH_WEBVIEW_HOSTS.has(host)) {
    const gameBiz = (sourceUrl.searchParams.get("game_biz") || "").toLowerCase();
    return gameBiz === "hk4e_cn" || host.endsWith(".mihoyo.com")
      ? "https://public-operation-hk4e.mihoyo.com/"
      : "https://public-operation-hk4e-sg.hoyoverse.com/";
  }
  throw new Error("HTTPS HoYoverse 공식 기원 API 또는 웹뷰 URL만 사용할 수 있습니다.");
}

function resolveCorsProxyUrl() {
  const raw = (wishProxyUrlInput?.value || cloudSettings.wishProxyUrl || "").trim();
  if (!raw) return "";
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("입력한 CORS 프록시 URL 형식을 확인해 주세요.");
  }
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw new Error("CORS 프록시 URL은 HTTPS 또는 localhost 주소만 사용할 수 있습니다.");
  }
  return parsed.href;
}

function buildWishApiRequest(rawInput, gachaType, page, endId) {
  const normalizedInput = extractWishUrlFromText(rawInput);
  let sourceUrl;
  try {
    sourceUrl = new URL(normalizedInput);
  } catch {
    throw new Error("기원 기록 URL 형식을 확인해 주세요.");
  }

  if (sourceUrl.protocol !== "https:" || sourceUrl.username || sourceUrl.password || sourceUrl.port) {
    throw new Error("HTTPS HoYoverse 공식 기원 URL만 사용할 수 있습니다.");
  }

  const apiBase = resolveWishApiBase(sourceUrl);
  const sourceParams = sourceUrl.searchParams;
  if (!sourceParams.get("authkey") || !/^hk4e_[a-z0-9_]+$/i.test(sourceParams.get("game_biz") || "")) {
    throw new Error("URL에 기원 인증 정보(authkey, game_biz)가 없습니다. 게임에서 기원 기록 화면을 다시 여세요.");
  }

  const requestUrl = new URL("gacha_info/api/getGachaLog", apiBase);
  const requestParams = requestUrl.searchParams;
  WISH_API_QUERY_KEYS.forEach((key) => {
    const value = sourceParams.get(key);
    if (value) requestParams.set(key, value);
  });
  if (!requestParams.has("auth_appid")) requestParams.set("auth_appid", "webview_gacha");
  requestParams.set("gacha_type", gachaType);
  requestParams.set("page", String(page));
  requestParams.set("size", "20");
  if (!requestParams.has("lang")) requestParams.set("lang", "ko-kr");
  if (endId) requestParams.set("end_id", endId);

  const proxyUrl = resolveCorsProxyUrl();
  if (proxyUrl) {
    const proxied = new URL(proxyUrl);
    proxied.searchParams.set("url", requestUrl.href);
    return proxied;
  }
  return requestUrl;
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      }, { once: true });
    }
  });
}

async function fetchWishHistoryFromUrl(rawUrl, { onProgress, signal } = {}) {
  const records = [];
  let detectedUid = "";

  for (let poolIndex = 0; poolIndex < WISH_GACHA_TYPES.length; poolIndex += 1) {
    const gachaType = WISH_GACHA_TYPES[poolIndex];
    let page = 1;
    let endId = "";

    while (page <= 250) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      onProgress?.({
        poolKey: gachaType,
        poolIndex,
        totalPools: WISH_GACHA_TYPES.length,
        page,
        fetchedCount: records.length
      });

      const requestUrl = buildWishApiRequest(rawUrl, gachaType, page, endId);
      let result = null;
      let attempts = 0;

      while (attempts < 4) {
        attempts += 1;
        let response;
        try {
          response = await fetch(requestUrl, {
            method: "GET",
            credentials: "omit",
            cache: "no-store",
            redirect: "error",
            signal
          });
        } catch (err) {
          if (err?.name === "AbortError") throw err;
          const isLocalhost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
          const hasProxy = Boolean((wishProxyUrlInput?.value || cloudSettings.wishProxyUrl || "").trim());
          throw new Error(
            window.location.protocol === "file:"
              ? "file:// 환경에서 브라우저 CORS 제한으로 차단되었습니다. 실행하기.bat으로 열거나 'UIGF 파일 · 클라우드' 탭을 사용해 주세요."
              : !isLocalhost && !hasProxy
                ? "외부 웹에서는 HoYoverse가 직접 URL 호출(CORS)을 차단합니다. Windows PC 탭의 1줄 PowerShell 명령어로 기록 데이터를 바로 복사해 붙여넣거나, 개인 CORS 프록시 / UIGF 파일을 이용해 주세요."
                : "HoYoverse 공식 API(또는 프록시)에 연결하지 못했습니다. URL/프록시 주소와 네트워크 상태를 확인해 주세요."
          );
        }

        if (!response.ok) {
          throw new Error(`공식 기원 API 요청에 실패했습니다 (HTTP ${response.status}).`);
        }

        try {
          result = await response.json();
        } catch {
          throw new Error("공식 기원 API 응답을 읽을 수 없습니다.");
        }

        // Handle -110 (visit too frequently) with backoff
        if (String(result?.retcode) === "-110" && attempts < 4) {
          await sleep(1200 * attempts, signal);
          continue;
        }
        break;
      }

      if (String(result?.retcode) !== "0") {
        if (/authkey/i.test(String(result?.message || "")) || String(result?.retcode) === "-101" || String(result?.retcode) === "-100") {
          throw new Error("인증 URL이 만료되었거나 유효하지 않습니다. 게임에서 기원 기록을 다시 연 뒤 URL을 새로 추출하세요.");
        }
        throw new Error(`공식 기원 API 오류 (코드 ${String(result?.retcode ?? "알 수 없음")}: ${result?.message || ""})`);
      }

      const pageItems = result?.data?.list;
      if (!Array.isArray(pageItems)) {
        throw new Error("공식 기원 API 응답에 기록 목록이 없습니다.");
      }
      if (pageItems.length === 0) break;

      pageItems.forEach((item) => {
        if (!detectedUid && item?.uid) detectedUid = String(item.uid);
        records.push({ ...item, uigf_gacha_type: gachaType });
      });

      const nextEndId = String(pageItems[pageItems.length - 1]?.id || "");
      if (pageItems.length < 20) break;
      if (!nextEndId || nextEndId === endId) break;
      endId = nextEndId;
      page += 1;
      await sleep(380, signal);
    }

    await sleep(350, signal);
  }

  if (records.length === 0) {
    throw new Error("가져올 기원 기록이 없습니다. 최근 6개월(또는 1년) 내 기원 기록이 있는지 확인하세요.");
  }

  return { uid: detectedUid || "default", list: records };
}

async function startUrlImport(rawUrl, feedbackEl, clearInputEl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    feedbackEl.textContent = "먼저 PowerShell에서 복사한 기원 데이터나 URL을 붙여넣어 주세요.";
    feedbackEl.className = "wish-feedback compact-feedback error";
    return;
  }

  // Support direct UIGF/API JSON pasted from get-genshin-wishes.ps1 (works on GitHub Pages with zero CORS!)
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      const groups = extractWishGroups(parsed);
      saveAndDisplayWishGroups(groups, {
        merge: wishMergeToggle.checked,
        sourceLabel: "PowerShell 직접 가져오기"
      });
      feedbackEl.textContent = "기원 기록을 성공적으로 불러왔습니다!";
      feedbackEl.className = "wish-feedback compact-feedback success";
      if (clearInputEl) clearInputEl.value = "";
      closeImportDialog();
      return;
    } catch (error) {
      feedbackEl.textContent = error instanceof SyntaxError
        ? "JSON 데이터 형식을 확인해 주세요."
        : error.message;
      feedbackEl.className = "wish-feedback compact-feedback error";
      return;
    }
  }

  activeImportAbortController = new AbortController();
  importWishUrlButton.disabled = true;
  cancelWishUrlButton.hidden = false;
  wishImportProgress.hidden = false;
  wishProgressBar.style.width = "8%";
  wishProgressLabel.textContent = "공식 HoYoverse API 연결 중...";
  wishProgressCount.textContent = "0개";
  feedbackEl.textContent = "기원 기록을 불러오는 중입니다. 잠시만 기다려 주세요...";
  feedbackEl.className = "wish-feedback compact-feedback";

  try {
    const group = await fetchWishHistoryFromUrl(trimmed, {
      signal: activeImportAbortController.signal,
      onProgress: ({ poolKey, poolIndex, totalPools, page, fetchedCount }) => {
        const pct = Math.min(96, Math.round(((poolIndex + 0.15) / totalPools) * 100));
        wishProgressBar.style.width = `${pct}%`;
        wishProgressLabel.textContent = `${getPoolMeta(poolKey).label} (${page}페이지)`;
        wishProgressCount.textContent = `${formatNumber(fetchedCount)}개`;
      }
    });

    wishProgressBar.style.width = "100%";
    wishProgressLabel.textContent = "기록 분석 완료!";
    wishProgressCount.textContent = `${formatNumber(group.list.length)}개`;

    saveAndDisplayWishGroups([group], {
      merge: wishMergeToggle.checked,
      sourceLabel: "공식 API URL 가져오기"
    });

    feedbackEl.textContent = `${formatNumber(group.list.length)}개 기록을 가져왔습니다! 인증 URL은 입력란에서 지웠습니다.`;
    feedbackEl.className = "wish-feedback compact-feedback success";
    if (clearInputEl) clearInputEl.value = "";
    closeImportDialog();
  } catch (error) {
    if (error?.name === "AbortError") {
      feedbackEl.textContent = "가져오기를 중단했습니다.";
      feedbackEl.className = "wish-feedback compact-feedback";
    } else {
      feedbackEl.textContent = error instanceof Error ? error.message : "기원 기록을 가져오지 못했습니다.";
      feedbackEl.className = "wish-feedback compact-feedback error";
    }
  } finally {
    activeImportAbortController = null;
    importWishUrlButton.disabled = false;
    if (autoExtractImportBtn) autoExtractImportBtn.disabled = false;
    cancelWishUrlButton.hidden = true;
    setTimeout(() => {
      if (!activeImportAbortController) wishImportProgress.hidden = true;
    }, 900);
  }
}

async function checkLocalServerSupport() {
  if (window.location.protocol === "file:") return;
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.ok && (data.mode === "local-ps" || data.mode === "desktop-app")) {
      detectedServerMode = data.mode;
      localServerBox.hidden = false;
    }
  } catch {
    // Static host without local PowerShell bridge
  }
}

async function autoExtractAndImport() {
  switchImportTab("pc");
  autoExtractImportBtn.disabled = true;
  wishUrlFeedback.textContent = "원신 게임 로그와 캐시에서 기원 URL을 자동으로 찾는 중...";
  wishUrlFeedback.className = "wish-feedback compact-feedback";
  try {
    const installPath = wishInstallPath.value.trim();
    const qs = installPath ? `?installPath=${encodeURIComponent(installPath)}` : "";
    const res = await fetch(`/api/wish-url${qs}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data.url) {
      throw new Error(data?.error || "기원 URL을 찾지 못했습니다.");
    }
    wishUrl.value = data.url;
    await startUrlImport(data.url, wishUrlFeedback, wishUrl);
  } catch (error) {
    wishUrlFeedback.textContent = error instanceof Error ? error.message : "자동 URL 추출에 실패했습니다.";
    wishUrlFeedback.className = "wish-feedback compact-feedback error";
    autoExtractImportBtn.disabled = false;
  }
}

/* ---------------- UIGF File / JSON / Export / Sample ---------------- */

async function handleWishFile(file) {
  if (!file) return;
  wishFileFeedback.textContent = "";
  wishFileFeedback.className = "wish-feedback compact-feedback";
  try {
    const parsed = JSON.parse(await file.text());
    const groups = extractWishGroups(parsed);
    saveAndDisplayWishGroups(groups, {
      merge: wishMergeToggle.checked,
      sourceLabel: `파일(${file.name})`
    });
    closeImportDialog();
  } catch (error) {
    const msg = error instanceof SyntaxError
      ? "JSON 파일을 읽지 못했습니다. 올바른 UIGF JSON인지 확인해 주세요."
      : error.message;
    wishFileFeedback.textContent = msg;
    wishFileFeedback.className = "wish-feedback compact-feedback error";
  } finally {
    wishFile.value = "";
  }
}

async function exportActiveUigf() {
  const account = wishStore.accounts[wishStore.activeUid];
  if (!account || !account.items.length) return;

  const uigf = {
    info: {
      export_timestamp: Math.floor(Date.now() / 1000),
      export_app: "Teyvat Station",
      export_app_version: "2.0.0",
      version: "v4.1"
    },
    hk4e: [
      {
        uid: account.uid === "default" ? "0" : account.uid,
        timezone: 8,
        lang: "ko-kr",
        list: account.items.map((item) => ({
          uigf_gacha_type: item.poolKey,
          gacha_type: item.gacha_type || item.poolKey,
          item_id: item.item_id || "",
          count: item.count || "1",
          time: item.time,
          name: item.name,
          item_type: item.itemType || "",
          rank_type: String(item.rank),
          id: item.id
        }))
      }
    ]
  };

  const jsonText = JSON.stringify(uigf, null, 2);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const fileName = `genshin-wish-history-${account.uid}-${stamp}.json`;
  const isTouchMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");

  if (isTouchMobile && typeof File !== "undefined" && typeof navigator.canShare === "function") {
    try {
      const file = new File([jsonText], fileName, { type: "application/json" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "원신 기원 기록 백업 (UIGF v4.1)",
          text: "티바트 스테이션 기원 기록 JSON 파일입니다.",
          files: [file]
        });
        setWishFeedback("UIGF v4.1 JSON 파일을 공유했습니다.", "success");
        return;
      }
    } catch (error) {
      if (error && error.name === "AbortError") return;
    }
  }

  const blob = new Blob([jsonText], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
  setWishFeedback("UIGF v4.1 JSON 파일로 내보냈습니다.", "success");
}

function clearActiveWishHistory() {
  const uid = wishStore.activeUid;
  if (!uid) return;
  delete wishStore.accounts[uid];
  const remaining = Object.keys(wishStore.accounts);
  wishStore.activeUid = remaining[0] || "";
  saveWishStore();
  renderActiveAccountWishes();
  setWishFeedback("선택한 계정의 기원 기록을 브라우저에서 지웠습니다.", "");
}

/* ---------------- Owned Account Roster (Wishes + Enka + GOOD + Manual) ---------------- */

function getUniqueRosterCharacters() {
  const seen = new Set();
  const list = [];
  characters.forEach((c) => {
    const key = c.baseId || c.id;
    if (seen.has(key)) return;
    seen.add(key);
    const isTraveler = key === "10000005" || key === "10000007";
    list.push({
      ...c,
      rosterKey: key,
      displayName: isTraveler ? `여행자 (${key === "10000005" ? "남" : "여"})` : c.name
    });
  });
  return list;
}

function findCharacterByNameOrId(nameOrId) {
  const target = String(nameOrId || "").trim().toLowerCase();
  if (!target) return null;
  return characters.find((c) =>
    c.id.toLowerCase() === target ||
    (c.baseId && c.baseId.toLowerCase() === target) ||
    (c.rawName && c.rawName.toLowerCase() === target) ||
    c.name.toLowerCase() === target
  ) || null;
}

function mergeOwnedCharacter(rosterMap, key, patch) {
  const prev = rosterMap[key] || {
    key,
    name: patch.name || key,
    constellation: 0,
    level: 0,
    pulls: 0,
    sources: []
  };
  const nextSources = [...new Set([...(prev.sources || []), ...(patch.sources || [])])];
  rosterMap[key] = {
    key,
    name: patch.name || prev.name,
    constellation: Math.min(6, Math.max(Number(prev.constellation || 0), Number(patch.constellation || 0))),
    level: Math.max(Number(prev.level || 0), Number(patch.level || 0)),
    pulls: Math.max(Number(prev.pulls || 0), Number(patch.pulls || 0)),
    sources: nextSources
  };
}

function syncOwnedFromWishes({ silent = false, autoOnlyIfEmpty = false, targetUid = "" } = {}) {
  const wishUid = targetUid || wishStore.activeUid;
  const items = wishStore.accounts?.[wishUid]?.items || [];
  if (!items.length) {
    if (!silent) setOwnedFeedback("먼저 '기원 트래커'에서 기원 기록을 가져와 주세요.", "error");
    return 0;
  }

  const accountKey = wishUid && wishUid !== "sample" ? wishUid : activeOwnedAccountKey();
  const rosterMap = getOwnedRosterMap(accountKey);
  if (autoOnlyIfEmpty && Object.keys(rosterMap).length > 0) return 0;

  const pullCounts = new Map();
  items.forEach((item) => {
    const matched = findCharacterByNameOrId(item.name);
    const isChar = item.itemType === "캐릭터" || (!item.itemType && matched) || matched;
    if (!isChar || item.itemType === "무기") return;
    const key = matched ? (matched.baseId || matched.id) : item.name;
    const entry = pullCounts.get(key) || { name: matched?.rawName || item.name, count: 0 };
    entry.count += 1;
    pullCounts.set(key, entry);
  });

  pullCounts.forEach(({ name, count }, key) => {
    mergeOwnedCharacter(rosterMap, key, {
      name,
      constellation: Math.min(6, Math.max(0, count - 1)),
      pulls: count,
      sources: ["wishes"]
    });
  });

  saveOwnedStore();
  renderOwnedRoster();
  if (!silent) {
    setOwnedFeedback(`기원 기록에서 ${pullCounts.size}명의 캐릭터를 보유 목록에 동기화했습니다.`, "success");
  }
  return pullCounts.size;
}

function syncOwnedFromEnka(profileCharacters, uid) {
  if (!profileCharacters.length) return 0;
  const accountKey = uid || activeOwnedAccountKey();
  if (accountKey && wishStore.accounts?.[accountKey]) {
    wishStore.activeUid = accountKey;
  }
  const rosterMap = getOwnedRosterMap(accountKey);
  let synced = 0;

  profileCharacters.forEach((avatar) => {
    const avatarId = String(avatar.avatarId ?? avatar.avatarID ?? "");
    if (!avatarId) return;
    const matched = findCharacterByNameOrId(avatarId);
    const key = matched ? (matched.baseId || matched.id) : avatarId;
    const cCount = Array.isArray(avatar.talentIdList) ? avatar.talentIdList.length : 0;
    mergeOwnedCharacter(rosterMap, key, {
      name: matched?.rawName || `캐릭터 ${avatarId}`,
      constellation: cCount,
      level: Number(avatar.level || 0),
      sources: ["enka"]
    });
    synced += 1;
  });

  saveOwnedStore();
  renderOwnedRoster();
  return synced;
}

async function ensureEnglishAvatarKeyMap() {
  if (enAvatarKeyMap) return enAvatarKeyMap;
  const payload = await fetchJson("https://gi.yatta.moe/api/v2/en/avatar");
  const items = Object.values(payload?.data?.items || {});
  const map = new Map();
  items.forEach((item) => {
    if (!item?.name || item.id === undefined) return;
    const baseId = String(item.id).split("-")[0];
    const normalized = item.name.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    map.set(normalized, baseId);
  });
  map.set("traveler", "10000005");
  map.set("aether", "10000005");
  map.set("lumine", "10000007");
  enAvatarKeyMap = map;
  return map;
}

async function handleGoodImportFile(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data?.characters) || data.characters.length === 0) {
      throw new Error("GOOD 형식의 characters 배열을 찾을 수 없습니다.");
    }
    setOwnedFeedback("GOOD JSON 캐릭터 목록을 매칭하는 중...", "");
    const keyMap = await ensureEnglishAvatarKeyMap();
    const rosterMap = getOwnedRosterMap();
    let importedCount = 0;

    data.characters.forEach((entry) => {
      if (!entry?.key) return;
      const normKey = String(entry.key).replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      const baseId = keyMap.get(normKey);
      const matched = baseId ? findCharacterByNameOrId(baseId) : findCharacterByNameOrId(entry.key);
      const rosterKey = matched ? (matched.baseId || matched.id) : (baseId || entry.key);
      mergeOwnedCharacter(rosterMap, rosterKey, {
        name: matched?.rawName || entry.key,
        constellation: Number(entry.constellation || 0),
        level: Number(entry.level || 0),
        sources: ["good"]
      });
      importedCount += 1;
    });

    saveOwnedStore();
    renderOwnedRoster();
    setOwnedFeedback(`GOOD JSON에서 ${importedCount}명의 보유 캐릭터를 반영했습니다.`, "success");
  } catch (error) {
    setOwnedFeedback(
      error instanceof SyntaxError ? "JSON 파일을 읽지 못했습니다." : error.message,
      "error"
    );
  } finally {
    goodImportFile.value = "";
  }
}

function createOwnedCharacterCard(character, ownedEntry) {
  const isOwned = Boolean(ownedEntry);
  const card = document.createElement("article");
  card.className = `character-card owned-card${isOwned ? "" : " is-missing"}`;
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${character.displayName} 상세 정보 보기`);

  const portrait = document.createElement("div");
  portrait.className = "portrait";
  const placeholder = detailElement("span", "portrait-placeholder", "✦");
  portrait.append(placeholder);

  const candidates = characterImages(character);
  if (candidates.length) {
    const image = document.createElement("img");
    image.alt = character.displayName;
    image.loading = "lazy";
    attachImageWithFallback(image, candidates, { onLoad: () => placeholder.remove() });
    portrait.append(image);
  }

  if (character.rarity) {
    portrait.append(detailElement("span", "rarity", `${character.rarity}★`));
  }
  if (isOwned) {
    const c = Number(ownedEntry.constellation || 0);
    portrait.append(
      detailElement("span", `constellation-badge${c >= 6 ? " c6" : ""}`, c === 0 ? "명함" : `${c}돌`)
    );
  }

  const meta = document.createElement("div");
  meta.className = "card-meta";
  meta.append(detailElement("h3", "", character.displayName));
  const tags = detailElement("div", "card-tags");
  [character.vision, character.weapon].filter(Boolean).forEach((t) => tags.append(detailElement("span", "", t)));
  if (ownedEntry?.level) tags.append(detailElement("span", "", `Lv.${ownedEntry.level}`));
  if (ownedEntry?.pulls) tags.append(detailElement("span", "", `기원 ${ownedEntry.pulls}회`));
  meta.append(tags);

  const controls = detailElement("div", "owned-card-controls");
  const rosterMap = getOwnedRosterMap();
  const key = character.rosterKey;

  if (isOwned) {
    const stepper = detailElement("div", "owned-stepper");
    const minus = detailElement("button", "mini-ctrl-btn", "−");
    minus.type = "button";
    minus.title = "돌파 -1";
    minus.addEventListener("click", (e) => {
      e.stopPropagation();
      rosterMap[key].constellation = Math.max(0, Number(rosterMap[key].constellation || 0) - 1);
      saveOwnedStore();
      renderOwnedRoster();
    });
    const plus = detailElement("button", "mini-ctrl-btn", "+");
    plus.type = "button";
    plus.title = "돌파 +1";
    plus.addEventListener("click", (e) => {
      e.stopPropagation();
      rosterMap[key].constellation = Math.min(6, Number(rosterMap[key].constellation || 0) + 1);
      saveOwnedStore();
      renderOwnedRoster();
    });
    stepper.append(minus, plus);

    const removeBtn = detailElement("button", "mini-ctrl-btn remove", "제거");
    removeBtn.type = "button";
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      delete rosterMap[key];
      saveOwnedStore();
      renderOwnedRoster();
    });
    controls.append(stepper, removeBtn);
  } else {
    const addBtn = detailElement("button", "mini-ctrl-btn", "+ 보유 추가");
    addBtn.type = "button";
    addBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      mergeOwnedCharacter(rosterMap, key, {
        name: character.rawName || character.displayName,
        constellation: 0,
        sources: ["manual"]
      });
      saveOwnedStore();
      renderOwnedRoster();
    });
    controls.append(addBtn);
  }

  meta.append(controls);
  card.append(portrait, meta);
  card.addEventListener("click", () => openCharacter(character));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCharacter(character);
    }
  });
  return card;
}

function renderOwnedRoster() {
  const uniqueChars = getUniqueRosterCharacters();
  const rosterMap = getOwnedRosterMap();

  const ownedList = uniqueChars.filter((c) => Boolean(rosterMap[c.rosterKey]));
  const fiveOwned = ownedList.filter((c) => Number(c.rarity) === 5);
  const fourOwned = ownedList.filter((c) => Number(c.rarity) === 4);
  const fiveConstSum = fiveOwned.reduce((sum, c) => sum + Number(rosterMap[c.rosterKey]?.constellation || 0), 0);
  const fourC6Count = fourOwned.filter((c) => Number(rosterMap[c.rosterKey]?.constellation || 0) >= 6).length;
  const totalCatalog = uniqueChars.length;
  const missingCount = Math.max(0, totalCatalog - ownedList.length);
  const coverage = totalCatalog ? ((ownedList.length / totalCatalog) * 100).toFixed(1) : "0.0";

  document.querySelector("#owned-total-count").textContent = `${ownedList.length}명`;
  document.querySelector("#owned-coverage").textContent = `도감 수집률 ${coverage}% (${ownedList.length}/${totalCatalog})`;
  document.querySelector("#owned-five-count").textContent = `${fiveOwned.length}명`;
  document.querySelector("#owned-five-const").textContent = `총 돌파 합계 ${fiveConstSum}돌`;
  document.querySelector("#owned-four-count").textContent = `${fourOwned.length}명`;
  document.querySelector("#owned-four-c6").textContent = `6돌 달성 ${fourC6Count}명`;
  document.querySelector("#owned-missing-count").textContent = `${missingCount}명`;

  const query = ownedSearch.value.trim().toLocaleLowerCase("ko");
  const elementVal = ownedElementFilter.value;

  const filtered = uniqueChars.filter((c) => {
    const isOwned = Boolean(rosterMap[c.rosterKey]);
    if (ownedViewMode === "owned" && !isOwned) return false;
    if (ownedViewMode === "missing" && isOwned) return false;
    if (ownedRankFilter && String(c.rarity) !== ownedRankFilter) return false;
    if (elementVal && c.vision !== elementVal) return false;
    if (query) {
      const n = c.displayName.toLocaleLowerCase("ko");
      const raw = String(c.rawName || "").toLocaleLowerCase("ko");
      if (!n.includes(query) && !raw.includes(query)) return false;
    }
    return true;
  });

  // Sort owned by rarity desc then constellation desc then release desc
  filtered.sort((a, b) => {
    const oa = rosterMap[a.rosterKey];
    const ob = rosterMap[b.rosterKey];
    if (Boolean(oa) !== Boolean(ob)) return oa ? -1 : 1;
    const rankDiff = Number(b.rarity || 0) - Number(a.rarity || 0);
    if (rankDiff !== 0) return rankDiff;
    if (oa && ob) {
      const cDiff = Number(ob.constellation || 0) - Number(oa.constellation || 0);
      if (cDiff !== 0) return cDiff;
    }
    return (b.release || 0) - (a.release || 0);
  });

  ownedCharacterGrid.replaceChildren(...filtered.map((c) => createOwnedCharacterCard(c, rosterMap[c.rosterKey])));
  ownedEmptyState.hidden = !(ownedViewMode === "owned" && ownedList.length === 0 && !query && !elementVal && !ownedRankFilter);
}

/* ---------------- Account Showcase (Enka.Network) ---------------- */

function accountErrorMessage(status) {
  const messages = {
    400: "UID 형식을 확인해 주세요.",
    404: "계정을 찾지 못했거나 프로필이 비공개 상태입니다.",
    424: "게임 업데이트 중이거나 Enka.Network에서 데이터를 가져오지 못했습니다.",
    429: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    500: "Enka.Network 서버 오류입니다. 잠시 후 다시 시도해 주세요.",
    503: "Enka.Network가 일시적으로 이용할 수 없습니다."
  };
  return messages[status] || `캐릭터 조회에 실패했습니다 (HTTP ${status}).`;
}

function createAccountCharacter(avatar) {
  const avatarId = String(avatar.avatarId ?? avatar.avatarID ?? "");
  const character = characters.find((item) => item.id === avatarId || item.baseId === avatarId);
  const card = document.createElement("article");
  card.className = "character-card account-character";

  const portrait = document.createElement("div");
  portrait.className = "portrait";
  const placeholder = detailElement("span", "portrait-placeholder", "✦");
  portrait.append(placeholder);

  const candidates = character ? characterImages(character) : [];
  if (candidates.length) {
    const image = document.createElement("img");
    image.alt = character.name;
    image.loading = "lazy";
    attachImageWithFallback(image, candidates, { onLoad: () => placeholder.remove() });
    portrait.append(image);
  }
  if (character?.rarity) {
    portrait.append(detailElement("span", "rarity", `${character.rarity}★`));
  }

  const meta = document.createElement("div");
  meta.className = "card-meta";
  meta.append(detailElement("h3", "", character?.name || `캐릭터 ${avatarId}`));
  const tags = detailElement("div", "card-tags");
  if (character?.vision) tags.append(detailElement("span", "", character.vision));
  if (avatar.level) tags.append(detailElement("span", "", `Lv. ${avatar.level}`));
  if (Array.isArray(avatar.talentIdList)) {
    tags.append(detailElement("span", "", `운명의 자리 ${avatar.talentIdList.length}`));
  }
  meta.append(tags);
  card.append(portrait, meta);
  return card;
}

function renderAccountProfile(data) {
  const playerInfo = data.playerInfo || {};
  const detailedCharacters = Array.isArray(data.avatarInfoList) ? data.avatarInfoList : [];
  const showcaseCharacters = Array.isArray(playerInfo.showAvatarInfoList) ? playerInfo.showAvatarInfoList : [];
  const profileCharacters = (detailedCharacters.length ? detailedCharacters : showcaseCharacters)
    .filter((avatar) => avatar && (avatar.avatarId !== undefined || avatar.avatarID !== undefined))
    .map((avatar) => {
      const avatarId = String(avatar.avatarId ?? avatar.avatarID);
      const showcaseInfo = showcaseCharacters.find((item) => String(item.avatarId ?? item.avatarID) === avatarId);
      return { ...avatar, level: avatar.level || showcaseInfo?.level };
    });

  document.querySelector("#account-nickname").textContent = playerInfo.nickname || "플레이어";
  const playerMeta = [
    playerInfo.level ? `모험 등급 ${playerInfo.level}` : "",
    playerInfo.worldLevel !== undefined ? `월드 레벨 ${playerInfo.worldLevel}` : "",
    playerInfo.finishAchievementNum !== undefined ? `업적 ${playerInfo.finishAchievementNum}` : ""
  ].filter(Boolean);
  document.querySelector("#account-meta").textContent = playerMeta.join(" · ");
  document.querySelector("#account-character-count").textContent = `${profileCharacters.length}명 전시 중`;
  accountCharacterGrid.replaceChildren(...profileCharacters.map(createAccountCharacter));
  accountEmpty.hidden = profileCharacters.length > 0;
  accountProfile.hidden = false;
  const mergedCount = syncOwnedFromEnka(profileCharacters, accountUid.value.trim());
  accountFeedback.textContent = detailedCharacters.length
    ? `공개 쇼케이스 캐릭터를 불러왔고 ${mergedCount}명을 보유 목록에 반영했습니다.`
    : profileCharacters.length
      ? `상세 공개 설정이 꺼져 있어 공개된 캐릭터와 레벨만 표시합니다. (${mergedCount}명 보유 목록 반영)`
      : "공개된 캐릭터가 없습니다. 게임에서 캐릭터 쇼케이스와 캐릭터 상세 정보 공개 설정을 확인해 주세요.";
  accountFeedback.className = "wish-feedback";
}

async function lookupAccount(uid) {
  accountProfile.hidden = true;
  accountFeedback.textContent = "Enka.Network에서 공개 프로필을 조회하고 있어요...";
  accountFeedback.className = "wish-feedback";
  accountSubmit.disabled = true;
  try {
    const enkaUrl = `https://enka.network/api/uid/${encodeURIComponent(uid)}/`;
    const proxyUrl = resolveCorsProxyUrl();
    const targetUrl = proxyUrl ? (() => {
      const p = new URL(proxyUrl);
      p.searchParams.set("url", enkaUrl);
      return p.href;
    })() : enkaUrl;
    const response = await fetch(targetUrl);
    if (!response.ok) {
      throw new Error(accountErrorMessage(response.status));
    }
    const data = await response.json();
    if (!data || typeof data !== "object" || !data.playerInfo) {
      throw new Error("프로필 응답을 읽을 수 없습니다.");
    }
    renderAccountProfile(data);
  } catch (error) {
    console.error("Enka.Network 계정 조회 실패.", error);
    const isExternal = isExternalHttpsWeb();
    const hasProxy = Boolean((wishProxyUrlInput?.value || cloudSettings.wishProxyUrl || "").trim());
    accountFeedback.textContent = error instanceof TypeError
      ? (isExternal && !hasProxy
        ? "Enka.Network는 외부 웹 도메인의 직접 CORS 요청을 차단합니다. 로컬 실행(실행하기.bat)이나 개인 CORS 프록시 설정 후 조회할 수 있습니다."
        : "Enka.Network에 연결하지 못했습니다. 네트워크나 브라우저 연결을 확인해 주세요.")
      : error.message;
    accountFeedback.className = "wish-feedback error";
  } finally {
    accountSubmit.disabled = false;
  }
}

/* ---------------- Personal Cloud Backup & Sync ---------------- */

function buildCloudBackupPayload() {
  const realAccounts = {};
  Object.entries(wishStore.accounts || {}).forEach(([uid, acc]) => {
    if (uid !== "sample" && acc && Array.isArray(acc.items)) {
      realAccounts[uid] = acc;
    }
  });
  const activeUid = wishStore.activeUid && wishStore.activeUid !== "sample"
    ? wishStore.activeUid
    : Object.keys(realAccounts)[0] || "";

  return {
    app: "Teyvat Station",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    wishes: { activeUid, accounts: realAccounts },
    owned: ownedStore,
    favorites: [...favorites]
  };
}

function applyCloudBackupPayload(payload, { merge = true } = {}) {
  if (!payload || typeof payload !== "object") {
    throw new Error("백업 JSON 형식이 올바르지 않습니다.");
  }
  const hasAny = payload.wishes || payload.owned || Array.isArray(payload.favorites);
  if (!hasAny) {
    throw new Error("기원 기록, 보유 캐릭터 또는 명단 데이터가 없는 파일입니다.");
  }

  if (merge) {
    // Merge wishes
    const incomingAccounts = payload.wishes?.accounts || {};
    Object.entries(incomingAccounts).forEach(([uid, acc]) => {
      if (uid === "sample" || !Array.isArray(acc?.items)) return;
      const existing = wishStore.accounts[uid]?.items || [];
      const merged = dedupeWishItems([...existing, ...acc.items]);
      wishStore.accounts[uid] = {
        uid,
        updatedAt: acc.updatedAt || new Date().toISOString(),
        items: merged
      };
    });
    if (!wishStore.activeUid || wishStore.activeUid === "sample") {
      wishStore.activeUid = payload.wishes?.activeUid || Object.keys(wishStore.accounts)[0] || "";
    }

    // Merge owned characters
    const incomingOwned = payload.owned || {};
    Object.entries(incomingOwned).forEach(([accountKey, roster]) => {
      if (!roster || typeof roster !== "object") return;
      const target = getOwnedRosterMap(accountKey);
      Object.entries(roster).forEach(([charKey, entry]) => {
        if (entry && typeof entry === "object") mergeOwnedCharacter(target, charKey, entry);
      });
    });

    // Merge favorites
    if (Array.isArray(payload.favorites)) {
      payload.favorites.forEach((id) => {
        if (typeof id === "string") favorites.add(id);
      });
    }
  } else {
    wishStore = payload.wishes?.accounts
      ? { activeUid: payload.wishes.activeUid || "", accounts: payload.wishes.accounts }
      : { activeUid: "", accounts: {} };
    ownedStore = payload.owned && typeof payload.owned === "object" ? payload.owned : {};
    favorites = new Set(Array.isArray(payload.favorites) ? payload.favorites.filter((id) => typeof id === "string") : []);
  }

  localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(wishStore));
  localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(ownedStore));

  renderActiveAccountWishes();
  renderOwnedRoster();
  render();
  updateCloudLocalSummary();
}

function updateCloudLocalSummary() {
  const wishCount = Object.entries(wishStore.accounts || {})
    .filter(([uid]) => uid !== "sample")
    .reduce((sum, [, acc]) => sum + (acc?.items?.length || 0), 0);
  const ownedCount = Object.keys(getOwnedRosterMap()).length;
  const syncNote = cloudSettings.lastSyncAt
    ? ` · 마지막 동기화: ${new Date(cloudSettings.lastSyncAt).toLocaleString("ko-KR")}`
    : "";
  cloudLocalSummary.textContent = `로컬 현황: 기원 ${formatNumber(wishCount)}개 · 보유 ${ownedCount}명 · 명단 ${favorites.size}명${syncNote}`;
}

function setCloudFeedback(el, message, type = "") {
  el.textContent = message;
  el.className = type ? `wish-feedback compact-feedback ${type}` : "wish-feedback compact-feedback";
}

function syncCloudInputsFromState() {
  ghTokenInput.value = cloudSettings.ghToken || "";
  ghGistIdInput.value = cloudSettings.ghGistId || "";
  ghAutoSync.checked = Boolean(cloudSettings.ghAutoSync);
  updateCloudLocalSummary();
}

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

async function findExistingBackupGistId(token) {
  const gists = await githubGistRequest("/gists?per_page=50", token);
  const match = Array.isArray(gists)
    ? gists.find((g) => g?.files && Boolean(g.files[CLOUD_BACKUP_FILENAME]))
    : null;
  return match?.id || "";
}

async function saveToGitHubGist({ silent = false } = {}) {
  const token = (ghTokenInput.value || cloudSettings.ghToken || "").trim();
  if (!token) {
    if (!silent) setCloudFeedback(ghFeedback, "먼저 GitHub Personal Access Token을 입력해 주세요.", "error");
    return;
  }

  cloudSettings.ghToken = token;
  cloudSettings.ghAutoSync = ghAutoSync.checked;
  let gistId = (ghGistIdInput.value || cloudSettings.ghGistId || "").trim();

  if (!silent) {
    ghSaveBtn.disabled = true;
    ghLoadBtn.disabled = true;
    setCloudFeedback(ghFeedback, "GitHub 비공개 Gist에 저장하는 중...", "");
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

    cloudSettings.ghGistId = result.id;
    cloudSettings.lastSyncAt = new Date().toISOString();
    ghGistIdInput.value = result.id;
    saveCloudSettings();
    updateCloudLocalSummary();

    if (!silent) {
      setCloudFeedback(ghFeedback, `비공개 Gist(${result.id})에 안전하게 저장했습니다!`, "success");
    }
  } catch (error) {
    if (!silent) {
      setCloudFeedback(ghFeedback, error instanceof Error ? error.message : "GitHub 클라우드 저장에 실패했습니다.", "error");
    }
  } finally {
    ghSaveBtn.disabled = false;
    ghLoadBtn.disabled = false;
  }
}

async function loadFromGitHubGist() {
  const token = ghTokenInput.value.trim();
  if (!token) {
    setCloudFeedback(ghFeedback, "먼저 GitHub Personal Access Token을 입력해 주세요.", "error");
    return;
  }

  cloudSettings.ghToken = token;
  let gistId = ghGistIdInput.value.trim();

  ghSaveBtn.disabled = true;
  ghLoadBtn.disabled = true;
  setCloudFeedback(ghFeedback, "GitHub 클라우드에서 백업을 찾는 중...", "");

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
    applyCloudBackupPayload(parsed, { merge: cloudMergeToggle.checked });

    cloudSettings.ghGistId = gist.id;
    cloudSettings.lastSyncAt = new Date().toISOString();
    ghGistIdInput.value = gist.id;
    saveCloudSettings();
    updateCloudLocalSummary();
    setCloudFeedback(ghFeedback, `GitHub Gist(${gist.id})에서 데이터를 불러와 반영했습니다!`, "success");
  } catch (error) {
    setCloudFeedback(ghFeedback, error instanceof Error ? error.message : "GitHub 백업을 불러오지 못했습니다.", "error");
  } finally {
    ghSaveBtn.disabled = false;
    ghLoadBtn.disabled = false;
  }
}

function scheduleAutoCloudSync() {
  const canGh = Boolean(cloudSettings.ghAutoSync && cloudSettings.ghToken);
  const canFb = Boolean(firebaseState?.autoSync && firebaseState?.session?.refreshToken && getActiveFirebaseConfig()?.apiKey);
  if (!canGh && !canFb) return;
  clearTimeout(autoCloudSyncTimer);
  autoCloudSyncTimer = setTimeout(() => {
    if (canGh) saveToGitHubGist({ silent: true });
    if (canFb) saveToFirebaseCloud({ silent: true });
  }, 1500);
}

/* ---------------- Email Auth & Firebase Firestore Sync ---------------- */

function loadFirebaseState() {
  try {
    const raw = localStorage.getItem(FIREBASE_STORAGE_KEY);
    if (!raw) {
      return { config: { ...DEFAULT_FIREBASE_CONFIG }, autoSync: true, session: null, lastSyncAt: "" };
    }
    const parsed = JSON.parse(raw);
    return {
      config: {
        apiKey: String(parsed?.config?.apiKey || DEFAULT_FIREBASE_CONFIG.apiKey || ""),
        authDomain: String(parsed?.config?.authDomain || DEFAULT_FIREBASE_CONFIG.authDomain || ""),
        projectId: String(parsed?.config?.projectId || DEFAULT_FIREBASE_CONFIG.projectId || ""),
        googleClientId: String(parsed?.config?.googleClientId || DEFAULT_FIREBASE_CONFIG.googleClientId || "")
      },
      autoSync: parsed?.autoSync !== undefined ? Boolean(parsed.autoSync) : true,
      session: parsed?.session && typeof parsed.session === "object" ? parsed.session : null,
      lastSyncAt: String(parsed?.lastSyncAt || "")
    };
  } catch {
    return { config: { ...DEFAULT_FIREBASE_CONFIG }, autoSync: true, session: null, lastSyncAt: "" };
  }
}

function saveFirebaseState() {
  try {
    localStorage.setItem(FIREBASE_STORAGE_KEY, JSON.stringify(firebaseState));
  } catch {
    // Ignore storage quota errors for auth metadata
  }
}

function isSiteWideFirebaseEnabled() {
  if (siteFirebaseConfig?.apiKey && siteFirebaseConfig?.projectId) return true;
  if (DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.projectId) return true;
  return false;
}

function getActiveFirebaseConfig() {
  if (siteFirebaseConfig?.apiKey && siteFirebaseConfig?.projectId) return siteFirebaseConfig;
  if (DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.projectId) return DEFAULT_FIREBASE_CONFIG;
  const cfg = firebaseState?.config;
  if (cfg?.apiKey && cfg?.projectId) return cfg;
  return null;
}

let firebaseSdkApp = null;
let firebaseSdkAuth = null;
let firebaseSdkConfigKey = "";
let firebaseSdkRedirectHandled = false;

async function syncSessionFromFirebaseUser(user, explicitIdToken = "") {
  if (!user) return null;
  const idToken = explicitIdToken || (await user.getIdToken());
  const extractedProviders = [
    ...new Set((user.providerData || []).map((p) => p?.providerId).filter(Boolean))
  ];
  if (!firebaseState) firebaseState = loadFirebaseState();
  const providers = extractedProviders.length
    ? extractedProviders
    : Array.isArray(firebaseState.session?.providers)
      ? firebaseState.session.providers
      : [];
  firebaseState.session = {
    uid: user.uid,
    email: user.email || firebaseState.session?.email || "",
    displayName: user.displayName || firebaseState.session?.displayName || "",
    idToken,
    refreshToken: user.refreshToken || firebaseState.session?.refreshToken || "",
    expiresAt: Date.now() + 50 * 60 * 1000,
    providers
  };
  saveFirebaseState();
  updateAuthUiState();
  return firebaseState.session;
}

function ensureFirebaseSdkAuth() {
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

  firebaseSdkAuth.onAuthStateChanged(async (user) => {
    if (!user) return;
    try {
      await syncSessionFromFirebaseUser(user);
    } catch {
      // Ignore background state sync error
    }
  });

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
        setCloudFeedback(authFeedback, "", "");
        setCloudFeedback(
          fbSyncFeedback,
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
        const targetFeedback = firebaseState?.session ? fbSyncFeedback : authFeedback;
        setCloudFeedback(
          targetFeedback,
          mapFirebaseErrorMessage(err?.code || err?.message),
          "error"
        );
      });
  }

  return firebaseSdkAuth;
}

async function loadSiteFirebaseConfig() {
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
      siteFirebaseConfig = { apiKey, authDomain, projectId, googleClientId };
      ensureFirebaseSdkAuth();
      updateAuthUiState();
      if (settingsDialog?.open) syncSettingsUiFromState();
    }
  } catch {
    // Optional site-wide config file
  }
}

function parseFirebaseConfigText(rawText) {
  const text = String(rawText || "").trim();
  if (!text) {
    throw new Error("Firebase 설정 내용을 붙여넣어 주세요.");
  }

  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Support JS snippet pasted directly from Firebase Console (`const firebaseConfig = { apiKey: "...", ... };`)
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
  const googleClientId = String(parsed?.googleClientId || fbGoogleClientIdInput?.value || firebaseState?.config?.googleClientId || "").trim();
  if (!apiKey || !projectId) {
    throw new Error("apiKey와 projectId를 찾지 못했습니다. Firebase Console의 firebaseConfig 전체를 붙여넣어 주세요.");
  }
  return { apiKey, authDomain, projectId, googleClientId };
}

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

function updateAuthUiState() {
  const cfg = getActiveFirebaseConfig();
  const siteWide = isSiteWideFirebaseEnabled();
  const session = firebaseState?.session;
  const loggedIn = Boolean(cfg && session?.email && session?.uid && (session?.idToken || session?.refreshToken));

  if (fbConfigDetails) {
    fbConfigDetails.hidden = siteWide;
    if (!siteWide && !cfg && authDialog?.open) {
      fbConfigDetails.open = true;
    }
  }
  if (fbConfigStatus) {
    fbConfigStatus.textContent = cfg ? `연결됨 (${cfg.projectId})` : "미설정";
  }
  if (!siteWide && fbConfigInput && cfg && !fbConfigInput.value.trim()) {
    fbConfigInput.value = JSON.stringify({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId }, null, 2);
  }
  if (!siteWide && fbGoogleClientIdInput && cfg?.googleClientId && !fbGoogleClientIdInput.value.trim()) {
    fbGoogleClientIdInput.value = cfg.googleClientId;
  }
  if (fbCurrentOrigin) {
    fbCurrentOrigin.textContent = window.location.origin === "null" ? "http://localhost:8765 (file:// 미지원)" : window.location.origin;
  }
  if (fbAutoSync) {
    fbAutoSync.checked = Boolean(firebaseState?.autoSync);
  }

  const providers = Array.isArray(session?.providers) ? session.providers : [];
  const hasGoogleLinked = providers.includes("google.com");

  if (authForm) authForm.hidden = loggedIn;
  if (authSignedInPanel) authSignedInPanel.hidden = !loggedIn;
  if (authLinkGoogleBtn) authLinkGoogleBtn.hidden = !loggedIn || hasGoogleLinked;

  if (openAuthBtn) {
    openAuthBtn.classList.toggle("is-connected", loggedIn);
    if (authBtnLabel) {
      authBtnLabel.textContent = loggedIn ? (session.displayName || session.email.split("@")[0]) : "로그인";
    }
  }

  if (authAccountBadge) {
    if (!loggedIn) {
      authAccountBadge.hidden = true;
      authAccountBadge.replaceChildren();
    } else {
      authAccountBadge.hidden = false;
      const providerLabels = [];
      if (providers.includes("password")) providerLabels.push("이메일");
      if (hasGoogleLinked) providerLabels.push("Google");
      const providerNote = providerLabels.length ? ` · 연결: ${providerLabels.join(" + ")}` : "";
      const syncText = firebaseState.lastSyncAt
        ? `마지막 동기화: ${new Date(firebaseState.lastSyncAt).toLocaleString("ko-KR")}${providerNote}`
        : `UID: ${session.uid}${providerNote}`;
      const meta = detailElement("div", "account-connected-meta");
      meta.append(
        detailElement("span", "", `✉ ${session.email} (로그인됨)`),
        detailElement("small", "", syncText)
      );
      authAccountBadge.replaceChildren(meta);
    }
  }
}

function closeAllModalsExcept(except = null) {
  [importDialog, cloudDialog, mobileDialog, authDialog, settingsDialog, calcDialog, shareCardDialog, redeemDialog, dialog].forEach((dlg) => {
    if (dlg && dlg !== except && dlg.open) dlg.close();
  });
}

function openAuthDialog({ updateHash = true } = {}) {
  closeAllModalsExcept(authDialog);
  if (!firebaseState) firebaseState = loadFirebaseState();
  updateAuthUiState();
  if (!isSiteWideFirebaseEnabled() && !getActiveFirebaseConfig() && fbConfigDetails) {
    fbConfigDetails.open = true;
  }
  if (authDialog && !authDialog.open) {
    authDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#login") {
    history.replaceState(null, "", "#login");
  }
}

function closeAuthDialog() {
  if (authDialog && authDialog.open) {
    authDialog.close();
  }
  if (window.location.hash === "#login" || window.location.hash === "#auth") {
    history.replaceState(null, "", "#wishes");
  }
}

async function firebaseIdentityRequest(endpoint, body) {
  const cfg = getActiveFirebaseConfig();
  if (!cfg) {
    if (fbConfigDetails) fbConfigDetails.open = true;
    throw new Error("먼저 아래 'Firebase 연결 설정'에 apiKey와 projectId를 저장해 주세요.");
  }
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(mapFirebaseErrorMessage(data?.error?.message));
  }
  return data;
}

async function ensureFreshFirebaseIdToken() {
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
  const session = firebaseState?.session;
  if (!cfg || !session) {
    throw new Error("먼저 이메일로 로그인해 주세요.");
  }
  if (session.idToken && Number(session.expiresAt || 0) > Date.now() + 60000) {
    return session.idToken;
  }
  if (!session.refreshToken) {
    firebaseState.session = null;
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
  const data = await res.json();
  if (!res.ok || !data?.id_token) {
    firebaseState.session = null;
    saveFirebaseState();
    updateAuthUiState();
    throw new Error("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
  }

  firebaseState.session = {
    ...session,
    idToken: data.id_token,
    refreshToken: data.refresh_token || session.refreshToken,
    uid: data.user_id || session.uid,
    expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000)
  };
  saveFirebaseState();
  return firebaseState.session.idToken;
}

function setAuthBusy(busy) {
  if (authLoginBtn) authLoginBtn.disabled = busy;
  if (authSignupBtn) authSignupBtn.disabled = busy;
  if (authResetBtn) authResetBtn.disabled = busy;
  if (authGoogleBtn) authGoogleBtn.disabled = busy;
  if (authLinkGoogleBtn) authLinkGoogleBtn.disabled = busy;
}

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

async function handleFirebaseGoogleAuth({ linkMode = false } = {}) {
  const feedbackEl = linkMode ? fbSyncFeedback : authFeedback;
  const cfg = getActiveFirebaseConfig();
  if (!cfg) {
    if (fbConfigDetails) fbConfigDetails.open = true;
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
    setCloudFeedback(authFeedback, "", "");
    setCloudFeedback(
      fbSyncFeedback,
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

async function handleFirebaseAuthSubmit(mode) {
  const email = (authEmailInput?.value || "").trim();
  const password = authPasswordInput?.value || "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setCloudFeedback(authFeedback, "올바른 이메일 주소를 입력해 주세요.", "error");
    authEmailInput?.focus();
    return;
  }
  if (mode !== "reset" && password.length < 6) {
    setCloudFeedback(authFeedback, "비밀번호는 6자 이상 입력해 주세요.", "error");
    authPasswordInput?.focus();
    return;
  }

  setAuthBusy(true);
  setCloudFeedback(
    authFeedback,
    mode === "signup" ? "회원가입 진행 중..." : mode === "reset" ? "비밀번호 재설정 메일 전송 중..." : "로그인 중...",
    ""
  );

  try {
    const sdkAuth = ensureFirebaseSdkAuth();
    if (sdkAuth) {
      if (mode === "reset") {
        await sdkAuth.sendPasswordResetEmail(email);
        setCloudFeedback(authFeedback, `${email} 로 비밀번호 재설정 메일을 보냈습니다.`, "success");
        return;
      }
      const cred = mode === "signup"
        ? await sdkAuth.createUserWithEmailAndPassword(email, password)
        : await sdkAuth.signInWithEmailAndPassword(email, password);
      await syncSessionFromFirebaseUser(cred.user);
      if (authPasswordInput) authPasswordInput.value = "";
      setCloudFeedback(authFeedback, "", "");
      setCloudFeedback(
        fbSyncFeedback,
        mode === "signup"
          ? "회원가입 및 로그인 완료! 'Firebase에 저장'으로 현재 기록을 백업하세요."
          : "로그인되었습니다! '불러오기'로 다른 기기의 기록을 가져올 수 있습니다.",
        "success"
      );
      return;
    }

    if (mode === "reset") {
      await firebaseIdentityRequest("sendOobCode", { requestType: "PASSWORD_RESET", email });
      setCloudFeedback(authFeedback, `${email} 로 비밀번호 재설정 메일을 보냈습니다.`, "success");
      return;
    }

    const endpoint = mode === "signup" ? "signUp" : "signInWithPassword";
    const data = await firebaseIdentityRequest(endpoint, {
      email,
      password,
      returnSecureToken: true
    });
    const lookedProviders = mode === "login" ? await refreshFirebaseProviders(data.idToken) : null;
    firebaseState.session = {
      uid: data.localId,
      email: data.email || email,
      displayName: data.displayName || "",
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + (Number(data.expiresIn || 3600) * 1000),
      providers: lookedProviders || ["password"]
    };
    saveFirebaseState();
    if (authPasswordInput) authPasswordInput.value = "";
    updateAuthUiState();
    setCloudFeedback(authFeedback, "", "");
    setCloudFeedback(
      fbSyncFeedback,
      mode === "signup"
        ? "회원가입 및 로그인 완료! 'Firebase에 저장'으로 현재 기록을 백업하세요."
        : "로그인되었습니다! '불러오기'로 다른 기기의 기록을 가져올 수 있습니다.",
      "success"
    );
  } catch (error) {
    setCloudFeedback(
      authFeedback,
      error?.code ? mapFirebaseErrorMessage(error.code) : (error instanceof Error ? error.message : "이메일 인증에 실패했습니다."),
      "error"
    );
  } finally {
    setAuthBusy(false);
  }
}

async function saveToFirebaseCloud({ silent = false } = {}) {
  const cfg = getActiveFirebaseConfig();
  const session = firebaseState?.session;
  if (!cfg || !session?.uid) return;

  if (fbSaveBtn) fbSaveBtn.disabled = true;
  if (fbLoadBtn) fbLoadBtn.disabled = true;
  if (!silent) setCloudFeedback(fbSyncFeedback, "Firebase 클라우드에 저장하는 중...", "");

  try {
    const idToken = await ensureFreshFirebaseIdToken();
    const uid = firebaseState.session.uid;
    const nowIso = new Date().toISOString();
    const payloadJson = JSON.stringify(buildCloudBackupPayload());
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
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 403) {
        throw new Error("Firestore 권한 거부(403). Firebase 설정 아래의 '보안 규칙'을 Firestore에 게시해 주세요.");
      }
      throw new Error(data?.error?.message || `Firebase 저장 실패 (HTTP ${res.status})`);
    }
    firebaseState.lastSyncAt = nowIso;
    saveFirebaseState();
    updateAuthUiState();
    if (!silent) {
      setCloudFeedback(fbSyncFeedback, "Firebase 클라우드에 저장했습니다! 다른 기기에서 로그인해 바로 불러올 수 있습니다.", "success");
    }
  } catch (error) {
    if (!silent) {
      setCloudFeedback(fbSyncFeedback, error instanceof Error ? error.message : "Firebase 저장 실패", "error");
    }
  } finally {
    if (fbSaveBtn) fbSaveBtn.disabled = false;
    if (fbLoadBtn) fbLoadBtn.disabled = false;
  }
}

async function loadFromFirebaseCloud({ silent = false } = {}) {
  const cfg = getActiveFirebaseConfig();
  const session = firebaseState?.session;
  if (!cfg || !session?.uid) return;

  if (fbSaveBtn) fbSaveBtn.disabled = true;
  if (fbLoadBtn) fbLoadBtn.disabled = true;
  if (!silent) setCloudFeedback(fbSyncFeedback, "Firebase 클라우드에서 기록을 불러오는 중...", "");

  try {
    const idToken = await ensureFreshFirebaseIdToken();
    const uid = firebaseState.session.uid;
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    const res = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${idToken}` }
    });
    if (res.status === 404) {
      throw new Error("이 이메일 계정에 아직 저장된 클라우드 기록이 없습니다. 먼저 'Firebase에 저장'을 눌러 주세요.");
    }
    const data = await res.json();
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
    applyCloudBackupPayload(parsed, { merge: fbMergeToggle?.checked !== false });
    firebaseState.lastSyncAt = data?.fields?.updatedAt?.stringValue || new Date().toISOString();
    saveFirebaseState();
    updateAuthUiState();
    if (!silent) {
      setCloudFeedback(fbSyncFeedback, "Firebase 클라우드에서 기록을 불러와 반영했습니다!", "success");
    }
  } catch (error) {
    if (!silent) {
      setCloudFeedback(fbSyncFeedback, error instanceof Error ? error.message : "Firebase 불러오기 실패", "error");
    }
  } finally {
    if (fbSaveBtn) fbSaveBtn.disabled = false;
    if (fbLoadBtn) fbLoadBtn.disabled = false;
  }
}

function logoutFirebaseUser() {
  if (!firebaseState) firebaseState = loadFirebaseState();
  firebaseState.session = null;
  saveFirebaseState();
  ensureFirebaseSdkAuth()?.signOut().catch(() => {});
  updateAuthUiState();
  setCloudFeedback(fbSyncFeedback, "", "");
  setCloudFeedback(authFeedback, "로그아웃되었습니다.", "");
}

/* ---------------- Wish Calculator (DP Probability) & Share Card ---------------- */

let calcState = {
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
};

let shareCardTheme = "parchment";

function loadCalcState() {
  try {
    const saved = JSON.parse(localStorage.getItem(CALC_STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      calcState = {
        ...calcState,
        ...saved,
        mode: ["char", "weapon", "both"].includes(saved.mode) ? saved.mode : "char"
      };
    }
  } catch {
    // Ignore malformed calculator cache
  }
}

function saveCalcState() {
  try {
    localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(calcState));
  } catch {
    // Ignore storage quota issues
  }
}

function clampInt(val, min, max) {
  const num = Math.floor(Number(val) || 0);
  return Math.max(min, Math.min(max, num));
}

function charFiveStarRateAtPull(pullNum) {
  if (pullNum >= 90) return 1;
  if (pullNum >= 74) return Math.min(1, 0.006 + 0.06 * (pullNum - 73));
  return 0.006;
}

function weaponFiveStarRateAtPull(pullNum) {
  if (pullNum >= 80) return 1;
  if (pullNum >= 73) return Math.min(1, 0.707 + 0.035 * (pullNum - 72));
  if (pullNum >= 63) return 0.007 + 0.07 * (pullNum - 62);
  return 0.007;
}

function buildSingleFiveStarPmf(hardPity, rateFn, startPity) {
  const safeStart = clampInt(startPity, 0, hardPity - 1);
  const remaining = hardPity - safeStart;
  const pmf = new Float64Array(remaining + 1);
  let survival = 1;
  for (let k = 1; k <= remaining; k++) {
    const p = k === remaining ? 1 : rateFn(safeStart + k);
    pmf[k] = survival * p;
    survival *= (1 - p);
  }
  return pmf;
}

function convolvePmf(distA, distB, maxLen) {
  const outLen = Math.min(maxLen + 1, distA.length + distB.length - 1);
  const out = new Float64Array(outLen);
  for (let i = 0; i < distA.length; i++) {
    const a = distA[i];
    if (a === 0) continue;
    const limitJ = Math.min(distB.length, outLen - i);
    for (let j = 0; j < limitJ; j++) {
      out[i + j] += a * distB[j];
    }
  }
  return out;
}

function computeBannerPullPmf({
  kind,
  targetCopies,
  startPity,
  guaranteed = false,
  charCr = -1,
  fatePoint = false,
  promoGuaranteed = false
}) {
  const copies = Math.max(0, Math.floor(Number(targetCopies) || 0));
  if (copies === 0) return new Float64Array([1]);

  const isChar = kind === "char";
  const hardPity = isChar ? 90 : 80;
  const rateFn = isChar ? charFiveStarRateAtPull : weaponFiveStarRateAtPull;
  const pmfFirst = buildSingleFiveStarPmf(hardPity, rateFn, startPity);
  const pmfFresh = buildSingleFiveStarPmf(hardPity, rateFn, 0);

  const crEnabled = isChar && Number(charCr) >= 0;
  const crInit = crEnabled ? clampInt(charCr, 0, 3) : 0;

  const initialGuar = isChar ? (guaranteed ? 1 : 0) : (fatePoint ? 1 : 0);
  const maxFiveStars = 2 * copies - initialGuar;
  const maxPulls = (pmfFirst.length - 1) + Math.max(0, maxFiveStars - 1) * hardPity;
  const donePmf = new Float64Array(maxPulls + 1);

  const stateKey = (c, f, pg) => `${c}|${f}|${pg}`;
  let states = new Map();
  states.set(
    isChar
      ? stateKey(0, guaranteed ? 1 : 0, crEnabled ? crInit : 0)
      : stateKey(0, fatePoint ? 1 : 0, promoGuaranteed ? 1 : 0),
    new Float64Array([1])
  );

  const addScaled = (dest, src, weight) => {
    if (!weight) return;
    const len = Math.min(dest.length, src.length);
    for (let i = 0; i < len; i++) {
      dest[i] += src[i] * weight;
    }
  };

  for (let step = 0; step < maxFiveStars && states.size > 0; step++) {
    const stepPmf = step === 0 ? pmfFirst : pmfFresh;
    const nextStates = new Map();

    states.forEach((dist, key) => {
      const [cStr, fStr, pgStr] = key.split("|");
      const c = Number(cStr);
      const f = Number(fStr);
      const pg = Number(pgStr);
      const conv = convolvePmf(dist, stepPmf, maxPulls);

      let transitions;
      if (isChar) {
        if (f === 1) {
          transitions = [[c + 1, 0, pg, 1]];
        } else if (crEnabled) {
          if (pg >= 3) {
            transitions = [[c + 1, 0, 1, 1]];
          } else if (pg === 2) {
            transitions = [[c + 1, 0, 1, 0.75], [c, 1, 3, 0.25]];
          } else {
            transitions = [[c + 1, 0, Math.max(0, pg - 1), 0.5], [c, 1, pg + 1, 0.5]];
          }
        } else {
          transitions = [[c + 1, 0, 0, 0.5], [c, 1, 0, 0.5]];
        }
      } else {
        transitions = f === 1
          ? [[c + 1, 0, 0, 1]]
          : pg === 1
            ? [[c + 1, 0, 0, 0.5], [c, 1, 0, 0.5]]
            : [[c + 1, 0, 0, 0.375], [c, 1, 0, 0.375], [c, 1, 1, 0.25]];
      }

      transitions.forEach(([nc, nf, npg, prob]) => {
        if (nc >= copies) {
          addScaled(donePmf, conv, prob);
        } else {
          const nKey = stateKey(nc, nf, npg);
          let targetArr = nextStates.get(nKey);
          if (!targetArr) {
            targetArr = new Float64Array(conv.length);
            nextStates.set(nKey, targetArr);
          }
          addScaled(targetArr, conv, prob);
        }
      });
    });

    states = nextStates;
  }

  return donePmf;
}

function computeGoalDistribution(state) {
  const wantChar = state.mode === "char" || state.mode === "both";
  const wantWeapon = state.mode === "weapon" || state.mode === "both";

  const charPmf = wantChar
    ? computeBannerPullPmf({
        kind: "char",
        targetCopies: state.charTarget,
        startPity: state.charPity,
        guaranteed: state.charGuaranteed,
        charCr: state.charCr
      })
    : new Float64Array([1]);

  const weaponPmf = wantWeapon
    ? computeBannerPullPmf({
        kind: "weapon",
        targetCopies: state.weaponTarget,
        startPity: state.weaponPity,
        fatePoint: state.weaponFate,
        promoGuaranteed: state.weaponPromoGuaranteed
      })
    : new Float64Array([1]);

  const pmf = (wantChar && wantWeapon)
    ? convolvePmf(charPmf, weaponPmf, (charPmf.length - 1) + (weaponPmf.length - 1))
    : (wantChar ? charPmf : weaponPmf);

  const cdf = new Float64Array(pmf.length);
  let acc = 0;
  let expected = 0;
  let hardCap = 0;
  for (let i = 0; i < pmf.length; i++) {
    acc += pmf[i];
    cdf[i] = Math.min(1, acc);
    expected += i * pmf[i];
    if (pmf[i] > 1e-12) hardCap = i;
  }

  const quantile = (q) => {
    for (let i = 0; i < cdf.length; i++) {
      if (cdf[i] >= q) return i;
    }
    return hardCap;
  };

  return {
    cdf,
    expectedPulls: Math.round(expected),
    p80: quantile(0.8),
    p90: quantile(0.9),
    hardCap
  };
}

function buildCalcCurveSvg(cdf, hardCap, availablePulls) {
  if (!calcCurveWrap) return;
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

  const yGrid = [0.5, 0.8, 1].map((g) => {
    const y = toY(g).toFixed(1);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#d8ccb3" stroke-dasharray="${g === 1 ? "none" : "4 4"}" stroke-width="1" />
      <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="#72746f">${Math.round(g * 100)}%</text>
    `;
  }).join("");

  calcCurveWrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="투입 뽑기 횟수에 따른 목표 달성 누적 확률 곡선">
      <defs>
        <linearGradient id="calcCurveFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3e6480" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#3e6480" stop-opacity="0.03" />
        </linearGradient>
      </defs>
      ${yGrid}
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#b6a78c" stroke-width="1" />
      <path d="${areaD}" fill="url(#calcCurveFill)" />
      <path d="${lineD}" fill="none" stroke="#3e6480" stroke-width="2.5" stroke-linejoin="round" />
      <line x1="${availX.toFixed(1)}" y1="${padT}" x2="${availX.toFixed(1)}" y2="${padT + plotH}" stroke="#b6893c" stroke-width="2" stroke-dasharray="3 3" />
      <circle cx="${availX.toFixed(1)}" cy="${availY.toFixed(1)}" r="4.5" fill="#b6893c" stroke="#f8f3e9" stroke-width="1.5" />
      <text x="${Math.min(w - padR - 4, Math.max(padL + 4, availX)).toFixed(1)}" y="${padT + 10}" text-anchor="${availX > w - 120 ? "end" : "start"}" font-size="10.5" font-weight="700" fill="#8b5f19">보유 ${formatNumber(availablePulls)}회 (${(availProb * 100).toFixed(1)}%)</text>
      <text x="${padL}" y="${h - 6}" font-size="10" fill="#72746f">0뽑</text>
      <text x="${toX(midTick).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="10" fill="#72746f">${formatNumber(midTick)}뽑</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" font-size="10" fill="#72746f">${formatNumber(maxX)}뽑</text>
    </svg>
  `;
}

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

function syncCalcInputsFromState() {
  document.querySelectorAll(".calc-mode-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", String(pill.dataset.calcMode === calcState.mode));
  });
  if (calcCharSection) calcCharSection.hidden = calcState.mode === "weapon";
  if (calcWeaponSection) calcWeaponSection.hidden = calcState.mode === "char";

  if (calcPrimogemsInput) calcPrimogemsInput.value = String(calcState.primogems);
  if (calcFatesInput) calcFatesInput.value = String(calcState.fates);
  if (calcStarglitterInput) calcStarglitterInput.value = String(calcState.starglitter);
  if (calcDaysInput) calcDaysInput.value = String(calcState.days);
  if (calcWelkinInput) calcWelkinInput.checked = Boolean(calcState.welkin);
  if (calcCharTargetSelect) calcCharTargetSelect.value = String(calcState.charTarget);
  if (calcCharPityInput) calcCharPityInput.value = String(calcState.charPity);
  if (calcCharGuaranteedInput) calcCharGuaranteedInput.checked = Boolean(calcState.charGuaranteed);
  if (calcCharCrSelect) calcCharCrSelect.value = String(Number(calcState.charCr) >= 0 ? clampInt(calcState.charCr, 0, 3) : -1);
  if (calcWeaponTargetSelect) calcWeaponTargetSelect.value = String(calcState.weaponTarget);
  if (calcWeaponPityInput) calcWeaponPityInput.value = String(calcState.weaponPity);
  if (calcWeaponFateInput) calcWeaponFateInput.checked = Boolean(calcState.weaponFate);
  if (calcWeaponPromoGuarInput) calcWeaponPromoGuarInput.checked = Boolean(calcState.weaponPromoGuaranteed);
}

function readCalcStateFromInputs() {
  calcState.primogems = clampInt(calcPrimogemsInput?.value, 0, 9999999);
  calcState.fates = clampInt(calcFatesInput?.value, 0, 99999);
  calcState.starglitter = clampInt(calcStarglitterInput?.value, 0, 99999);
  calcState.days = clampInt(calcDaysInput?.value, 0, 365);
  calcState.welkin = Boolean(calcWelkinInput?.checked);
  calcState.charTarget = clampInt(calcCharTargetSelect?.value || 1, 1, 7);
  calcState.charPity = clampInt(calcCharPityInput?.value, 0, 89);
  calcState.charGuaranteed = Boolean(calcCharGuaranteedInput?.checked);
  const rawCr = Number(calcCharCrSelect?.value ?? -1);
  calcState.charCr = rawCr >= 0 ? clampInt(rawCr, 0, 3) : -1;
  calcState.weaponTarget = clampInt(calcWeaponTargetSelect?.value || 1, 1, 5);
  calcState.weaponPity = clampInt(calcWeaponPityInput?.value, 0, 79);
  calcState.weaponFate = Boolean(calcWeaponFateInput?.checked);
  calcState.weaponPromoGuaranteed = Boolean(calcWeaponPromoGuarInput?.checked);
}

function renderWishCalculator() {
  const primoPulls = Math.floor(calcState.primogems / 160);
  const glitterPulls = Math.floor(calcState.starglitter / 5);
  const dailyRate = calcState.welkin ? 150 : 60;
  const incomePrimos = calcState.days * dailyRate;
  const totalPrimos = calcState.primogems + incomePrimos;
  const availablePulls = Math.floor(totalPrimos / 160) + calcState.fates + glitterPulls;

  const dist = computeGoalDistribution(calcState);
  const prob = availablePulls >= dist.cdf.length - 1 ? 1 : dist.cdf[availablePulls];
  const probPct = (prob * 100).toFixed(1);

  if (calcProbValue) calcProbValue.textContent = `${probPct}%`;
  if (calcProbBarFill) calcProbBarFill.style.width = `${Math.min(100, Math.max(0, prob * 100)).toFixed(1)}%`;

  if (calcProbBadge) {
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
    calcProbBadge.textContent = label;
    calcProbBadge.className = `calc-prob-badge ${tier}`;
  }

  if (calcAvailableSummary) {
    const parts = [`보유 ${formatNumber(primoPulls + calcState.fates)}뽑`];
    if (glitterPulls > 0) parts.push(`스타글리터 +${formatNumber(glitterPulls)}`);
    if (incomePrimos > 0) parts.push(`기간 수급 +${formatNumber(incomePrimos)}원석`);
    calcAvailableSummary.textContent = `총 ${formatNumber(availablePulls)}회 기원 가능 (${parts.join(" · ")})`;
  }

  updateCalcMilestoneCell(calcMsAvgPulls, calcMsAvgDiff, dist.expectedPulls, availablePulls);
  updateCalcMilestoneCell(calcMs80Pulls, calcMs80Diff, dist.p80, availablePulls);
  updateCalcMilestoneCell(calcMs90Pulls, calcMs90Diff, dist.p90, availablePulls);
  updateCalcMilestoneCell(calcMs100Pulls, calcMs100Diff, dist.hardCap, availablePulls);

  buildCalcCurveSvg(dist.cdf, dist.hardCap, availablePulls);
}

function syncCalcAutofillBanner() {
  if (!calcAutofillNote || !calcAutofillBtn) return;
  if (!currentAnalysis) {
    calcAutofillNote.textContent = "보유 원석과 천장 스택을 입력하면 목표 달성 확률을 정확히 계산합니다.";
    calcAutofillBtn.hidden = true;
    return;
  }
  const charSt = currentAnalysis.poolStateMap.get("301");
  const weapSt = currentAnalysis.poolStateMap.get("302");
  const charPity = charSt?.currentPity5 || 0;
  const weapPity = weapSt?.currentPity5 || 0;
  const charLabel = charSt?.guaranteed ? "확정" : "50/50";
  const crSuffix = charSt?.crTracked ? ` · 별빛포착 ${charSt.crCount}/3` : "";
  calcAutofillNote.textContent = `현재 기록 스택 · 캐릭터 ${charPity}/90 (${charLabel}${crSuffix}) · 무기 ${weapPity}/80`;
  calcAutofillBtn.hidden = false;
}

function autofillCalcFromActiveAccount() {
  if (!currentAnalysis) return;
  const charSt = currentAnalysis.poolStateMap.get("301");
  const weapSt = currentAnalysis.poolStateMap.get("302");
  calcState.charPity = clampInt(charSt?.currentPity5 || 0, 0, 89);
  calcState.charGuaranteed = Boolean(charSt?.guaranteed);
  calcState.charCr = charSt?.crTracked ? clampInt(charSt.crCount, 0, 3) : -1;
  calcState.weaponPity = clampInt(weapSt?.currentPity5 || 0, 0, 79);
  saveCalcState();
  syncCalcInputsFromState();
  renderWishCalculator();
}

function openCalcDialog({ updateHash = true } = {}) {
  closeAllModalsExcept(calcDialog);
  loadCalcState();
  syncCalcInputsFromState();
  syncCalcAutofillBanner();
  renderWishCalculator();
  if (calcDialog && !calcDialog.open) {
    calcDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#calc") {
    history.replaceState(null, "", "#calc");
  }
}

function closeCalcDialog() {
  if (calcDialog && calcDialog.open) {
    calcDialog.close();
  }
  if (window.location.hash === "#calc") {
    history.replaceState(null, "", "#wishes");
  }
}

/* ---------------- Wish Summary Card PNG Exporter ---------------- */

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function evaluateLuckGrade(analysis) {
  const g = analysis?.global;
  if (!g || g.totalFive === 0) {
    return { grade: "—", title: "별빛 대기 중", detail: "5성 획득 기록 없음" };
  }
  const avg = Number(g.avgFivePity);
  const hasWin = g.winRate !== "—";
  const win = hasWin ? Number(g.winRate) : 50;
  let score = (62.5 - avg) * 2.2 + (win - 50) * 0.45;
  const diff = (avg - 62.5).toFixed(1);
  const diffLabel = Number(diff) <= 0 ? `이론 평균(62.5) 대비 ${diff}회` : `이론 평균 대비 +${diff}회`;

  if (score >= 30) return { grade: "S+", title: "티바트의 축복", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= 16) return { grade: "S", title: "빛나는 별빛", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= 4) return { grade: "A", title: "순풍의 여정", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= -10) return { grade: "B", title: "평균적인 운세", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= -24) return { grade: "C", title: "끈기의 여행자", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  return { grade: "D", title: "천장 수호자", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
}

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
      navyPill: "#2b4668",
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
    navyPill: "#465269",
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

function truncateCanvasText(ctx, text, maxWidth) {
  const str = String(text || "");
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

async function renderWishShareCardCanvas() {
  if (!shareCardCanvas || !currentAnalysis) return;
  try {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
    }
  } catch {
    // Proceed cleanly if fonts.ready rejects
  }

  const ctx = shareCardCanvas.getContext("2d");
  if (!ctx) return;

  const W = 1200;
  const H = 760;
  const p = getShareCardPalette(shareCardTheme);
  const g = currentAnalysis.global;
  const account = wishStore.accounts?.[wishStore.activeUid];
  const luck = evaluateLuckGrade(currentAnalysis);

  const showUid = Boolean(shareCardShowUidInput?.checked ?? true);
  const showDist = Boolean(shareCardShowDistInput?.checked ?? true);
  const showRecent = Boolean(shareCardShowRecentInput?.checked ?? true);
  const customNick = (shareCardNicknameInput?.value || "").trim();

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, p.bgTop);
  grad.addColorStop(1, p.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(W * 0.86, 95, 20, W * 0.86, 95, 340);
  glow.addColorStop(0, shareCardTheme === "starlight" ? "rgba(229, 191, 117, 0.16)" : "rgba(165, 118, 49, 0.12)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Double border
  ctx.strokeStyle = p.outerBorder;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 18);
  ctx.stroke();

  ctx.strokeStyle = p.innerBorder;
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 14);
  ctx.stroke();

  // Header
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

  // Luck Grade Badge (Top Right)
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

  // 4 KPI Cards (y: 148..252)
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

  // 4 Banner Pity Cards (y: 270..366)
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
    const ps = currentAnalysis.poolStateMap.get(key) || {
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

    // Progress bar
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

  // Bottom panels (y: 382..700)
  const bottomTop = 382;
  const bottomH = 314;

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

    const recentFives = currentAnalysis.records.filter((r) => r.rank === 5).slice(0, 6);
    if (recentFives.length === 0) {
      ctx.fillStyle = p.inkSub;
      ctx.font = '500 14px "Noto Sans KR", sans-serif';
      ctx.fillText("아직 5성 획득 기록이 없습니다.", x + 20, bottomTop + 74);
      return;
    }

    const cols = w > 700 ? 2 : 2;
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
      ctx.fillStyle = shareCardTheme === "starlight" ? "rgba(38, 59, 90, 0.72)" : "#efe8d8";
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

      // Pity badge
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

    const buckets = currentAnalysis.buckets;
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

  // Footer
  ctx.fillStyle = p.inkSub;
  ctx.font = '600 12.5px "Noto Sans KR", sans-serif';
  ctx.fillText("TEYVAT STATION  ·  https://jsnwiw.github.io/genshin_tracker/", 56, 720);
  ctx.textAlign = "right";
  ctx.fillText(`총 ${formatNumber(g.totalPulls)}회 기원 · 원석 ${formatNumber(g.totalPrimogems)}개 소모`, W - 56, 720);
  ctx.textAlign = "left";
}

function getShareCardPngBlob() {
  return new Promise((resolve, reject) => {
    if (!shareCardCanvas) {
      reject(new Error("카드 캔버스를 찾지 못했습니다."));
      return;
    }
    shareCardCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG 이미지를 생성하지 못했습니다."));
    }, "image/png");
  });
}

async function downloadWishShareCard() {
  try {
    await renderWishShareCardCanvas();
    const blob = await getShareCardPngBlob();
    const uid = wishStore.activeUid || "teyvat";
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fileName = `teyvat-wish-card-${uid}-${stamp}.png`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    setCloudFeedback(shareCardFeedback, `${fileName} PNG 이미지를 저장했습니다!`, "success");
  } catch (err) {
    setCloudFeedback(shareCardFeedback, err instanceof Error ? err.message : "이미지 저장에 실패했습니다.", "error");
  }
}

async function copyWishShareCard() {
  try {
    await renderWishShareCardCanvas();
    const blob = await getShareCardPngBlob();
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      throw new Error("이 브라우저에서는 클립보드 이미지 복사가 지원되지 않습니다. 'PNG 이미지 저장'을 이용해 주세요.");
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setCloudFeedback(shareCardFeedback, "기원 통계 카드 이미지를 복사했습니다! 디스코드나 카카오톡에 바로 붙여넣으세요.", "success");
  } catch (err) {
    setCloudFeedback(shareCardFeedback, err instanceof Error ? err.message : "이미지 복사에 실패했습니다.", "error");
  }
}

async function nativeShareWishShareCard() {
  try {
    await renderWishShareCardCanvas();
    const blob = await getShareCardPngBlob();
    const uid = wishStore.activeUid || "teyvat";
    const file = new File([blob], `teyvat-wish-card-${uid}.png`, { type: "image/png" });
    if (typeof navigator.share !== "function" || !navigator.canShare?.({ files: [file] })) {
      throw new Error("현재 브라우저에서 파일 공유가 지원되지 않습니다.");
    }
    await navigator.share({
      title: "티바트 스테이션 기원 통계 카드",
      files: [file]
    });
    setCloudFeedback(shareCardFeedback, "기원 통계 카드를 공유했습니다!", "success");
  } catch (err) {
    if (err?.name === "AbortError") return;
    setCloudFeedback(shareCardFeedback, err instanceof Error ? err.message : "이미지 공유에 실패했습니다.", "error");
  }
}

function openShareCardDialog({ updateHash = true } = {}) {
  if (!currentAnalysis) {
    setWishFeedback("먼저 기원 기록을 불러와 주세요.", "error");
    return;
  }
  closeAllModalsExcept(shareCardDialog);
  if (shareCardNativeShareBtn) {
    const canNativeFileShare = typeof navigator.share === "function" && typeof navigator.canShare === "function" && typeof File !== "undefined";
    shareCardNativeShareBtn.hidden = !canNativeFileShare;
  }
  setCloudFeedback(shareCardFeedback, "", "");
  renderWishShareCardCanvas();
  if (shareCardDialog && !shareCardDialog.open) {
    shareCardDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#share-card") {
    history.replaceState(null, "", "#share-card");
  }
}

function closeShareCardDialog() {
  if (shareCardDialog && shareCardDialog.open) {
    shareCardDialog.close();
  }
  if (window.location.hash === "#share-card") {
    history.replaceState(null, "", "#wishes");
  }
}

/* ---------------- Feature 3: Monthly / Version Spend Timeline ---------------- */

let timelineViewMode = "month";
let selectedTimelineKey = "";

function resolveGenshinVersion(timeStr) {
  const datePart = String(timeStr || "").split(" ")[0].trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return "기타";

  const v6Start = new Date("2025-09-10T00:00:00Z").getTime();
  const targetMs = new Date(`${datePart}T00:00:00Z`).getTime();
  if (!Number.isNaN(targetMs) && targetMs >= v6Start) {
    const idx = Math.floor((targetMs - v6Start) / (42 * 86400 * 1000));
    const major = 6 + Math.floor(idx / 9);
    const minor = idx % 9;
    return `v${major}.${minor}`;
  }

  let matched = GENSHIN_VERSION_DATES[0].version;
  for (let i = 0; i < GENSHIN_VERSION_DATES.length; i++) {
    if (datePart >= GENSHIN_VERSION_DATES[i].start) {
      matched = GENSHIN_VERSION_DATES[i].version;
    } else {
      break;
    }
  }
  return `v${matched}`;
}

function renderWishTimeline() {
  if (!currentAnalysis || !wishTimelineChart || !wishTimelineSummary || !wishTimelineCount) return;

  const activePool = wishPoolFilter?.value || "";
  const poolRecords = (activePool
    ? currentAnalysis.records.filter((r) => r.poolKey === activePool)
    : currentAnalysis.records).slice().reverse();

  const bucketsMap = new Map();
  poolRecords.forEach((rec) => {
    const datePart = String(rec.time || "").split(" ")[0];
    const key = timelineViewMode === "version"
      ? resolveGenshinVersion(rec.time)
      : (/^\d{4}-\d{2}/.test(datePart) ? datePart.slice(0, 7) : "기타");
    const label = timelineViewMode === "version" ? key : key.replace("-", ".");
    let entry = bucketsMap.get(key);
    if (!entry) {
      entry = { key, label, total: 0, primogems: 0, fives: [] };
      bucketsMap.set(key, entry);
    }
    entry.total += 1;
    entry.primogems += getPoolMeta(rec.poolKey).costPerPull || 160;
    if (rec.rank === 5) {
      entry.fives.push(rec);
    }
  });

  const list = [...bucketsMap.values()];
  wishTimelineCount.textContent = formatNumber(list.length);

  if (list.length === 0) {
    wishTimelineSummary.replaceChildren(detailElement("span", "", "표시할 기간별 기원 데이터가 없습니다."));
    wishTimelineChart.replaceChildren();
    if (wishTimelineDetail) wishTimelineDetail.hidden = true;
    return;
  }

  let peak = list[0];
  let totalPullsAll = 0;
  list.forEach((b) => {
    totalPullsAll += b.total;
    if (b.total > peak.total) peak = b;
  });
  const avgPulls = Math.round(totalPullsAll / list.length);

  wishTimelineSummary.replaceChildren(
    (() => {
      const s = document.createElement("span");
      s.innerHTML = `집계 구간 <strong>${formatNumber(list.length)}개</strong>`;
      return s;
    })(),
    (() => {
      const s = document.createElement("span");
      s.innerHTML = `최다 소비 <strong>${peak.label}</strong> (${formatNumber(peak.total)}회 · 원석 ${formatNumber(peak.primogems)}개)`;
      return s;
    })(),
    (() => {
      const s = document.createElement("span");
      s.innerHTML = `구간 평균 <strong>${formatNumber(avgPulls)}회</strong>`;
      return s;
    })()
  );

  if (!selectedTimelineKey || !bucketsMap.has(selectedTimelineKey)) {
    selectedTimelineKey = list[list.length - 1].key;
  }

  const maxPulls = Math.max(1, peak.total);
  wishTimelineChart.replaceChildren(
    ...list.map((b) => {
      const btn = detailElement("button", `timeline-col${b.key === selectedTimelineKey ? " is-selected" : ""}`);
      btn.type = "button";
      btn.title = `${b.label}: ${formatNumber(b.total)}회 (5성 ${b.fives.length}개)`;

      const fiveBadge = detailElement("span", "timeline-five-badge", b.fives.length > 0 ? `★${b.fives.length}` : "");
      const track = detailElement("div", "timeline-bar-track");
      const bar = detailElement("div", `timeline-bar${b.fives.length > 0 ? " has-five" : ""}`);
      bar.style.height = `${Math.max(8, Math.round((b.total / maxPulls) * 104))}px`;
      track.append(bar);

      btn.append(
        fiveBadge,
        track,
        detailElement("span", "timeline-bar-val", formatNumber(b.total)),
        detailElement("span", "timeline-label", b.label)
      );
      btn.addEventListener("click", () => {
        selectedTimelineKey = b.key;
        renderWishTimeline();
      });
      return btn;
    })
  );

  const selected = bucketsMap.get(selectedTimelineKey);
  if (wishTimelineDetail && selected) {
    wishTimelineDetail.hidden = false;
    const head = detailElement("div", "timeline-detail-head");
    head.append(
      detailElement("strong", "", `${selected.label} 소비 내역 · ${formatNumber(selected.total)}회 (원석 ${formatNumber(selected.primogems)}개)`),
      detailElement("span", "", `5성 획득 ${selected.fives.length}개`)
    );

    const chips = detailElement("div", "timeline-detail-chips");
    if (selected.fives.length === 0) {
      chips.append(detailElement("span", "timeline-five-chip", "이 구간에 획득한 5성 없음"));
    } else {
      selected.fives.forEach((r) => {
        const chip = detailElement("span", `timeline-five-chip${r.crTriggered ? " cr-triggered" : ""}`);
        const statusText = r.crTriggered
          ? " · 별빛 포착"
          : r.winStatus === "win"
            ? " · 승리"
            : r.winStatus === "lose"
              ? " · 픽뚫"
              : r.winStatus === "guaranteed"
                ? " · 확정"
                : "";
        chip.textContent = `★ ${r.name} (${r.pity5}뽑${statusText})`;
        chips.append(chip);
      });
    }
    wishTimelineDetail.replaceChildren(head, chips);
  }
}

/* ---------------- Feature 8: Dark Mode (Starlight Theme) ---------------- */

let themePreference = "light";

function getResolvedTheme(pref) {
  if (pref === "dark" || pref === "light") return pref;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemePreference(pref, { persist = false } = {}) {
  themePreference = ["light", "dark", "system"].includes(pref) ? pref : "light";
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // Ignore storage quota restrictions
    }
  }
  const resolved = getResolvedTheme(themePreference);
  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", resolved === "dark" ? "#0b1422" : "#182d49");

  if (themeToggleIcon) themeToggleIcon.textContent = resolved === "dark" ? "☀" : "🌙";
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute("aria-pressed", String(resolved === "dark"));
    themeToggleBtn.title = resolved === "dark" ? "라이트 모드(양피지)로 전환" : "다크 모드(별밤 티바트)로 전환";
  }
  document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", String(pill.dataset.themePref === themePreference));
  });
}

function initThemeSupport() {
  let saved = "light";
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (["light", "dark", "system"].includes(raw)) saved = raw;
  } catch {
    // Ignore storage read failure
  }
  applyThemePreference(saved, { persist: false });
  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => {
    if (themePreference === "system") applyThemePreference("system", { persist: false });
  });
}

/* ---------------- Feature 10: Redeem Codes Modal ---------------- */

const PERMANENT_REDEEM_CODES = [
  { code: "GENSHINGIFT", rewards: ["원석 ×50", "영웅의 경험 ×3"], permanent: true, source: "상시" }
];

let redeemState = {
  usedCodes: [],
  customCodes: [],
  cachedLive: [],
  fetchedAt: ""
};

function loadRedeemState() {
  try {
    const raw = JSON.parse(localStorage.getItem(REDEEM_STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      redeemState = {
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

function saveRedeemState() {
  try {
    localStorage.setItem(REDEEM_STORAGE_KEY, JSON.stringify(redeemState));
  } catch {
    // Ignore storage quota failure
  }
}

function getMergedRedeemEntries() {
  const byCode = new Map();
  const addEntry = (item, priority) => {
    const code = String(item?.code || "").trim().toUpperCase();
    if (!code) return;
    if (!byCode.has(code) || priority > byCode.get(code).priority) {
      byCode.set(code, {
        code,
        rewards: Array.isArray(item?.rewards) ? item.rewards : [],
        permanent: Boolean(item?.permanent),
        custom: Boolean(item?.custom),
        source: item?.source || "최신",
        priority
      });
    }
  };

  PERMANENT_REDEEM_CODES.forEach((c) => addEntry(c, 1));
  redeemState.cachedLive.forEach((c) => addEntry({ ...c, source: "최신" }, 2));
  redeemState.customCodes.forEach((c) => addEntry({ ...c, custom: true, source: "직접 추가" }, 3));

  const usedSet = new Set(redeemState.usedCodes.map((c) => String(c).toUpperCase()));
  return [...byCode.values()]
    .map((entry) => ({ ...entry, used: usedSet.has(entry.code) }))
    .sort((a, b) => Number(a.used) - Number(b.used) || b.priority - a.priority);
}

function renderRedeemList() {
  if (!redeemList) return;
  const entries = getMergedRedeemEntries();
  if (redeemStatus) {
    redeemStatus.textContent = redeemState.fetchedAt
      ? `총 ${entries.length}개 코드 · 최근 확인 ${new Date(redeemState.fetchedAt).toLocaleTimeString("ko-KR")}`
      : `총 ${entries.length}개 코드 (상시 + 직접 추가)`;
  }

  redeemList.replaceChildren(
    ...entries.map((entry) => {
      const row = detailElement("article", `redeem-item${entry.used ? " is-used" : ""}`);
      const info = detailElement("div", "redeem-info");
      const codeRow = detailElement("div", "redeem-code-row");
      codeRow.append(detailElement("span", "redeem-code-tag", entry.code));

      const badgeCls = entry.used
        ? "redeem-badge used"
        : entry.custom
          ? "redeem-badge custom"
          : entry.permanent
            ? "redeem-badge perm"
            : "redeem-badge live";
      const badgeLabel = entry.used ? "사용 완료" : entry.source;
      codeRow.append(detailElement("span", badgeCls, badgeLabel));

      const rewardText = entry.rewards.length ? entry.rewards.join(" · ") : "게임 내 보상 (공식 입력 확인)";
      info.append(codeRow, detailElement("span", "redeem-rewards", rewardText));

      const actions = detailElement("div", "redeem-actions");
      const copyBtn = detailElement("button", "cream-pill-btn compact-pill", "📋 복사");
      copyBtn.type = "button";
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(entry.code);
          setCloudFeedback(redeemFeedback, `코드 ${entry.code} 를 복사했습니다! 공식 페이지에 바로 붙여넣으세요.`, "success");
        } catch {
          setCloudFeedback(redeemFeedback, `코드를 직접 복사해 주세요: ${entry.code}`, "");
        }
      });

      const giftLink = detailElement("a", "cream-pill-btn compact-pill", "입력 ↗");
      giftLink.href = `https://genshin.hoyoverse.com/ko/gift?code=${encodeURIComponent(entry.code)}`;
      giftLink.target = "_blank";
      giftLink.rel = "noreferrer";

      const usedBtn = detailElement("button", "cream-pill-btn compact-pill", entry.used ? "↩ 되돌리기" : "✓ 사용함");
      usedBtn.type = "button";
      usedBtn.addEventListener("click", () => {
        const set = new Set(redeemState.usedCodes.map((c) => String(c).toUpperCase()));
        if (set.has(entry.code)) set.delete(entry.code);
        else set.add(entry.code);
        redeemState.usedCodes = [...set];
        saveRedeemState();
        renderRedeemList();
      });

      actions.append(copyBtn, giftLink, usedBtn);

      if (entry.custom) {
        const delBtn = detailElement("button", "cream-pill-btn danger-pill compact-pill", "삭제");
        delBtn.type = "button";
        delBtn.addEventListener("click", () => {
          redeemState.customCodes = redeemState.customCodes.filter(
            (c) => String(c.code || "").toUpperCase() !== entry.code
          );
          saveRedeemState();
          renderRedeemList();
        });
        actions.append(delBtn);
      }

      row.append(info, actions);
      return row;
    })
  );
}

async function fetchLiveRedeemCodes({ silent = false } = {}) {
  if (redeemRefreshBtn) redeemRefreshBtn.disabled = true;
  if (!silent && redeemStatus) redeemStatus.textContent = "최신 리딤코드를 불러오는 중...";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch("https://api.ennead.cc/mihoyo/genshin/codes", {
      cache: "no-store",
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const active = Array.isArray(data?.active) ? data.active : [];
    redeemState.cachedLive = active
      .filter((item) => item?.code)
      .map((item) => ({
        code: String(item.code).trim().toUpperCase(),
        rewards: Array.isArray(item.rewards) ? item.rewards.map(String) : []
      }));
    redeemState.fetchedAt = new Date().toISOString();
    saveRedeemState();
    renderRedeemList();
    if (!silent) {
      setCloudFeedback(redeemFeedback, `최신 활성 코드 ${redeemState.cachedLive.length}개를 확인했습니다.`, "success");
    }
  } catch {
    renderRedeemList();
    if (!silent) {
      setCloudFeedback(redeemFeedback, "외부 코드 서버에 연결할 수 없어 상시/저장된 코드만 표시합니다.", "");
    }
  } finally {
    clearTimeout(timer);
    if (redeemRefreshBtn) redeemRefreshBtn.disabled = false;
  }
}

function openRedeemDialog({ updateHash = true } = {}) {
  closeAllModalsExcept(redeemDialog);
  loadRedeemState();
  setCloudFeedback(redeemFeedback, "", "");
  renderRedeemList();
  fetchLiveRedeemCodes({ silent: true });
  if (redeemDialog && !redeemDialog.open) {
    redeemDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#redeem") {
    history.replaceState(null, "", "#redeem");
  }
}

function closeRedeemDialog() {
  if (redeemDialog && redeemDialog.open) {
    redeemDialog.close();
  }
  if (window.location.hash === "#redeem") {
    history.replaceState(null, "", "#wishes");
  }
}

/* Cloud Sync Folder / Integrated Backup File */
async function saveIntegratedBackupFile() {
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
      setCloudFeedback(cloudFileFeedback, "선택한 폴더(클라우드 드라이브 포함)에 통합 백업을 저장했습니다!", "success");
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
  link.click();
  URL.revokeObjectURL(url);
  setCloudFeedback(cloudFileFeedback, "통합 백업 파일(teyvat-station-backup.json)을 다운로드했습니다.", "success");
}

async function loadIntegratedBackupFile(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    applyCloudBackupPayload(parsed, { merge: cloudMergeToggle.checked });
    setCloudFeedback(cloudFileFeedback, `${file.name} 백업을 성공적으로 복원했습니다!`, "success");
  } catch (error) {
    setCloudFeedback(
      cloudFileFeedback,
      error instanceof SyntaxError ? "JSON 파일을 읽지 못했습니다." : error.message,
      "error"
    );
  } finally {
    cloudFileLoadInput.value = "";
  }
}

/* ---------------- Navigation, Hash Routing & Modals ---------------- */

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

function detectPreferredImportTab() {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/i.test(ua)) return "android";
  if (/Mac|Linux/i.test(ua) && !/Windows/i.test(ua)) return "mac";
  return "pc";
}

function openImportDialog({ updateHash = true } = {}) {
  closeAllModalsExcept(importDialog);
  switchView("wishes", { updateHash: false });
  if (wishInstallPath && cloudSettings.installPath !== undefined) {
    wishInstallPath.value = cloudSettings.installPath || "";
  }
  if (wishMergeToggle) {
    wishMergeToggle.checked = cloudSettings.mergeWishes !== false;
  }
  refreshWishPowerShellCommands();
  if (wishProxyUrlInput) wishProxyUrlInput.value = cloudSettings.wishProxyUrl || "";

  const isFile = window.location.protocol === "file:";
  const isExternal = isExternalHttpsWeb();
  const preferredTab = detectPreferredImportTab();
  fileOriginNotice.hidden = !isFile;
  httpsCorsNotice.hidden = !isExternal;
  if (inappBrowserNotice) {
    inappBrowserNotice.hidden = !isInAppMobileBrowser();
  }

  if (pcStep2Desc) {
    pcStep2Desc.innerHTML = isExternal
      ? "시작 메뉴에서 <strong>Windows PowerShell</strong>을 실행하고 아래 명령어를 붙여넣은 뒤 <kbd>Enter</kbd>를 누르세요. 웹에서 CORS 오류 없이 바로 쓸 수 있도록 <strong>전체 기원 기록 데이터</strong>를 불러와 클립보드에 복사합니다."
      : "시작 메뉴에서 <strong>Windows PowerShell</strong>을 실행하고 아래 명령어를 붙여넣은 뒤 <kbd>Enter</kbd>를 누르세요. 추출된 URL이 자동으로 클립보드에 복사됩니다.";
  }

  if (isExternal && (preferredTab === "ios" || preferredTab === "android") && !cloudSettings.wishProxyUrl && corsProxyDetails) {
    corsProxyDetails.open = true;
  }

  switchImportTab(preferredTab);

  if (!importDialog.open) {
    importDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#import") {
    history.replaceState(null, "", "#import");
  }
}

function closeImportDialog() {
  if (activeImportAbortController) {
    activeImportAbortController.abort();
  }
  if (importDialog.open) {
    importDialog.close();
  }
  if (window.location.hash === "#import") {
    history.replaceState(null, "", "#wishes");
  }
}

function openCloudDialog({ updateHash = true } = {}) {
  closeAllModalsExcept(cloudDialog);
  syncCloudInputsFromState();
  if (!cloudDialog.open) {
    cloudDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#cloud") {
    history.replaceState(null, "", "#cloud");
  }
}

function closeCloudDialog() {
  if (cloudDialog.open) {
    cloudDialog.close();
  }
  if (window.location.hash === "#cloud") {
    history.replaceState(null, "", "#wishes");
  }
}

function switchCloudTab(tabName) {
  document.querySelectorAll(".cloud-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.cloudTab === tabName));
  });
  document.querySelectorAll(".cloud-panel").forEach((panel) => {
    panel.hidden = panel.dataset.cloudPanel !== tabName;
  });
}

function switchImportTab(tabName) {
  document.querySelectorAll(".import-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.importTab === tabName));
  });
  document.querySelectorAll(".import-panel").forEach((panel) => {
    panel.hidden = panel.dataset.importPanel !== tabName;
  });
  if (wishUrlSharedBox) {
    wishUrlSharedBox.hidden = tabName === "file";
  }
}

function openMobileDialog({ updateHash = true } = {}) {
  closeAllModalsExcept(mobileDialog);
  if (mobileAppUrlInput) {
    mobileAppUrlInput.value = window.location.protocol === "https:"
      ? `${window.location.origin}${window.location.pathname}`
      : "https://jsnwiw.github.io/genshin_tracker/";
  }
  if (mobileCopyFeedback) {
    mobileCopyFeedback.textContent = "";
    mobileCopyFeedback.className = "wish-feedback compact-feedback";
  }
  if (mobileInstallBtn) {
    mobileInstallBtn.hidden = isStandaloneApp() || (!deferredInstallPrompt && !isIosSafariBrowser());
  }
  if (mobileDialog && !mobileDialog.open) {
    mobileDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#mobile") {
    history.replaceState(null, "", "#mobile");
  }
}

function closeMobileDialog() {
  if (mobileDialog && mobileDialog.open) {
    mobileDialog.close();
  }
  if (window.location.hash === "#mobile") {
    history.replaceState(null, "", "#wishes");
  }
}

function switchSettingsTab(tabName) {
  document.querySelectorAll(".settings-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.settingsTab === tabName));
  });
  document.querySelectorAll(".settings-panel").forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== tabName;
  });
}

function getRuntimeEnvironmentLabel() {
  if (detectedServerMode === "desktop-app") return "Windows 데스크톱 앱 (.exe)";
  if (detectedServerMode === "local-ps") return "로컬 PowerShell 서버";
  if (isStandaloneApp()) return "설치된 웹 앱 (PWA)";
  if (window.location.protocol === "file:") return "로컬 파일 (file://)";
  if (isTouchMobileDevice()) return "모바일 웹 브라우저";
  return "웹 브라우저";
}

function isTouchMobileDevice() {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "");
}

function syncSettingsUiFromState() {
  if (settingsInstallPath) settingsInstallPath.value = cloudSettings.installPath || "";
  if (settingsProxyUrl) settingsProxyUrl.value = cloudSettings.wishProxyUrl || "";
  if (settingsMergeWishes) settingsMergeWishes.checked = cloudSettings.mergeWishes !== false;
  if (settingsAutoSyncOwned) settingsAutoSyncOwned.checked = cloudSettings.autoSyncOwned !== false;
  if (settingsFbAutoSync) settingsFbAutoSync.checked = Boolean(firebaseState?.autoSync);
  if (settingsGhAutoSync) settingsGhAutoSync.checked = Boolean(cloudSettings.ghAutoSync);

  if (settingsFirebaseStatus) {
    const cfg = getActiveFirebaseConfig();
    const email = firebaseState?.session?.email;
    settingsFirebaseStatus.textContent = email
      ? `${email} 로그인됨 (프로젝트: ${cfg?.projectId || "설정됨"})`
      : isSiteWideFirebaseEnabled()
        ? "사이트 기본 Firebase 연결됨 · 로그인하여 PC·휴대폰 동기화"
        : cfg
          ? `프로젝트 연결됨 (${cfg.projectId}) · 로그아웃 상태`
          : "미설정 · 로그인 창에서 Firebase 설정 가능";
  }
  if (settingsGithubStatus) {
    settingsGithubStatus.textContent = cloudSettings.ghToken
      ? (cloudSettings.ghGistId ? `토큰 연결됨 · Gist ${cloudSettings.ghGistId.slice(0, 8)}...` : "토큰 연결됨")
      : "미연결 · GitHub 토큰 입력 필요";
  }
  if (settingsMobileStatus) {
    settingsMobileStatus.textContent = isStandaloneApp()
      ? "현재 독립 앱(PWA) 모드로 실행 중입니다."
      : "휴대폰 접속 주소 복사 및 홈 화면 앱 설치 안내";
  }

  if (settingsDataSummary) {
    const wishCount = Object.values(wishStore.accounts || {}).reduce((sum, a) => sum + (a?.items?.length || 0), 0);
    const ownedCount = Object.keys(getOwnedRosterMap()).length;
    let totalBytes = 0;
    [WISHES_STORAGE_KEY, OWNED_STORAGE_KEY, CLOUD_STORAGE_KEY, FIREBASE_STORAGE_KEY, FAVORITES_KEY].forEach((k) => {
      totalBytes += (localStorage.getItem(k) || "").length * 2;
    });
    const kb = (totalBytes / 1024).toFixed(1);
    settingsDataSummary.textContent = `기원 ${formatNumber(wishCount)}개 · 보유 캐릭터 ${ownedCount}명 · 내 명단 ${favorites.size}명 · 사용 용량 약 ${kb} KB`;
  }
  if (settingsEnvLabel) settingsEnvLabel.textContent = getRuntimeEnvironmentLabel();
  if (settingsCatalogLabel) settingsCatalogLabel.textContent = `${formatNumber(characters.length)}명`;
}

function openSettingsDialog({ updateHash = true, tab = "" } = {}) {
  closeAllModalsExcept(settingsDialog);
  syncSettingsUiFromState();
  if (tab) switchSettingsTab(tab);
  if (settingsGeneralFeedback) settingsGeneralFeedback.textContent = "";
  if (settingsAccountFeedback) settingsAccountFeedback.textContent = "";
  if (settingsDataFeedback) settingsDataFeedback.textContent = "";
  if (settingsDialog && !settingsDialog.open) {
    settingsDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#settings") {
    history.replaceState(null, "", "#settings");
  }
}

function closeSettingsDialog() {
  if (settingsDialog && settingsDialog.open) {
    settingsDialog.close();
  }
  if (window.location.hash === "#settings") {
    history.replaceState(null, "", "#wishes");
  }
}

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
  } else if (hash === "redeem") {
    openRedeemDialog({ updateHash: false });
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

/* ---------------- Event Listeners ---------------- */

searchInput.addEventListener("input", render);
elementFilter.addEventListener("change", render);
weaponFilter.addEventListener("change", render);
favoriteToggle.addEventListener("click", () => {
  showFavoritesOnly = !showFavoritesOnly;
  favoriteToggle.setAttribute("aria-pressed", String(showFavoritesOnly));
  favoriteToggle.innerHTML = showFavoritesOnly
    ? "<span aria-hidden=\"true\">♥</span> 전체 캐릭터 보기"
    : "<span aria-hidden=\"true\">♡</span> 내 명단만 보기";
  render();
});
retryButton.addEventListener("click", loadCharacters);

document.querySelector("#dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelectorAll(".view-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchView(tab.dataset.view));
});

[openImportBtn, emptyImportBtn].forEach((btn) => {
  btn.addEventListener("click", () => openImportDialog());
});
[openCalcBtn, emptyCalcBtn].forEach((btn) => {
  btn?.addEventListener("click", () => openCalcDialog());
});
calcDialogClose?.addEventListener("click", closeCalcDialog);
calcDialog?.addEventListener("click", (event) => {
  if (event.target === calcDialog) closeCalcDialog();
});
calcDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeCalcDialog();
});
calcAutofillBtn?.addEventListener("click", autofillCalcFromActiveAccount);
document.querySelectorAll(".calc-mode-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    calcState.mode = pill.dataset.calcMode || "char";
    saveCalcState();
    syncCalcInputsFromState();
    renderWishCalculator();
  });
});
document.querySelectorAll(".calc-preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    calcState.days = clampInt(btn.dataset.days, 0, 365);
    saveCalcState();
    syncCalcInputsFromState();
    renderWishCalculator();
  });
});
[
  calcPrimogemsInput,
  calcFatesInput,
  calcStarglitterInput,
  calcDaysInput,
  calcWelkinInput,
  calcCharTargetSelect,
  calcCharPityInput,
  calcCharGuaranteedInput,
  calcCharCrSelect,
  calcWeaponTargetSelect,
  calcWeaponPityInput,
  calcWeaponFateInput,
  calcWeaponPromoGuarInput
].forEach((el) => {
  if (!el) return;
  const evName = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
  el.addEventListener(evName, () => {
    readCalcStateFromInputs();
    saveCalcState();
    renderWishCalculator();
  });
});

openShareCardBtn?.addEventListener("click", () => openShareCardDialog());
shareCardDialogClose?.addEventListener("click", closeShareCardDialog);
shareCardDialog?.addEventListener("click", (event) => {
  if (event.target === shareCardDialog) closeShareCardDialog();
});
shareCardDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeShareCardDialog();
});
document.querySelectorAll(".share-theme-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    shareCardTheme = pill.dataset.cardTheme === "starlight" ? "starlight" : "parchment";
    document.querySelectorAll(".share-theme-pill").forEach((p) => {
      p.setAttribute("aria-pressed", String(p === pill));
    });
    renderWishShareCardCanvas();
  });
});
[shareCardNicknameInput, shareCardShowUidInput, shareCardShowDistInput, shareCardShowRecentInput].forEach((el) => {
  if (!el) return;
  el.addEventListener(el.type === "checkbox" ? "change" : "input", renderWishShareCardCanvas);
});
shareCardDownloadBtn?.addEventListener("click", downloadWishShareCard);
shareCardCopyBtn?.addEventListener("click", copyWishShareCard);
shareCardNativeShareBtn?.addEventListener("click", nativeShareWishShareCard);

openRedeemBtn?.addEventListener("click", () => openRedeemDialog());
redeemDialogClose?.addEventListener("click", closeRedeemDialog);
redeemDialog?.addEventListener("click", (event) => {
  if (event.target === redeemDialog) closeRedeemDialog();
});
redeemDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeRedeemDialog();
});
redeemRefreshBtn?.addEventListener("click", () => fetchLiveRedeemCodes({ silent: false }));
redeemAddForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const rawCodes = (redeemCustomCodeInput?.value || "")
    .split(/[\s,;]+/)
    .map((c) => c.trim().toUpperCase())
    .filter((c) => /^[A-Z0-9]{4,32}$/.test(c));
  if (rawCodes.length === 0) {
    setCloudFeedback(redeemFeedback, "영문·숫자 4~32자 리딤코드를 입력해 주세요.", "error");
    redeemCustomCodeInput?.focus();
    return;
  }
  loadRedeemState();
  const rewardNote = (redeemCustomRewardInput?.value || "").trim();
  const rewards = rewardNote ? [rewardNote] : [];
  rawCodes.forEach((code) => {
    const existingIdx = redeemState.customCodes.findIndex((c) => String(c.code || "").toUpperCase() === code);
    const entry = { code, rewards };
    if (existingIdx >= 0) redeemState.customCodes[existingIdx] = entry;
    else redeemState.customCodes.unshift(entry);
  });
  saveRedeemState();
  if (redeemCustomCodeInput) redeemCustomCodeInput.value = "";
  if (redeemCustomRewardInput) redeemCustomRewardInput.value = "";
  renderRedeemList();
  setCloudFeedback(redeemFeedback, `${rawCodes.length}개의 리딤코드를 추가했습니다!`, "success");
});

themeToggleBtn?.addEventListener("click", () => {
  const next = getResolvedTheme(themePreference) === "dark" ? "light" : "dark";
  applyThemePreference(next, { persist: true });
});
document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    applyThemePreference(pill.dataset.themePref || "light", { persist: true });
  });
});

document.querySelectorAll(".timeline-mode-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    timelineViewMode = pill.dataset.timelineMode === "version" ? "version" : "month";
    selectedTimelineKey = "";
    document.querySelectorAll(".timeline-mode-pill").forEach((p) => {
      p.setAttribute("aria-pressed", String(p === pill));
    });
    renderWishTimeline();
  });
});
topbarResetBtn.addEventListener("click", () => {
  if (importDialog.open) closeImportDialog();
  else if (cloudDialog.open) closeCloudDialog();
  else if (mobileDialog?.open) closeMobileDialog();
  else if (authDialog?.open) closeAuthDialog();
  else if (settingsDialog?.open) closeSettingsDialog();
  else if (calcDialog?.open) closeCalcDialog();
  else if (shareCardDialog?.open) closeShareCardDialog();
  else if (redeemDialog?.open) closeRedeemDialog();
  else if (dialog.open) dialog.close();
  else {
    wishPoolFilter.value = "";
    switchView("wishes");
    renderBannerCards();
    renderPulledShowcase();
    renderWishTimeline();
    renderWishHistoryTable();
  }
});

openMobileBtn?.addEventListener("click", () => openMobileDialog());
mobileDialogClose?.addEventListener("click", closeMobileDialog);
mobileDialog?.addEventListener("click", (event) => {
  if (event.target === mobileDialog) closeMobileDialog();
});
mobileDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeMobileDialog();
});
copyMobileUrlBtn?.addEventListener("click", () => {
  copyTextFromTextarea(
    mobileAppUrlInput,
    copyMobileUrlBtn,
    mobileCopyFeedback,
    "모바일 접속 주소를 복사했습니다! 카카오톡 나에게 보내기 등으로 휴대폰에서 열어 주세요."
  );
});
shareMobileUrlBtn?.addEventListener("click", async () => {
  const shareUrl = mobileAppUrlInput?.value || "https://jsnwiw.github.io/genshin_tracker/";
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "티바트 스테이션 — 원신 기원 트래커",
        text: "휴대폰에서 설치하고 기원 기록을 확인해 보세요.",
        url: shareUrl
      });
      if (mobileCopyFeedback) {
        mobileCopyFeedback.textContent = "모바일 링크를 공유했습니다.";
        mobileCopyFeedback.className = "wish-feedback compact-feedback success";
      }
      return;
    } catch (error) {
      if (error && error.name === "AbortError") return;
    }
  }
  copyTextFromTextarea(
    mobileAppUrlInput,
    copyMobileUrlBtn,
    mobileCopyFeedback,
    "주소를 복사했습니다! 휴대폰 메신저에 붙여넣어 여세요."
  );
});
mobileInstallBtn?.addEventListener("click", () => {
  installAppBtn?.click();
});
importDialogClose.addEventListener("click", closeImportDialog);
importDialog.addEventListener("click", (event) => {
  if (event.target === importDialog) closeImportDialog();
});
importDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeImportDialog();
});

openCloudBtn.addEventListener("click", () => openCloudDialog());
openSettingsBtn?.addEventListener("click", () => openSettingsDialog());
settingsDialogClose?.addEventListener("click", closeSettingsDialog);
settingsDialog?.addEventListener("click", (event) => {
  if (event.target === settingsDialog) closeSettingsDialog();
});
settingsDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeSettingsDialog();
});
document.querySelectorAll(".settings-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchSettingsTab(tab.dataset.settingsTab));
});
settingsInstallPath?.addEventListener("input", () => {
  cloudSettings.installPath = settingsInstallPath.value.trim();
  if (wishInstallPath) wishInstallPath.value = cloudSettings.installPath;
  saveCloudSettings();
  refreshWishPowerShellCommands();
});
settingsProxyUrl?.addEventListener("input", () => {
  cloudSettings.wishProxyUrl = settingsProxyUrl.value.trim();
  if (wishProxyUrlInput) wishProxyUrlInput.value = cloudSettings.wishProxyUrl;
  saveCloudSettings();
});
settingsMergeWishes?.addEventListener("change", () => {
  cloudSettings.mergeWishes = settingsMergeWishes.checked;
  if (wishMergeToggle) wishMergeToggle.checked = cloudSettings.mergeWishes;
  saveCloudSettings();
  setCloudFeedback(settingsGeneralFeedback, "가져오기 기본 병합 설정을 저장했습니다.", "success");
});
settingsAutoSyncOwned?.addEventListener("change", () => {
  cloudSettings.autoSyncOwned = settingsAutoSyncOwned.checked;
  saveCloudSettings();
  setCloudFeedback(settingsGeneralFeedback, "보유 캐릭터 자동 반영 설정을 저장했습니다.", "success");
});
settingsGotoAuthBtn?.addEventListener("click", () => openAuthDialog());
settingsGotoCloudBtn?.addEventListener("click", () => openCloudDialog());
settingsGotoMobileBtn?.addEventListener("click", () => openMobileDialog());
settingsFbAutoSync?.addEventListener("change", () => {
  if (!firebaseState) firebaseState = loadFirebaseState();
  firebaseState.autoSync = settingsFbAutoSync.checked;
  if (fbAutoSync) fbAutoSync.checked = firebaseState.autoSync;
  saveFirebaseState();
  setCloudFeedback(settingsAccountFeedback, "Firebase 자동 동기화 설정을 변경했습니다.", "success");
});
settingsGhAutoSync?.addEventListener("change", () => {
  cloudSettings.ghAutoSync = settingsGhAutoSync.checked;
  if (ghAutoSync) ghAutoSync.checked = cloudSettings.ghAutoSync;
  saveCloudSettings();
  setCloudFeedback(settingsAccountFeedback, "GitHub 자동 동기화 설정을 변경했습니다.", "success");
});
settingsExportBackupBtn?.addEventListener("click", saveIntegratedBackupFile);
settingsImportBackupInput?.addEventListener("change", async () => {
  const file = settingsImportBackupInput.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    applyCloudBackupPayload(parsed, { merge: cloudSettings.mergeWishes !== false });
    syncSettingsUiFromState();
    setCloudFeedback(settingsDataFeedback, `${file.name} 통합 백업을 복원했습니다!`, "success");
  } catch (error) {
    setCloudFeedback(settingsDataFeedback, error instanceof Error ? error.message : "백업 복원에 실패했습니다.", "error");
  } finally {
    settingsImportBackupInput.value = "";
  }
});
settingsRefreshSwBtn?.addEventListener("click", async () => {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
    }
    setCloudFeedback(settingsDataFeedback, "앱 캐시를 비우고 최신 버전 확인을 완료했습니다. 새로고침하면 적용됩니다.", "success");
  } catch {
    setCloudFeedback(settingsDataFeedback, "캐시 갱신 중 오류가 발생했습니다.", "error");
  }
});
settingsClearWishesBtn?.addEventListener("click", () => {
  clearActiveWishHistory();
  syncSettingsUiFromState();
});
settingsClearOwnedBtn?.addEventListener("click", () => {
  if (!window.confirm("현재 계정의 보유 캐릭터 목록을 모두 비울까요?")) return;
  const key = activeOwnedAccountKey();
  delete ownedStore[key];
  saveOwnedStore();
  renderOwnedRoster();
  syncSettingsUiFromState();
  setCloudFeedback(settingsDataFeedback, "현재 계정의 보유 캐릭터 목록을 비웠습니다.", "success");
});
settingsResetAllBtn?.addEventListener("click", () => {
  if (!window.confirm("기원 기록, 보유 캐릭터, 명단, 클라우드/Firebase 연결 설정을 이 브라우저에서 모두 초기화할까요?")) return;
  [WISHES_STORAGE_KEY, OWNED_STORAGE_KEY, CLOUD_STORAGE_KEY, FIREBASE_STORAGE_KEY, FAVORITES_KEY].forEach((k) => {
    localStorage.removeItem(k);
  });
  wishStore = { activeUid: "", accounts: {} };
  ownedStore = {};
  favorites = new Set();
  cloudSettings = loadCloudSettings();
  firebaseState = loadFirebaseState();
  currentAnalysis = null;
  updateAuthUiState();
  renderActiveAccountWishes();
  renderOwnedRoster();
  render();
  syncSettingsUiFromState();
  setCloudFeedback(settingsDataFeedback, "이 브라우저의 모든 앱 데이터를 초기화했습니다.", "success");
});
openAuthBtn?.addEventListener("click", () => openAuthDialog());
authDialogClose?.addEventListener("click", closeAuthDialog);
authDialog?.addEventListener("click", (event) => {
  if (event.target === authDialog) closeAuthDialog();
});
authDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeAuthDialog();
});
authForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  handleFirebaseAuthSubmit("login");
});
authSignupBtn?.addEventListener("click", () => handleFirebaseAuthSubmit("signup"));
authResetBtn?.addEventListener("click", () => handleFirebaseAuthSubmit("reset"));
authGoogleBtn?.addEventListener("click", () => handleFirebaseGoogleAuth({ linkMode: false }));
authLinkGoogleBtn?.addEventListener("click", () => handleFirebaseGoogleAuth({ linkMode: true }));
authLogoutBtn?.addEventListener("click", logoutFirebaseUser);
fbSaveBtn?.addEventListener("click", () => saveToFirebaseCloud());
fbLoadBtn?.addEventListener("click", () => loadFromFirebaseCloud());
fbAutoSync?.addEventListener("change", () => {
  if (!firebaseState) firebaseState = loadFirebaseState();
  firebaseState.autoSync = fbAutoSync.checked;
  saveFirebaseState();
});
fbGoogleClientIdInput?.addEventListener("input", () => {
  if (!firebaseState) firebaseState = loadFirebaseState();
  firebaseState.config = {
    ...(firebaseState.config || { ...DEFAULT_FIREBASE_CONFIG }),
    googleClientId: fbGoogleClientIdInput.value.trim()
  };
  saveFirebaseState();
});
copyFbOriginBtn?.addEventListener("click", async () => {
  const originText = fbCurrentOrigin?.textContent?.trim() || window.location.origin;
  try {
    await navigator.clipboard.writeText(originText);
    setCloudFeedback(fbConfigFeedback, `승인된 원본 주소(${originText})를 복사했습니다!`, "success");
  } catch {
    setCloudFeedback(fbConfigFeedback, `아래 주소를 직접 복사해 주세요: ${originText}`, "");
  }
});
fbSaveConfigBtn?.addEventListener("click", () => {
  try {
    const parsed = parseFirebaseConfigText(fbConfigInput?.value);
    if (!firebaseState) firebaseState = loadFirebaseState();
    firebaseState.config = parsed;
    saveFirebaseState();
    updateAuthUiState();
    setCloudFeedback(fbConfigFeedback, `Firebase(${parsed.projectId}) 연결 설정을 저장했습니다! 이제 이메일 또는 Google 로그인을 사용할 수 있습니다.`, "success");
    if (fbConfigDetails) fbConfigDetails.open = false;
  } catch (error) {
    setCloudFeedback(fbConfigFeedback, error instanceof Error ? error.message : "설정을 해석하지 못했습니다.", "error");
  }
});
fbClearConfigBtn?.addEventListener("click", () => {
  firebaseState = { config: { ...DEFAULT_FIREBASE_CONFIG }, autoSync: true, session: null, lastSyncAt: "" };
  saveFirebaseState();
  if (fbConfigInput) fbConfigInput.value = "";
  if (fbGoogleClientIdInput) fbGoogleClientIdInput.value = "";
  updateAuthUiState();
  setCloudFeedback(fbConfigFeedback, "저장된 Firebase 설정을 초기화했습니다.", "");
});
copyFbRulesBtn?.addEventListener("click", () => {
  copyTextFromTextarea(fbRulesCode, copyFbRulesBtn, fbRulesFeedback, "Firestore 보안 규칙을 복사했습니다!");
});
cloudDialogClose.addEventListener("click", closeCloudDialog);
cloudDialog.addEventListener("click", (event) => {
  if (event.target === cloudDialog) closeCloudDialog();
});
cloudDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeCloudDialog();
});
document.querySelectorAll(".cloud-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchCloudTab(tab.dataset.cloudTab));
});
ghTokenToggleBtn.addEventListener("click", () => {
  const hidden = ghTokenInput.type === "password";
  ghTokenInput.type = hidden ? "text" : "password";
  ghTokenToggleBtn.textContent = hidden ? "숨기기" : "보기";
});
ghRememberToken.addEventListener("change", () => {
  cloudSettings.ghToken = ghTokenInput.value.trim();
  saveCloudSettings();
});
ghAutoSync.addEventListener("change", () => {
  cloudSettings.ghAutoSync = ghAutoSync.checked;
  cloudSettings.ghToken = ghTokenInput.value.trim();
  saveCloudSettings();
});
ghSaveBtn.addEventListener("click", () => saveToGitHubGist());
ghLoadBtn.addEventListener("click", loadFromGitHubGist);
ghDisconnectBtn.addEventListener("click", () => {
  cloudSettings.ghToken = "";
  cloudSettings.ghGistId = "";
  cloudSettings.ghAutoSync = false;
  ghTokenInput.value = "";
  ghGistIdInput.value = "";
  ghAutoSync.checked = false;
  saveCloudSettings();
  setCloudFeedback(ghFeedback, "저장된 GitHub 토큰과 Gist 연결 정보를 지웠습니다.", "");
});
cloudFileSaveBtn.addEventListener("click", saveIntegratedBackupFile);
cloudFileLoadInput.addEventListener("change", () => loadIntegratedBackupFile(cloudFileLoadInput.files[0]));

document.querySelectorAll(".import-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchImportTab(tab.dataset.importTab));
});

wishInstallPath.addEventListener("input", () => {
  cloudSettings.installPath = wishInstallPath.value.trim();
  if (settingsInstallPath) settingsInstallPath.value = cloudSettings.installPath;
  saveCloudSettings();
  refreshWishPowerShellCommands();
});
copyWishUrlPowerShellButton.addEventListener("click", () => {
  copyTextFromTextarea(
    wishUrlPowerShellCommand,
    copyWishUrlPowerShellButton,
    wishUrlCopyFeedback,
    "PowerShell 명령어를 복사했습니다. PowerShell 창에 붙여넣고 Enter를 누르세요."
  );
});
copyWishPowerShellButton.addEventListener("click", () => {
  copyTextFromTextarea(
    wishPowerShellCommand,
    copyWishPowerShellButton,
    powerShellCopyFeedback,
    "파일 저장용 PowerShell 스크립트를 복사했습니다."
  );
});

importWishUrlButton.addEventListener("click", () => startUrlImport(wishUrl.value, wishUrlFeedback, wishUrl));
pasteWishUrlButton?.addEventListener("click", async () => {
  try {
    const clipText = await navigator.clipboard.readText();
    if (!clipText || !clipText.trim()) {
      wishUrlFeedback.textContent = "클립보드가 비어 있습니다. 먼저 기원 URL이나 JSON을 복사해 주세요.";
      wishUrlFeedback.className = "wish-feedback compact-feedback error";
      return;
    }
    wishUrl.value = clipText.trim();
    wishUrlFeedback.textContent = "클립보드 내용을 붙여넣었습니다. '기원 기록 가져오기'를 눌러 주세요.";
    wishUrlFeedback.className = "wish-feedback compact-feedback success";
  } catch {
    wishUrl.focus();
    wishUrlFeedback.textContent = "입력창을 길게 눌러 직접 '붙여넣기' 해 주세요.";
    wishUrlFeedback.className = "wish-feedback compact-feedback";
  }
});
document.querySelectorAll("[data-mobile-jump]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.mobileJump;
    if (target === "file") {
      switchImportTab("file");
    } else if (target === "cloud") {
      closeImportDialog();
      openCloudDialog();
    } else if (target === "proxy" && corsProxyDetails) {
      corsProxyDetails.open = true;
      corsProxyDetails.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
});
wishProxyUrlInput.addEventListener("input", () => {
  cloudSettings.wishProxyUrl = wishProxyUrlInput.value.trim();
  if (settingsProxyUrl) settingsProxyUrl.value = cloudSettings.wishProxyUrl;
  saveCloudSettings();
});
wishMergeToggle?.addEventListener("change", () => {
  cloudSettings.mergeWishes = wishMergeToggle.checked;
  if (settingsMergeWishes) settingsMergeWishes.checked = cloudSettings.mergeWishes;
  saveCloudSettings();
});
copyCfWorkerBtn.addEventListener("click", () => {
  copyTextFromTextarea(
    cfWorkerCode,
    copyCfWorkerBtn,
    cfWorkerFeedback,
    "Cloudflare Worker 프록시 코드를 복사했습니다."
  );
});
copyMacCommandBtn.addEventListener("click", () => {
  copyTextFromTextarea(
    macWishCommand,
    copyMacCommandBtn,
    macCopyFeedback,
    "macOS 터미널 명령어를 복사했습니다."
  );
});
importGotoCloudBtn.addEventListener("click", () => openCloudDialog());
autoExtractImportBtn.addEventListener("click", autoExtractAndImport);
cancelWishUrlButton.addEventListener("click", () => {
  if (activeImportAbortController) activeImportAbortController.abort();
});

wishFile.addEventListener("change", () => handleWishFile(wishFile.files[0]));
wishDropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  wishDropzone.classList.add("dragover");
});
wishDropzone.addEventListener("dragleave", () => wishDropzone.classList.remove("dragover"));
wishDropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  wishDropzone.classList.remove("dragover");
  const file = event.dataTransfer?.files?.[0];
  if (file) handleWishFile(file);
});

importPasteBtn.addEventListener("click", () => {
  wishFileFeedback.textContent = "";
  wishFileFeedback.className = "wish-feedback compact-feedback";
  try {
    const parsed = JSON.parse(wishJson.value);
    const groups = extractWishGroups(parsed);
    saveAndDisplayWishGroups(groups, {
      merge: wishMergeToggle.checked,
      sourceLabel: "JSON 붙여넣기"
    });
    wishJson.value = "";
    closeImportDialog();
  } catch (error) {
    const msg = error instanceof SyntaxError
      ? "JSON 내용을 확인해 주세요. 파싱할 수 없습니다."
      : error.message;
    wishFileFeedback.textContent = msg;
    wishFileFeedback.className = "wish-feedback compact-feedback error";
  }
});

wishAccountSelect.addEventListener("change", () => {
  wishStore.activeUid = wishAccountSelect.value;
  saveWishStore();
  renderActiveAccountWishes();
  renderOwnedRoster();
});

wishPoolFilter.addEventListener("change", () => {
  wishCurrentPage = 1;
  renderBannerCards();
  renderPulledShowcase();
  renderWishTimeline();
  renderWishHistoryTable();
});
wishTypeFilter.addEventListener("change", () => {
  wishCurrentPage = 1;
  renderWishHistoryTable();
});
wishSearch.addEventListener("input", () => {
  wishCurrentPage = 1;
  renderWishHistoryTable();
});

document.querySelectorAll(".rarity-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    selectedRankFilter = pill.dataset.rank || "";
    document.querySelectorAll(".rarity-pill").forEach((p) => {
      p.setAttribute("aria-pressed", String(p === pill));
    });
    wishCurrentPage = 1;
    renderWishHistoryTable();
  });
});

document.querySelectorAll(".pulled-mode-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    pulledViewMode = pill.dataset.pulledMode || "five";
    document.querySelectorAll(".pulled-mode-pill").forEach((p) => {
      p.setAttribute("aria-pressed", String(p === pill));
    });
    renderPulledShowcase();
  });
});

wishPrevPage.addEventListener("click", () => {
  if (wishCurrentPage > 1) {
    wishCurrentPage -= 1;
    renderWishHistoryTable();
  }
});
wishNextPage.addEventListener("click", () => {
  wishCurrentPage += 1;
  renderWishHistoryTable();
});

exportUigfBtn.addEventListener("click", exportActiveUigf);
clearWishesBtn.addEventListener("click", clearActiveWishHistory);

syncOwnedFromWishesBtn.addEventListener("click", () => syncOwnedFromWishes({ silent: false }));
goodImportFile.addEventListener("change", () => handleGoodImportFile(goodImportFile.files[0]));
clearOwnedBtn.addEventListener("click", () => {
  const key = activeOwnedAccountKey();
  delete ownedStore[key];
  saveOwnedStore();
  renderOwnedRoster();
  setOwnedFeedback("현재 계정의 보유 캐릭터 목록을 초기화했습니다.", "");
});
document.querySelectorAll(".owned-mode-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    ownedViewMode = pill.dataset.ownedMode || "owned";
    document.querySelectorAll(".owned-mode-pill").forEach((p) => {
      p.setAttribute("aria-pressed", String(p === pill));
    });
    renderOwnedRoster();
  });
});
document.querySelectorAll(".owned-rank-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    ownedRankFilter = pill.dataset.ownedRank || "";
    document.querySelectorAll(".owned-rank-pill").forEach((p) => {
      p.setAttribute("aria-pressed", String(p === pill));
    });
    renderOwnedRoster();
  });
});
ownedElementFilter.addEventListener("change", renderOwnedRoster);
ownedSearch.addEventListener("input", renderOwnedRoster);
ownedGotoImportBtn.addEventListener("click", () => openImportDialog());
ownedShowAllBtn.addEventListener("click", () => {
  document.querySelector('.owned-mode-pill[data-owned-mode="all"]')?.click();
});

accountForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const uid = accountUid.value.trim();
  if (!/^\d{6,10}$/.test(uid)) {
    accountProfile.hidden = true;
    accountFeedback.textContent = "UID는 숫자 6~10자리로 입력해 주세요.";
    accountFeedback.className = "wish-feedback error";
    return;
  }
  lookupAccount(uid);
});

window.addEventListener("hashchange", handleHashRoute);

/* ---------------- PWA Install & Service Worker ---------------- */

function isStandaloneApp() {
  return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function isIosSafariBrowser() {
  const ua = navigator.userAgent || "";
  return /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
}

function isInAppMobileBrowser() {
  const ua = navigator.userAgent || "";
  return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
}

function initPwaSupport() {
  if ("serviceWorker" in navigator &&
      (window.location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(window.location.hostname))) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !swReloaded) {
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

  if (!installAppBtn || isStandaloneApp()) return;

  if (isIosSafariBrowser()) {
    installAppBtn.hidden = false;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installAppBtn.hidden = false;
    if (mobileInstallBtn) mobileInstallBtn.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installAppBtn.hidden = true;
    if (mobileInstallBtn) mobileInstallBtn.hidden = true;
    setWishFeedback("앱이 기기에 설치되었습니다!", "success");
  });

  installAppBtn.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        installAppBtn.hidden = true;
      }
      deferredInstallPrompt = null;
      return;
    }
    if (isIosSafariBrowser()) {
      setWishFeedback("Safari 하단 공유 버튼(□↑)을 누른 뒤 '홈 화면에 추가'를 선택하면 앱으로 설치됩니다.", "success");
    } else {
      setWishFeedback("브라우저 주소창 우측의 '앱 설치(⊕)' 아이콘을 눌러 설치할 수 있습니다.", "");
    }
  });
}

/* ---------------- Init ---------------- */

firebaseState = loadFirebaseState();
initThemeSupport();
updateAuthUiState();
ensureFirebaseSdkAuth();
loadSiteFirebaseConfig();
if (wishInstallPath && cloudSettings.installPath) wishInstallPath.value = cloudSettings.installPath;
if (wishMergeToggle) wishMergeToggle.checked = cloudSettings.mergeWishes !== false;
initPwaSupport();
refreshWishPowerShellCommands();
checkLocalServerSupport();
renderActiveAccountWishes();
handleHashRoute();
render();
loadCharacters();
