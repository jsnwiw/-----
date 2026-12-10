/**
 * @fileoverview Enka.Network 성유물 부위별 정밀 진단(RV% · 유효 옵션 강화 횟수 · 등급 · 교체 추천) 모듈.
 * - 5성 성유물 최대/평균 강화 수치를 기준으로 각 부옵션의 Roll Value(RV%)와 추정 강화 횟수를 산출합니다.
 * - 캐릭터별 추천 유효 옵션 프리셋(HP/DEF/원마/원충/치명타/공격력) 및 사용자 커스텀 토글을 지원합니다.
 */

import { findCharacterByNameOrId } from "./characters.js";
import { detailElement, elementSlugFromVision } from "./utils.js";

/** 성유물 5부위 슬롯 키 순서 */
export const ARTIFACT_SLOT_ORDER = [
  "EQUIP_BRACER",
  "EQUIP_NECKLACE",
  "EQUIP_SHOES",
  "EQUIP_RING",
  "EQUIP_DRESS"
];

/** 슬롯 키 → 한국어 부위명 */
export const ARTIFACT_SLOT_LABELS = {
  EQUIP_BRACER: "생명의 꽃",
  EQUIP_NECKLACE: "죽음의 깃털",
  EQUIP_SHOES: "시간의 모래",
  EQUIP_RING: "공간의 성배",
  EQUIP_DRESS: "이성의 왕관"
};

/** 5성 성유물 부옵션별 1회 최대 강화치(100% RV 기준) 및 평균 강화치 */
export const SUBSTAT_ROLL_TABLE = {
  FIGHT_PROP_CRITICAL: { short: "치확%", maxRoll: 3.89, avgRoll: 3.305, isPct: true },
  FIGHT_PROP_CRITICAL_HURT: { short: "치피%", maxRoll: 7.77, avgRoll: 6.605, isPct: true },
  FIGHT_PROP_ATTACK_PERCENT: { short: "공%", maxRoll: 5.83, avgRoll: 4.955, isPct: true },
  FIGHT_PROP_HP_PERCENT: { short: "HP%", maxRoll: 5.83, avgRoll: 4.955, isPct: true },
  FIGHT_PROP_DEFENSE_PERCENT: { short: "방%", maxRoll: 7.29, avgRoll: 6.195, isPct: true },
  FIGHT_PROP_CHARGE_EFFICIENCY: { short: "원충%", maxRoll: 6.48, avgRoll: 5.505, isPct: true },
  FIGHT_PROP_ELEMENT_MASTERY: { short: "원마", maxRoll: 23.31, avgRoll: 19.815, isPct: false },
  FIGHT_PROP_ATTACK: { short: "공격력", maxRoll: 19.45, avgRoll: 16.535, isPct: false, flatOf: "FIGHT_PROP_ATTACK_PERCENT" },
  FIGHT_PROP_HP: { short: "HP", maxRoll: 298.75, avgRoll: 253.94, isPct: false, flatOf: "FIGHT_PROP_HP_PERCENT" },
  FIGHT_PROP_DEFENSE: { short: "방어력", maxRoll: 23.15, avgRoll: 19.675, isPct: false, flatOf: "FIGHT_PROP_DEFENSE_PERCENT" }
};

/** 사용자가 토글할 수 있는 주요 유효 부옵션 선택지 */
export const EFFECTIVE_STAT_OPTIONS = [
  { key: "FIGHT_PROP_CRITICAL", label: "치확%" },
  { key: "FIGHT_PROP_CRITICAL_HURT", label: "치피%" },
  { key: "FIGHT_PROP_ATTACK_PERCENT", label: "공%" },
  { key: "FIGHT_PROP_HP_PERCENT", label: "HP%" },
  { key: "FIGHT_PROP_DEFENSE_PERCENT", label: "방%" },
  { key: "FIGHT_PROP_ELEMENT_MASTERY", label: "원마" },
  { key: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "원충%" }
];

