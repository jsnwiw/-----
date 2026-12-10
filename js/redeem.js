/**
 * 리딤코드(교환 코드) 관리 모듈
 * - 상시 코드, 외부 API(ennead.cc)에서 가져온 최신 활성 코드, 사용자가 직접 추가한 코드를 병합·표시하고
 *   복사, 공식 입력 페이지 이동, 사용 완료 체크 및 모달 제어를 담당합니다.
 */
import { PERMANENT_REDEEM_CODES } from "./constants.js";
import { dom, setCloudFeedback } from "./dom.js";
import { hooks, loadRedeemState, saveRedeemState, state } from "./state.js";
import { detailElement } from "./utils.js";

/**
 * 상시(우선순위 1) < 최신 API(우선순위 2) < 사용자 추가(우선순위 3) 순으로 중복 코드를 병합하고,
 * 미사용 코드를 먼저 배치한 뒤 우선순위 내림차순으로 정렬해 반환합니다.
 */
export function getMergedRedeemEntries() {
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
  state.redeemState.cachedLive.forEach((c) => addEntry({ ...c, source: "최신" }, 2));
  state.redeemState.customCodes.forEach((c) => addEntry({ ...c, custom: true, source: "직접 추가" }, 3));

  const usedSet = new Set(state.redeemState.usedCodes.map((c) => String(c).toUpperCase()));
  return [...byCode.values()]
    .map((entry) => ({ ...entry, used: usedSet.has(entry.code) }))
    .sort((a, b) => Number(a.used) - Number(b.used) || b.priority - a.priority);
}

/**
 * 병합된 리딤코드 목록을 모달 리스트 DOM에 렌더링하고 복사/공식 입력/사용 완료/삭제 버튼 이벤트를 바인딩합니다.
 */
