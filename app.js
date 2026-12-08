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
const PAGE_SIZE = 50;

const WISH_POOLS = {
  "301": {
    label: "캐릭터 이벤트 기원",
    sub: "한정 5★ 캐릭터 (제1·제2 이벤트 통합)",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 1
  },
  "302": {
    label: "무기 이벤트 기원",
    sub: "신의 주조 · 5★ 무기",
    hardPity: 80,
    softPity: 63,
    costPerPull: 160,
    order: 2
  },
  "200": {
    label: "상시 기원",
    sub: "여정의 시작 · 상시 5★",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 3
  },
  "500": {
    label: "묶음 기원",
    sub: "지정 픽업 묶음 기원",
    hardPity: 90,
    softPity: 74,
    costPerPull: 160,
    order: 4
  },
  "100": {
    label: "초보자 기원",
    sub: "초행자의 추천 (20회 한정)",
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
  "public-operation-hk4e-sg.hoyoverse.com": "https://public-operation-hk4e-sg.hoyoverse.com/",
  "hk4e-api.mihoyo.com": "https://public-operation-hk4e.mihoyo.com/",
  "public-operation-hk4e.mihoyo.com": "https://public-operation-hk4e.mihoyo.com/"
};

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

// DOM references — Wish Tracker & #import Modal
const importDialog = document.querySelector("#import-dialog");
const importDialogClose = document.querySelector("#import-dialog-close");
const headerImportBtn = document.querySelector("#header-import-btn");
const openImportBtn = document.querySelector("#open-import-btn");
const emptyImportBtn = document.querySelector("#empty-import-btn");
const fileOriginNotice = document.querySelector("#file-origin-notice");
const localServerBox = document.querySelector("#local-server-box");
const autoExtractImportBtn = document.querySelector("#auto-extract-import-btn");

const wishProfileBar = document.querySelector("#wish-profile-bar");
const wishUidBadge = document.querySelector("#wish-uid-badge");
const wishAccountSelectWrap = document.querySelector("#wish-account-select-wrap");
const wishAccountSelect = document.querySelector("#wish-account-select");
const wishLastUpdated = document.querySelector("#wish-last-updated");
const wishFeedback = document.querySelector("#wish-feedback");
const wishEmptyState = document.querySelector("#wish-empty-state");
const wishContent = document.querySelector("#wish-content");
const exportUigfBtn = document.querySelector("#export-uigf-btn");
const clearWishesBtn = document.querySelector("#clear-wishes");
const loadSampleWishesBtn = document.querySelector("#load-sample-wishes");
const emptySampleBtn = document.querySelector("#empty-sample-btn");

const wishPoolSummary = document.querySelector("#wish-pool-summary");
const wishPityDist = document.querySelector("#wish-pity-dist");
const wishLatestSummary = document.querySelector("#wish-latest-summary");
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
const wishMergeToggle = document.querySelector("#wish-merge-toggle");
const importWishUrlButton = document.querySelector("#import-wish-url");
const cancelWishUrlButton = document.querySelector("#cancel-wish-url");
const wishUrlFeedback = document.querySelector("#wish-url-feedback");
const wishImportProgress = document.querySelector("#wish-import-progress");
const wishProgressLabel = document.querySelector("#wish-progress-label");
const wishProgressCount = document.querySelector("#wish-progress-count");
const wishProgressBar = document.querySelector("#wish-progress-bar");

const wishDirectUrl = document.querySelector("#wish-direct-url");
const importDirectUrlBtn = document.querySelector("#import-direct-url-btn");
const wishDirectUrlFeedback = document.querySelector("#wish-direct-url-feedback");

const wishDropzone = document.querySelector("#wish-dropzone");
const wishFile = document.querySelector("#wish-file");
const wishFileFeedback = document.querySelector("#wish-file-feedback");
const wishJson = document.querySelector("#wish-json");
const importPasteBtn = document.querySelector("#import-paste");

// State
let characters = [];
let characterIconMap = new Map();
let weaponIconMap = new Map();
let favorites = loadFavorites();
let showFavoritesOnly = false;

let wishStore = loadWishStore();
let ownedStore = loadOwnedStore();
let ownedViewMode = "owned";
let ownedRankFilter = "";
let enAvatarKeyMap = null;
let currentAnalysis = null;
let selectedRankFilter = "";
let wishCurrentPage = 1;
let activeImportAbortController = null;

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
  } catch (error) {
    console.error("명단 저장 실패", error);
  }
}