// 캐릭터 이름/스탯 기반 추천 유효 옵션 분류 테이블
const HP_SCALER_KEYWORDS = ["느비예트", "푸리나", "호두", "야란", "닐루", "종려", "산고노미야 코코미", "코코미", "백출", "시그윈", "말라니", "레일라", "디오나", "토마", "슈브르즈", "캔디스", "키라라"];
const DEF_SCALER_KEYWORDS = ["아라타키 이토", "이토", "알베도", "치오리", "노엘", "고로", "운근", "실로닌", "카치나"];
const EM_CORE_KEYWORDS = ["나히다", "카에데하라 카즈하", "카즈하", "알하이탐", "사이노", "쿠키 시노부", "시노부", "설탕", "타이나리", "세토스"];
const ER_HEAVY_KEYWORDS = ["라이덴 쇼군", "라이덴", "베넷", "향릉", "행추", "파루잔", "모나", "신학", "벤티", "야에 미코"];

/**
 * 캐릭터 특성과 Enka 스탯(`fightPropMap`)을 분석해 기본 추천 유효 부옵션 키 배열을 반환합니다.
 * @param {string} charName
 * @param {Record<string, number>} [fightPropMap]
 * @returns {string[]}
 */
export function resolveCharacterEffectiveProps(charName, fightPropMap = {}) {
  const name = String(charName || "").trim();
  const base = ["FIGHT_PROP_CRITICAL", "FIGHT_PROP_CRITICAL_HURT"];

  if (HP_SCALER_KEYWORDS.some((kw) => name.includes(kw))) {
    return [...base, "FIGHT_PROP_HP_PERCENT", "FIGHT_PROP_CHARGE_EFFICIENCY", "FIGHT_PROP_ELEMENT_MASTERY"];
  }
  if (DEF_SCALER_KEYWORDS.some((kw) => name.includes(kw))) {
    return [...base, "FIGHT_PROP_DEFENSE_PERCENT", "FIGHT_PROP_CHARGE_EFFICIENCY"];
  }
  if (EM_CORE_KEYWORDS.some((kw) => name.includes(kw))) {
    return [...base, "FIGHT_PROP_ELEMENT_MASTERY", "FIGHT_PROP_ATTACK_PERCENT", "FIGHT_PROP_CHARGE_EFFICIENCY"];
  }
  if (ER_HEAVY_KEYWORDS.some((kw) => name.includes(kw))) {
    return [...base, "FIGHT_PROP_CHARGE_EFFICIENCY", "FIGHT_PROP_ATTACK_PERCENT", "FIGHT_PROP_ELEMENT_MASTERY"];
  }

  // 알 수 없는 신규 캐릭터는 Enka 실전 스탯 비율로 자동 추론 (HP>30k면 HP%, DEF>1500이면 DEF%, EM>260이면 원마 포함)
  const hp = Number(fightPropMap?.["2000"] || 0);
  const def = Number(fightPropMap?.["2002"] || 0);
  const em = Number(fightPropMap?.["28"] || 0);
  if (hp >= 30000) return [...base, "FIGHT_PROP_HP_PERCENT", "FIGHT_PROP_CHARGE_EFFICIENCY"];
  if (def >= 1500) return [...base, "FIGHT_PROP_DEFENSE_PERCENT", "FIGHT_PROP_CHARGE_EFFICIENCY"];
  if (em >= 260) return [...base, "FIGHT_PROP_ELEMENT_MASTERY", "FIGHT_PROP_ATTACK_PERCENT", "FIGHT_PROP_CHARGE_EFFICIENCY"];

  return [...base, "FIGHT_PROP_ATTACK_PERCENT", "FIGHT_PROP_ELEMENT_MASTERY", "FIGHT_PROP_CHARGE_EFFICIENCY"];
}

