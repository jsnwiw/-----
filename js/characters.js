/**
 * 캐릭터·무기 도감 데이터 로딩, 이미지 폴백, 배너 아트 해석 및 상세 모달 모듈
 * - Yatta API(1차) → genshin-db(2차) → genshin.dev(3차) 순으로 도감을 로드하고,
 *   카드 그리드 렌더링, 내 명단(즐겨찾기) 토글, 동적 픽업 배너 아트 해석 및 캐릭터 상세 다이얼로그를 처리합니다.
 */
import {
  ENKA_ASSET_BASE,
  FALLBACK_API_BASE,
  LANG,
  PRIMARY_API_BASE,
  YATTA_API_BASE,
  YATTA_ASSET_BASE,
  YATTA_ELEMENTS,
  YATTA_REGIONS,
  YATTA_WEAPONS
} from "./constants.js";
/**
 * 캐릭터·무기 도감 데이터 로딩, 이미지 폴백, 배너 아트 해석 및 상세 모달 모듈
 * - Yatta API(1차) → genshin-db(2차) → genshin.dev(3차) 순으로 도감을 로드하고,
 *   카드 그리드 렌더링, 내 명단(즐겨찾기) 토글, 동적 픽업 배너 아트 해석 및 캐릭터 상세 다이얼로그를 처리합니다.
 */
import { dom, setStatus } from "./dom.js";
/**
 * 캐릭터·무기 도감 데이터 로딩, 이미지 폴백, 배너 아트 해석 및 상세 모달 모듈
 * - Yatta API(1차) → genshin-db(2차) → genshin.dev(3차) 순으로 도감을 로드하고,
 *   카드 그리드 렌더링, 내 명단(즐겨찾기) 토글, 동적 픽업 배너 아트 해석 및 캐릭터 상세 다이얼로그를 처리합니다.
 */
import { hooks, saveBannerArtCache, saveFavorites, state } from "./state.js";
/**
 * 캐릭터·무기 도감 데이터 로딩, 이미지 폴백, 배너 아트 해석 및 상세 모달 모듈
 * - Yatta API(1차) → genshin-db(2차) → genshin.dev(3차) 순으로 도감을 로드하고,
 *   카드 그리드 렌더링, 내 명단(즐겨찾기) 토글, 동적 픽업 배너 아트 해석 및 캐릭터 상세 다이얼로그를 처리합니다.
 */
import { cleanGameRichText, detailElement, elementSlugFromVision, fetchJson, isStandard5Star, titleCase } from "./utils.js";

// 캐릭터 항목에서 사용 가능한 일러스트/아이콘 URL 후보를 우선순위대로 중복 제거 수집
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

// 기원 테이블·생일 위젯 등 소형 아바타용 아이콘 URL 반환
function smallIconUrl(item) {
  const iconName = item.icon || item.images?.filename_icon || "";
  if (iconName) return `${YATTA_ASSET_BASE}/${encodeURIComponent(iconName)}.png`;
  return item.images?.hoyowiki_icon || item.image || "";
}

// Yatta API(`/avatar`) 응답 객체를 내부 표준 캐릭터 배열로 정규화하고 출시일/ID 내림차순 정렬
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
        beta: Boolean(item.beta),
        idNum: Number(baseId) || 0,
        birthday: Array.isArray(item.birthday) && item.birthday.length === 2
          ? [Number(item.birthday[0]), Number(item.birthday[1])]
          : null,
        icon: item.icon || "",
        smallIcon: smallIconUrl(item),
        image: imageCandidates[0] || "",
        imageCandidates,
        source: "yatta"
      };
    })
    .sort((a, b) => b.release - a.release || b.idNum - a.idNum || a.name.localeCompare(b.name, "ko"));
}

// genshin-db / genshin.dev 폴백 API 배열 응답을 내부 표준 형식으로 정규화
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

/** genshin.dev 기준 캐릭터 이미지 URL을 생성합니다. */
export function imageUrl(id, type = "portrait") {
  return `${FALLBACK_API_BASE}/characters/${encodeURIComponent(id)}/${type}`;
}

