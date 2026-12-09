import { THEME_STORAGE_KEY } from "./constants.js";
import { dom } from "./dom.js";
import { state } from "./state.js";

export function getResolvedTheme(pref) {
  if (pref === "dark" || pref === "light") return pref;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemePreference(pref, { persist = false } = {}) {
  state.themePreference = ["light", "dark", "system"].includes(pref) ? pref : "light";
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.themePreference);
    } catch {
      // Ignore storage quota restrictions
    }
  }
  const resolved = getResolvedTheme(state.themePreference);
  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", resolved === "dark" ? "#0b1422" : "#182d49");

  if (dom.themeToggleIcon) dom.themeToggleIcon.textContent = resolved === "dark" ? "☀" : "🌙";
  if (dom.themeToggleBtn) {
    dom.themeToggleBtn.setAttribute("aria-pressed", String(resolved === "dark"));
    dom.themeToggleBtn.title = resolved === "dark" ? "라이트 모드(양피지)로 전환" : "다크 모드(별밤 티바트)로 전환";
  }
  document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", String(pill.dataset.themePref === state.themePreference));
  });
}

export function initThemeSupport() {
  let saved = "light";
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (["light", "dark", "system"].includes(raw)) saved = raw;
  } catch {
    // Ignore storage read failure
  }
  applyThemePreference(saved, { persist: false });
  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => {
    if (state.themePreference === "system") applyThemePreference("system", { persist: false });
  });
}

export function bindThemeEvents() {
  dom.themeToggleBtn?.addEventListener("click", () => {
    const next = getResolvedTheme(state.themePreference) === "dark" ? "light" : "dark";
    applyThemePreference(next, { persist: true });
  });
  document.querySelectorAll(".settings-theme-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      applyThemePreference(pill.dataset.themePref || "light", { persist: true });
    });
  });
}
