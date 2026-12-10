import { ENKA_ASSET_BASE, YATTA_ASSET_BASE } from "./constants.js";
import { findCharacterByNameOrId } from "./characters.js";
import { dom, setCloudFeedback } from "./dom.js";
import { hooks, state } from "./state.js";
import { drawRoundedRect, formatNumber, isExternalHttpsWeb, truncateCanvasText, validateCorsProxyUrl } from "./utils.js";

const SLOT_LABELS = {
  EQUIP_BRACER: "생명의 꽃",
  EQUIP_NECKLACE: "죽음의 깃털",
  EQUIP_SHOES: "시간의 모래",
  EQUIP_RING: "공간의 성배",
  EQUIP_DRESS: "이성의 왕관"
};

const PROP_SHORT = {
  FIGHT_PROP_HP: "HP",
  FIGHT_PROP_HP_PERCENT: "HP%",
  FIGHT_PROP_ATTACK: "공격력",
  FIGHT_PROP_ATTACK_PERCENT: "공%",
  FIGHT_PROP_DEFENSE: "방어력",
  FIGHT_PROP_DEFENSE_PERCENT: "방%",
  FIGHT_PROP_CHARGE_EFFICIENCY: "원충%",
  FIGHT_PROP_ELEMENT_MASTERY: "원마",
  FIGHT_PROP_CRITICAL: "치확%",
  FIGHT_PROP_CRITICAL_HURT: "치피%",
  FIGHT_PROP_HEAL_ADD: "치유%",
  FIGHT_PROP_PHYSICAL_ADD_HURT: "물리피해%",
  FIGHT_PROP_FIRE_ADD_HURT: "불피해%",
  FIGHT_PROP_ELEC_ADD_HURT: "번개피해%",
  FIGHT_PROP_WATER_ADD_HURT: "물피해%",
  FIGHT_PROP_GRASS_ADD_HURT: "풀피해%",
  FIGHT_PROP_WIND_ADD_HURT: "바람피해%",
  FIGHT_PROP_ROCK_ADD_HURT: "바위피해%",
  FIGHT_PROP_ICE_ADD_HURT: "얼음피해%"
};

const ELEMENT_ACCENTS = {
  "불": "#e86e4b",
  "물": "#4f9ce8",
  "바람": "#52c7a4",
  "번개": "#b47ef0",
  "풀": "#7bc754",
  "얼음": "#7ecfed",
  "바위": "#e3b34b"
};

const buildImageCache = new Map();
let buildRenderSeq = 0;

function loadCorsImage(url) {
  if (!url) return Promise.resolve(null);
  if (buildImageCache.has(url)) return buildImageCache.get(url);

  const corsUrl = /^https?:\/\//i.test(url)
    ? `${url}${url.includes("?") ? "&" : "?"}tvcors=1`
    : url;

  const prom = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = corsUrl;
  });
  buildImageCache.set(url, prom);
  return prom;
}

function formatPropValue(prop, val) {
  const num = Number(val || 0);
  if (prop === "FIGHT_PROP_HP" || prop === "FIGHT_PROP_ATTACK" || prop === "FIGHT_PROP_DEFENSE" || prop === "FIGHT_PROP_ELEMENT_MASTERY") {
    return String(Math.round(num));
  }
  return `${num.toFixed(1)}%`;
}

