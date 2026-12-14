/**
 * @fileoverview 기원 대시보드 UI 렌더링 및 데이터 입출력 모듈.
 * 배너별 천장 요약 카드, 5성/4성·캐릭터/무기 쇼케이스, 월별/버전별 타임라인,
 * 천장 분포 히스토그램, 페이지네이션 이력 테이블, 파일 드롭/붙여넣기 및 UIGF v4.1 내보내기를 담당합니다.
 */

import { PAGE_SIZE } from "./constants.js";
import {
  attachImageWithFallback,
  findCharacterByNameOrId,
  getWishAvatarUrl,
  isCharacterWishRecord,
  isWeaponWishRecord,
  openCharacter,
  resolveDynamicBannerArt
} from "./characters.js";
import { dom, setWishFeedback } from "./dom.js";
import { hooks, saveWishStore, state } from "./state.js";
import {
  clampInt,
  detailElement,
  elementSlugFromVision,
  formatNumber,
  formatWishDateShort,
  getPoolMeta,
  resolveGenshinVersion,
  serverLabelFromUid
} from "./utils.js";
import {
  analyzeWishRecords,
  dedupeWishItems,
  normalizeRawWishItems,
  parseWishTextInput,
  pulledPityClass
} from "./wish-engine.js";
import { parseWishXlsxBuffer } from "./xlsx-wish-reader.js";

/** 쇼케이스 카드용 아바타 이미지 컨테이너를 생성합니다. (로딩 전 별 문양 폴백 표시) */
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

/** 획득 쇼케이스 카드가 캐릭터 도감과 매칭되면 클릭/키보드로 상세 다이얼로그를 열 수 있게 연결합니다. */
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

/**
 * 획득한 캐릭터/무기 쇼케이스 영역을 현재 모드(`five` | `four` | `char` | `weapon`)에 맞춰 렌더링합니다.
 */
