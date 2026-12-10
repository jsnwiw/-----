import {
  attachImageWithFallback,
  characterImages,
  findCharacterByNameOrId,
  openCharacter
} from "./characters.js";
import { dom, setOwnedFeedback } from "./dom.js";
import {
  activeOwnedAccountKey,
  getOwnedRosterMap,
  hooks,
  saveOwnedStore,
  state
} from "./state.js";
import {
  detailElement,
  fetchJson,
  isExternalHttpsWeb,
  validateCorsProxyUrl
} from "./utils.js";

export function getUniqueRosterCharacters() {
  const seen = new Set();
  const list = [];
  state.characters.forEach((c) => {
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

export function mergeOwnedCharacter(rosterMap, key, patch) {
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

export function syncOwnedFromWishes({ silent = false, autoOnlyIfEmpty = false, targetUid = "" } = {}) {
  const wishUid = targetUid || state.wishStore.activeUid;
  const items = state.wishStore.accounts?.[wishUid]?.items || [];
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

export function syncOwnedFromEnka(profileCharacters, uid) {
  if (!profileCharacters.length) return 0;
  const accountKey = uid || activeOwnedAccountKey();
  if (accountKey && state.wishStore.accounts?.[accountKey]) {
    state.wishStore.activeUid = accountKey;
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
  if (state.enAvatarKeyMap) return state.enAvatarKeyMap;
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
  state.enAvatarKeyMap = map;
  return map;
}

export async function handleGoodImportFile(file) {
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
    dom.goodImportFile.value = "";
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

export function renderOwnedRoster() {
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

  const query = dom.ownedSearch.value.trim().toLocaleLowerCase("ko");
  const elementVal = dom.ownedElementFilter.value;

  const filtered = uniqueChars.filter((c) => {
    const isOwned = Boolean(rosterMap[c.rosterKey]);
    if (state.ownedViewMode === "owned" && !isOwned) return false;
    if (state.ownedViewMode === "missing" && isOwned) return false;
    if (state.ownedRankFilter && String(c.rarity) !== state.ownedRankFilter) return false;
    if (elementVal && c.vision !== elementVal) return false;
    if (query) {
      const n = c.displayName.toLocaleLowerCase("ko");
      const raw = String(c.rawName || "").toLocaleLowerCase("ko");
      if (!n.includes(query) && !raw.includes(query)) return false;
    }
    return true;
  });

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

  dom.ownedCharacterGrid.replaceChildren(...filtered.map((c) => createOwnedCharacterCard(c, rosterMap[c.rosterKey])));
  dom.ownedEmptyState.hidden = !(state.ownedViewMode === "owned" && ownedList.length === 0 && !query && !elementVal && !state.ownedRankFilter);
}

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

function createAccountCharacter(avatar, index = 0) {
  const avatarId = String(avatar.avatarId ?? avatar.avatarID ?? "");
  const character = state.characters.find((item) => item.id === avatarId || item.baseId === avatarId);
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
  const cardBtn = detailElement("button", "mini-ctrl-btn build-card-mini-btn", "🃏 빌드 카드");
  cardBtn.type = "button";
  cardBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    hooks.openBuildCardDialog?.({ enkaIndex: index, uid: state.enkaProfile?.uid || "" });
  });
  meta.append(cardBtn);
  card.append(portrait, meta);
  return card;
}

function renderAccountProfile(data, requestedUid = "") {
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

  const resolvedUid = requestedUid || dom.accountUid.value.trim();
  state.enkaProfile = { uid: resolvedUid, playerInfo, avatars: profileCharacters };

  document.querySelector("#account-nickname").textContent = playerInfo.nickname || "플레이어";
  const playerMeta = [
    playerInfo.level ? `모험 등급 ${playerInfo.level}` : "",
    playerInfo.worldLevel !== undefined ? `월드 레벨 ${playerInfo.worldLevel}` : "",
    playerInfo.finishAchievementNum !== undefined ? `업적 ${playerInfo.finishAchievementNum}` : ""
  ].filter(Boolean);
  document.querySelector("#account-meta").textContent = playerMeta.join(" · ");
  document.querySelector("#account-character-count").textContent = `${profileCharacters.length}명 전시 중`;
  dom.accountCharacterGrid.replaceChildren(...profileCharacters.map((av, idx) => createAccountCharacter(av, idx)));
  dom.accountEmpty.hidden = profileCharacters.length > 0;
  dom.accountProfile.hidden = false;
  const mergedCount = syncOwnedFromEnka(profileCharacters, resolvedUid);
  dom.accountFeedback.textContent = detailedCharacters.length
    ? `공개 쇼케이스 캐릭터를 불러왔고 ${mergedCount}명을 보유 목록에 반영했습니다.`
    : profileCharacters.length
      ? `상세 공개 설정이 꺼져 있어 공개된 캐릭터와 레벨만 표시합니다. (${mergedCount}명 보유 목록 반영)`
      : "공개된 캐릭터가 없습니다. 게임에서 캐릭터 쇼케이스와 캐릭터 상세 정보 공개 설정을 확인해 주세요.";
  dom.accountFeedback.className = "wish-feedback";
}

export async function lookupAccount(uid) {
  dom.accountProfile.hidden = true;
  dom.accountFeedback.textContent = "Enka.Network에서 공개 프로필을 조회하고 있어요...";
  dom.accountFeedback.className = "wish-feedback";
  dom.accountSubmit.disabled = true;
  try {
    const enkaUrl = `https://enka.network/api/uid/${encodeURIComponent(uid)}/`;
    const proxyUrl = validateCorsProxyUrl(dom.wishProxyUrlInput?.value || state.cloudSettings.wishProxyUrl || "");
    const usesLocalProxy = !proxyUrl && (state.detectedServerMode === "local-ps" || state.detectedServerMode === "desktop-app");
    const targetUrl = proxyUrl
      ? (() => {
          const p = new URL(proxyUrl);
          p.searchParams.set("url", enkaUrl);
          return p.href;
        })()
      : usesLocalProxy
        ? `/api/enka-proxy?uid=${encodeURIComponent(uid)}`
        : enkaUrl;
    const response = await fetch(targetUrl);
    if (!response.ok) {
      throw new Error(accountErrorMessage(response.status));
    }
    const data = await response.json();
    if (!data || typeof data !== "object" || !data.playerInfo) {
      throw new Error("프로필 응답을 읽을 수 없습니다.");
    }
    renderAccountProfile(data, uid);
  } catch (error) {
    console.error("Enka.Network 계정 조회 실패.", error);
    const isExternal = isExternalHttpsWeb();
    const hasProxy = Boolean((dom.wishProxyUrlInput?.value || state.cloudSettings.wishProxyUrl || "").trim());
    dom.accountFeedback.textContent = error instanceof TypeError
      ? (isExternal && !hasProxy
        ? "Enka.Network는 외부 웹 도메인의 직접 CORS 요청을 차단합니다. 로컬 실행(실행하기.bat)이나 개인 CORS 프록시 설정 후 조회할 수 있습니다."
        : "Enka.Network에 연결하지 못했습니다. 네트워크나 브라우저 연결을 확인해 주세요.")
      : error.message;
    dom.accountFeedback.className = "wish-feedback error";
  } finally {
    dom.accountSubmit.disabled = false;
  }
}

export function bindAccountRosterEvents() {
  dom.syncOwnedFromWishesBtn.addEventListener("click", () => syncOwnedFromWishes({ silent: false }));
  dom.goodImportFile.addEventListener("change", () => handleGoodImportFile(dom.goodImportFile.files[0]));
  dom.clearOwnedBtn.addEventListener("click", () => {
    const key = activeOwnedAccountKey();
    delete state.ownedStore[key];
    saveOwnedStore();
    renderOwnedRoster();
    setOwnedFeedback("현재 계정의 보유 캐릭터 목록을 초기화했습니다.", "");
  });
  document.querySelectorAll(".owned-mode-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.ownedViewMode = pill.dataset.ownedMode || "owned";
      document.querySelectorAll(".owned-mode-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      renderOwnedRoster();
    });
  });
  document.querySelectorAll(".owned-rank-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.ownedRankFilter = pill.dataset.ownedRank || "";
      document.querySelectorAll(".owned-rank-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      renderOwnedRoster();
    });
  });
  dom.ownedElementFilter.addEventListener("change", renderOwnedRoster);
  dom.ownedSearch.addEventListener("input", renderOwnedRoster);
  dom.ownedGotoImportBtn.addEventListener("click", () => hooks.openImportDialog?.());
  dom.ownedShowAllBtn.addEventListener("click", () => {
    document.querySelector('.owned-mode-pill[data-owned-mode="all"]')?.click();
  });

  dom.accountForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const uid = dom.accountUid.value.trim();
    if (!/^\d{6,10}$/.test(uid)) {
      dom.accountProfile.hidden = true;
      dom.accountFeedback.textContent = "UID는 숫자 6~10자리로 입력해 주세요.";
      dom.accountFeedback.className = "wish-feedback error";
      return;
    }
    lookupAccount(uid);
  });
}