function gradeFromScore(rvPct, isFixedMainSlot) {
  const sss = isFixedMainSlot ? 640 : 540;
  const ss = isFixedMainSlot ? 520 : 440;
  const s = isFixedMainSlot ? 400 : 340;
  const a = isFixedMainSlot ? 280 : 230;
  if (rvPct >= sss) return "SSS";
  if (rvPct >= ss) return "SS";
  if (rvPct >= s) return "S";
  if (rvPct >= a) return "A";
  return "B";
}

function overallGradeFromTotalRv(avgPieceRatio) {
  if (avgPieceRatio >= 1.15) return "SSS";
  if (avgPieceRatio >= 0.96) return "SS";
  if (avgPieceRatio >= 0.78) return "S";
  if (avgPieceRatio >= 0.56) return "A";
  return "B";
}

function formatSubVal(propId, val) {
  const meta = SUBSTAT_ROLL_TABLE[propId];
  if (!meta) return String(Math.round(val));
  return meta.isPct ? `${Number(val).toFixed(1)}%` : String(Math.round(val));
}

/**
 * 단일 Enka 성유물(`ITEM_RELIQUARY`) 항목의 CV, RV%, 추정 강화 횟수, 등급을 계산합니다.
 * @param {object} equip
 * @param {string[]} effectiveProps
 */
export function analyzeArtifactPiece(equip, effectiveProps = []) {
  const flat = equip?.flat || {};
  const equipType = flat.equipType || "EQUIP_BRACER";
  const slotLabel = ARTIFACT_SLOT_LABELS[equipType] || "성유물";
  const isFixedMainSlot = equipType === "EQUIP_BRACER" || equipType === "EQUIP_NECKLACE";
  const level = Math.min(20, Math.max(0, Number(equip?.reliquary?.level || 1) - 1));
  const mainProp = flat.reliquaryMainstat?.mainPropId || "";
  const mainVal = Number(flat.reliquaryMainstat?.statValue || 0);
  const effectiveSet = new Set(effectiveProps);
  const subsRaw = Array.isArray(flat.reliquarySubstats) ? flat.reliquarySubstats : [];

  let pieceCv = 0;
  let totalRv = 0;
  let effectiveRv = 0;
  let effectiveRolls = 0;

  const substats = subsRaw.map((sub) => {
    const propId = String(sub?.appendPropId || "");
    const value = Number(sub?.statValue || 0);
    const meta = SUBSTAT_ROLL_TABLE[propId];
    const rv = meta ? (value / meta.maxRoll) * 100 : 0;
    const estRolls = meta ? Math.max(1, Math.round(value / meta.avgRoll)) : 1;

    if (propId === "FIGHT_PROP_CRITICAL") pieceCv += value * 2;
    else if (propId === "FIGHT_PROP_CRITICAL_HURT") pieceCv += value;

    const isDirectEffective = effectiveSet.has(propId);
    const isMinorFlatEffective = Boolean(meta?.flatOf && effectiveSet.has(meta.flatOf));
    const weight = isDirectEffective ? 1 : isMinorFlatEffective ? 0.35 : 0;

    totalRv += rv;
    effectiveRv += rv * weight;
    effectiveRolls += estRolls * weight;

    return {
      propId,
      label: meta?.short || propId,
      value,
      valueText: formatSubVal(propId, value),
      rvPct: Math.round(rv),
      rolls: estRolls,
      isEffective: isDirectEffective,
      isMinorEffective: isMinorFlatEffective
    };
  });

  const roundedEffectiveRv = Math.round(effectiveRv);
  const grade = gradeFromScore(roundedEffectiveRv, isFixedMainSlot);
  const targetBenchmark = isFixedMainSlot ? 540 : 450;

  return {
    equipType,
    slotLabel,
    setName: flat.setNameText || "",
    level,
    mainProp,
    mainValueText: formatSubVal(mainProp, mainVal),
    cv: Number(pieceCv.toFixed(1)),
    totalRv: Math.round(totalRv),
    effectiveRv: roundedEffectiveRv,
    effectiveRolls: Number(effectiveRolls.toFixed(1)),
    grade,
    scoreRatio: roundedEffectiveRv / targetBenchmark,
    isFixedMainSlot,
    substats
  };
}

