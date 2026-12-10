// Unified themed select dropdown controller across main views and modals.
const instances = new WeakMap();
const trackedSelects = new Set();

let valueHookInstalled = false;
let activeMenuState = null;

function createChevronSvg() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "teyvat-select-chevron");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M4.2 6.2 8 10l3.8-3.8");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

function installSelectValueHook() {
  if (valueHookInstalled) return;
  const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  if (!desc || !desc.get || !desc.set) return;
  valueHookInstalled = true;
  Object.defineProperty(HTMLSelectElement.prototype, "value", {
    configurable: true,
    enumerable: desc.enumerable,
    get() {
      return desc.get.call(this);
    },
    set(next) {
      desc.set.call(this, next);
      const inst = instances.get(this);
      if (inst) inst.sync();
    }
  });
}

function closeActiveMenu({ restoreFocus = false } = {}) {
  if (!activeMenuState) return;
  const { menu, trigger, host, onDocPointerDown, onKeyDown, onViewportChange } = activeMenuState;
  activeMenuState = null;

  trigger.setAttribute("aria-expanded", "false");
  trigger.classList.remove("is-open");
  menu.classList.remove("is-open");

  document.removeEventListener("pointerdown", onDocPointerDown, true);
  document.removeEventListener("keydown", onKeyDown, true);
  window.removeEventListener("resize", onViewportChange);
  window.removeEventListener("scroll", onViewportChange, true);

  try {
    if (typeof menu.hidePopover === "function" && menu.matches(":popover-open")) {
      menu.hidePopover();
    }
  } catch {
    // ignore popover close errors if already detached
  }
  if (menu.parentNode === host || menu.parentNode) {
    menu.remove();
  }
  if (restoreFocus && trigger.isConnected) {
    trigger.focus();
  }
}

function resolveOptionLabel(select) {
  const selected = select.options[select.selectedIndex];
  if (selected) return selected.textContent.trim();
  if (select.options.length > 0) return select.options[0].textContent.trim();
  return "선택";
}

function getAccessibleLabel(select) {
  if (select.getAttribute("aria-label")) return select.getAttribute("aria-label");
  const label = select.closest("label");
  if (!label) return "";
  const titleSpan = label.querySelector(".sr-only, :scope > span");
  return titleSpan ? titleSpan.textContent.trim() : "";
}

function buildSelectBox(select) {
  const parent = select.parentElement;
  if (!parent) return null;

  const isField = parent.classList.contains("cloud-field");
  let box;
  if (isField) {
    box = document.createElement("div");
    box.className = "teyvat-select-box teyvat-select-field-box";
    parent.insertBefore(box, select);
    box.appendChild(select);
  } else {
    box = parent;
    box.classList.add("teyvat-select-box");
    if (parent.classList.contains("uid-select-wrap") || parent.classList.contains("compact-select")) {
      box.classList.add("teyvat-select-compact");
    }
  }

  select.classList.add("teyvat-native-select");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "teyvat-select-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  const accLabel = getAccessibleLabel(select);
  if (accLabel) trigger.setAttribute("aria-label", accLabel);

  const labelEl = document.createElement("span");
  labelEl.className = "teyvat-select-label";
  const chevron = createChevronSvg();
  trigger.append(labelEl, chevron);
  box.appendChild(trigger);

  return { box, trigger, labelEl };
}

function positionMenu(menu, trigger, useFixedViewport) {
  const triggerRect = trigger.getBoundingClientRect();
  const minW = Math.max(triggerRect.width, 150);
  const maxW = Math.min(window.innerWidth - 16, Math.max(minW + 48, 320));

  menu.style.minWidth = `${Math.round(minW)}px`;
  menu.style.maxWidth = `${Math.round(maxW)}px`;

  // Measure natural menu height after attaching
  const menuRect = menu.getBoundingClientRect();
  const menuHeight = Math.min(menuRect.height || 260, Math.round(window.innerHeight * 0.44));
  const menuWidth = Math.min(Math.max(menuRect.width || minW, minW), maxW);

  const spaceBelow = window.innerHeight - triggerRect.bottom - 10;
  const spaceAbove = triggerRect.top - 10;
  const openUp = spaceBelow < Math.min(menuHeight, 180) && spaceAbove > spaceBelow;

  let top = openUp
    ? Math.max(8, triggerRect.top - menuHeight - 6)
    : Math.min(window.innerHeight - menuHeight - 8, triggerRect.bottom + 6);
  let left = triggerRect.left;
  if (left + menuWidth > window.innerWidth - 8) {
    left = triggerRect.right - menuWidth;
  }
  left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));

  if (!useFixedViewport && menu.offsetParent && menu.offsetParent !== document.body) {
    const parentRect = menu.offsetParent.getBoundingClientRect();
    top -= parentRect.top;
    left -= parentRect.left;
  }

  menu.classList.toggle("is-above", openUp);
  menu.style.top = `${Math.round(top)}px`;
  menu.style.left = `${Math.round(left)}px`;
}