export function renderRedeemList() {
  if (!dom.redeemList) return;
  const entries = getMergedRedeemEntries();
  if (dom.redeemStatus) {
    dom.redeemStatus.textContent = state.redeemState.fetchedAt
      ? `총 ${entries.length}개 코드 · 최근 확인 ${new Date(state.redeemState.fetchedAt).toLocaleTimeString("ko-KR")}`
      : `총 ${entries.length}개 코드 (상시 + 직접 추가)`;
  }

  dom.redeemList.replaceChildren(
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
          setCloudFeedback(dom.redeemFeedback, `코드 ${entry.code} 를 복사했습니다! 공식 페이지에 바로 붙여넣으세요.`, "success");
        } catch {
          setCloudFeedback(dom.redeemFeedback, `코드를 직접 복사해 주세요: ${entry.code}`, "");
        }
      });

      const giftLink = detailElement("a", "cream-pill-btn compact-pill", "입력 ↗");
      giftLink.href = `https://genshin.hoyoverse.com/ko/gift?code=${encodeURIComponent(entry.code)}`;
      giftLink.target = "_blank";
      giftLink.rel = "noreferrer";

      const usedBtn = detailElement("button", "cream-pill-btn compact-pill", entry.used ? "↩ 되돌리기" : "✓ 사용함");
      usedBtn.type = "button";
      usedBtn.addEventListener("click", () => {
        const set = new Set(state.redeemState.usedCodes.map((c) => String(c).toUpperCase()));
        if (set.has(entry.code)) set.delete(entry.code);
        else set.add(entry.code);
        state.redeemState.usedCodes = [...set];
        saveRedeemState();
        renderRedeemList();
      });

      actions.append(copyBtn, giftLink, usedBtn);

      if (entry.custom) {
        const delBtn = detailElement("button", "cream-pill-btn danger-pill compact-pill", "삭제");
        delBtn.type = "button";
        delBtn.addEventListener("click", () => {
          state.redeemState.customCodes = state.redeemState.customCodes.filter(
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

/**
 * 외부 API에서 최신 활성 리딤코드 목록을 조회(6초 타임아웃)해 로컬 상태에 캐싱하고 목록을 다시 그립니다.
 */
export async function fetchLiveRedeemCodes({ silent = false } = {}) {
  if (dom.redeemRefreshBtn) dom.redeemRefreshBtn.disabled = true;
  if (!silent && dom.redeemStatus) dom.redeemStatus.textContent = "최신 리딤코드를 불러오는 중...";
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
    state.redeemState.cachedLive = active
      .filter((item) => item?.code)
      .map((item) => ({
        code: String(item.code).trim().toUpperCase(),
        rewards: Array.isArray(item.rewards) ? item.rewards.map(String) : []
      }));
    state.redeemState.fetchedAt = new Date().toISOString();
    saveRedeemState();
    renderRedeemList();
    if (!silent) {
      setCloudFeedback(dom.redeemFeedback, `최신 활성 코드 ${state.redeemState.cachedLive.length}개를 확인했습니다.`, "success");
    }
  } catch {
    renderRedeemList();
    if (!silent) {
      setCloudFeedback(dom.redeemFeedback, "외부 코드 서버에 연결할 수 없어 상시/저장된 코드만 표시합니다.", "");
    }
  } finally {
    clearTimeout(timer);
    if (dom.redeemRefreshBtn) dom.redeemRefreshBtn.disabled = false;
  }
}

/**
 * 리딤코드 모달을 열고 저장된 상태를 불러온 뒤 최신 코드를 백그라운드로 새로고침합니다.
 */
export function openRedeemDialog({ updateHash = true } = {}) {
  hooks.closeAllModalsExcept?.(dom.redeemDialog);
  loadRedeemState();
  setCloudFeedback(dom.redeemFeedback, "", "");
  renderRedeemList();
  fetchLiveRedeemCodes({ silent: true });
  if (dom.redeemDialog && !dom.redeemDialog.open) {
    dom.redeemDialog.showModal();
  }
  if (updateHash && window.location.hash !== "#redeem") {
    history.replaceState(null, "", "#redeem");
  }
}

/**
 * 리딤코드 모달을 닫고 URL 해시를 기본 기원 탭(`#wishes`)으로 되돌립니다.
 */
export function closeRedeemDialog() {
  if (dom.redeemDialog && dom.redeemDialog.open) {
    dom.redeemDialog.close();
  }
  if (window.location.hash === "#redeem") {
    history.replaceState(null, "", "#wishes");
  }
}

/**
 * 리딤코드 버튼, 모달 닫기/바깥 클릭/ESC, 새로고침 및 사용자 코드 추가 폼 이벤트를 바인딩합니다.
 */
export function bindRedeemEvents() {
  dom.openRedeemBtn?.addEventListener("click", () => openRedeemDialog());
  dom.redeemDialogClose?.addEventListener("click", closeRedeemDialog);
  dom.redeemDialog?.addEventListener("click", (event) => {
    if (event.target === dom.redeemDialog) closeRedeemDialog();
  });
  dom.redeemDialog?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeRedeemDialog();
  });
  dom.redeemRefreshBtn?.addEventListener("click", () => fetchLiveRedeemCodes({ silent: false }));
  dom.redeemAddForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const rawCodes = (dom.redeemCustomCodeInput?.value || "")
      .split(/[\s,;]+/)
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^[A-Z0-9]{4,32}$/.test(c));
    if (rawCodes.length === 0) {
      setCloudFeedback(dom.redeemFeedback, "영문·숫자 4~32자 리딤코드를 입력해 주세요.", "error");
      dom.redeemCustomCodeInput?.focus();
      return;
    }
    loadRedeemState();
    const rewardNote = (dom.redeemCustomRewardInput?.value || "").trim();
    const rewards = rewardNote ? [rewardNote] : [];
    rawCodes.forEach((code) => {
      const existingIdx = state.redeemState.customCodes.findIndex((c) => String(c.code || "").toUpperCase() === code);
      const entry = { code, rewards };
      if (existingIdx >= 0) state.redeemState.customCodes[existingIdx] = entry;
      else state.redeemState.customCodes.unshift(entry);
    });
    saveRedeemState();
    if (dom.redeemCustomCodeInput) dom.redeemCustomCodeInput.value = "";
    if (dom.redeemCustomRewardInput) dom.redeemCustomRewardInput.value = "";
    renderRedeemList();
    setCloudFeedback(dom.redeemFeedback, `${rawCodes.length}개의 리딤코드를 추가했습니다!`, "success");
  });
}