function loadWishStore() {
  try {
    const raw = localStorage.getItem(WISHES_STORAGE_KEY);
    if (!raw) return { activeUid: "", accounts: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.accounts) {
      return { activeUid: "", accounts: {} };
    }
    return parsed;
  } catch {
    return { activeUid: "", accounts: {} };
  }
}

function saveWishStore() {
  try {
    localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(wishStore));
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
  } catch (error) {
    console.error("보유 캐릭터 저장 실패", error);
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
    const name = String(item?.name || item?.item_name || "").trim();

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
      itemType: String(item.item_type || item.itemType || ""),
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
    { key: "1-30", label: "1 ~ 30회 (조기)", count: 0, tone: "early" },
    { key: "31-60", label: "31 ~ 60회", count: 0, tone: "mid" },
    { key: "61-73", label: "61 ~ 73회", count: 0, tone: "mid" },
    { key: "74-80", label: "74 ~ 80회 (반천장)", count: 0, tone: "mid" },
    { key: "81+", label: "81 ~ 90회 (하드)", count: 0, tone: "late" }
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
        fiftyLosses: 0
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

    if (record.rank === 5) {
      totalFive += 1;
      fivePitiesAll.push(record.pity5);

      if (record.pity5 <= 30) buckets[0].count += 1;
      else if (record.pity5 <= 60) buckets[1].count += 1;
      else if (record.pity5 <= 73) buckets[2].count += 1;
      else if (record.pity5 <= 80) buckets[3].count += 1;
      else buckets[4].count += 1;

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
      }

      st.fiveStars.push({
        name: record.name,
        pity: record.pity5,
        time: record.time,
        winStatus: record.winStatus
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
  const winRate = fiftyTotal ? `${((fiftyWins / fiftyTotal) * 100).toFixed(1)}%` : "—";

  return {
    records: chronological.reverse(),
    poolStats,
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
  if (lastUid && lastUid !== "sample") {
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
    clearWishesBtn.hidden = true;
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
    clearWishesBtn.hidden = true;
    return;
  }

  currentAnalysis = analyzeWishRecords(items);
  wishEmptyState.hidden = true;
  wishContent.hidden = false;
  exportUigfBtn.hidden = false;
  clearWishesBtn.hidden = false;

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
        const label = uid === "sample"
          ? `샘플 데이터 (${count}개)`
          : `${uid === "default" ? "기본 계정" : `UID ${uid}`} (${count}개)`;
        return new Option(label, uid);
      })
    );
    wishAccountSelect.value = wishStore.activeUid;
  } else {
    wishAccountSelectWrap.hidden = true;
  }

  // Global KPIs
  const g = currentAnalysis.global;
  document.querySelector("#wish-total-pulls").textContent = `${formatNumber(g.totalPulls)}회`;
  document.querySelector("#wish-total-primogems").textContent = `소모 원석 ${formatNumber(g.totalPrimogems)}개 (인연 ${formatNumber(g.totalPulls)}개)`;
  document.querySelector("#wish-five").textContent = `${formatNumber(g.totalFive)}개`;
  document.querySelector("#wish-five-meta").textContent = `획득률 ${g.fiveRate}% · 평균 ${g.avgFivePity}회`;
  document.querySelector("#wish-four").textContent = `${formatNumber(g.totalFour)}개`;
  document.querySelector("#wish-four-meta").textContent = `획득률 ${g.fourRate}% · 평균 ${g.avgFourPity}회`;
  document.querySelector("#wish-winrate").textContent = g.winRate;
  document.querySelector("#wish-guarantee-status").textContent = g.fiftyWins + g.fiftyLosses > 0
    ? `${g.fiftyWins}승 ${g.fiftyLosses}패 · 다음 5성: ${g.charGuaranteed ? "확정 천장!" : "50/50"}`
    : "캐릭터 이벤트 5성 기록 없음";

  wishLatestSummary.textContent = `마지막 기록: ${g.latestTime}`;

  // Update pool filter options
  const prevPool = wishPoolFilter.value;
  wishPoolFilter.replaceChildren(new Option("모든 기원", ""));
  currentAnalysis.poolStats.forEach((ps) => {
    wishPoolFilter.add(new Option(`${ps.meta.label} (${ps.totalPulls})`, ps.poolKey));
  });
  if ([...wishPoolFilter.options].some((o) => o.value === prevPool)) {
    wishPoolFilter.value = prevPool;
  }

  renderBannerCards();
  renderPityDistribution();
  wishCurrentPage = 1;
  renderWishHistoryTable();
}

