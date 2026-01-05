/*
Idle / Attract policy:
- Idle after 3s
- Attract stops immediately on input
- No hard reset on idle
- Soft reset only after long idle (>= 2 min)
*/

(() => {
  // Idle policy
  const IDLE_DELAY_MS = 3000;      // 3 sek.
  const LONG_IDLE_MS = 120000;     // 2 min.

  const tabs = document.querySelectorAll(".tab");
  const views = document.querySelectorAll(".view");

  let activeViewId = null;
  let idleTimer = null;
  let longIdleTimer = null;
  let isIdle = false;
  let longIdleFired = false;

  function emit(type, viewId) {
    if (!viewId) return;
    document.dispatchEvent(new CustomEvent(type, { detail: { viewId } }));
  }

  function dispatchIdleEvent(type) {
    emit(type, activeViewId);
  }

  function enterIdle() {
    isIdle = true;
    dispatchIdleEvent("idle-enter");

    // Start long-idle timer
    longIdleFired = false;
    if (longIdleTimer) clearTimeout(longIdleTimer);

    longIdleTimer = setTimeout(() => {
      if (!isIdle || longIdleFired) return;
      longIdleFired = true;

      // enten:
      // dispatchIdleEvent("idle-long");
      // eller mere eksplicit:
      emit("idle-long", activeViewId);
    }, LONG_IDLE_MS);
  }

  function resetIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    if (longIdleTimer) clearTimeout(longIdleTimer);
    longIdleTimer = null;
    longIdleFired = false;

    if (isIdle) {
      isIdle = false;
      dispatchIdleEvent("idle-exit");
    }

    idleTimer = setTimeout(enterIdle, IDLE_DELAY_MS);
  }

  function showView(targetId) {
    const prevId = activeViewId;

    views.forEach(v => v.classList.toggle("hidden", v.id !== targetId));
    activeViewId = targetId;

    if (prevId && prevId !== targetId) emit("view-hide", prevId);
    emit("view-show", targetId);

    resetIdle();

    // For canvas-baserede spil, som måler parent width
    window.dispatchEvent(new Event("resize"));
  }

  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      showView(btn.dataset.view);
    });
  });

  // Global input -> reset idle
  ["pointerdown", "keydown", "touchstart"].forEach(evt => {
    window.addEventListener(evt, resetIdle, { passive: true });
  });

  // Kun blokér piletaster/space når Snake er aktiv
  window.addEventListener(
    "keydown",
    e => {
      if (activeViewId !== "snakeView") return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
    },
    { passive: false, capture: true }
  );

  // Init: find aktiv tab
  const initialTab = document.querySelector(".tab.active") || tabs[0];
  if (initialTab) showView(initialTab.dataset.view);
})();