function enhanceSelect(select) {
  if (!select || instances.has(select)) return;
  const created = buildSelectBox(select);
  if (!created) return;
  const { box, trigger, labelEl } = created;

  const sync = () => {
    labelEl.textContent = resolveOptionLabel(select);
    const disabled = select.disabled || select.options.length === 0;
    trigger.disabled = disabled;
    box.classList.toggle("is-disabled", disabled);

    if (activeMenuState && activeMenuState.select === select) {
      const currentVal = select.value;
      activeMenuState.menu.querySelectorAll(".teyvat-select-option").forEach((optBtn) => {
        const selected = optBtn.dataset.value === currentVal;
        optBtn.setAttribute("aria-selected", String(selected));
      });
    }
  };

  const openMenu = () => {
    if (trigger.disabled) return;
    if (activeMenuState && activeMenuState.select === select) {
      closeActiveMenu({ restoreFocus: true });
      return;
    }
    closeActiveMenu();
    sync();

    const menu = document.createElement("div");
    menu.className = "teyvat-select-menu";
    menu.setAttribute("role", "listbox");
    const accLabel = getAccessibleLabel(select);
    if (accLabel) menu.setAttribute("aria-label", accLabel);
    if (box.classList.contains("teyvat-select-compact")) {
      menu.classList.add("is-compact");
    }

    const currentVal = select.value;
    let activeOptBtn = null;
    Array.from(select.options).forEach((opt) => {
      const optBtn = document.createElement("button");
      optBtn.type = "button";
      optBtn.className = "teyvat-select-option";
      optBtn.setAttribute("role", "option");
      optBtn.dataset.value = opt.value;
      optBtn.disabled = opt.disabled;
      const isSelected = opt.value === currentVal;
      optBtn.setAttribute("aria-selected", String(isSelected));

      const textSpan = document.createElement("span");
      textSpan.className = "teyvat-select-option-text";
      textSpan.textContent = opt.textContent.trim();

      const markSpan = document.createElement("span");
      markSpan.className = "teyvat-select-option-mark";
      markSpan.setAttribute("aria-hidden", "true");
      markSpan.textContent = "✦";

      optBtn.append(textSpan, markSpan);
      optBtn.addEventListener("click", () => {
        if (opt.disabled) return;
        const changed = select.value !== opt.value;
        select.value = opt.value;
        sync();
        closeActiveMenu({ restoreFocus: true });
        if (changed) {
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });

      if (isSelected) activeOptBtn = optBtn;
      menu.appendChild(optBtn);
    });

    const openDialog = select.closest("dialog[open]");
    const canPopover = typeof menu.showPopover === "function";
    const host = canPopover ? document.body : (openDialog || document.body);
    if (canPopover) {
      menu.popover = "manual";
    }
    host.appendChild(menu);
    if (canPopover) {
      try {
        menu.showPopover();
      } catch {
        // Fallback if popover API rejects in embedded environment
      }
    }

    positionMenu(menu, trigger, canPopover || !openDialog);
    trigger.setAttribute("aria-expanded", "true");
    trigger.classList.add("is-open");

    requestAnimationFrame(() => {
      menu.classList.add("is-open");
      if (activeOptBtn) {
        activeOptBtn.scrollIntoView({ block: "nearest" });
      }
    });

    const optionButtons = Array.from(menu.querySelectorAll(".teyvat-select-option:not(:disabled)"));
    const moveFocus = (delta) => {
      if (!optionButtons.length) return;
      const focusedIdx = optionButtons.indexOf(document.activeElement);
      let nextIdx = focusedIdx === -1 ? optionButtons.indexOf(activeOptBtn) : focusedIdx;
      if (nextIdx < 0) nextIdx = 0;
      else nextIdx = (nextIdx + delta + optionButtons.length) % optionButtons.length;
      optionButtons[nextIdx]?.focus();
    };

    const openedAt = Date.now();
    const ownerLabel = select.closest("label");
    const onDocPointerDown = (ev) => {
      if (menu.contains(ev.target) || box.contains(ev.target) || (ownerLabel && ownerLabel.contains(ev.target))) return;
      closeActiveMenu();
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeActiveMenu({ restoreFocus: true });
      } else if (ev.key === "ArrowDown") {
        ev.preventDefault();
        moveFocus(1);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        moveFocus(-1);
      } else if (ev.key === "Home") {
        ev.preventDefault();
        optionButtons[0]?.focus();
      } else if (ev.key === "End") {
        ev.preventDefault();
        optionButtons[optionButtons.length - 1]?.focus();
      }
    };
    const onViewportChange = (ev) => {
      if (ev.type === "scroll") {
        if (Date.now() - openedAt < 180) return;
        if (ev.target && menu.contains(ev.target)) return;
      }
      closeActiveMenu();
    };

    document.addEventListener("pointerdown", onDocPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);

    activeMenuState = { select, menu, trigger, host, onDocPointerDown, onKeyDown, onViewportChange };
  };

  trigger.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openMenu();
  });

  trigger.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      if (!activeMenuState || activeMenuState.select !== select) {
        openMenu();
      }
    }
  });

  // Prevent browser native popup if parent <label> activates hidden select
  select.addEventListener("mousedown", (ev) => ev.preventDefault());
  select.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    trigger.focus();
    openMenu();
  });
  select.addEventListener("change", sync);

  const observer = new MutationObserver(sync);
  observer.observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });

  const inst = { select, trigger, box, sync };
  instances.set(select, inst);
  trackedSelects.add(inst);
  sync();
}

export function syncAllCustomSelects() {
  trackedSelects.forEach((inst) => inst.sync());
}

export function initCustomSelects() {
  installSelectValueHook();
  document.querySelectorAll("select").forEach((sel) => enhanceSelect(sel));
  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.addEventListener("close", () => {
      if (activeMenuState && dlg.contains(activeMenuState.select)) {
        closeActiveMenu();
      }
    });
  });
  syncAllCustomSelects();
}