function renderBannerCards() {
  if (!currentAnalysis) return;
  const activePoolFilter = wishPoolFilter.value;

  wishPoolSummary.replaceChildren(
    ...currentAnalysis.poolStats.map((ps) => {
      const card = document.createElement("article");
      card.className = `banner-card${activePoolFilter === ps.poolKey ? " active-filter" : ""}`;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${ps.meta.label} 필터 전환`);

      // Header
      const head = detailElement("div", "banner-card-head");
      const titleWrap = document.createElement("div");
      titleWrap.append(
        detailElement("h3", "", ps.meta.label),
        detailElement("p", "banner-sub", `${formatNumber(ps.totalPulls)}회 · 원석 ${formatNumber(ps.totalPulls * ps.meta.costPerPull)}개`)
      );

      const badges = detailElement("div", "banner-badges");
      if (ps.poolKey === "301") {
        const pill = detailElement(
          "span",
          `status-pill ${ps.guaranteed ? "guaranteed" : "fifty-fifty"}`,
          ps.guaranteed ? "다음 5★ 확정" : "50/50 반천장"
        );
        badges.append(pill);
      } else {
        badges.append(detailElement("span", "status-pill", `${ps.meta.hardPity}천장`));
      }
      head.append(titleWrap, badges);

      // Pity Meters (5★ and 4★)
      const meters = detailElement("div", "pity-meters");

      const pct5 = Math.min(100, (ps.currentPity5 / ps.meta.hardPity) * 100);
      const isSoft = ps.currentPity5 >= ps.meta.softPity;
      const meter5 = detailElement("div", "pity-meter-row");
      const label5 = detailElement("div", "pity-meter-label");
      const left5 = document.createElement("span");
      left5.textContent = "5★ 천장 스택";
      if (isSoft) left5.append(detailElement("span", "soft-hint", "확률 상승 구간!"));
      const right5 = detailElement("strong", "", `${ps.currentPity5} / ${ps.meta.hardPity}`);
      label5.append(left5, right5);
      const track5 = detailElement("div", "pity-bar-track");
      const fill5 = detailElement("div", `pity-bar-fill ${pityProgressTier(ps.currentPity5, ps.meta.softPity, ps.meta.hardPity)}`);
      fill5.style.width = `${pct5}%`;
      track5.append(fill5);
      meter5.append(label5, track5);

      const pct4 = Math.min(100, (ps.currentPity4 / 10) * 100);
      const meter4 = detailElement("div", "pity-meter-row");
      const label4 = detailElement("div", "pity-meter-label");
      label4.append(detailElement("span", "", "4★ 천장 스택"), detailElement("strong", "", `${ps.currentPity4} / 10`));
      const track4 = detailElement("div", "pity-bar-track");
      const fill4 = detailElement("div", "pity-bar-fill tier-four");
      fill4.style.width = `${pct4}%`;
      track4.append(fill4);
      meter4.append(label4, track4);

      meters.append(meter5, meter4);

      // Mini stats
      const avg5 = ps.fiveStars.length
        ? (ps.fiveStars.reduce((s, f) => s + f.pity, 0) / ps.fiveStars.length).toFixed(1)
        : "—";
      const statsRow = detailElement("div", "banner-stats-row");
      statsRow.innerHTML = `
        <span>5★ <strong>${ps.fiveStars.length}개</strong></span>
        <span>평균 <strong>${avg5}회</strong></span>
        <span>4★ <strong>${ps.fourCount}개</strong></span>
      `;
      if (ps.poolKey === "301" && ps.fiftyWins + ps.fiftyLosses > 0) {
        const span = document.createElement("span");
        span.innerHTML = `픽업 <strong>${ps.fiftyWins}승 ${ps.fiftyLosses}패</strong>`;
        statsRow.append(span);
      }

      // 5★ History Chips (newest first)
      const chips = detailElement("div", "five-star-chips");
      if (ps.fiveStars.length === 0) {
        chips.append(detailElement("span", "five-chips-empty", "아직 획득한 5성 기록이 없습니다."));
      } else {
        [...ps.fiveStars].reverse().forEach((f) => {
          const tier = pityLuckTier(f.pity, ps.meta.hardPity);
          const chip = detailElement("span", `five-chip luck-${tier}`);
          chip.title = `${f.name} · ${f.pity}회째 (${f.time})`;
          const avatarUrl = getWishAvatarUrl(f.name);
          if (avatarUrl) {
            const avatar = document.createElement("img");
            avatar.src = avatarUrl;
            avatar.alt = "";
            avatar.className = "wish-inline-avatar";
            avatar.loading = "lazy";
            avatar.referrerPolicy = "no-referrer";
            avatar.addEventListener("error", () => avatar.remove(), { once: true });
            chip.append(avatar);
          }
          chip.append(detailElement("span", "", f.name));
          chip.append(detailElement("span", "chip-pity", String(f.pity)));
          if (f.winStatus === "win") chip.append(detailElement("span", "chip-tag win", "승리"));
          else if (f.winStatus === "lose") chip.append(detailElement("span", "chip-tag lose", "픽뚫"));
          else if (f.winStatus === "guaranteed") chip.append(detailElement("span", "chip-tag guar", "확정"));
          chips.append(chip);
        });
      }

      card.append(head, meters, statsRow, chips);
      const toggleFilter = () => {
        wishPoolFilter.value = wishPoolFilter.value === ps.poolKey ? "" : ps.poolKey;
        wishCurrentPage = 1;
        renderBannerCards();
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

  wishPityDist.replaceChildren(
    ...currentAnalysis.buckets.map((b) => {
      const box = detailElement("div", "dist-bucket");
      const top = detailElement("div", "dist-bucket-top");
      const pct = totalFives ? Math.round((b.count / totalFives) * 100) : 0;
      top.append(detailElement("span", "", b.label), detailElement("strong", "", `${b.count}개 (${pct}%)`));
      const track = detailElement("div", "dist-track");
      const fill = detailElement("div", `dist-fill ${b.tone}`);
      fill.style.width = `${totalFives ? (b.count / maxCount) * 100 : 0}%`;
      track.append(fill);
      box.append(top, track);
      return box;
    })
  );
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
      if (record.rank === 5) row.className = "row-five";
      else if (record.rank === 4) row.className = "row-four";

      const meta = getPoolMeta(record.poolKey);

      const idxTd = detailElement("td", "", String(record.pullIndex));
      const rankTd = detailElement("td", `star-${record.rank}`, `${record.rank}★`);

      const nameTd = document.createElement("td");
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
      if (record.winStatus === "win") nameWrap.append(detailElement("span", "chip-tag win", "50/50 승리"));
      else if (record.winStatus === "lose") nameWrap.append(detailElement("span", "chip-tag lose", "픽뚫"));
      else if (record.winStatus === "guaranteed") nameWrap.append(detailElement("span", "chip-tag guar", "확정"));
      nameTd.append(nameWrap);

      const typeTd = detailElement("td", "", record.itemType || "—");
      const poolTd = detailElement("td", "", meta.label);
      const timeTd = detailElement("td", "", record.time);

      const pityTd = document.createElement("td");
      if (record.rank === 5) {
        const tier = pityLuckTier(record.pity5, meta.hardPity);
        pityTd.append(detailElement("span", `pity-pill ${tier}`, `${record.pity5} / ${meta.hardPity}`));
      } else if (record.rank === 4) {
        pityTd.append(detailElement("span", "pity-pill four", `${record.pity4} / 10`));
      } else {
        pityTd.textContent = "—";
      }

      row.append(idxTd, rankTd, nameTd, typeTd, poolTd, timeTd, pityTd);
      return row;
    })
  );

  wishEmptyResults.hidden = filtered.length > 0;
  wishPagination.hidden = filtered.length <= PAGE_SIZE;
  wishPageInfo.textContent = `${wishCurrentPage} / ${totalPages} 페이지 (총 ${formatNumber(filtered.length)}개)`;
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
  $logText = Get-Content -LiteralPath $logFile.FullName -Raw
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
    $result = Invoke-RestMethod -Uri $apiUrl -Method Get -TimeoutSec 30 -MaximumRedirection 0 -ErrorAction Stop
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

function buildWishUrlPowerShellCommand(installPath) {
  const helperUrl = new URL("get-genshin-wish-url.ps1", window.location.href);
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

/* ---------------- Direct HoYoverse API Import ---------------- */

function buildWishApiRequest(rawUrl, gachaType, page, endId) {
  let sourceUrl;
  try {
    sourceUrl = new URL(rawUrl);
  } catch {
    throw new Error("기원 기록 URL 형식을 확인해 주세요.");
  }

  if (
    sourceUrl.protocol !== "https:" ||
    sourceUrl.username ||
    sourceUrl.password ||
    sourceUrl.port ||
    !WISH_API_HOSTS[sourceUrl.hostname.toLowerCase()] ||
    !/^\/(?:event\/)?gacha_info\/api\/getGachaLog\/?$/.test(sourceUrl.pathname)
  ) {
    throw new Error("HTTPS HoYoverse 공식 기원 URL만 사용할 수 있습니다.");
  }

  const sourceParams = sourceUrl.searchParams;
  if (
    !sourceParams.get("authkey") ||
    sourceParams.get("auth_appid") !== "webview_gacha" ||
    !/^hk4e_[a-z0-9_]+$/i.test(sourceParams.get("game_biz") || "")
  ) {
    throw new Error("URL에 기원 인증 정보가 없습니다. 게임에서 기원 기록 화면을 다시 여세요.");
  }

  const requestUrl = new URL("gacha_info/api/getGachaLog", WISH_API_HOSTS[sourceUrl.hostname.toLowerCase()]);
  const requestParams = requestUrl.searchParams;
  WISH_API_QUERY_KEYS.forEach((key) => {
    const value = sourceParams.get(key);
    if (value) requestParams.set(key, value);
  });
  requestParams.set("gacha_type", gachaType);
  requestParams.set("page", String(page));
  requestParams.set("size", "20");
  if (!requestParams.has("lang")) requestParams.set("lang", "ko-kr");
  if (endId) requestParams.set("end_id", endId);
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
          throw new Error(
            window.location.protocol === "file:"
              ? "file:// 환경에서 브라우저 CORS 제한으로 차단되었습니다. python -m http.server 로 열거나 'UIGF 파일 · JSON' 탭의 PowerShell 파일 저장 스크립트를 사용해 주세요."
              : "HoYoverse 공식 API에 연결하지 못했습니다. 네트워크 상태 또는 브라우저 CORS/확장 프로그램을 확인해 주세요."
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
    feedbackEl.textContent = "먼저 게임에서 추출한 기원 기록 URL을 붙여넣어 주세요.";
    feedbackEl.className = "wish-feedback compact-feedback error";
    return;
  }

  activeImportAbortController = new AbortController();
  importWishUrlButton.disabled = true;
  importDirectUrlBtn.disabled = true;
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
    importDirectUrlBtn.disabled = false;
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
    if (data?.ok && data.mode === "local-ps") {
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

function exportActiveUigf() {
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

  const blob = new Blob([JSON.stringify(uigf, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  link.href = url;
  link.download = `genshin-wish-history-${account.uid}-${stamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
  setWishFeedback("UIGF v4.1 JSON 파일로 내보냈습니다.", "success");
}

function loadSampleWishes() {
  const sampleItems = [
    // Character Event (301) — mixes early win, 50/50 loss, guarantee, and current pity 34
    ...createSampleBatch("301", "2026-08-10 19:00:00", 54, "푸리나", "캐릭터", 5),
    ...createSampleBatch("301", "2026-09-02 21:15:00", 23, "각청", "캐릭터", 5),
    ...createSampleBatch("301", "2026-10-05 20:30:00", 78, "느비예트", "캐릭터", 5),
    ...createSampleBatch("301", "2026-11-18 18:10:00", 67, "아를레키노", "캐릭터", 5),
    ...createSampleBatch("301", "2026-12-01 22:00:00", 34, "베넷", "캐릭터", 4),
    // Weapon Event (302)
    ...createSampleBatch("302", "2026-10-06 20:45:00", 65, "고요한 빛의 호수", "무기", 5),
    ...createSampleBatch("302", "2026-11-20 19:20:00", 28, "페보니우스 검", "무기", 4),
    // Standard (200)
    ...createSampleBatch("200", "2026-09-15 14:10:00", 76, "천공의 날개", "무기", 5),
    ...createSampleBatch("200", "2026-11-25 15:00:00", 19, "행추", "캐릭터", 4)
  ];

  saveAndDisplayWishGroups([{ uid: "sample", list: sampleItems }], {
    merge: false,
    sourceLabel: "샘플 데이터"
  });
}

function createSampleBatch(poolKey, endTimeStr, count, finalName, finalType, finalRank) {
  const threePool = ["여명신검", "까마귀 깃활", "드래곤 슬레이어 영웅담", "탄궁", "비천어검"];
  const fourChars = ["향릉", "베넷", "피슬", "행추", "설탕", "시노부"];
  const fourWeaps = ["제례검", "페보니우스 비전", "용학살창", "절현"];
  const baseMs = Date.parse(endTimeStr.replace(" ", "T"));
  const items = [];

  for (let i = 1; i <= count; i += 1) {
    const t = new Date(baseMs - (count - i) * 60000);
    const pad = (n) => String(n).padStart(2, "0");
    const time = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
    const isFinal = i === count;
    const isFour = !isFinal && i % 9 === 0;
    const rank = isFinal ? finalRank : isFour ? 4 : 3;
    let name;
    let itemType;
    if (isFinal) {
      name = finalName;
      itemType = finalType;
    } else if (isFour) {
      const useChar = i % 2 === 0;
      name = useChar ? fourChars[i % fourChars.length] : fourWeaps[i % fourWeaps.length];
      itemType = useChar ? "캐릭터" : "무기";
    } else {
      name = threePool[i % threePool.length];
      itemType = "무기";
    }
    items.push({
      id: `sample-${poolKey}-${baseMs}-${String(i).padStart(4, "0")}`,
      uid: "sample",
      gacha_type: poolKey,
      uigf_gacha_type: poolKey,
      time,
      name,
      item_type: itemType,
      rank_type: String(rank)
    });
  }
  return items;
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
    const response = await fetch(`https://enka.network/api/uid/${encodeURIComponent(uid)}/`);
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
    accountFeedback.textContent = error instanceof TypeError
      ? "Enka.Network에 연결하지 못했습니다. 네트워크나 브라우저 연결을 확인해 주세요."
      : error.message;
    accountFeedback.className = "wish-feedback error";
  } finally {
    accountSubmit.disabled = false;
  }
}

/* ---------------- Navigation, Hash Routing & Import Modal ---------------- */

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

function openImportDialog({ updateHash = true } = {}) {
  switchView("wishes", { updateHash: false });
  refreshWishPowerShellCommands();
  fileOriginNotice.hidden = window.location.protocol !== "file:";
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

function switchImportTab(tabName) {
  document.querySelectorAll(".import-tab").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.importTab === tabName));
  });
  document.querySelectorAll(".import-panel").forEach((panel) => {
    panel.hidden = panel.dataset.importPanel !== tabName;
  });
}