export function parseEnkaAvatarToBuild(avatar, playerInfo = {}) {
  const avatarId = String(avatar?.avatarId ?? avatar?.avatarID ?? "");
  const matched = findCharacterByNameOrId(avatarId);
  const fp = avatar?.fightPropMap || {};

  const hp = Math.round(Number(fp["2000"] || 0)) || 18000;
  const atk = Math.round(Number(fp["2001"] || 0)) || 1800;
  const def = Math.round(Number(fp["2002"] || 0)) || 750;
  const em = Math.round(Number(fp["28"] || 0));
  const cr = Number((Number(fp["20"] || 0.05) * 100).toFixed(1));
  const cd = Number((Number(fp["22"] || 0.5) * 100).toFixed(1));
  const er = Number((Number(fp["23"] || 1.0) * 100).toFixed(1));

  const dmgKeys = ["30", "40", "41", "42", "43", "44", "45", "46"];
  const maxElem = Math.max(...dmgKeys.map((k) => Number(fp[k] || 0) * 100), 0);
  const elemDmg = Number(maxElem.toFixed(1));

  const level = Number(avatar?.propMap?.["4001"]?.val || avatar?.level || 90);
  const constellation = Array.isArray(avatar?.talentIdList) ? avatar.talentIdList.length : Number(avatar?.constellation || 0);

  const equipList = Array.isArray(avatar?.equipList) ? avatar.equipList : [];
  const weaponEquip = equipList.find((e) => e?.flat?.itemType === "ITEM_WEAPON" || e?.weapon);
  const weaponMeta = weaponEquip?.itemId ? state.weaponById.get(String(weaponEquip.itemId)) : null;
  const weaponName = weaponMeta?.name || (weaponEquip?.itemId ? `무기 #${weaponEquip.itemId}` : "장착 무기");
  const weaponLevel = Number(weaponEquip?.weapon?.level || 90);
  const affixVals = Object.values(weaponEquip?.weapon?.affixMap || {});
  const weaponRefine = Math.min(5, Math.max(1, Number(affixVals[0] ?? 0) + 1));

  const artifacts = equipList
    .filter((e) => e?.flat?.itemType === "ITEM_RELIQUARY" || e?.reliquary)
    .map((e) => {
      const flat = e.flat || {};
      const slot = SLOT_LABELS[flat.equipType] || "성유물";
      const pieceLv = Math.min(20, Math.max(0, Number(e.reliquary?.level || 1) - 1));
      const mainProp = flat.reliquaryMainstat?.mainPropId || "";
      const mainVal = flat.reliquaryMainstat?.statValue ?? 0;
      const subs = Array.isArray(flat.reliquarySubstats) ? flat.reliquarySubstats : [];

      let pieceCv = 0;
      const subItems = subs.map((s) => {
        const pId = s?.appendPropId || "";
        const sVal = Number(s?.statValue || 0);
        if (pId === "FIGHT_PROP_CRITICAL") pieceCv += sVal * 2;
        if (pId === "FIGHT_PROP_CRITICAL_HURT") pieceCv += sVal;
        return {
          label: PROP_SHORT[pId] || pId,
          valueText: formatPropValue(pId, sVal)
        };
      });

      return {
        slot,
        level: pieceLv,
        mainLabel: PROP_SHORT[mainProp] || "주옵",
        mainValue: formatPropValue(mainProp, mainVal),
        subs: subItems,
        cv: Number(pieceCv.toFixed(1))
      };
    });

  return {
    charId: matched ? matched.id : avatarId,
    nickname: playerInfo?.nickname || state.enkaProfile?.uid || "",
    level,
    constellation,
    weaponName,
    weaponLevel,
    weaponRefine,
    hp,
    atk,
    def,
    em,
    cr,
    cd,
    er,
    elemDmg,
    artifactSet: artifacts.length ? `성유물 ${artifacts.length}부위 장착` : "성유물 정보 없음",
    artifacts
  };
}

export function applyBuildToState(parsed) {
  Object.assign(state.buildCardState, parsed);
  syncBuildInputsFromState();
  renderBuildCardCanvas();
}