/** 캐릭터의 이미지 후보 URL 배열을 반환합니다. */
export function characterImages(character) {
  if (Array.isArray(character.imageCandidates) && character.imageCandidates.length) {
    return character.imageCandidates;
  }
  if (character.image) return [character.image];
  return character.source === "genshin-db" ? [] : [imageUrl(character.id)];
}

/** 캐릭터의 대표 이미지 URL(첫 번째 후보)을 반환합니다. */
export function characterImage(character) {
  return characterImages(character)[0] || "";
}

/**
 * `<img>` 요소에 후보 URL 배열을 순서대로 시도해 로드 실패 시 다음 URL로 자동 폴백합니다.
 */
export function attachImageWithFallback(image, candidates, { onLoad, onFail } = {}) {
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

/** 기원 기록 테이블/쇼케이스 아이콘 매칭용 이름→아이콘 URL 맵을 재구성합니다. */
export function rebuildCharacterIconMap() {
  state.characterIconMap = new Map();
  state.characters.forEach((c) => {
    const img = c.smallIcon || characterImage(c);
    if (!img) return;
    if (c.name) state.characterIconMap.set(c.name.trim().toLowerCase(), img);
    if (c.rawName) state.characterIconMap.set(c.rawName.trim().toLowerCase(), img);
  });
}

/** 기원 기록 아이템 이름(캐릭터 또는 무기)에 해당하는 아이콘 URL을 조회합니다. */
export function getWishAvatarUrl(name) {
  const key = String(name || "").trim().toLowerCase();
  return state.characterIconMap.get(key) || state.weaponIconMap.get(key) || "";
}

/** ID, baseId, 원본 이름 또는 표시 이름으로 도감 캐릭터를 찾습니다. */
export function findCharacterByNameOrId(nameOrId) {
  const target = String(nameOrId || "").trim().toLowerCase();
  if (!target) return null;
  return state.characters.find((c) =>
    c.id.toLowerCase() === target ||
    (c.baseId && c.baseId.toLowerCase() === target) ||
    (c.rawName && c.rawName.toLowerCase() === target) ||
    c.name.toLowerCase() === target
  ) || null;
}

/** 기원 기록 항목이 캐릭터인지(또는 무기인지) itemType 및 도감 매칭으로 판별합니다. */
export function isCharacterWishRecord(record) {
  const t = String(record?.itemType || "");
  if (/무기|weapon/i.test(t)) return false;
  if (/캐릭터|character|avatar/i.test(t)) return true;
  return Boolean(findCharacterByNameOrId(record?.name));
}

export function isWeaponWishRecord(record) {
  const t = String(record?.itemType || "");
  if (/무기|weapon/i.test(t)) return true;
  if (/캐릭터|character|avatar/i.test(t)) return false;
  return !findCharacterByNameOrId(record?.name);
}

// 캐릭터 가챠 일러스트 및 아이콘 후보를 묶어 동적 배너 아트 객체 생성
function buildDynamicCharArt(char, subtitlePrefix) {
  if (!char) return null;
  const iconName = char.icon || "";
  const slug = iconName.startsWith("UI_AvatarIcon_") ? iconName.slice("UI_AvatarIcon_".length) : "";
  const featuredName = char.rawName || char.name;
  const candidates = [
    slug ? `${YATTA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
    slug ? `${ENKA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
    iconName ? `${YATTA_ASSET_BASE}/${encodeURIComponent(iconName)}.png` : "",
    iconName ? `${ENKA_ASSET_BASE}/${encodeURIComponent(iconName)}.png` : "",
    ...(Array.isArray(char.imageCandidates) ? char.imageCandidates : []),
    char.image || ""
  ];
  const unique = [...new Set(candidates.filter((u) => typeof u === "string" && /^https?:\/\//i.test(u)))];
  if (!unique.length) return null;
  return {
    candidates: unique,
    isGachaArt: Boolean(slug),
    isWeaponArt: false,
    featuredName,
    subtitle: `${subtitlePrefix} · ${featuredName}`
  };
}

// 무기 가챠/각성 일러스트 후보를 묶어 무기 배너 아트 객체 생성
function buildDynamicWeaponArt(weapon) {
  if (!weapon?.icon) return null;
  const iconName = String(weapon.icon);
  const gachaIcon = iconName.startsWith("UI_EquipIcon_")
    ? iconName.replace(/^UI_EquipIcon_/, "UI_Gacha_EquipIcon_")
    : "";
  const candidates = [
    gachaIcon ? `${YATTA_ASSET_BASE}/${encodeURIComponent(gachaIcon)}.png` : "",
    `${YATTA_ASSET_BASE}/${encodeURIComponent(`${iconName}_Awaken`)}.png`,
    `${YATTA_ASSET_BASE}/${encodeURIComponent(iconName)}.png`,
    `${ENKA_ASSET_BASE}/${encodeURIComponent(iconName)}.png`
  ].filter(Boolean);
  if (!candidates.length) return null;
  return {
    candidates: [...new Set(candidates)],
    isGachaArt: false,
    isWeaponArt: true,
    featuredName: weapon.name,
    subtitle: `신의 주조 · ${weapon.name}`
  };
}

/**
 * 배너 풀 키(301: 이벤트, 302: 무기, 200: 상시, 500: 묶음, 100: 초행자)에 맞춰
 * 출시일·한정 여부 기반으로 동적 배너 일러스트와 대표 이름을 해석합니다.
 */
export function resolveDynamicBannerArt(poolKey, {
  characters = state.characters,
  weapons = state.latestWeapons,
  nowSec = Math.floor(Date.now() / 1000)
} = {}) {
  const pool = String(poolKey || "");
  if (Array.isArray(characters) && characters.length > 0) {
    const validFiveStars = characters.filter((c) => {
      if (!c || Number(c.rarity) !== 5 || c.beta) return false;
      const baseId = String(c.baseId || String(c.id || "").split("-")[0]);
      return baseId !== "10000005" && baseId !== "10000007";
    });
    const releasedOnly = validFiveStars.filter((c) => Number(c.release || 0) > 0 && Number(c.release) <= nowSec + 259200);
    const poolFiveStars = (releasedOnly.length > 0 ? releasedOnly : validFiveStars)
      .slice()
      .sort((a, b) => (Number(b.release || 0) - Number(a.release || 0)) || (Number(b.idNum || 0) - Number(a.idNum || 0)));

    const limitedFiveStars = poolFiveStars.filter((c) => !isStandard5Star(c.rawName || c.name));
    const standardFiveStars = poolFiveStars.filter((c) => isStandard5Star(c.rawName || c.name));

    if (pool === "301") {
      return buildDynamicCharArt(limitedFiveStars[0] || poolFiveStars[0], "최신 픽업");
    }
    if (pool === "500") {
      return buildDynamicCharArt(limitedFiveStars[1] || limitedFiveStars[0] || poolFiveStars[0], "묶음 기원");
    }
    if (pool === "200") {
      return buildDynamicCharArt(standardFiveStars[0] || poolFiveStars[poolFiveStars.length - 1], "세상 여행");
    }
    if (pool === "100") {
      const noelle = characters.find((c) => {
        const baseId = String(c?.baseId || String(c?.id || "").split("-")[0]);
        return (c?.rawName || c?.name) === "노엘" || baseId === "10000034";
      });
      return buildDynamicCharArt(noelle || limitedFiveStars[0], "초행자의 추천");
    }
  }

  if (pool === "302" && Array.isArray(weapons) && weapons.length > 0) {
    return buildDynamicWeaponArt(weapons[0]);
  }

  const cached = state.bannerArtCache?.[pool];
  if (cached && Array.isArray(cached.candidates) && cached.candidates.length > 0) {
    return cached;
  }
  return null;
}

/** 모든 기원 풀의 동적 배너 아트를 미리 해석해 로컬 캐시에 저장합니다. */
export function refreshBannerArtCache() {
  const nextCache = {};
  ["301", "302", "200", "500", "100"].forEach((key) => {
    const resolved = resolveDynamicBannerArt(key);
    if (resolved) nextCache[key] = resolved;
  });
  if (Object.keys(nextCache).length > 0) {
    state.bannerArtCache = { ...(state.bannerArtCache || {}), ...nextCache };
    saveBannerArtCache();
  }
}

/** Yatta 무기 목록을 비동기로 불러와 무기 아이콘 맵, ID 맵 및 최신 5성 무기 목록을 갱신합니다. */
export async function loadYattaWeapons() {
  try {
    const payload = await fetchJson(`${YATTA_API_BASE}/weapon`);
    const items = Object.values(payload?.data?.items || {});
    state.weaponIconMap = new Map();
    state.weaponById = new Map();
    const fiveStarPlayable = [];
    items.forEach((w) => {
      if (w?.name && w?.icon) {
        state.weaponIconMap.set(w.name.trim().toLowerCase(), `${YATTA_ASSET_BASE}/${encodeURIComponent(w.icon)}.png`);
        state.weaponById.set(String(w.id), {
          id: String(w.id),
          name: w.name,
          icon: w.icon,
          rank: Number(w.rank || 0)
        });
        const numId = Number(w.id);
        if (w.rank === 5 && !w.beta && numId > 10000 && numId < 20000) {
          fiveStarPlayable.push({ id: numId, name: w.name, icon: w.icon, rank: w.rank });
        }
      }
    });
    state.latestWeapons = fiveStarPlayable.sort((a, b) => (b.id % 100) - (a.id % 100) || b.id - a.id);
    refreshBannerArtCache();
    hooks.refreshBuildCardCatalog?.();
    hooks.renderRerunTracker?.();
    if (state.currentAnalysis) {
      hooks.renderBannerCards?.();
      hooks.renderPulledShowcase?.();
      hooks.renderWishHistoryTable?.();
    }
  } catch {
    // 기원 기록 무기 아이콘 보강용 선택 기능으로 실패해도 무시
  }
}

// <select> 필터 옵션을 한국어 가나다순으로 채우고 기존 선택값 유지
function fillSelect(select, values, placeholder) {
  const previous = select.value;
  select.replaceChildren(new Option(placeholder, ""));
  [...values].sort((a, b) => a.localeCompare(b, "ko")).forEach((value) => {
    select.add(new Option(value, value));
  });
  if (values.has(previous)) select.value = previous;
}

/** 도감 캐릭터에서 원소·무기 종류를 추출해 필터 셀렉트 박스를 채웁니다. */
export function populateFilters() {
  const elements = new Set();
  const weapons = new Set();
  state.characters.forEach((character) => {
    if (character.vision) elements.add(character.vision);
    if (character.weapon) weapons.add(character.weapon);
  });
  fillSelect(dom.elementFilter, elements, "모든 원소");
  fillSelect(dom.weaponFilter, weapons, "모든 무기");
  fillSelect(dom.ownedElementFilter, elements, "모든 원소");
  const rerunElementFilter = document.getElementById("rerun-element-filter");
  if (rerunElementFilter) fillSelect(rerunElementFilter, elements, "모든 원소");
}

// 검색어, 원소, 무기, 내 명단(즐겨찾기) 필터를 적용한 캐릭터 목록 반환
function getVisibleCharacters() {
  const query = dom.searchInput.value.trim().toLocaleLowerCase("ko");
  return state.characters.filter((character) => {
    const name = String(character.name || character.id).toLocaleLowerCase("ko");
    const matchesSearch = name.includes(query) || character.id.toLocaleLowerCase("ko").includes(query);
    const matchesElement = !dom.elementFilter.value || character.vision === dom.elementFilter.value;
    const matchesWeapon = !dom.weaponFilter.value || character.weapon === dom.weaponFilter.value;
    const matchesFavorite = !state.showFavoritesOnly || state.favorites.has(character.id);
    return matchesSearch && matchesElement && matchesWeapon && matchesFavorite;
  });
}

// 도감 그리드에 표시할 단일 캐릭터 카드 DOM 생성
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
  favorite.setAttribute("aria-label", state.favorites.has(character.id) ? "명단에서 제거" : "명단에 추가");
  favorite.setAttribute("aria-pressed", String(state.favorites.has(character.id)));
  favorite.textContent = state.favorites.has(character.id) ? "♥" : "♡";
  favorite.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFavorite(character.id);
  });
  portrait.append(favorite);

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const elSlug = elementSlugFromVision(character.vision);
  if (elSlug) card.dataset.element = elSlug;
  const name = document.createElement("h3");
  name.className = "element-name";
  if (elSlug) name.dataset.element = elSlug;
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

/** 필터링된 캐릭터 카드 목록, 즐겨찾기 수 및 빈 상태 안내를 렌더링합니다. */
export function renderCharacters() {
  const visible = getVisibleCharacters();
  dom.grid.replaceChildren(...visible.map(createCard));
  document.querySelector("#favorite-count").textContent = state.favorites.size;
  dom.resultsLabel.textContent = `${visible.length}명의 캐릭터`;
  dom.emptyTitle.textContent = "캐릭터가 없습니다";
  dom.emptyCopy.textContent = state.showFavoritesOnly && state.favorites.size === 0
    ? "하트 버튼을 눌러 마음에 드는 캐릭터를 명단에 추가해 보세요."
    : "검색어나 필터를 바꿔 다시 찾아보세요.";
  dom.retryButton.hidden = true;
  dom.emptyState.hidden = visible.length > 0;
}

/** 특정 캐릭터를 내 명단(즐겨찾기)에 추가하거나 제거하고 저장 후 다시 그립니다. */
export function toggleFavorite(id) {
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  saveFavorites();
  renderCharacters();
}

// 캐릭터 상세 다이얼로그 내부(히어로 배너, 기본 정보, 소개, 특성 목록) 렌더링
function renderDetail(detail, id) {
  const elSlug = elementSlugFromVision(detail.vision);
  const hero = detailElement("div", "detail-hero");
  if (elSlug) hero.dataset.element = elSlug;
  const title = detailElement("div", "detail-title");
  const characterName = detailElement("h2", "element-name", detail.name || titleCase(id));
  if (elSlug) characterName.dataset.element = elSlug;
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
  dom.dialogContent.replaceChildren(hero, content);
  dom.dialogContent.scrollTop = 0;
  requestAnimationFrame(syncDialogScrollFades);
}

// 상세 모달 본문의 상·하단 스크롤 페이드 마스크 표시 상태를 갱신
function syncDialogScrollFades() {
  const el = dom.dialogContent;
  if (!el) return;
  const maxScroll = el.scrollHeight - el.clientHeight;
  if (maxScroll <= 4) {
    el.dataset.fadeTop = "false";
    el.dataset.fadeBottom = "false";
    return;
  }
  el.dataset.fadeTop = String(el.scrollTop > 8);
  el.dataset.fadeBottom = String(el.scrollTop < maxScroll - 8);
}

/** 캐릭터 상세 모달을 열고 Yatta 또는 폴백 API에서 특성·생일·프로필을 불러와 표시합니다. */
export async function openCharacter(character) {
  if (character.source === "genshin-db") {
    renderDetail(character, character.id);
    dom.dialog.showModal();
    syncDialogScrollFades();
    return;
  }
  dom.dialogContent.replaceChildren(detailElement("p", "detail-description", "캐릭터 정보를 불러오고 있어요..."));
  dom.dialog.showModal();
  syncDialogScrollFades();
  try {
    if (character.source === "yatta") {
      const payload = await fetchJson(`${YATTA_API_BASE}/avatar/${encodeURIComponent(character.id)}`);
      if (!dom.dialog.open) return;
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
    if (!dom.dialog.open) return;
    const [detail] = normalizeList([{ ...rawDetail, id: character.id }]);
    renderDetail(detail, character.id);
  } catch (error) {
    console.error(`캐릭터 상세 정보를 불러오지 못했습니다 (${character.id}).`, error);
    if (!dom.dialog.open) return;
    renderDetail(character, character.id);
  }
}

/**
 * Yatta → genshin-db → genshin.dev 순으로 폴백하며 캐릭터 도감을 로드하고 연동 위젯·필터·로스터를 갱신합니다.
 */
export async function loadCharacters() {
  dom.retryButton.hidden = true;
  dom.emptyState.hidden = true;
  dom.resultsLabel.textContent = "캐릭터 데이터를 불러오고 있어요...";
  setStatus("API 연결 중", "");
  loadYattaWeapons();
  try {
    const payload = await fetchJson(`${YATTA_API_BASE}/avatar`);
    state.characters = normalizeYattaAvatars(payload);
    rebuildCharacterIconMap();
    refreshBannerArtCache();
    hooks.renderBirthdayWidget?.();
    hooks.renderBannerCountdown?.();
    hooks.refreshBuildCardCatalog?.();
    hooks.renderRerunTracker?.();
    document.querySelector("#total-count").textContent = state.characters.length;
    setStatus("도감 연결됨", "online");
    populateFilters();
    renderCharacters();
    if (state.characters.length && state.wishStore.activeUid && state.wishStore.activeUid !== "sample") {
      hooks.syncOwnedFromWishes?.({ silent: true, autoOnlyIfEmpty: true });
    }
    hooks.renderOwnedRoster?.();
    if (state.currentAnalysis) {
      hooks.renderBannerCards?.();
      hooks.renderPulledShowcase?.();
      hooks.renderWishHistoryTable?.();
    }
  } catch (yattaError) {
    console.warn("Yatta API 연결 실패, genshin-db API를 시도합니다.", yattaError);
    try {
      const url = `${PRIMARY_API_BASE}/characters?query=names&matchCategories=true&verboseCategories=true&resultLanguage=korean`;
      const data = await fetchJson(url);
      state.characters = normalizeList(data).map((character) => ({ ...character, source: "genshin-db" }));
      rebuildCharacterIconMap();
      document.querySelector("#total-count").textContent = state.characters.length;
      setStatus("대체 데이터 연결됨", "online");
      populateFilters();
      renderCharacters();
      hooks.renderOwnedRoster?.();
      if (state.currentAnalysis) {
        hooks.renderBannerCards?.();
        hooks.renderPulledShowcase?.();
        hooks.renderWishHistoryTable?.();
      }
    } catch (error) {
      console.warn("genshin-db API 연결 실패, genshin.dev API를 시도합니다.", error);
      try {
        const data = await fetchJson(`${FALLBACK_API_BASE}/characters/all?lang=${LANG}`);
        state.characters = normalizeList(data).map((character) => ({ ...character, source: "genshin.dev" }));
        rebuildCharacterIconMap();
        document.querySelector("#total-count").textContent = state.characters.length;
        setStatus("대체 데이터 연결됨", "online");
        populateFilters();
        renderCharacters();
        hooks.renderOwnedRoster?.();
        if (state.currentAnalysis) {
          hooks.renderBannerCards?.();
          hooks.renderPulledShowcase?.();
          hooks.renderWishHistoryTable?.();
        }
      } catch (fallbackError) {
        console.error("모든 캐릭터 API 연결에 실패했습니다.", fallbackError);
        state.characters = [];
        dom.grid.replaceChildren();
        dom.resultsLabel.textContent = "";
        dom.emptyTitle.textContent = "데이터에 연결할 수 없습니다";
        dom.emptyCopy.textContent = "네트워크 상태를 확인한 뒤 다시 시도해 주세요.";
        dom.retryButton.hidden = false;
        dom.emptyState.hidden = false;
        setStatus("도감 오프라인", "offline");
      }
    }
  }
}

/** 검색창, 필터, 내 명단 토글 및 캐릭터 상세 모달 닫기·스크롤 이벤트를 바인딩합니다. */
export function bindCharacterEvents() {
  dom.searchInput.addEventListener("input", renderCharacters);
  dom.elementFilter.addEventListener("change", renderCharacters);
  dom.weaponFilter.addEventListener("change", renderCharacters);
  dom.favoriteToggle.addEventListener("click", () => {
    state.showFavoritesOnly = !state.showFavoritesOnly;
    dom.favoriteToggle.setAttribute("aria-pressed", String(state.showFavoritesOnly));
    dom.favoriteToggle.innerHTML = state.showFavoritesOnly
      ? "<span aria-hidden=\"true\">♥</span> 전체 캐릭터 보기"
      : "<span aria-hidden=\"true\">♡</span> 내 명단만 보기";
    renderCharacters();
  });
  dom.retryButton.addEventListener("click", loadCharacters);
  dom.dialogClose?.addEventListener("click", () => dom.dialog.close());
  dom.dialogContent?.addEventListener("scroll", syncDialogScrollFades, { passive: true });
  window.addEventListener("resize", () => {
    if (dom.dialog?.open) syncDialogScrollFades();
  }, { passive: true });
  dom.dialog.addEventListener("click", (event) => {
    if (event.target === dom.dialog) dom.dialog.close();
  });
}
