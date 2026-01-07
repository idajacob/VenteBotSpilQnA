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

  const EVENTS = Object.freeze({
    IDLE_ENTER: "idle-enter",
    IDLE_EXIT: "idle-exit",
    IDLE_LONG: "idle-long",
    VIEW_SHOW: "view-show",
    VIEW_HIDE: "view-hide"
  });

  // Optional: gør events tilgængelige for spillene
  window.EVENTS = EVENTS;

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
    dispatchIdleEvent(EVENTS.IDLE_ENTER);

    // Start long-idle timer
    longIdleFired = false;
    if (longIdleTimer) clearTimeout(longIdleTimer);

    longIdleTimer = setTimeout(() => {
      if (!isIdle || longIdleFired) return;
      longIdleFired = true;
      emit(EVENTS.IDLE_LONG, activeViewId);
    }, LONG_IDLE_MS);
  }

  function resetIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    if (longIdleTimer) clearTimeout(longIdleTimer);
    longIdleTimer = null;
    longIdleFired = false;

    if (isIdle) {
      isIdle = false;
      dispatchIdleEvent(EVENTS.IDLE_EXIT);
    }

    idleTimer = setTimeout(enterIdle, IDLE_DELAY_MS);
  }

  function showView(targetId) {
    const prevId = activeViewId;

    views.forEach(v => v.classList.toggle("hidden", v.id !== targetId));
    activeViewId = targetId;

    if (prevId && prevId !== targetId) emit(EVENTS.VIEW_HIDE, prevId);
    emit(EVENTS.VIEW_SHOW, targetId);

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
    (e) => {
      // Kun når Snake er aktivt, og kun for keys der typisk scroller siden
      if (activeViewId !== "snakeView") return;
  
      const isArrow = e.key.startsWith("Arrow");
      const isSpace = e.key === " ";
  
      if (isArrow || isSpace) e.preventDefault();
    },
    { passive: false }
  );
  

    // --- Page Visibility (A): stop alt når siden ikke er synlig ---
  document.addEventListener("visibilitychange", () => {
    if (!activeViewId) return;

    if (document.hidden) {
      // Stop timere så de ikke fyrer mens fanen er væk
      if (idleTimer) clearTimeout(idleTimer);
      if (longIdleTimer) clearTimeout(longIdleTimer);
      longIdleTimer = null;
      longIdleFired = false;

      // Hvis vi var idle, så sørg for at fortælle spillet at idle stopper
      if (isIdle) {
        isIdle = false;
        emit(EVENTS.IDLE_EXIT, activeViewId);
      }

      // Giv spillene samme signal som ved tab-skift
      emit(EVENTS.VIEW_HIDE, activeViewId);
      return;
    }

    // Fanen er tilbage
    emit(EVENTS.VIEW_SHOW, activeViewId);

    // Start idle-countdown forfra (så UX er forudsigelig)
    resetIdle();
  });

  // Init: find aktiv tab
  const initialTab = document.querySelector(".tab.active") || tabs[0];
  if (initialTab) showView(initialTab.dataset.view);
})();