export function syncBuildInputsFromState() {
  const bs = state.buildCardState;
  if (dom.buildCardCharSelect && bs.charId) dom.buildCardCharSelect.value = bs.charId;
  if (dom.buildCardLevelInput) dom.buildCardLevelInput.value = String(bs.level);
  if (dom.buildCardConstSelect) dom.buildCardConstSelect.value = String(bs.constellation);
  if (dom.buildCardWeaponInput) dom.buildCardWeaponInput.value = bs.weaponName;
  if (dom.buildCardWeaponLvInput) dom.buildCardWeaponLvInput.value = String(bs.weaponLevel);
  if (dom.buildCardWeaponRefSelect) dom.buildCardWeaponRefSelect.value = String(bs.weaponRefine);
  if (dom.buildCardHpInput) dom.buildCardHpInput.value = String(bs.hp);
  if (dom.buildCardAtkInput) dom.buildCardAtkInput.value = String(bs.atk);
  if (dom.buildCardDefInput) dom.buildCardDefInput.value = String(bs.def);
  if (dom.buildCardEmInput) dom.buildCardEmInput.value = String(bs.em);
  if (dom.buildCardCrInput) dom.buildCardCrInput.value = String(bs.cr);
  if (dom.buildCardCdInput) dom.buildCardCdInput.value = String(bs.cd);
  if (dom.buildCardErInput) dom.buildCardErInput.value = String(bs.er);
  if (dom.buildCardElemInput) dom.buildCardElemInput.value = String(bs.elemDmg);
  if (dom.buildCardSetInput) dom.buildCardSetInput.value = bs.artifactSet;
  if (dom.buildCardNicknameInput) dom.buildCardNicknameInput.value = bs.nickname;
}

export function readBuildInputsToState() {
  const bs = state.buildCardState;
  if (dom.buildCardCharSelect?.value) bs.charId = dom.buildCardCharSelect.value;
  bs.level = Math.min(90, Math.max(1, Number(dom.buildCardLevelInput?.value || 90)));
  bs.constellation = Math.min(6, Math.max(0, Number(dom.buildCardConstSelect?.value || 0)));
  bs.weaponName = (dom.buildCardWeaponInput?.value || "").trim();
  bs.weaponLevel = Math.min(90, Math.max(1, Number(dom.buildCardWeaponLvInput?.value || 90)));
  bs.weaponRefine = Math.min(5, Math.max(1, Number(dom.buildCardWeaponRefSelect?.value || 1)));
  bs.hp = Math.max(0, Number(dom.buildCardHpInput?.value || 0));
  bs.atk = Math.max(0, Number(dom.buildCardAtkInput?.value || 0));
  bs.def = Math.max(0, Number(dom.buildCardDefInput?.value || 0));
  bs.em = Math.max(0, Number(dom.buildCardEmInput?.value || 0));
  bs.cr = Math.max(0, Number(dom.buildCardCrInput?.value || 0));
  bs.cd = Math.max(0, Number(dom.buildCardCdInput?.value || 0));
  bs.er = Math.max(0, Number(dom.buildCardErInput?.value || 0));
  bs.elemDmg = Math.max(0, Number(dom.buildCardElemInput?.value || 0));
  bs.artifactSet = (dom.buildCardSetInput?.value || "").trim();
  bs.nickname = (dom.buildCardNicknameInput?.value || "").trim();
}

export function refreshBuildCardCatalog() {
  if (!dom.buildCardCharSelect) return;
  const prev = dom.buildCardCharSelect.value || state.buildCardState.charId;
  dom.buildCardCharSelect.replaceChildren();
  const seen = new Set();
  state.characters.forEach((c) => {
    const key = c.id;
    if (!key || seen.has(key)) return;
    seen.add(key);
    dom.buildCardCharSelect.add(new Option(`${c.name} (${c.vision || "원소"} · ${c.rarity}★)`, key));
  });
  if (prev && seen.has(prev)) {
    dom.buildCardCharSelect.value = prev;
  } else if (state.characters.length > 0) {
    const firstNonTraveler = state.characters.find((c) => c.baseId !== "10000005" && c.baseId !== "10000007") || state.characters[0];
    state.buildCardState.charId = firstNonTraveler.id;
    dom.buildCardCharSelect.value = firstNonTraveler.id;
  }
}

