/**
 * @fileoverview 기원 기록 파싱·정규화·중복 제거·통계 분석 및 DP 기반 확률 분포 계산 순수 로직 모듈.
 * UIGF, Paimon.moe, CSV/TSV 등 다양한 포맷을 통합하고, 천장(Pity)·50/50 반천장·별빛 포착(Capturing Radiance)을 계산합니다.
 */

import { CAPTURING_RADIANCE_START } from "./constants.js";
import { clampInt, getPoolMeta, isStandard5Star, repairMojibakeText } from "./utils.js";

/* ---------------- 기원 데이터 정규화 및 분석 (순수 로직) ---------------- */
/* ---------------- Wish Normalization & Analysis (Pure Logic) ---------------- */

/**
 * 다양한 형태의 기원 배너 이름/코드를 표준 풀 키(`301`, `302`, `200`, `500`, `100`)로 정규화합니다.
 * 캐릭터 이벤트 제2 배너(`400`)는 천장 공유 규칙에 따라 `301`로 통합합니다.
 * @param {string} raw
 * @returns {string}
 */
export function normalizePoolKey(raw) {
  const cleaned = repairMojibakeText(raw || "").trim();
  if (!cleaned) return "";
  if (cleaned === "400" || cleaned === "301") return "301";
  if (cleaned === "302" || cleaned === "200" || cleaned === "500" || cleaned === "100") return cleaned;

  const lower = cleaned.toLowerCase();
  if (/(500|chronicled|묶음|집록|集录)/.test(lower)) return "500";
  if (/(100|beginner|novice|초보|초행|新手)/.test(lower)) return "100";
  if (/(302|weapon|epitome|무기|주조|武器)/.test(lower)) return "302";
  if (/(200|standard|wanderlust|permanent|상시|세상|常驻)/.test(lower)) return "200";
  if (/(301|400|character|char-event|character-event|event-wish|캐릭터|이벤트|角色)/.test(lower)) return "301";
  return "";
}

/**
 * 기원 획득 시각 문자열을 `YYYY-MM-DD HH:MM:SS` 표준 포맷으로 정규화합니다.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeWishTime(raw) {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "";
  const match = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (match) {
    const [, y, m, d, hh = "00", mm = "00", ss = "00"] = match;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")} ${hh.padStart(2, "0")}:${mm.padStart(2, "0")}:${ss.padStart(2, "0")}`;
  }
  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    const pad = (n) => String(n).padStart(2, "0");
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
  }
  return "";
}

/**
 * 등급(3/4/5성) 표기를 숫자 `3`, `4`, `5`로 정규화합니다. 유효하지 않으면 `NaN`을 반환합니다.
 * @param {number|string} raw
 * @returns {number}
 */
export function normalizeWishRank(raw) {
  if (typeof raw === "number") {
    return Number.isInteger(raw) && raw >= 3 && raw <= 5 ? raw : NaN;
  }
  const str = String(raw ?? "").trim();
  if (!str) return NaN;
  const digitMatch = str.match(/^([3-5])(?:\s*(?:성|★|\*|star))?$/i);
  if (digitMatch) return Number(digitMatch[1]);
  const starCount = (str.match(/[★*]/g) || []).length;
  if (starCount >= 3 && starCount <= 5) return starCount;
  const num = Number(str);
  return Number.isInteger(num) && num >= 3 && num <= 5 ? num : NaN;
}

// Paimon.moe 로컬 스토리지 카운터 키 -> 표준 기원 풀 코드 매핑
const PAIMON_COUNTER_POOL_MAP = {
  "character-event": "301",
  "weapon-event": "302",
  "standard": "200",
  "chronicled": "500",
  "beginners": "100"
};