/**
 * Enka 아바타의 전체 성유물(최대 5부위)을 종합 정밀 진단하고 가장 교체가 시급한 부위를 추천합니다.
 * @param {object} avatar
 * @param {string[]|null} [customEffectiveProps]
 */
export function analyzeCharacterArtifacts(avatar, customEffectiveProps = null) {
  const avatarId = String(avatar?.avatarId ?? avatar?.avatarID ?? "");
  const char = findCharacterByNameOrId(avatarId);
  const charName = char?.rawName || char?.name || `캐릭터 ${avatarId}`;
  const effectiveProps = Array.isArray(customEffectiveProps) && customEffectiveProps.length > 0
    ? customEffectiveProps
    : resolveCharacterEffectiveProps(charName, avatar?.fightPropMap);

  const equipList = Array.isArray(avatar?.equipList) ? avatar.equipList : [];
  const rawRelics = equipList.filter((e) => e?.flat?.itemType === "ITEM_RELIQUARY" || e?.reliquary);

  const bySlot = new Map();
  rawRelics.forEach((rel) => {
    const analyzed = analyzeArtifactPiece(rel, effectiveProps);
    bySlot.set(analyzed.equipType, analyzed);
  });

  const pieces = ARTIFACT_SLOT_ORDER
    .map((slot) => bySlot.get(slot))
    .filter(Boolean);

  const missingSlots = ARTIFACT_SLOT_ORDER
    .filter((slot) => !bySlot.has(slot))
    .map((slot) => ARTIFACT_SLOT_LABELS[slot]);

  const totalCv = Number(pieces.reduce((s, p) => s + p.cv, 0).toFixed(1));
  const totalEffectiveRv = pieces.reduce((s, p) => s + p.effectiveRv, 0);
  const totalEffectiveRolls = Number(pieces.reduce((s, p) => s + p.effectiveRolls, 0).toFixed(1));
  const avgRatio = pieces.length > 0
    ? pieces.reduce((s, p) => s + p.scoreRatio, 0) / 5
    : 0;
  const overallGrade = pieces.length > 0 ? overallGradeFromTotalRv(avgRatio) : "—";

  let weakestPiece = null;
  if (pieces.length > 0) {
    weakestPiece = pieces.slice().sort((a, b) => a.scoreRatio - b.scoreRatio)[0];
  }

  let adviceText = "";
  if (missingSlots.length > 0) {
    adviceText = `미장착 부위(${missingSlots.join(", ")})를 먼저 채우면 세팅 점수가 크게 오릅니다.`;
  } else if (weakestPiece) {
    adviceText = `${weakestPiece.slotLabel} (RV ${weakestPiece.effectiveRv}% · 유효 ${weakestPiece.effectiveRolls}회 · ${weakestPiece.grade}) 부위가 5부위 중 효율이 가장 낮아 우선 교체 파밍을 추천합니다.`;
  } else {
    adviceText = "장착된 성유물 상세 정보가 없습니다. 게임 내 캐릭터 상세 정보 공개를 켜 주세요.";
  }

  return {
    avatarId,
    charName,
    effectiveProps,
    pieces,
    missingSlots,
    totalCv,
    totalEffectiveRv,
    totalEffectiveRolls,
    overallGrade,
    weakestPiece,
    adviceText
  };
}

const analyzerUiState = {
  selectedAvatarIndex: 0,
  customPropsByAvatar: new Map(),
};

/**
 * 계정 캐릭터 뷰(`#account-artifact-analyzer`)에 선택된 Enka 쇼케이스 캐릭터의 성유물 정밀 진단 UI를 렌더링합니다.
 * @param {Array<object>} avatars
 * @param {number} [selectedIndex]
 */