export async function loadEnkaBuildProfile(uidRaw) {
  const uid = String(uidRaw || "").trim();
  if (!/^\d{6,10}$/.test(uid)) {
    setCloudFeedback(dom.buildCardFeedback, "UID는 숫자 6~10자리로 입력해 주세요.", "error");
    return;
  }
  if (dom.buildCardEnkaLoadBtn) dom.buildCardEnkaLoadBtn.disabled = true;
  setCloudFeedback(dom.buildCardFeedback, `UID ${uid} 빌드 정보를 Enka.Network에서 불러오는 중...`, "");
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

    const res = await fetch(targetUrl);
    if (!res.ok) throw new Error(`Enka API 조회 실패 (HTTP ${res.status})`);
    const data = await res.json();
    const avatars = Array.isArray(data?.avatarInfoList) ? data.avatarInfoList : [];
    if (!avatars.length) {
      throw new Error("공개된 상세 쇼케이스 캐릭터가 없습니다. 인게임에서 '캐릭터 상세 정보 공개'를 켜 주세요.");
    }
    state.enkaProfile = { uid, playerInfo: data.playerInfo || {}, avatars };
    populateEnkaAvatarDropdown(0);
    applyBuildToState(parseEnkaAvatarToBuild(avatars[0], data.playerInfo));
    setCloudFeedback(dom.buildCardFeedback, `${avatars.length}명의 쇼케이스 빌드 데이터를 불러왔습니다!`, "success");
  } catch (err) {
    const msg = err instanceof TypeError && isExternalHttpsWeb()
      ? "외부 웹에서는 Enka CORS가 차단됩니다. ⚙ 설정에서 개인 프록시를 등록하거나 직접 입력으로 카드를 제작하세요."
      : (err instanceof Error ? err.message : "Enka 조회 실패");
    setCloudFeedback(dom.buildCardFeedback, msg, "error");
  } finally {
    if (dom.buildCardEnkaLoadBtn) dom.buildCardEnkaLoadBtn.disabled = false;
  }
}

function populateEnkaAvatarDropdown(selectedIndex = 0) {
  const avatars = state.enkaProfile?.avatars || [];
  if (!dom.buildCardEnkaSelectWrap || !dom.buildCardEnkaSelect) return;
  if (!avatars.length) {
    dom.buildCardEnkaSelectWrap.hidden = true;
    return;
  }
  dom.buildCardEnkaSelectWrap.hidden = false;
  dom.buildCardEnkaSelect.replaceChildren();
  avatars.forEach((av, idx) => {
    const matched = findCharacterByNameOrId(String(av.avatarId ?? av.avatarID ?? ""));
    const lv = av?.propMap?.["4001"]?.val || av?.level || "";
    dom.buildCardEnkaSelect.add(new Option(`${matched?.name || `캐릭터 ${idx + 1}`}${lv ? ` (Lv.${lv})` : ""}`, String(idx)));
  });
  const safeIdx = Math.min(Math.max(0, selectedIndex), avatars.length - 1);
  dom.buildCardEnkaSelect.value = String(safeIdx);
}

