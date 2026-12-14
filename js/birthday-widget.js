/**
 * 캐릭터 생일 위젯 모듈
 * - 도감 데이터에서 오늘 생일인 캐릭터 또는 가장 임박한 다가오는 생일 캐릭터를 찾아 대시보드 카드에 표시합니다.
 */
import { attachImageWithFallback, openCharacter } from "./characters.js";
import { dom } from "./dom.js";
import { state } from "./state.js";
import { elementSlugFromVision } from "./utils.js";

/**
 * 전체 캐릭터 목록을 순회해 오늘 생일(`todayList`)과 가장 가까운 다가오는 생일(`upcomingList`)을 추출합니다.
 * 여행자(10000005, 10000007) 및 중복 baseId는 제외하며, UTC 자정 기준으로 D-day를 계산합니다.
 */
export function resolveBirthdayHighlights(characters = state.characters, nowDate = new Date()) {
  if (!Array.isArray(characters) || characters.length === 0) {
    return { todayList: [], upcomingList: [], nextDaysUntil: null };
  }

  const nowUtcMidnight = Date.UTC(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  const nowYear = nowDate.getFullYear();
  const seen = new Set();
  const entries = [];

  characters.forEach((char) => {
    if (!char) return;
    const baseId = String(char.baseId || String(char.id || "").split("-")[0]);
    if (!baseId || baseId === "10000005" || baseId === "10000007" || seen.has(baseId)) return;
    seen.add(baseId);

    const bday = Array.isArray(char.birthday) ? char.birthday : null;
    if (!bday || bday.length !== 2) return;
    const month = Number(bday[0]);
    const day = Number(bday[1]);
    if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1 || day > 31) return;

    // 올해 생일이 이미 지났다면 내년 생일을 목표로 D-day 계산
    let targetUtc = Date.UTC(nowYear, month - 1, day);
    if (targetUtc < nowUtcMidnight) {
      targetUtc = Date.UTC(nowYear + 1, month - 1, day);
    }
    const daysUntil = Math.round((targetUtc - nowUtcMidnight) / 86400000);
    entries.push({ char, month, day, daysUntil });
  });

  const todayList = entries.filter((e) => e.daysUntil === 0).map((e) => e.char);
  const futureEntries = entries.filter((e) => e.daysUntil > 0).sort((a, b) => a.daysUntil - b.daysUntil);
  const nextDaysUntil = futureEntries.length ? futureEntries[0].daysUntil : null;
  const upcomingList = nextDaysUntil !== null
    ? futureEntries.filter((e) => e.daysUntil === nextDaysUntil).map((e) => e.char)
    : [];

  return { todayList, upcomingList, nextDaysUntil };
}

/**
 * 생일 하이라이트 결과를 바탕으로 위젯 배지, 캐릭터명(원소 색상), 아바타 및 클릭 상세 모달 동작을 렌더링합니다.
 */
export function renderBirthdayWidget() {
  if (!dom.birthdayCard || !dom.birthdayBadge || !dom.birthdayName || !dom.birthdayMeta) return;
  const { todayList, upcomingList, nextDaysUntil } = resolveBirthdayHighlights();
  const targetList = todayList.length > 0 ? todayList : upcomingList;

  if (targetList.length === 0) {
    dom.birthdayBadge.textContent = "🎂 캐릭터 생일 정보";
    dom.birthdayBadge.className = "birthday-badge";
    dom.birthdayName.textContent = "도감 불러오는 중...";
    dom.birthdayMeta.textContent = "Yatta API에서 캐릭터 생일 정보를 가져옵니다";
    dom.birthdayCard.classList.remove("is-clickable");
    dom.birthdayCard.removeAttribute("tabindex");
    dom.birthdayCard.removeAttribute("role");
    dom.birthdayCard.removeAttribute("aria-label");
    dom.birthdayCard.onclick = null;
    dom.birthdayCard.onkeydown = null;
    return;
  }

  const primary = targetList[0];
  const [m, d] = primary.birthday;
  dom.birthdayBadge.textContent = todayList.length > 0
    ? "🎂 오늘의 생일!"
    : `🎂 다가오는 생일 · D-${nextDaysUntil}`;
  dom.birthdayBadge.className = todayList.length > 0 ? "birthday-badge is-today" : "birthday-badge";

  dom.birthdayName.textContent = targetList.map((c) => c.rawName || c.name).join(" · ");
  dom.birthdayName.classList.add("element-name");
  const elSlug = elementSlugFromVision(primary.vision);
  if (elSlug) dom.birthdayName.dataset.element = elSlug;
  else delete dom.birthdayName.dataset.element;
  const metaParts = [
    `${m}월 ${d}일`,
    primary.vision || "",
    primary.nation || ""
  ].filter(Boolean);
  dom.birthdayMeta.textContent = metaParts.join(" · ");

  if (dom.birthdayAvatar) {
    dom.birthdayAvatar.replaceChildren();
    const candidates = [primary.smallIcon, primary.image].filter(Boolean);
    if (candidates.length) {
      const img = document.createElement("img");
      img.alt = primary.rawName || primary.name;
      img.loading = "lazy";
      attachImageWithFallback(img, candidates, () => {
        dom.birthdayAvatar.textContent = "✦";
      });
      dom.birthdayAvatar.append(img);
    } else {
      dom.birthdayAvatar.textContent = "✦";
    }
  }

  dom.birthdayCard.classList.add("is-clickable");
  dom.birthdayCard.tabIndex = 0;
  dom.birthdayCard.setAttribute("role", "button");
  dom.birthdayCard.setAttribute("aria-label", `${primary.rawName || primary.name} 캐릭터 정보 보기`);
  dom.birthdayCard.onclick = () => openCharacter(primary);
  dom.birthdayCard.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCharacter(primary);
    }
  };
}