/** RFC 4180 따옴표 이스케이프를 지원하는 CSV/TSV 행 파서 */
function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === "\"") {
        if (text[i + 1] === "\"") {
          cell += "\"";
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === "\"") {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

/**
 * 2차원 문자열 테이블 행 배열(`rows[0]`=헤더, `rows[1..]`=데이터)을 UID별 기원 기록 그룹으로 변환합니다.
 * CSV/TSV 및 Excel(.xlsx) 시트 파서가 공통으로 사용합니다.
 * @param {Array<Array<string>>} rows
 * @param {{ fallbackPoolKey?: string, defaultUid?: string }} [options]
 * @returns {Array<{ uid: string, list: Array<object> }>}
 */
export function parseWishTableRows(rows, { fallbackPoolKey = "", defaultUid = "default" } = {}) {
  if (!Array.isArray(rows) || rows.length < 2) {
    throw new Error("테이블에 헤더와 최소 1개 이상의 기원 기록 행이 필요합니다.");
  }

  const headers = rows[0].map((h) => repairMojibakeText(h).trim().toLowerCase().replace(/\s+/g, " "));
  const findCol = (aliases) => headers.findIndex((h) => aliases.includes(h));

  const timeCol = findCol(["time", "date", "datetime", "created_at", "time(utc+8)", "시간", "날짜", "일시", "획득 시간", "획득시간", "시간(utc+8)", "时间", "時間"]);
  const nameCol = findCol(["name", "item", "item_name", "이름", "아이템", "아이템 이름", "아이템이름", "아이템명", "캐릭터/무기", "名称", "名前"]);
  const rankCol = findCol(["rank_type", "rank", "rarity", "stars", "star", "등급", "성급", "레어도", "별", "星级", "レア度"]);
  let poolCol = findCol(["uigf_gacha_type", "gacha_type", "gacha type", "gachatype", "pool", "poolkey", "pool_key", "banner", "banner_type", "wish_type", "wishtype", "wish type", "기원", "기원 종류", "기원종류", "기원 유형", "기원유형", "기원명", "배너", "배너 종류", "배너종류", "뽑기 종류", "뽑기종류", "뽑기유형", "祈愿类型", "祈願タイプ"]);
  let itemTypeCol = findCol(["item_type", "itemtype", "category", "구분", "품목", "분류", "아이템 유형", "아이템유형", "타입", "类别", "種類"]);
  const idCol = findCol(["id", "wish_id", "wishid", "gacha_id", "기록 id", "번호"]);
  const uidCol = findCol(["uid", "game_uid", "계정"]);

  const normalizedFallbackPool = normalizePoolKey(fallbackPoolKey);

  // `type`/`종류`/`유형` 열이 배너 종류인지 아이템 구분(캐릭터/무기)인지 샘플 행(최대 20개)으로 판별
  // (시트 이름으로 이미 배너가 정해진 `.xlsx`나 값이 `Character`/`Weapon` 등 품목명인 경우에는 `item_type`으로 처리)
  const ambiguousCol = findCol(["type", "종류", "유형"]);
  if (ambiguousCol !== -1) {
    const itemTypeLiteralRe = /^(character|weapon|캐릭터|무기|角色|武器|キャラクター)$/i;
    const samples = rows
      .slice(1, 21)
      .map((r) => repairMojibakeText(r[ambiguousCol] || "").trim())
      .filter(Boolean);
    const allLookLikeItemType = samples.length > 0 && samples.every((v) => itemTypeLiteralRe.test(v));
    const sampleLooksLikeExplicitPool = samples.some((v) => !itemTypeLiteralRe.test(v) && Boolean(normalizePoolKey(v)));
    if (poolCol === -1 && !normalizedFallbackPool && !allLookLikeItemType && sampleLooksLikeExplicitPool) {
      poolCol = ambiguousCol;
    } else if (itemTypeCol === -1) {
      itemTypeCol = ambiguousCol;
    }
  }

  if (timeCol === -1 || nameCol === -1 || rankCol === -1 || (poolCol === -1 && !normalizedFallbackPool)) {
    throw new Error("필수 열(시간, 이름, 등급, 기원 종류)이 모두 포함되어 있는지 확인해 주세요.");
  }

  const byUid = new Map();
  rows.slice(1).forEach((cols) => {
    if (!Array.isArray(cols) || cols.every((c) => String(c ?? "").trim() === "")) return;
    const nameVal = String(cols[nameCol] ?? "").trim();
    const timeVal = String(cols[timeCol] ?? "").trim();
    if (!nameVal || !timeVal) return;

    const uid = uidCol !== -1 && cols[uidCol] ? String(cols[uidCol]).trim() : defaultUid;
    const rowPoolRaw = poolCol !== -1 ? String(cols[poolCol] || "").trim() : normalizedFallbackPool;
    if (!byUid.has(uid)) byUid.set(uid, []);
    byUid.get(uid).push({
      uid: uid === "default" ? "" : uid,
      time: timeVal,
      name: nameVal,
      rank_type: cols[rankCol] ?? "",
      uigf_gacha_type: rowPoolRaw || normalizedFallbackPool,
      gacha_type: rowPoolRaw || normalizedFallbackPool,
      item_type: itemTypeCol !== -1 ? (cols[itemTypeCol] || "") : "",
      id: idCol !== -1 ? (cols[idCol] || "") : ""
    });
  });

  return [...byUid.entries()].map(([uid, list]) => ({ uid, list })).filter((g) => g.list.length > 0);
}

/**
 * CSV 또는 TSV 텍스트를 파싱하여 UID별 기원 기록 그룹 배열로 변환합니다.
 * 한국어/영어/중국어/일본어 헤더 별칭과 모호한 `type`/`종류` 열 자동 판별을 지원합니다.
 * @param {string} rawText
 * @returns {Array<{ uid: string, list: Array<object> }>}
 */
export function parseWishCsvText(rawText) {
  const cleaned = String(rawText || "").replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    throw new Error("CSV 내용이 비어 있습니다.");
  }
  const firstLine = cleaned.split(/\r?\n/)[0] || "";
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = tabCount > 0 && tabCount >= commaCount ? "\t" : ",";
  const rows = parseCsvRows(cleaned, delimiter);
  return parseWishTableRows(rows);
}

/**
 * 다양한 JSON 백업 구조(배열, UIGF v4 `hk4e`, HoYoverse API `data.list`, UIGF v2/v3 `list`,
 * 티바트 스테이션 백업 `wishes.accounts`, Paimon.moe `result` 또는 `wish-counter-*`)에서 UID별 기원 그룹을 추출합니다.
 * @param {any} data
 * @returns {Array<{ uid: string, list: Array<object> }>}
 */
export function extractWishGroups(data) {
  if (Array.isArray(data)) {
    return [{ uid: String(data[0]?.uid || "default"), list: data }];
  }
  // UIGF v4.0+ 다중 계정 형식
  if (Array.isArray(data?.hk4e)) {
    return data.hk4e
      .filter((entry) => entry && Array.isArray(entry.list))
      .map((entry) => ({
        uid: String(entry.uid || entry.list[0]?.uid || "default"),
        list: entry.list
      }));
  }
  if (Array.isArray(data?.data?.list)) {
    return [{ uid: String(data.data.list[0]?.uid || "default"), list: data.data.list }];
  }
  if (Array.isArray(data?.list)) {
    return [{ uid: String(data.info?.uid || data.uid || data.list[0]?.uid || "default"), list: data.list }];
  }
  if (data?.wishes?.accounts && typeof data.wishes.accounts === "object") {
    const groups = Object.entries(data.wishes.accounts)
      .filter(([, acc]) => acc && Array.isArray(acc.items) && acc.items.length > 0)
      .map(([accKey, acc]) => ({
        uid: String(acc.uid || accKey || "default"),
        list: acc.items
      }));
    if (groups.length > 0) return groups;
  }
  if (Array.isArray(data?.result)) {
    const list = [];
    let resolvedUid = String(data.uid || "");
    data.result.forEach((entry) => {
      if (Array.isArray(entry) && Array.isArray(entry[1])) {
        const poolKey = normalizePoolKey(entry[0]) || String(entry[0] || "");
        entry[1].forEach((item) => {
          if (!resolvedUid && item?.uid) resolvedUid = String(item.uid);
          list.push({ ...item, uigf_gacha_type: item?.uigf_gacha_type || item?.gacha_type || poolKey });
        });
      }
    });
    if (list.length > 0) {
      return [{ uid: resolvedUid || "default", list }];
    }
  }
  // Paimon.moe 로컬 스토리지/백업(`wish-counter-*`) 키 패턴 파싱
  if (data && typeof data === "object") {
    const paimonGroups = new Map();
    const counterPattern = /^(?:(.+?)-)?wish-counter-(character-event|weapon-event|standard|beginners|chronicled)$/;
    Object.keys(data).forEach((key) => {
      const m = key.match(counterPattern);
      if (!m) return;
      const prefix = m[1] || "";
      const poolKey = PAIMON_COUNTER_POOL_MAP[m[2]];
      let parsedVal = data[key];
      if (typeof parsedVal === "string") {
        try {
          parsedVal = JSON.parse(parsedVal);
        } catch {
          return;
        }
      }
      const pulls = Array.isArray(parsedVal) ? parsedVal : Array.isArray(parsedVal?.pulls) ? parsedVal.pulls : null;
      if (!pulls || pulls.length === 0) return;

      const rawUid = (prefix && data[`${prefix}-wish-uid`]) || data["wish-uid"] || prefix || "default";
      const uid = String(rawUid).trim() || "default";
      if (!paimonGroups.has(uid)) paimonGroups.set(uid, []);
      const targetList = paimonGroups.get(uid);

      pulls.forEach((entry) => {
        if (!entry || typeof entry !== "object") return;
        const entryName = repairMojibakeText(
          entry.name ||
          entry.item_name ||
          (typeof entry.id === "string" && !/^\d+$/.test(entry.id) ? entry.id.replace(/_/g, " ") : "")
        ).trim();
        const entryType = entry.item_type || entry.itemType ||
          (entry.type === "character" ? "캐릭터" : entry.type === "weapon" ? "무기" : entry.type || "");
        const nativeId = entry.wish_id || (typeof entry.id === "string" && /^\d{15,}$/.test(entry.id) ? entry.id : "");
        targetList.push({
          uid: uid === "default" ? "" : uid,
          gacha_type: String(entry.gacha_type || poolKey),
          uigf_gacha_type: poolKey,
          item_id: String(entry.item_id || entry.code || ""),
          name: entryName,
          item_type: entryType,
          rank_type: entry.rank_type ?? entry.rank ?? entry.rarity ?? entry.star,
          time: entry.time || "",
          id: nativeId
        });
      });
    });
    const outGroups = [...paimonGroups.entries()]
      .filter(([, list]) => list.length > 0)
      .map(([uid, list]) => ({ uid, list }));
    if (outGroups.length > 0) return outGroups;

    // 배너 코드/영문 키(301, 302, 200, 100, 500 또는 character/weapon/standard)로 나뉜 백업 객체 지원
    const poolDictList = [];
    let resolvedPoolDictUid = String(data.uid || data.info?.uid || "");
    Object.entries(data).forEach(([k, val]) => {
      const pk = normalizePoolKey(k);
      if (!pk) return;
      const arr = Array.isArray(val) ? val : Array.isArray(val?.list) ? val.list : Array.isArray(val?.pulls) ? val.pulls : null;
      if (!arr || arr.length === 0) return;
      arr.forEach((item) => {
        if (!item || typeof item !== "object") return;
        if (!resolvedPoolDictUid && item.uid) resolvedPoolDictUid = String(item.uid);
        poolDictList.push({
          ...item,
          uigf_gacha_type: item.uigf_gacha_type || item.gacha_type || pk,
          gacha_type: item.gacha_type || pk
        });
      });
    });
    if (poolDictList.length > 0) {
      return [{ uid: resolvedPoolDictUid || "default", list: poolDictList }];
    }
  }
  throw new Error("UIGF, Paimon.moe, CSV 또는 원신 기원 기록 형식을 인식하지 못했습니다.");
}

/**
 * 사용자가 붙여넣거나 파일에서 읽은 텍스트(JSON 또는 CSV/TSV)를 자동 판별해 기원 그룹 배열로 파싱합니다.
 * @param {string} rawText
 * @returns {Array<{ uid: string, list: Array<object> }>}
 */
export function parseWishTextInput(rawText) {
  const cleaned = String(rawText || "").replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    throw new Error("가져올 기원 기록 텍스트가 비어 있습니다.");
  }
  if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
    return extractWishGroups(JSON.parse(cleaned));
  }
  try {
    return extractWishGroups(JSON.parse(cleaned));
  } catch (jsonErr) {
    if (cleaned.includes(",") || cleaned.includes("\t")) {
      return parseWishCsvText(cleaned);
    }
    throw jsonErr;
  }
}