export async function renderBuildCardCanvas() {
  if (!dom.buildCardCanvas) return;
  const renderToken = ++buildRenderSeq;
  try {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 150))]);
    }
  } catch {
    // Proceed cleanly
  }
  if (renderToken !== buildRenderSeq) return;

  const canvas = dom.buildCardCanvas;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bs = state.buildCardState;
  const char = findCharacterByNameOrId(bs.charId) || state.characters[0] || null;
  const isLight = bs.theme === "parchment";
  const accent = ELEMENT_ACCENTS[char?.vision] || "#e5bf75";

  const drawCard = (splashImg) => {
    if (renderToken !== buildRenderSeq) return;
    const SCALE = 2;
    const W = 1200;
    const H = 630;
    if (canvas.width !== W * SCALE) canvas.width = W * SCALE;
    if (canvas.height !== H * SCALE) canvas.height = H * SCALE;

    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (isLight) {
      bgGrad.addColorStop(0, "#f8f2e3");
      bgGrad.addColorStop(1, "#e7dac0");
    } else {
      bgGrad.addColorStop(0, "#0b1428");
      bgGrad.addColorStop(0.55, "#152544");
      bgGrad.addColorStop(1, "#1e3456");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const aura = ctx.createRadialGradient(210, 290, 20, 210, 290, 320);
    aura.addColorStop(0, isLight ? `${accent}36` : `${accent}44`);
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isLight ? "#7d5938" : "#c69d58";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 16);
    ctx.stroke();

    ctx.strokeStyle = isLight ? "rgba(198,155,75,0.55)" : "rgba(218,189,130,0.32)";
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 12);
    ctx.stroke();

    const cardBg = isLight ? "rgba(252, 248, 238, 0.9)" : "rgba(17, 30, 54, 0.78)";
    const cardBorder = isLight ? "#d3be97" : "rgba(148, 180, 224, 0.32)";
    const inkMain = isLight ? "#3e2f20" : "#f3f6fc";
    const inkSub = isLight ? "#74634e" : "#a8bdd8";

    drawRoundedRect(ctx, 42, 42, 340, 546, 14);
    ctx.fillStyle = isLight ? "rgba(235, 224, 199, 0.55)" : "rgba(9, 17, 36, 0.52)";
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, 42, 42, 340, 546, 14);
    ctx.clip();
    if (splashImg) {
      const scale = Math.max(340 / splashImg.width, 546 / splashImg.height) * 1.12;
      const dw = splashImg.width * scale;
      const dh = splashImg.height * scale;
      ctx.drawImage(splashImg, 42 + (340 - dw) / 2, 42 + (546 - dh) / 2 - 12, dw, dh);
    } else {
      ctx.fillStyle = accent;
      ctx.font = '700 84px "Noto Serif KR", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", 212, 295);
    }
    const bottomScrim = ctx.createLinearGradient(0, 410, 0, 588);
    bottomScrim.addColorStop(0, "rgba(0,0,0,0)");
    bottomScrim.addColorStop(1, isLight ? "rgba(56, 38, 20, 0.86)" : "rgba(6, 12, 28, 0.92)");
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(42, 410, 340, 178);
    ctx.restore();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe5a8";
    ctx.font = '700 13px "Noto Sans KR", sans-serif';
    ctx.fillText(`${char?.vision || "티바트"} · ${char?.weapon || "캐릭터"} · ${bs.constellation}돌파`, 62, 514);

    ctx.fillStyle = "#ffffff";
    ctx.font = '700 32px "Noto Serif KR", "Noto Sans KR", sans-serif';
    ctx.fillText(truncateCanvasText(ctx, char?.rawName || char?.name || "여행자 빌드", 250), 62, 550);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f4d38c";
    ctx.font = '700 18px "Noto Sans KR", sans-serif';
    ctx.fillText(`Lv.${bs.level}`, 362, 550);
    ctx.textAlign = "left";

    drawRoundedRect(ctx, 400, 42, 346, 546, 14);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = isLight ? "#9e742d" : "#ebbf6e";
    ctx.font = '700 12px "Noto Sans KR", sans-serif';
    ctx.fillText("WEAPON & ATTRIBUTES", 422, 68);

    drawRoundedRect(ctx, 420, 86, 306, 66, 10);
    ctx.fillStyle = isLight ? "#f1e7d2" : "rgba(29, 49, 84, 0.85)";
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.stroke();
    ctx.fillStyle = inkMain;
    ctx.font = '700 17px "Noto Sans KR", sans-serif';
    ctx.fillText(truncateCanvasText(ctx, bs.weaponName || "장착 무기 미입력", 220), 436, 110);
    ctx.fillStyle = inkSub;
    ctx.font = '600 13px "Noto Sans KR", sans-serif';
    ctx.fillText(`Lv.${bs.weaponLevel} · ${bs.weaponRefine}재련 · ${bs.artifactSet || "성유물"}`, 436, 134);

    const statRows = [
      ["HP (체력)", formatNumber(bs.hp)],
      ["공격력 (ATK)", formatNumber(bs.atk)],
      ["방어력 (DEF)", formatNumber(bs.def)],
      ["원소 마스터리", formatNumber(bs.em)],
      ["치명타 확률", `${Number(bs.cr).toFixed(1)}%`],
      ["치명타 피해", `${Number(bs.cd).toFixed(1)}%`],
      ["원소 충전 효율", `${Number(bs.er).toFixed(1)}%`],
      ["원소/물리 피해", `${Number(bs.elemDmg).toFixed(1)}%`]
    ];

    statRows.forEach(([label, val], idx) => {
      const sy = 172 + idx * 47;
      drawRoundedRect(ctx, 420, sy, 306, 39, 8);
      ctx.fillStyle = idx % 2 === 0
        ? (isLight ? "#f7f1e2" : "rgba(25, 42, 74, 0.7)")
        : (isLight ? "#efe6d1" : "rgba(20, 35, 62, 0.55)");
      ctx.fill();

      ctx.fillStyle = inkSub;
      ctx.font = '600 14px "Noto Sans KR", sans-serif';
      ctx.fillText(label, 436, sy + 20);

      ctx.textAlign = "right";
      ctx.fillStyle = idx === 4 || idx === 5 ? (isLight ? "#b57913" : "#f5c86b") : inkMain;
      ctx.font = '700 16px "Noto Sans KR", sans-serif';
      ctx.fillText(val, 710, sy + 20);
      ctx.textAlign = "left";
    });

    drawRoundedRect(ctx, 764, 42, 394, 546, 14);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const artifacts = Array.isArray(bs.artifacts) ? bs.artifacts.slice(0, 5) : [];
    const totalCv = artifacts.reduce((sum, a) => sum + Number(a.cv || 0), 0);
    const estStatCv = Number((bs.cr * 2 + bs.cd - 60).toFixed(1));
    const shownCv = artifacts.length ? totalCv.toFixed(1) : Math.max(0, estStatCv).toFixed(1);

    ctx.fillStyle = inkMain;
    ctx.font = '700 18px "Noto Sans KR", sans-serif';
    ctx.fillText("✦ 장착 성유물 요약", 784, 72);

    drawRoundedRect(ctx, 998, 55, 142, 32, 999);
    ctx.fillStyle = isLight ? "#534538" : "#ebbf6e";
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = isLight ? "#faf0d7" : "#15233d";
    ctx.font = '700 13px "Noto Sans KR", sans-serif';
    ctx.fillText(`총 치명가치 ${shownCv}`, 1069, 71);
    ctx.textAlign = "left";

    if (artifacts.length > 0) {
      artifacts.forEach((art, idx) => {
        const ay = 100 + idx * 90;
        drawRoundedRect(ctx, 784, ay, 354, 80, 10);
        ctx.fillStyle = isLight ? "#f4ecda" : "rgba(26, 44, 77, 0.8)";
        ctx.fill();
        ctx.strokeStyle = cardBorder;
        ctx.stroke();

        ctx.fillStyle = isLight ? "#9e742d" : "#ebbf6e";
        ctx.font = '700 12.5px "Noto Sans KR", sans-serif';
        ctx.fillText(`${art.slot} (+${art.level})`, 798, ay + 20);

        ctx.fillStyle = inkMain;
        ctx.font = '700 16px "Noto Sans KR", sans-serif';
        ctx.fillText(`${art.mainLabel} ${art.mainValue}`, 798, ay + 46);

        ctx.textAlign = "right";
        ctx.fillStyle = art.cv >= 35 ? "#52c7a4" : inkSub;
        ctx.font = '700 12px "Noto Sans KR", sans-serif';
        ctx.fillText(`CV ${art.cv.toFixed(1)}`, 1124, ay + 20);

        const subLine = art.subs.slice(0, 4).map((s) => `${s.label} ${s.valueText}`).join(" · ");
        ctx.fillStyle = inkSub;
        ctx.font = '500 11.5px "Noto Sans KR", sans-serif';
        ctx.fillText(truncateCanvasText(ctx, subLine, 210), 1124, ay + 52);
        ctx.textAlign = "left";
      });
    } else {
      drawRoundedRect(ctx, 784, 108, 354, 210, 12);
      ctx.fillStyle = isLight ? "#f4ecda" : "rgba(26, 44, 77, 0.72)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = inkMain;
      ctx.font = '700 16px "Noto Sans KR", sans-serif';
      ctx.fillText("직접 입력 모드 / Enka 미연동", 961, 186);
      ctx.fillStyle = inkSub;
      ctx.font = '500 13px "Noto Sans KR", sans-serif';
      ctx.fillText("상단에서 원신 UID를 불러오면 5부위 성유물과", 961, 218);
      ctx.fillText("부옵션 점수(CV)가 자동으로 채워집니다.", 961, 240);
      ctx.textAlign = "left";
    }

    ctx.fillStyle = inkSub;
    ctx.font = '600 12px "Noto Sans KR", sans-serif';
    const nick = bs.nickname ? `${bs.nickname} · ` : "";
    ctx.fillText(`${nick}TEYVAT STATION BUILD CARD`, 784, 566);
  };

  drawCard(null);

  if (char) {
    const iconName = char.icon || "";
    const slug = iconName.startsWith("UI_AvatarIcon_") ? iconName.slice("UI_AvatarIcon_".length) : "";
    const candidates = [
      slug ? `${YATTA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
      slug ? `${ENKA_ASSET_BASE}/UI_Gacha_AvatarImg_${encodeURIComponent(slug)}.png` : "",
      char.smallIcon || char.image || ""
    ].filter(Boolean);
    for (const url of candidates) {
      const splashImg = await loadCorsImage(url);
      if (renderToken !== buildRenderSeq) return;
      if (splashImg) {
        drawCard(splashImg);
        break;
      }
    }
  }
}

function getBuildCardPngBlob() {
  return new Promise((resolve, reject) => {
    if (!dom.buildCardCanvas) {
      reject(new Error("빌드 캔버스를 찾지 못했습니다."));
      return;
    }
    dom.buildCardCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG 이미지를 생성하지 못했습니다."));
    }, "image/png");
  });
}

export async function downloadBuildCardPng() {
  try {
    await renderBuildCardCanvas();
    const blob = await getBuildCardPngBlob();
    const char = findCharacterByNameOrId(state.buildCardState.charId);
    const fileName = `teyvat-build-${char?.rawName || char?.name || "character"}.png`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    setCloudFeedback(dom.buildCardFeedback, `${fileName} 이미지를 저장했습니다!`, "success");
  } catch (err) {
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "이미지 저장 실패", "error");
  }
}

export async function copyBuildCardPng() {
  try {
    await renderBuildCardCanvas();
    const blob = await getBuildCardPngBlob();
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      throw new Error("클립보드 이미지 복사를 지원하지 않는 환경입니다.");
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setCloudFeedback(dom.buildCardFeedback, "빌드 카드를 클립보드에 복사했습니다!", "success");
  } catch (err) {
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "이미지 복사 실패", "error");
  }
}

export async function nativeShareBuildCardPng() {
  try {
    await renderBuildCardCanvas();
    const blob = await getBuildCardPngBlob();
    const file = new File([blob], "teyvat-build-card.png", { type: "image/png" });
    if (typeof navigator.share !== "function" || !navigator.canShare?.({ files: [file] })) {
      throw new Error("파일 공유가 지원되지 않는 브라우저입니다.");
    }
    await navigator.share({ title: "티바트 스테이션 캐릭터 빌드 카드", files: [file] });
    setCloudFeedback(dom.buildCardFeedback, "빌드 카드를 공유했습니다!", "success");
  } catch (err) {
    if (err?.name === "AbortError") return;
    setCloudFeedback(dom.buildCardFeedback, err instanceof Error ? err.message : "공유 실패", "error");
  }
}

export function openBuildCardDialog({ enkaIndex = null, uid = "", updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.buildCardDialog);
  refreshBuildCardCatalog();
  if (uid && dom.buildCardUidInput) dom.buildCardUidInput.value = uid;
  else if (state.enkaProfile?.uid && dom.buildCardUidInput && !dom.buildCardUidInput.value) {
    dom.buildCardUidInput.value = state.enkaProfile.uid;
  }

  if (state.enkaProfile?.avatars?.length) {
    const idx = Number.isInteger(enkaIndex) ? enkaIndex : 0;
    populateEnkaAvatarDropdown(idx);
    if (Number.isInteger(enkaIndex)) {
      applyBuildToState(parseEnkaAvatarToBuild(state.enkaProfile.avatars[idx], state.enkaProfile.playerInfo));
    }
  } else {
    populateEnkaAvatarDropdown(0);
    syncBuildInputsFromState();
  }

  if (dom.buildCardShareBtn) {
    dom.buildCardShareBtn.hidden = !(typeof navigator.share === "function" && typeof navigator.canShare === "function" && typeof File !== "undefined");
  }
  setCloudFeedback(dom.buildCardFeedback, "", "");
  renderBuildCardCanvas();
  if (dom.buildCardDialog && !dom.buildCardDialog.open) {
    dom.buildCardDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#build-card") {
    history.replaceState(null, "", "#build-card");
  }
}

export function closeBuildCardDialog() {
  if (dom.buildCardDialog && dom.buildCardDialog.open) {
    dom.buildCardDialog.close();
  }
  if (window.location.hash === "#build-card") {
    history.replaceState(null, "", "#wishes");
  }
}

export function bindBuildCardEvents() {
  [dom.openBuildCardBtn, dom.accountBuildCardBtn].forEach((btn) => {
    btn?.addEventListener("click", () => openBuildCardDialog());
  });
  dom.buildCardDialogClose?.addEventListener("click", closeBuildCardDialog);
  dom.buildCardDialog?.addEventListener("click", (event) => {
    if (event.target === dom.buildCardDialog) closeBuildCardDialog();
  });
  dom.buildCardDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeBuildCardDialog();
  });

  document.querySelectorAll(".build-theme-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.buildCardState.theme = pill.dataset.buildTheme === "parchment" ? "parchment" : "starlight";
      document.querySelectorAll(".build-theme-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      renderBuildCardCanvas();
    });
  });

  dom.buildCardEnkaLoadBtn?.addEventListener("click", () => loadEnkaBuildProfile(dom.buildCardUidInput?.value));
  dom.buildCardEnkaSelect?.addEventListener("change", () => {
    const idx = Number(dom.buildCardEnkaSelect.value || 0);
    const av = state.enkaProfile?.avatars?.[idx];
    if (av) applyBuildToState(parseEnkaAvatarToBuild(av, state.enkaProfile.playerInfo));
  });

  [
    dom.buildCardCharSelect,
    dom.buildCardLevelInput,
    dom.buildCardConstSelect,
    dom.buildCardWeaponInput,
    dom.buildCardWeaponLvInput,
    dom.buildCardWeaponRefSelect,
    dom.buildCardHpInput,
    dom.buildCardAtkInput,
    dom.buildCardDefInput,
    dom.buildCardEmInput,
    dom.buildCardCrInput,
    dom.buildCardCdInput,
    dom.buildCardErInput,
    dom.buildCardElemInput,
    dom.buildCardSetInput,
    dom.buildCardNicknameInput
  ].forEach((el) => {
    if (!el) return;
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      if (el === dom.buildCardCharSelect) state.buildCardState.artifacts = [];
      readBuildInputsToState();
      renderBuildCardCanvas();
    });
  });

  dom.buildCardDownloadBtn?.addEventListener("click", downloadBuildCardPng);
  dom.buildCardCopyBtn?.addEventListener("click", copyBuildCardPng);
  dom.buildCardShareBtn?.addEventListener("click", nativeShareBuildCardPng);
}