function handleHashRoute() {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if (hash === "import") {
    openImportDialog({ updateHash: false });
  } else if (hash === "characters") {
    if (importDialog.open) importDialog.close();
    switchView("characters", { updateHash: false });
  } else if (hash === "account") {
    if (importDialog.open) importDialog.close();
    switchView("account", { updateHash: false });
  } else {
    if (importDialog.open) importDialog.close();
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

[headerImportBtn, openImportBtn, emptyImportBtn].forEach((btn) => {
  btn.addEventListener("click", () => openImportDialog());
});
importDialogClose.addEventListener("click", closeImportDialog);
importDialog.addEventListener("click", (event) => {
  if (event.target === importDialog) closeImportDialog();
});
importDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeImportDialog();
});

document.querySelectorAll(".import-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchImportTab(tab.dataset.importTab));
});

wishInstallPath.addEventListener("input", refreshWishPowerShellCommands);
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
importDirectUrlBtn.addEventListener("click", () => startUrlImport(wishDirectUrl.value, wishDirectUrlFeedback, wishDirectUrl));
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
[loadSampleWishesBtn, emptySampleBtn].forEach((btn) => {
  btn.addEventListener("click", loadSampleWishes);
});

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

/* ---------------- Init ---------------- */

refreshWishPowerShellCommands();
checkLocalServerSupport();
renderActiveAccountWishes();
handleHashRoute();
render();
loadCharacters();