export function renderArtifactAnalyzerSection(avatars = [], selectedIndex = analyzerUiState.selectedAvatarIndex) {
  const section = document.getElementById("account-artifact-analyzer");
  if (!section) return;

  const detailedAvatars = Array.isArray(avatars)
    ? avatars.filter((a) => Array.isArray(a?.equipList) && a.equipList.some((e) => e?.flat?.itemType === "ITEM_RELIQUARY" || e?.reliquary))
    : [];

  if (detailedAvatars.length === 0) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  const safeIndex = Math.min(Math.max(0, Number(selectedIndex || 0)), avatars.length - 1);
  analyzerUiState.selectedAvatarIndex = safeIndex;
  const targetAvatar = avatars[safeIndex] || detailedAvatars[0];
  const targetId = String(targetAvatar?.avatarId ?? targetAvatar?.avatarID ?? "");
  const customProps = analyzerUiState.customPropsByAvatar.get(targetId) || null;
  const diag = analyzeCharacterArtifacts(targetAvatar, customProps);

  const charTabsEl = document.getElementById("artifact-char-tabs");
  const statChipsEl = document.getElementById("artifact-stat-chips");
  const summaryEl = document.getElementById("artifact-diag-summary");
  const adviceEl = document.getElementById("artifact-diag-advice");
  const gridEl = document.getElementById("artifact-diag-grid");
  if (!charTabsEl || !statChipsEl || !summaryEl || !adviceEl || !gridEl) return;

  // 1. 쇼케이스 캐릭터 선택 필
  charTabsEl.replaceChildren(
    ...avatars.map((av, idx) => {
      const avId = String(av?.avatarId ?? av?.avatarID ?? "");
      const ch = findCharacterByNameOrId(avId);
      const label = ch?.rawName || ch?.name || `캐릭터 ${avId}`;
      const btn = detailElement("button", "pulled-mode-pill", label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(idx === safeIndex));
      btn.addEventListener("click", () => renderArtifactAnalyzerSection(avatars, idx));
      return btn;
    })
  );

  // 2. 유효 옵션 선택 칩 (클릭 시 캐릭터별 맞춤 유효 옵션 즉시 재계산)
  const activePropSet = new Set(diag.effectiveProps);
  statChipsEl.replaceChildren(
    ...EFFECTIVE_STAT_OPTIONS.map((opt) => {
      const btn = detailElement("button", "owned-rank-pill artifact-prop-chip", opt.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(activePropSet.has(opt.key)));
      btn.addEventListener("click", () => {
        const nextSet = new Set(activePropSet);
        if (nextSet.has(opt.key)) {
          if (nextSet.size > 1) nextSet.delete(opt.key);
        } else {
          nextSet.add(opt.key);
        }
        analyzerUiState.customPropsByAvatar.set(targetId, [...nextSet]);
        renderArtifactAnalyzerSection(avatars, safeIndex);
      });
      return btn;
    })
  );

  // 3. 종합 요약 바
  const gradeBadge = detailElement("span", `artifact-grade-pill grade-${diag.overallGrade.toLowerCase()}`, `${diag.overallGrade} 등급`);
  const chMeta = findCharacterByNameOrId(targetId);
  const elSlug = elementSlugFromVision(chMeta?.vision);
  const nameBadge = detailElement("strong", "artifact-target-name", diag.charName);
  if (elSlug) {
    nameBadge.classList.add("element-name");
    nameBadge.dataset.element = elSlug;
  }

  summaryEl.replaceChildren(
    nameBadge,
    gradeBadge,
    detailElement("span", "artifact-metric-pill", `총 치명가치 ${diag.totalCv} CV`),
    detailElement("span", "artifact-metric-pill", `유효 RV ${diag.totalEffectiveRv}%`),
    detailElement("span", "artifact-metric-pill", `유효 강화 약 ${diag.totalEffectiveRolls}회`)
  );

  adviceEl.textContent = `💡 ${diag.adviceText}`;

  // 4. 5부위 성유물 진단 카드 그리드
  gridEl.replaceChildren(
    ...diag.pieces.map((piece) => {
      const isWeakest = diag.weakestPiece && diag.weakestPiece.equipType === piece.equipType && diag.pieces.length >= 4;
      const card = detailElement("article", `artifact-piece-card${isWeakest ? " is-weakest" : ""}`);

      const head = detailElement("div", "artifact-piece-head");
      head.append(
        detailElement("span", "artifact-slot-name", `${piece.slotLabel} +${piece.level}`),
        detailElement("span", `artifact-grade-pill grade-${piece.grade.toLowerCase()}`, piece.grade)
      );

      const mainRow = detailElement("div", "artifact-main-row");
      const mainLabelMap = {
        FIGHT_PROP_HP: "HP", FIGHT_PROP_HP_PERCENT: "HP%", FIGHT_PROP_ATTACK: "공격력",
        FIGHT_PROP_ATTACK_PERCENT: "공격력%", FIGHT_PROP_DEFENSE_PERCENT: "방어력%",
        FIGHT_PROP_CHARGE_EFFICIENCY: "원소 충전 효율%", FIGHT_PROP_ELEMENT_MASTERY: "원소 마스터리",
        FIGHT_PROP_CRITICAL: "치명타 확률%", FIGHT_PROP_CRITICAL_HURT: "치명타 피해%",
        FIGHT_PROP_HEAL_ADD: "치유 보너스%", FIGHT_PROP_PHYSICAL_ADD_HURT: "물리 피해%",
        FIGHT_PROP_FIRE_ADD_HURT: "불 원소 피해%", FIGHT_PROP_ELEC_ADD_HURT: "번개 원소 피해%",
        FIGHT_PROP_WATER_ADD_HURT: "물 원소 피해%", FIGHT_PROP_GRASS_ADD_HURT: "풀 원소 피해%",
        FIGHT_PROP_WIND_ADD_HURT: "바람 원소 피해%", FIGHT_PROP_ROCK_ADD_HURT: "바위 원소 피해%",
        FIGHT_PROP_ICE_ADD_HURT: "얼음 원소 피해%"
      };
      mainRow.append(
        detailElement("strong", "", mainLabelMap[piece.mainProp] || "주옵션"),
        detailElement("span", "", piece.mainValueText)
      );

      const meterMeta = detailElement("div", "artifact-meter-meta");
      meterMeta.append(
        detailElement("span", "", `RV ${piece.effectiveRv}% · 유효 ${piece.effectiveRolls}회`),
        detailElement("span", "", `CV ${piece.cv}`)
      );

      const meterTrack = detailElement("div", "banner-gauge-track artifact-rv-track");
      const meterFill = detailElement("div", `artifact-rv-fill grade-${piece.grade.toLowerCase()}`);
      meterFill.style.width = `${Math.min(100, Math.round(piece.scoreRatio * 78))}%`;
      meterTrack.append(meterFill);

      const subsList = detailElement("ul", "artifact-substat-list");
      piece.substats.forEach((s) => {
        const li = detailElement(
          "li",
          `artifact-sub-row${s.isEffective ? " is-effective" : s.isMinorEffective ? " is-minor" : ""}`
        );
        const rollBadge = detailElement("span", "artifact-roll-tag", `${s.rolls}줄 · ${s.rvPct}%`);
        li.append(
          detailElement("span", "artifact-sub-name", s.label),
          detailElement("strong", "artifact-sub-val", s.valueText),
          rollBadge
        );
        subsList.append(li);
      });

      card.append(head, mainRow, meterMeta, meterTrack, subsList);
      if (isWeakest) {
        card.append(detailElement("span", "artifact-replace-badge", "↻ 우선 교체 추천"));
      }
      return card;
    })
  );
}

export function selectArtifactAnalyzerAvatar(index) {
  const section = document.getElementById("account-artifact-analyzer");
  if (!section) return;
  // Trigger via DOM click on the corresponding char tab if rendered
  const tabs = document.querySelectorAll("#artifact-char-tabs .pulled-mode-pill");
  if (tabs[index]) {
    tabs[index].click();
    section.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}
