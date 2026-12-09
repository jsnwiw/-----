import { CAPTURING_RADIANCE_START } from "./constants.js";
import { clampInt, getPoolMeta, isStandard5Star, repairMojibakeText } from "./utils.js";

/* ---------------- Wish Normalization & Analysis (Pure Logic) ---------------- */

export function extractWishGroups(data) {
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

export function normalizeRawWishItems(items) {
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

export function dedupeWishItems(items) {
  const map = new Map();
  items.forEach((item) => {
    const key = item.id || `${item.poolKey}|${item.time}|${item.name}|${item.rank}`;
    map.set(key, item);
  });
  return [...map.values()];
}

export function analyzeWishRecords(rawItems) {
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

export function pityLuckTier(pity, hardPity) {
  const ratio = pity / hardPity;
  if (ratio <= 0.45) return "early";
  if (ratio <= 0.84) return "mid";
  return "late";
}

export function pityProgressTier(pity, softPity, hardPity) {
  if (pity >= hardPity - 8) return "tier-high";
  if (pity >= softPity) return "tier-mid";
  return "tier-low";
}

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

/* ---------------- Dynamic Programming Probability Engine (Pure) ---------------- */

export function charFiveStarRateAtPull(pullNum) {
  if (pullNum >= 90) return 1;
  if (pullNum >= 74) return Math.min(1, 0.006 + 0.06 * (pullNum - 73));
  return 0.006;
}

export function weaponFiveStarRateAtPull(pullNum) {
  if (pullNum >= 80) return 1;
  if (pullNum >= 73) return Math.min(1, 0.707 + 0.035 * (pullNum - 72));
  if (pullNum >= 63) return 0.007 + 0.07 * (pullNum - 62);
  return 0.007;
}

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