export function renderPulledShowcase() {
  if (!state.currentAnalysis || !dom.wishPulledGrid || !dom.wishPulledCount || !dom.wishPulledEmpty) return;
  const activePool = dom.wishPoolFilter.value;
  const poolRecords = activePool
    ? state.currentAnalysis.records.filter((r) => r.poolKey === activePool)
    : state.currentAnalysis.records;

  // 개별 기록 보기 모드 (5성 또는 4성 획득 내역 순서대로 나열)
  if (state.pulledViewMode === "five" || state.pulledViewMode === "four") {
    const targetRank = state.pulledViewMode === "five" ? 5 : 4;
    const list = poolRecords.filter((r) => r.rank === targetRank);
    dom.wishPulledCount.textContent = formatNumber(list.length);
    dom.wishPulledEmpty.hidden = list.length > 0;
    dom.wishPulledGrid.replaceChildren(
      ...list.map((record) => {
        const meta = getPoolMeta(record.poolKey);
        const pity = record.rank === 5 ? record.pity5 : record.pity4;
        const card = detailElement("article", `pulled-card rank-${record.rank}`);
        const info = detailElement("div", "pulled-info");
        const nameRow = detailElement("div", "pulled-name-row");
        const nameSpan = detailElement("span", "pulled-name", record.name);
        const matchedChar = findCharacterByNameOrId(record.name);
        if (matchedChar) {
          nameSpan.classList.add("element-name");
          const elSlug = elementSlugFromVision(matchedChar.vision);
          if (elSlug) nameSpan.dataset.element = elSlug;
        }
        nameRow.append(nameSpan);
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

  // 누적 요약 모드 (보유 캐릭터 돌파 수 또는 무기 누적 획득 횟수 집계)
  const wantChar = state.pulledViewMode === "char";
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

  dom.wishPulledCount.textContent = formatNumber(summaryList.length);
  dom.wishPulledEmpty.hidden = summaryList.length > 0;
  dom.wishPulledGrid.replaceChildren(
    ...summaryList.map((entry) => {
      const card = detailElement("article", `pulled-card rank-${entry.rank}`);
      const info = detailElement("div", "pulled-info");
      const nameRow = detailElement("div", "pulled-name-row");
      const nameSpan = detailElement("span", "pulled-name", entry.name);
      const matchedChar = findCharacterByNameOrId(entry.name);
      if (matchedChar) {
        nameSpan.classList.add("element-name");
        const elSlug = elementSlugFromVision(matchedChar.vision);
        if (elSlug) nameSpan.dataset.element = elSlug;
      }
      nameRow.append(nameSpan);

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

/**
 * 기원 풀별 요약 카드(301/302/200/500 및 기타 풀)를 렌더링하고 클릭 시 대시보드 필터를 토글합니다.
 */
export function renderBannerCards() {
  if (!state.currentAnalysis) return;
  const activePoolFilter = dom.wishPoolFilter.value;
  const coreKeys = ["301", "302", "200", "500"];
  const extraKeys = state.currentAnalysis.poolStats.map((p) => p.poolKey).filter((k) => !coreKeys.includes(k));
  const displayKeys = [...coreKeys, ...extraKeys];

  dom.wishPoolSummary.replaceChildren(
    ...displayKeys.map((poolKey) => {
      const meta = getPoolMeta(poolKey);
      const dynamicArt = resolveDynamicBannerArt(poolKey);
      const ps = state.currentAnalysis.poolStateMap.get(poolKey) || {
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
      card.dataset.pool = poolKey;
      if (dynamicArt?.featuredName) card.dataset.featured = dynamicArt.featuredName;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${meta.shortLabel || meta.label} 필터 전환`);

      const visual = detailElement("div", `banner-visual theme-${poolKey}${dynamicArt ? " has-dynamic-art" : ""}`);
      const artCandidates = [...(dynamicArt?.candidates || []), meta.bannerImage].filter(Boolean);
      if (artCandidates.length) {
        const img = document.createElement("img");
        img.alt = "";
        img.className = `banner-visual-img${dynamicArt?.isGachaArt ? " is-gacha-art" : ""}${dynamicArt?.isWeaponArt ? " is-weapon-art" : ""}`;
        attachImageWithFallback(img, artCandidates);
        visual.append(img);
      }
      const vText = detailElement("div", "banner-visual-text");
      vText.append(
        detailElement("h3", "", meta.shortLabel || meta.label),
        detailElement("p", "", dynamicArt?.subtitle || meta.sub)
      );
      const stars = detailElement("span", "banner-stars", "✦ ✦ ✦ ✦ ✦");
      visual.append(vText, stars);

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
      // 캐릭터 이벤트 기원(301)에 한해 v5.0 별빛 포착 스택 배지 표시
      if (poolKey === "301" && ps.totalPulls > 0) {
        const crRow = detailElement("div", "banner-cr-row");
        if (ps.crTracked) {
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
        } else {
          crRow.append(
            detailElement("span", "", "별빛 포착"),
            detailElement("span", "banner-cr-badge", "v5.0 이후 기록 대기")
          );
        }
        body.append(crRow);
      }
      card.append(visual, body);

      const toggleFilter = () => {
        dom.wishPoolFilter.value = dom.wishPoolFilter.value === poolKey ? "" : poolKey;
        state.wishCurrentPage = 1;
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

/**
 * 기원 소비 타임라인 차트(월별 또는 원신 버전별 막대 그래프)와 선택 구간의 5성 상세 내역을 렌더링합니다.
 */
export function renderWishTimeline() {
  if (!state.currentAnalysis || !dom.wishTimelineChart || !dom.wishTimelineSummary || !dom.wishTimelineCount) return;

  const activePool = dom.wishPoolFilter?.value || "";
  // 시간 오름차순(과거 -> 최신)으로 정렬해 타임라인 버킷을 구성
  const poolRecords = (activePool
    ? state.currentAnalysis.records.filter((r) => r.poolKey === activePool)
    : state.currentAnalysis.records).slice().reverse();

  const bucketsMap = new Map();
  poolRecords.forEach((rec) => {
    const datePart = String(rec.time || "").split(" ")[0];
    const key = state.timelineViewMode === "version"
      ? resolveGenshinVersion(rec.time)
      : (/^\d{4}-\d{2}/.test(datePart) ? datePart.slice(0, 7) : "기타");
    const label = state.timelineViewMode === "version" ? key : key.replace("-", ".");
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
  dom.wishTimelineCount.textContent = formatNumber(list.length);

  if (list.length === 0) {
    dom.wishTimelineSummary.replaceChildren(detailElement("span", "", "표시할 기간별 기원 데이터가 없습니다."));
    dom.wishTimelineChart.replaceChildren();
    if (dom.wishTimelineDetail) dom.wishTimelineDetail.hidden = true;
    return;
  }

  let peak = list[0];
  let totalPullsAll = 0;
  list.forEach((b) => {
    totalPullsAll += b.total;
    if (b.total > peak.total) peak = b;
  });
  const avgPulls = Math.round(totalPullsAll / list.length);

  dom.wishTimelineSummary.replaceChildren(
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

  if (!state.selectedTimelineKey || !bucketsMap.has(state.selectedTimelineKey)) {
    state.selectedTimelineKey = list[list.length - 1].key;
  }

  const maxPulls = Math.max(1, peak.total);
  dom.wishTimelineChart.replaceChildren(
    ...list.map((b) => {
      const btn = detailElement("button", `timeline-col${b.key === state.selectedTimelineKey ? " is-selected" : ""}`);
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
        state.selectedTimelineKey = b.key;
        renderWishTimeline();
      });
      return btn;
    })
  );

  const selected = bucketsMap.get(state.selectedTimelineKey);
  if (dom.wishTimelineDetail && selected) {
    dom.wishTimelineDetail.hidden = false;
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
    dom.wishTimelineDetail.replaceChildren(head, chips);
  }
}

/** 10뽑 단위(1~10회 ~ 81~90회) 5성 획득 천장 분포 막대 차트와 평균값을 렌더링합니다. */
export function renderPityDistribution() {
  if (!state.currentAnalysis) return;
  const maxCount = Math.max(1, ...state.currentAnalysis.buckets.map((b) => b.count));
  const totalFives = state.currentAnalysis.global.totalFive;

  dom.wishDistAvg.textContent = state.currentAnalysis.global.avgFivePity === "—" ? "0.0" : state.currentAnalysis.global.avgFivePity;

  let peakBucket = null;
  state.currentAnalysis.buckets.forEach((b) => {
    if (b.count > 0 && (!peakBucket || b.count >= peakBucket.count)) {
      peakBucket = b;
    }
  });
  dom.wishDistPeak.textContent = peakBucket ? `최다 구간 ${peakBucket.rangeLabel}` : "데이터 없음";

  dom.wishPityDist.replaceChildren(
    ...state.currentAnalysis.buckets.map((b) => {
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

/** 현재 UI 필터(기원 풀, 성급, 아이템 유형, 검색어)가 적용된 기원 기록 배열을 반환합니다. */
function getFilteredWishRecords() {
  if (!state.currentAnalysis) return [];
  const query = dom.wishSearch.value.trim().toLocaleLowerCase("ko");
  const pool = dom.wishPoolFilter.value;
  const type = dom.wishTypeFilter.value;

  return state.currentAnalysis.records.filter((record) => {
    if (pool && record.poolKey !== pool) return false;
    if (state.selectedRankFilter && String(record.rank) !== state.selectedRankFilter) return false;
    if (type && record.itemType !== type) return false;
    if (query) {
      const nameMatch = record.name.toLocaleLowerCase("ko").includes(query);
      const typeMatch = record.itemType.toLocaleLowerCase("ko").includes(query);
      if (!nameMatch && !typeMatch) return false;
    }
    return true;
  });
}

/** 필터링 및 페이지네이션(`PAGE_SIZE`)이 적용된 상세 기원 기록 테이블을 렌더링합니다. */
export function renderWishHistoryTable() {
  const filtered = getFilteredWishRecords();
  dom.wishFilteredCount.textContent = formatNumber(filtered.length);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (state.wishCurrentPage > totalPages) state.wishCurrentPage = totalPages;
  const start = (state.wishCurrentPage - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  dom.wishRows.replaceChildren(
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
      const tableNameSpan = detailElement("span", "", record.name);
      const tableChar = findCharacterByNameOrId(record.name);
      if (tableChar) {
        tableNameSpan.classList.add("element-name");
        const elSlug = elementSlugFromVision(tableChar.vision);
        if (elSlug) tableNameSpan.dataset.element = elSlug;
      }
      nameWrap.append(tableNameSpan);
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

  dom.wishEmptyResults.hidden = filtered.length > 0;
  dom.wishPagination.hidden = filtered.length <= PAGE_SIZE;
  dom.wishPageInfo.textContent = `${state.wishCurrentPage}  /  ${totalPages}`;
  dom.wishPrevPage.disabled = state.wishCurrentPage <= 1;
  dom.wishNextPage.disabled = state.wishCurrentPage >= totalPages;
}

/**
 * 현재 활성 UID 계정의 기원 기록을 분석하고 대시보드 전체 UI(요약, 배너, 쇼케이스, 타임라인, 분포, 운세, 테이블)를 갱신합니다.
 */
export function renderActiveAccountWishes() {
  const accountKeys = Object.keys(state.wishStore.accounts || {});
  if (accountKeys.length === 0) {
    state.currentAnalysis = null;
    dom.wishProfileBar.hidden = true;
    dom.wishEmptyState.hidden = false;
    dom.wishContent.hidden = true;
    dom.exportUigfBtn.hidden = true;
    if (dom.openShareCardBtn) dom.openShareCardBtn.hidden = true;
    dom.clearWishesBtn.hidden = true;
    if (dom.footerSep) dom.footerSep.hidden = true;
    if (dom.wishLuckCompareSection) dom.wishLuckCompareSection.hidden = true;
    if (dom.wishStatusCaption) dom.wishStatusCaption.textContent = "가져온 기원 기록은 브라우저에만 안전하게 보관됩니다";
    if (dom.calcDialog?.open) hooks.syncCalcAutofillBanner?.();
    return;
  }

  if (!state.wishStore.activeUid || !state.wishStore.accounts[state.wishStore.activeUid]) {
    state.wishStore.activeUid = accountKeys[0];
  }

  const account = state.wishStore.accounts[state.wishStore.activeUid];
  const items = account?.items || [];
  if (items.length === 0) {
    state.currentAnalysis = null;
    dom.wishProfileBar.hidden = true;
    dom.wishEmptyState.hidden = false;
    dom.wishContent.hidden = true;
    dom.exportUigfBtn.hidden = true;
    if (dom.openShareCardBtn) dom.openShareCardBtn.hidden = true;
    dom.clearWishesBtn.hidden = true;
    if (dom.footerSep) dom.footerSep.hidden = true;
    if (dom.wishLuckCompareSection) dom.wishLuckCompareSection.hidden = true;
    if (dom.calcDialog?.open) hooks.syncCalcAutofillBanner?.();
    return;
  }

  state.currentAnalysis = analyzeWishRecords(items);
  dom.wishEmptyState.hidden = true;
  dom.wishContent.hidden = false;
  dom.exportUigfBtn.hidden = false;
  if (dom.openShareCardBtn) dom.openShareCardBtn.hidden = false;
  dom.clearWishesBtn.hidden = false;
  if (dom.footerSep) dom.footerSep.hidden = false;

  if (dom.wishStatusCaption) {
    dom.wishStatusCaption.textContent = account.uid === "default"
      ? "브라우저 로컬 저장소에 안전하게 보관 중"
      : `UID ${account.uid} · 브라우저 로컬 저장소에 안전하게 보관 중`;
  }

  dom.wishProfileBar.hidden = false;
  const uidText = account.uid === "default" ? "UID 미지정" : `UID ${account.uid}`;
  dom.wishUidBadge.textContent = `${uidText} · ${serverLabelFromUid(account.uid)}`;
  const recs = state.currentAnalysis?.records || [];
  const earliestDate = recs.length ? String(recs[recs.length - 1]?.time || "").slice(0, 10) : "";
  const latestDate = recs.length ? String(recs[0]?.time || "").slice(0, 10) : "";
  const rangeText = earliestDate && latestDate ? `기록: ${earliestDate} ~ ${latestDate}` : "";
  const updatedText = account.updatedAt ? `업데이트: ${new Date(account.updatedAt).toLocaleString("ko-KR")}` : "";
  dom.wishLastUpdated.textContent = [rangeText, updatedText].filter(Boolean).join(" · ");

  if (accountKeys.length > 1) {
    dom.wishAccountSelectWrap.hidden = false;
    dom.wishAccountSelect.replaceChildren(
      ...accountKeys.map((uid) => {
        const count = state.wishStore.accounts[uid]?.items?.length || 0;
        const label = `${uid === "default" ? "기본 계정" : `UID ${uid}`} (${count}개)`;
        return new Option(label, uid);
      })
    );
    dom.wishAccountSelect.value = state.wishStore.activeUid;
  } else {
    dom.wishAccountSelectWrap.hidden = true;
  }

  const g = state.currentAnalysis.global;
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

  const prevPool = dom.wishPoolFilter.value;
  dom.wishPoolFilter.replaceChildren(new Option("모든 기원", ""));
  state.currentAnalysis.poolStats.forEach((ps) => {
    dom.wishPoolFilter.add(new Option(`${ps.meta.shortLabel || ps.meta.label} (${ps.totalPulls})`, ps.poolKey));
  });
  if ([...dom.wishPoolFilter.options].some((o) => o.value === prevPool)) {
    dom.wishPoolFilter.value = prevPool;
  }

  renderBannerCards();
  renderPulledShowcase();
  renderWishTimeline();
  renderPityDistribution();
  hooks.renderLuckComparison?.();
  state.wishCurrentPage = 1;
  renderWishHistoryTable();
  if (dom.calcDialog?.open) hooks.syncCalcAutofillBanner?.();
  if (dom.shareCardDialog?.open) hooks.renderWishShareCardCanvas?.();
}

/**
 * 파싱된 UID별 기원 그룹을 정규화·중복 제거·병합(선택)하여 저장하고 대시보드 및 보유 로스터를 갱신합니다.
 * @param {Array<{ uid: string, list: Array<object> }>} groups
 * @param {{ merge?: boolean, sourceLabel?: string }} [options]
 */
export function saveAndDisplayWishGroups(groups, { merge = true, sourceLabel = "" } = {}) {
  const validGroups = Array.isArray(groups) ? groups.filter((g) => Array.isArray(g?.list) && g.list.length > 0) : [];
  if (validGroups.length === 0) {
    throw new Error("가져올 수 있는 유효한 기원 기록이 없습니다.");
  }
  let addedTotal = 0;
  let lastUid = state.wishStore.activeUid;

  validGroups.forEach((group) => {
    const normalized = normalizeRawWishItems(group.list);
    let resolvedUid = (group.uid && group.uid !== "default" ? group.uid : normalized[0]?.uid) || "default";

    // UID가 없는 백업(CSV/Excel 등)을 가져올 때 현재 활성 실계정이 있으면 그 UID로 통합 병합
    if (merge && resolvedUid === "default" && state.wishStore.activeUid && state.wishStore.activeUid !== "default" && state.wishStore.activeUid !== "sample") {
      resolvedUid = state.wishStore.activeUid;
    }

    let existing = merge && state.wishStore.accounts[resolvedUid]?.items ? state.wishStore.accounts[resolvedUid].items : [];

    // UID 없는 임시("default") 기록을 먼저 올린 뒤 공식 API/UIGF로 실 UID를 가져온 경우 자동 통합
    if (
      merge &&
      resolvedUid !== "default" &&
      resolvedUid !== "sample" &&
      state.wishStore.accounts.default?.items?.length > 0 &&
      Object.keys(state.wishStore.accounts).filter((k) => k !== "default" && k !== resolvedUid).length === 0
    ) {
      existing = [
        ...state.wishStore.accounts.default.items.map((it) => ({ ...it, uid: resolvedUid })),
        ...existing
      ];
      delete state.wishStore.accounts.default;
    }

    const beforeCount = existing.length;
    const stampedNormalized = resolvedUid !== "default"
      ? normalized.map((it) => (it.uid ? it : { ...it, uid: resolvedUid }))
      : normalized;
    const merged = dedupeWishItems([...existing, ...stampedNormalized]);
    addedTotal += Math.max(0, merged.length - beforeCount);

    state.wishStore.accounts[resolvedUid] = {
      uid: resolvedUid,
      updatedAt: new Date().toISOString(),
      items: merged
    };
    lastUid = resolvedUid;
  });

  state.wishStore.activeUid = lastUid;
  saveWishStore();
  renderActiveAccountWishes();
  if (lastUid && lastUid !== "sample" && state.cloudSettings.autoSyncOwned !== false) {
    hooks.syncOwnedFromWishes?.({ silent: true, targetUid: lastUid });
  }
  hooks.renderOwnedRoster?.();

  const activeCount = state.wishStore.accounts[lastUid]?.items?.length || 0;
  const prefix = sourceLabel ? `${sourceLabel} · ` : "";
  setWishFeedback(
    merge && addedTotal > 0
      ? `${prefix}새 기록 ${formatNumber(addedTotal)}개를 추가해 총 ${formatNumber(activeCount)}개 기록이 반영되었습니다.`
      : `${prefix}총 ${formatNumber(activeCount)}개의 기원 기록을 표시하고 있습니다.`,
    "success"
  );
}

/**
 * 파일 선택 또는 드래그 앤 드롭으로 전달된 UIGF/Paimon.moe/CSV 파일 목록을 읽어 일괄 병합·저장합니다.
 * @param {FileList|File[]} fileList
 */
export async function handleWishFiles(fileList) {
  const files = [...(fileList || [])].filter(Boolean);
  if (files.length === 0) return;
  dom.wishFileFeedback.textContent = "";
  dom.wishFileFeedback.className = "wish-feedback compact-feedback";

  try {
    const allGroups = [];
    for (const file of files) {
      const lowerName = (file.name || "").toLowerCase();
      if (lowerName.endsWith(".xlsx")) {
        const groups = await parseWishXlsxBuffer(await file.arrayBuffer());
        allGroups.push(...groups);
      } else {
        const text = await file.text();
        const groups = parseWishTextInput(text);
        allGroups.push(...groups);
      }
    }
    const sourceLabel = files.length === 1
      ? `파일(${files[0].name})`
      : `파일 ${files.length}개 일괄 병합`;
    saveAndDisplayWishGroups(allGroups, {
      merge: dom.wishMergeToggle.checked,
      sourceLabel
    });
    hooks.closeImportDialog?.();
  } catch (error) {
    const msg = error instanceof SyntaxError
      ? "파일 내용을 읽지 못했습니다. 올바른 UIGF · Paimon.moe JSON 또는 CSV 파일인지 확인해 주세요."
      : error.message;
    dom.wishFileFeedback.textContent = msg;
    dom.wishFileFeedback.className = "wish-feedback compact-feedback error";
  } finally {
    dom.wishFile.value = "";
  }
}

/** 단일 기원 기록 파일을 처리하는 편의 래퍼 */
export async function handleWishFile(file) {
  return handleWishFiles(file ? [file] : []);
}

/**
 * 현재 활성 계정의 기원 기록을 UIGF v4.1 표준 JSON 파일로 직렬화하여 다운로드(모바일은 Web Share API 공유)합니다.
 */
export async function exportActiveUigf() {
  const account = state.wishStore.accounts[state.wishStore.activeUid];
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
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
  setWishFeedback("UIGF v4.1 JSON 파일로 내보냈습니다.", "success");
}

/** 현재 활성 계정의 기원 기록을 로컬 저장소에서 삭제하고 다음 계정으로 전환합니다. */
export function clearActiveWishHistory() {
  const uid = state.wishStore.activeUid;
  if (!uid) return;
  delete state.wishStore.accounts[uid];
  const remaining = Object.keys(state.wishStore.accounts);
  state.wishStore.activeUid = remaining[0] || "";
  saveWishStore();
  renderActiveAccountWishes();
  hooks.renderOwnedRoster?.();
  setWishFeedback("선택한 계정의 기원 기록을 브라우저에서 지웠습니다.", "");
}

/** 기원 대시보드 내 탭, 드롭존, 붙여넣기, 계정 전환, 필터, 페이지네이션, 내보내기/삭제 이벤트를 바인딩합니다. */
export function bindWishDashboardEvents() {
  document.querySelectorAll(".timeline-mode-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.timelineViewMode = pill.dataset.timelineMode === "version" ? "version" : "month";
      state.selectedTimelineKey = "";
      document.querySelectorAll(".timeline-mode-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      renderWishTimeline();
    });
  });

  dom.wishFile.addEventListener("change", () => handleWishFiles(dom.wishFile.files));
  dom.wishDropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dom.wishDropzone.classList.add("dragover");
  });
  dom.wishDropzone.addEventListener("dragleave", () => dom.wishDropzone.classList.remove("dragover"));
  dom.wishDropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dom.wishDropzone.classList.remove("dragover");
    if (event.dataTransfer?.files?.length) handleWishFiles(event.dataTransfer.files);
  });

  dom.importPasteBtn.addEventListener("click", () => {
    dom.wishFileFeedback.textContent = "";
    dom.wishFileFeedback.className = "wish-feedback compact-feedback";
    try {
      const groups = parseWishTextInput(dom.wishJson.value);
      saveAndDisplayWishGroups(groups, {
        merge: dom.wishMergeToggle.checked,
        sourceLabel: "직접 붙여넣기"
      });
      dom.wishJson.value = "";
      hooks.closeImportDialog?.();
    } catch (error) {
      const msg = error instanceof SyntaxError
        ? "데이터 내용을 확인해 주세요. 올바른 JSON 또는 CSV 형식이 아닙니다."
        : error.message;
      dom.wishFileFeedback.textContent = msg;
      dom.wishFileFeedback.className = "wish-feedback compact-feedback error";
    }
  });

  dom.wishAccountSelect.addEventListener("change", () => {
    state.wishStore.activeUid = dom.wishAccountSelect.value;
    saveWishStore();
    renderActiveAccountWishes();
    hooks.renderOwnedRoster?.();
  });

  dom.wishPoolFilter.addEventListener("change", () => {
    state.wishCurrentPage = 1;
    renderBannerCards();
    renderPulledShowcase();
    renderWishTimeline();
    renderWishHistoryTable();
  });
  dom.wishTypeFilter.addEventListener("change", () => {
    state.wishCurrentPage = 1;
    renderWishHistoryTable();
  });
  dom.wishSearch.addEventListener("input", () => {
    state.wishCurrentPage = 1;
    renderWishHistoryTable();
  });

  document.querySelectorAll(".rarity-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.selectedRankFilter = pill.dataset.rank || "";
      document.querySelectorAll(".rarity-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      state.wishCurrentPage = 1;
      renderWishHistoryTable();
    });
  });

  document.querySelectorAll(".pulled-mode-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.pulledViewMode = pill.dataset.pulledMode || "five";
      document.querySelectorAll(".pulled-mode-pill").forEach((p) => {
        p.setAttribute("aria-pressed", String(p === pill));
      });
      renderPulledShowcase();
    });
  });

  dom.wishPrevPage.addEventListener("click", () => {
    if (state.wishCurrentPage > 1) {
      state.wishCurrentPage -= 1;
      renderWishHistoryTable();
    }
  });
  dom.wishNextPage.addEventListener("click", () => {
    state.wishCurrentPage += 1;
    renderWishHistoryTable();
  });

  dom.exportUigfBtn.addEventListener("click", exportActiveUigf);
  dom.clearWishesBtn.addEventListener("click", clearActiveWishHistory);
}
