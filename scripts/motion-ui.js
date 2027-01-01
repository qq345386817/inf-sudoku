(() => {
  "use strict";

  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isReduced = () => reducedQuery.matches;

  /* 8. Bézier Easing (gre/bezier-easing): Newton-Raphson + subdivision solver */
  function createBezierEasing(x1, y1, x2, y2) {
    if (x1 === y1 && x2 === y2) return (t) => t;
    const calcA = (a1, a2) => 1 - 3 * a2 + 3 * a1;
    const calcB = (a1, a2) => 3 * a2 - 6 * a1;
    const calcC = (a1) => 3 * a1;
    const calcBezier = (t, a1, a2) => ((calcA(a1, a2) * t + calcB(a1, a2)) * t + calcC(a1)) * t;
    const getSlope = (t, a1, a2) => 3 * calcA(a1, a2) * t * t + 2 * calcB(a1, a2) * t + calcC(a1);

    return function ease(x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i += 1) {
        const slope = getSlope(t, x1, x2);
        if (Math.abs(slope) < 1e-6) break;
        const currentX = calcBezier(t, x1, x2) - x;
        t -= currentX / slope;
      }
      t = Math.max(0, Math.min(1, t));
      return calcBezier(t, y1, y2);
    };
  }

  /* 3. NumberFlow: per-digit vertical rolling odometer with steady tabular-nums */
  function renderNumberFlow(element, nextValue) {
    if (!element) return;
    const text = String(nextValue);
    if (isReduced()) {
      element.textContent = text;
      element.dataset.nfValue = text;
      return;
    }

    const prevText = element.dataset.nfValue ?? "";
    if (prevText === text && element.classList.contains("nf-root")) return;
    element.dataset.nfValue = text;

    if (!element.classList.contains("nf-root")) {
      element.classList.add("nf-root");
      element.textContent = "";
    }

    const chars = [...text];
    while (element.children.length > chars.length) {
      element.lastElementChild.remove();
    }

    chars.forEach((char, index) => {
      const isDigit = /^[0-9]$/.test(char);
      let slot = element.children[index];
      if (!slot) {
        slot = document.createElement("span");
        slot.className = isDigit ? "nf-slot" : "nf-slot nf-static";
        const span = document.createElement("span");
        span.className = "nf-char";
        span.textContent = char;
        slot.append(span);
        element.append(slot);
        return;
      }

      slot.className = isDigit ? "nf-slot" : "nf-slot nf-static";
      const current = slot.querySelector(".nf-char:not(.nf-exit)");
      const oldChar = current ? current.textContent : "";
      if (oldChar === char) return;

      if (!isDigit) {
        slot.textContent = "";
        const span = document.createElement("span");
        span.className = "nf-char";
        span.textContent = char;
        slot.append(span);
        return;
      }

      slot.querySelectorAll(".nf-exit").forEach((el) => el.remove());
      if (current) {
        current.classList.remove("nf-enter");
        current.classList.add("nf-exit");
        window.setTimeout(() => current.remove(), 270);
      }

      const incoming = document.createElement("span");
      incoming.className = "nf-char nf-enter";
      incoming.textContent = char;
      slot.append(incoming);
    });
  }

  /* 1. Liquid Glass: shared SVG lens filter + pointer-tracked specular rim */
  function initLiquidGlass() {
    if (!document.getElementById("lp-liquid-glass-lens")) {
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;";
      svg.innerHTML = `<defs><filter id="lp-liquid-glass-lens"><feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="7" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
      document.body.append(svg);
    }

    const targets = document.querySelectorAll(".lp-demo, .lp-theme-glass, .board-frame");
    targets.forEach((el) => {
      el.classList.add("lp-liquid-glass");
      if (isReduced()) return;
      let raf = 0;
      el.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = el.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        if (!raf) {
          raf = requestAnimationFrame(() => {
            raf = 0;
            el.style.setProperty("--glass-x", `${x.toFixed(1)}%`);
            el.style.setProperty("--glass-y", `${y.toFixed(1)}%`);
          });
        }
      }, { passive: true });
    });
  }

  /* 2. Motion: FLIP spring sliding pill indicator for tabs & difficulty bar */
  function initSlidingTabs() {
    const containers = document.querySelectorAll(".lp-theme-tabs, .lp-device-tabs, .difficulty-control");
    containers.forEach((container) => {
      if (container.dataset.motionTabs) return;
      container.dataset.motionTabs = "true";
      const indicator = document.createElement("span");
      indicator.className = "lp-tab-indicator";
      indicator.setAttribute("aria-hidden", "true");
      container.prepend(indicator);

      const update = () => {
        const active = container.querySelector('[aria-selected="true"], [aria-pressed="true"]');
        if (!active) {
          indicator.style.opacity = "0";
          return;
        }
        const cRect = container.getBoundingClientRect();
        const aRect = active.getBoundingClientRect();
        if (aRect.width === 0) return;
        const left = aRect.left - cRect.left + container.scrollLeft;
        const top = aRect.top - cRect.top + container.scrollTop;
        indicator.style.opacity = "1";
        indicator.style.width = `${aRect.width}px`;
        indicator.style.height = `${aRect.height}px`;
        indicator.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      };

      const observer = new MutationObserver(() => requestAnimationFrame(update));
      observer.observe(container, { attributes: true, subtree: true, attributeFilter: ["aria-selected", "aria-pressed"] });
      if ("ResizeObserver" in window) {
        new ResizeObserver(() => requestAnimationFrame(update)).observe(container);
      }
      window.addEventListener("resize", () => requestAnimationFrame(update), { passive: true });
      requestAnimationFrame(update);
    });
  }

  /* 4. dnd-kit: pointer drag-to-place from keypad onto Sudoku cells */
  function attachDigitDrag({ pad, buttonSelector, board, cellSelector, isEditable, getPeers, onDrop }) {
    if (!pad || !board || pad.dataset.dndReady) return;
    pad.dataset.dndReady = "true";

    let dragging = null;

    function clearHighlights() {
      board.querySelectorAll("[data-drag-over]").forEach((el) => el.removeAttribute("data-drag-over"));
      board.querySelectorAll("[data-drag-peer]").forEach((el) => el.removeAttribute("data-drag-peer"));
    }

    function cellAtPoint(x, y) {
      const el = document.elementFromPoint(x, y);
      if (!el) return null;
      const cell = el.closest(cellSelector);
      return cell && board.contains(cell) ? cell : null;
    }

    function highlightCell(cell) {
      clearHighlights();
      if (!cell) return;
      const idx = Number(cell.dataset.index ?? cell.dataset.cell);
      if (!Number.isFinite(idx) || !isEditable(idx)) return;
      cell.setAttribute("data-drag-over", "");
      if (getPeers) {
        const allCells = board.querySelectorAll(cellSelector);
        allCells.forEach((other) => {
          const otherIdx = Number(other.dataset.index ?? other.dataset.cell);
          if (otherIdx !== idx && getPeers(idx, otherIdx)) {
            other.setAttribute("data-drag-peer", "");
          }
        });
      }
    }

    pad.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const button = event.target.closest(buttonSelector);
      if (!button || button.disabled) return;
      const number = Number(button.dataset.number);
      if (!number) return;

      dragging = {
        number,
        button,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
        chip: null,
        lastCell: null
      };
    });

    window.addEventListener("pointermove", (event) => {
      if (!dragging || event.pointerId !== dragging.pointerId) return;
      const dx = event.clientX - dragging.startX;
      const dy = event.clientY - dragging.startY;
      if (!dragging.active) {
        if (Math.hypot(dx, dy) < 7) return;
        dragging.active = true;
        const chip = document.createElement("div");
        chip.className = "lp-drag-chip";
        chip.setAttribute("aria-hidden", "true");
        chip.textContent = String(dragging.number);
        document.body.append(chip);
        dragging.chip = chip;
      }

      dragging.chip.style.transform = `translate3d(${event.clientX - 26}px, ${event.clientY - 26}px, 0) scale(1.12)`;
      const targetCell = cellAtPoint(event.clientX, event.clientY);
      if (targetCell !== dragging.lastCell) {
        dragging.lastCell = targetCell;
        highlightCell(targetCell);
      }
    }, { passive: true });

    const finishDrag = (event, cancelled = false) => {
      if (!dragging || event.pointerId !== dragging.pointerId) return;
      const state = dragging;
      dragging = null;
      clearHighlights();

      if (!state.active) return;

      // Suppress the synthetic click right after a real drag drop.
      const suppressClick = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      state.button.addEventListener("click", suppressClick, { capture: true, once: true });
      window.setTimeout(() => state.button.removeEventListener("click", suppressClick, { capture: true }), 80);

      const targetCell = cancelled ? null : cellAtPoint(event.clientX, event.clientY);
      const targetIdx = targetCell ? Number(targetCell.dataset.index ?? targetCell.dataset.cell) : -1;
      const validDrop = targetCell && Number.isFinite(targetIdx) && isEditable(targetIdx);

      if (validDrop) {
        const rect = targetCell.getBoundingClientRect();
        state.chip.setAttribute("data-settling", "");
        state.chip.style.transform = `translate3d(${rect.left + rect.width / 2 - 26}px, ${rect.top + rect.height / 2 - 26}px, 0) scale(0.75)`;
        onDrop(targetIdx, state.number);
      } else {
        const origin = state.button.getBoundingClientRect();
        state.chip.setAttribute("data-settling", "");
        state.chip.style.transform = `translate3d(${origin.left + origin.width / 2 - 26}px, ${origin.top + origin.height / 2 - 26}px, 0) scale(0.7)`;
      }
      window.setTimeout(() => state.chip?.remove(), 250);
    };

    window.addEventListener("pointerup", (e) => finishDrag(e, false));
    window.addEventListener("pointercancel", (e) => finishDrag(e, true));
  }

  /* 6. React Bits: RTL-safe staggered headline reveal + calm ambient aurora */
  function initReactBits() {
    if (isReduced()) return;

    const lang = (document.documentElement.lang || "en").toLowerCase();
    const isRTL = document.documentElement.dir === "rtl" || lang.startsWith("ar");
    const isCJK = lang.startsWith("zh") || lang.startsWith("ja");

    document.querySelectorAll(".lp-hero h1, .game-controls h1").forEach((heading) => {
      if (heading.dataset.rbReady) return;
      heading.dataset.rbReady = "true";
      const fullText = heading.textContent.trim().replace(/\s+/g, " ");
      heading.setAttribute("aria-label", fullText);

      let tokenIndex = 0;
      const targets = heading.querySelectorAll(":scope > span").length
        ? [...heading.querySelectorAll(":scope > span")]
        : [heading];

      targets.forEach((lineEl) => {
        const raw = lineEl.textContent;
        lineEl.textContent = "";
        lineEl.setAttribute("aria-hidden", "true");

        let parts;
        if (isCJK && !isRTL && typeof Intl !== "undefined" && Intl.Segmenter) {
          const seg = new Intl.Segmenter(lang, { granularity: "grapheme" });
          parts = [...seg.segment(raw)].map((s) => s.segment);
        } else {
          // Word-level splitting preserves Arabic cursive shaping & Latin kerning.
          parts = raw.split(/(\s+)/).filter(Boolean);
        }

        parts.forEach((part) => {
          if (/^\s+$/.test(part)) {
            lineEl.append(document.createTextNode(part));
            return;
          }
          const span = document.createElement("span");
          span.className = "rb-token";
          span.style.setProperty("--rb-i", String(tokenIndex));
          span.textContent = part;
          lineEl.append(span);
          tokenIndex += 1;
        });
      });
    });

    const auroraHosts = document.querySelectorAll(".lp-duo, .lp-finale");
    if (auroraHosts.length && "IntersectionObserver" in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const layer = entry.target.querySelector(":scope > .lp-ambient-aurora");
          if (layer) layer.dataset.paused = entry.isIntersecting ? "false" : "true";
        });
      }, { threshold: 0.05 });

      auroraHosts.forEach((host) => {
        if (host.querySelector(":scope > .lp-ambient-aurora")) return;
        const layer = document.createElement("div");
        layer.className = "lp-ambient-aurora";
        layer.setAttribute("aria-hidden", "true");
        host.prepend(layer);
        obs.observe(host);
      });
    }
  }

  /* 5 & 7. Animate UI + Magic UI: Android APK download feedback & FAQ smooth reflow */
  function initMicroInteractions() {
    document.querySelectorAll("[data-apk-download]").forEach((link) => {
      link.addEventListener("click", () => {
        link.dataset.morph = "done";
        window.setTimeout(() => delete link.dataset.morph, 1800);
      });
    });
  }

  /* Privacy-safe anonymous first-party web telemetry (Cloudflare D1 via /v1/events) */
  function uuidV4() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  let webSessionId = null;
  function trackWebEvent(name, properties = {}) {
    try {
      if (location.hostname === "127.0.0.1" || location.hostname === "localhost") return;
      let installId = localStorage.getItem("infsudoku_web_install_id");
      if (!installId) {
        installId = uuidV4();
        localStorage.setItem("infsudoku_web_install_id", installId);
      }
      if (!webSessionId) webSessionId = uuidV4();
      const payload = JSON.stringify({
        schemaVersion: 1,
        appID: "infinity-sudoku",
        installationID: installId,
        sessionID: webSessionId,
        context: {
          appVersion: "1.4.0",
          buildNumber: "50",
          platform: "web",
          osVersion: (navigator.platform || "web").slice(0, 60),
          locale: (document.documentElement.lang || navigator.language || "en").slice(0, 32)
        },
        events: [{
          id: uuidV4(),
          name,
          occurredAt: new Date().toISOString(),
          properties
        }]
      });
      fetch("https://infsudoku-api.luopeike.com/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true
      }).catch(() => {});
    } catch {
      // Never block UI on telemetry errors.
    }
  }

  function boot() {
    initLiquidGlass();
    initSlidingTabs();
    initReactBits();
    initMicroInteractions();
    trackWebEvent("app_open", { source: location.pathname.includes("play") ? "web_play" : "web_home" });
  }

  window.InfSudokuMotion = {
    bezier: createBezierEasing,
    renderNumberFlow,
    attachDigitDrag,
    trackWebEvent
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