/**
 * 원시 기원 항목 배열을 검증·정규화합니다.
 * 공식 15자리 이상 숫자 ID가 없는 기록(CSV/Paimon.moe 등)에는 동일 시그니처 출현 횟수 기반 합성 ID(`syn:...`)를 부여합니다.
 * @param {Array<object>} items
 * @returns {Array<object>}
 */
export function normalizeRawWishItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("가져올 원신 기원 기록이 없습니다.");
  }

  const sigOccurrences = new Map();
  return items.map((item, index) => {
    const time = normalizeWishTime(item?.time || item?.date || "");
    const rawPoolType = String(item?.uigf_gacha_type || item?.gacha_type || item?.poolKey || item?.banner || "").trim();
    const poolKey = normalizePoolKey(rawPoolType);
    const rank = normalizeWishRank(item?.rank_type ?? item?.rank ?? item?.rarity ?? item?.star);
    const name = repairMojibakeText(item?.name || item?.item_name || "").trim();

    if (!name || !time || !poolKey || !Number.isInteger(rank) || rank < 3 || rank > 5) {
      throw new Error(`${index + 1}번째 기록의 이름, 날짜, 기원 종류 또는 등급 정보가 올바르지 않습니다.`);
    }
    if (Number.isNaN(Date.parse(time.replace(" ", "T")))) {
      throw new Error(`${index + 1}번째 기록의 날짜 형식을 확인해 주세요.`);
    }

    const sig = `${poolKey}|${time}|${name}|${rank}`;
    const occ = sigOccurrences.get(sig) || 0;
    sigOccurrences.set(sig, occ + 1);

    const rawId = String(item?.id || "").trim();
    const hasNativeId = /^\d{15,}$/.test(rawId);
    const normalizedId = hasNativeId ? rawId : `syn:${sig}|${occ}`;

    return {
      id: normalizedId,
      uid: String(item.uid || ""),
      gacha_type: String(item.gacha_type || rawPoolType || poolKey),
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

/**
 * 기원 기록 목록에서 중복 항목을 제거합니다.
 * 공식 숫자 ID(`15자리+`)를 우선 보존하고, 동일 시그니처(`poolKey|time|name|rank`)를 가진 합성 ID 항목은 공식 ID 개수만큼 상쇄합니다.
 * @param {Array<object>} items
 * @returns {Array<object>}
 */
export function dedupeWishItems(items) {
  const nativeMap = new Map();
  const nativeSigCounts = new Map();
  const syntheticCandidates = new Map();

  items.forEach((item) => {
    const rawId = String(item?.id || "").trim();
    const sig = `${item.poolKey}|${item.time}|${item.name}|${item.rank}`;
    if (/^\d{15,}$/.test(rawId)) {
      if (!nativeMap.has(rawId)) {
        nativeSigCounts.set(sig, (nativeSigCounts.get(sig) || 0) + 1);
      }
      nativeMap.set(rawId, item);
    } else {
      const synKey = rawId || `syn:${sig}|0`;
      if (!syntheticCandidates.has(synKey)) {
        syntheticCandidates.set(synKey, { item, sig });
      }
    }
  });

  const result = [...nativeMap.values()];
  const skippedPerSig = new Map();
  syntheticCandidates.forEach(({ item, sig }) => {
    const nativeCount = nativeSigCounts.get(sig) || 0;
    const skipped = skippedPerSig.get(sig) || 0;
    if (skipped < nativeCount) {
      skippedPerSig.set(sig, skipped + 1);
      return;
    }
    result.push(item);
  });

  return result;
}

/**
 * 정규화된 기원 기록을 시간순으로 정렬해 풀별 천장 스택, 50/50 승패, 별빛 포착(Capturing Radiance) 발동 여부 및 전역 통계를 계산합니다.
 * 반환 객체의 `records`는 UI 표시를 위해 최신순(역순)으로 정렬됩니다.
 * @param {Array<object>} rawItems
 */
export function analyzeWishRecords(rawItems) {
  // 시간 오름차순(동일 시각이면 ID 오름차순)으로 정렬해 과거부터 천장을 누적 계산
  const chronological = [...rawItems].sort((a, b) => {
    const timeCmp = String(a.time || "").localeCompare(String(b.time || ""));
    if (timeCmp !== 0) return timeCmp;
    return String(a.id || "").padStart(24, "0").localeCompare(String(b.id || "").padStart(24, "0"));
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
        // v5.0 별빛 포착 카운터 기본값은 1 (v5.0 이후 기록이 관측되면 crTracked 활성화)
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

      // 캐릭터 이벤트 기원(301): 픽뚫/확정/50:50 승리 판정 및 별빛 포착 카운터 갱신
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

        // v5.0(2024-08-28) 이후 5성 획득 시 카운터 증감 (패배 +1 최대 3, 승리 -1 최소 0, 카운터 3 도달 시 별빛 포착 확정 발동 후 1로 초기화)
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

/** 천장 소모 비율에 따른 행운 구간(`early` | `mid` | `late`)을 반환합니다. */
export function pityLuckTier(pity, hardPity) {
  const ratio = pity / hardPity;
  if (ratio <= 0.45) return "early";
  if (ratio <= 0.84) return "mid";
  return "late";
}

/** 현재 천장 게이지 진행 단계(`tier-low` | `tier-mid` | `tier-high`)를 반환합니다. */
export function pityProgressTier(pity, softPity, hardPity) {
  if (pity >= hardPity - 8) return "tier-high";
  if (pity >= softPity) return "tier-mid";
  return "tier-low";
}

/** 쇼케이스 배지 스타일링용 뽑기 수 등급(`lucky` | `normal` | `high`)을 반환합니다. */
export function pulledPityClass(pity, rank) {
  if (rank === 5) {
    if (pity <= 40) return "lucky";
    if (pity >= 74) return "high";
    return "normal";
  }
  if (pity <= 5) return "lucky";
  if (pity >= 9) return "high";
  return "normal";
}

/**
 * 5성 평균 천장(이론 평균 62.5회 기준)과 반천장 승률을 종합해 S+ ~ D 운세 등급을 산출합니다.
 * @param {object|null} analysis
 * @returns {{ grade: string, title: string, detail: string }}
 */
export function evaluateLuckGrade(analysis) {
  const g = analysis?.global;
  if (!g || g.totalFive === 0) {
    return { grade: "—", title: "별빛 대기 중", detail: "5성 획득 기록 없음" };
  }
  const avg = Number(g.avgFivePity);
  const hasWin = g.winRate !== "—";
  const win = hasWin ? Number(g.winRate) : 50;
  const score = (62.5 - avg) * 2.2 + (win - 50) * 0.45;
  const diff = (avg - 62.5).toFixed(1);
  const diffLabel = Number(diff) <= 0 ? `이론 평균(62.5) 대비 ${diff}회` : `이론 평균 대비 +${diff}회`;

  if (score >= 30) return { grade: "S+", title: "티바트의 축복", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= 16) return { grade: "S", title: "빛나는 별빛", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= 4) return { grade: "A", title: "순풍의 여정", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= -10) return { grade: "B", title: "평균적인 운세", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  if (score >= -24) return { grade: "C", title: "끈기의 여행자", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
  return { grade: "D", title: "천장 수호자", detail: `5성 평균 ${g.avgFivePity}회 · ${diffLabel}` };
}

/* ---------------- 동적 계획법(DP) 기원 확률 엔진 (순수 로직) ---------------- */
/* ---------------- Dynamic Programming Probability Engine (Pure) ---------------- */

/** 캐릭터 이벤트 기원 N번째 뽑기의 5성 단일 확률 (74뽑부터 소프트 천장 +6%/뽑, 90뽑 100%) */
export function charFiveStarRateAtPull(pullNum) {
  if (pullNum >= 90) return 1;
  if (pullNum >= 74) return Math.min(1, 0.006 + 0.06 * (pullNum - 73));
  return 0.006;
}

/** 무기 이벤트 기원 N번째 뽑기의 5성 단일 확률 (63뽑부터 소프트 천장, 73뽑부터 완만 상승, 80뽑 100%) */
export function weaponFiveStarRateAtPull(pullNum) {
  if (pullNum >= 80) return 1;
  if (pullNum >= 73) return Math.min(1, 0.707 + 0.035 * (pullNum - 72));
  if (pullNum >= 63) return 0.007 + 0.07 * (pullNum - 62);
  return 0.007;
}

/**
 * 시작 천장 스택(`startPity`)에서 다음 5성 1개 획득까지 걸리는 뽑기 수 확률 질량 함수(PMF)를 생성합니다.
 * @param {number} hardPity
 * @param {(pullNum: number) => number} rateFn
 * @param {number} startPity
 * @returns {Float64Array}
 */
export function buildSingleFiveStarPmf(hardPity, rateFn, startPity) {
  const safeStart = clampInt(startPity, 0, hardPity - 1);
  const remaining = hardPity - safeStart;
  const pmf = new Float64Array(remaining + 1);
  let survival = 1;
  for (let k = 1; k <= remaining; k += 1) {
    const p = k === remaining ? 1 : rateFn(safeStart + k);
    pmf[k] = survival * p;
    survival *= (1 - p);
  }
  return pmf;
}

/** 두 독립 이산 확률 분포(PMF)의 합성곱(Convolution)을 계산합니다. */
export function convolvePmf(distA, distB, maxLen) {
  const outLen = Math.min(maxLen + 1, distA.length + distB.length - 1);
  const out = new Float64Array(outLen);
  for (let i = 0; i < distA.length; i += 1) {
    const a = distA[i];
    if (a === 0) continue;
    const limitJ = Math.min(distB.length, outLen - i);
    for (let j = 0; j < limitJ; j += 1) {
      out[i + j] += a * distB[j];
    }
  }
  return out;
}

/**
 * 단일 배너(캐릭터 또는 무기)에서 목표 개수(`targetCopies`)를 달성하기까지 필요한 총 뽑기 수 PMF를 DP로 계산합니다.
 * 캐릭터 배너는 확정 천장 및 별빛 포착 카운터(0~3)를, 무기 배너는 신의 궤도(1스택)와 픽업 확정 이월을 반영합니다.
 */
export function computeBannerPullPmf({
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
    for (let i = 0; i < len; i += 1) {
      dest[i] += src[i] * weight;
    }
  };

  for (let step = 0; step < maxFiveStars && states.size > 0; step += 1) {
    const stepPmf = step === 0 ? pmfFirst : pmfFresh;
    const nextStates = new Map();

    states.forEach((dist, key) => {
      const [cStr, fStr, pgStr] = key.split("|");
      const c = Number(cStr);
      const f = Number(fStr);
      const pg = Number(pgStr);
      const conv = convolvePmf(dist, stepPmf, maxPulls);

      // 상태 전이 분기: [다음 목표획득수, 다음 확정여부, 다음 보조카운터(별빛포착/무기이월), 전이확률]
      let transitions;
      if (isChar) {
        if (f === 1) {
          // 확정 천장 상태: 100% 목표 캐릭터 획득
          transitions = [[c + 1, 0, pg, 1]];
        } else if (crEnabled) {
          // 별빛 포착(v5.0+) 활성 상태: 카운터 3이면 100%, 2면 75%/25%, 0~1이면 50%/50%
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
        // 무기 배너: 명정치(f=1)면 100% 목표 무기, 직전 상시 픽뚫(pg=1)이면 50/50, 기본은 37.5%(목표) / 37.5%(다른픽업) / 25%(상시)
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

/**
 * 계산기 모드(`char` | `weapon` | `both`)에 따라 전체 목표 달성 누적 분포(CDF), 기대값, 80%/90%/100% 마일스톤을 계산합니다.
 * @param {object} calc
 */
export function computeGoalDistribution(calc) {
  const wantChar = calc.mode === "char" || calc.mode === "both";
  const wantWeapon = calc.mode === "weapon" || calc.mode === "both";

  const charPmf = wantChar
    ? computeBannerPullPmf({
        kind: "char",
        targetCopies: calc.charTarget,
        startPity: calc.charPity,
        guaranteed: calc.charGuaranteed,
        charCr: calc.charCr
      })
    : new Float64Array([1]);

  const weaponPmf = wantWeapon
    ? computeBannerPullPmf({
        kind: "weapon",
        targetCopies: calc.weaponTarget,
        startPity: calc.weaponPity,
        fatePoint: calc.weaponFate,
        promoGuaranteed: calc.weaponPromoGuaranteed
      })
    : new Float64Array([1]);

  const pmf = (wantChar && wantWeapon)
    ? convolvePmf(charPmf, weaponPmf, (charPmf.length - 1) + (weaponPmf.length - 1))
    : (wantChar ? charPmf : weaponPmf);

  const cdf = new Float64Array(pmf.length);
  let acc = 0;
  let expected = 0;
  let hardCap = 0;
  for (let i = 0; i < pmf.length; i += 1) {
    acc += pmf[i];
    cdf[i] = Math.min(1, acc);
    expected += i * pmf[i];
    if (pmf[i] > 1e-12) hardCap = i;
  }

  const quantile = (q) => {
    for (let i = 0; i < cdf.length; i += 1) {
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
