(() => {
  const canvas = document.getElementById("dotsCanvas");
  const ctx = canvas.getContext("2d");

  const newBtn = document.getElementById("dotsNew");
  const statusEl = document.getElementById("dotsStatus");

  const COLORS = {
    bg: "#EFF2F5",
    dots: ["#00677F", "#00AFAB", "#002F6C"],
    hint: "#002F6C"
  };

  let taps = 0;
  let colorIndex = 0;

  // Tegn i CSS-pixels
  let cssSize = 320;
  let dot = { x: 160, y: 160, r: 24 };

  // Spawn anim
  let animStart = 0;
  const ANIM_MS = 260;

  // Attract
  let attractOn = false;
  let attractStart = 0;
  const HINT_DELAY_MS = 3000;
  let rafId = 0;

  function fitCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    if (parentW > 0) cssSize = Math.min(360, parentW);

    canvas.style.width = cssSize + "px";
    canvas.style.height = cssSize + "px";
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clear() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, cssSize, cssSize);
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function setStatus() {
    statusEl.textContent = `Tryk: ${taps}`;
  }

  function spawnDot() {
    const margin = 18;
    const r = 24;

    dot = {
      r,
      x: Math.round(rand(margin + r, cssSize - margin - r)),
      y: Math.round(rand(margin + r, cssSize - margin - r))
    };

    animStart = performance.now();
    requestAnimationFrame(draw);
  }

  function drawHint() {
    ctx.save();
    ctx.fillStyle = COLORS.hint;
    ctx.globalAlpha = 0.9;
    ctx.font = "600 16px system-ui, -apple-system, Segoe UI, Roboto, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Tryk på prikken", cssSize / 2, cssSize - 28);
    ctx.restore();
  }

  function draw(t = 0) {
    clear();

    const p = animStart ? Math.min(1, (t - animStart) / ANIM_MS) : 1;

    let alpha = 0.35 + 0.65 * p;
    let scale = 0.98 + 0.02 * p;

    let drawHalo = false;
    let haloPulse = 0;

    if (attractOn) {
      const elapsed = (t - attractStart) / 1300; // ~2.6s cyklus
      const pulse = 0.5 - 0.5 * Math.cos(elapsed * Math.PI * 2);

      scale *= 1.0 + 0.06 * pulse;
      alpha *= 0.80 + 0.20 * pulse;

      drawHalo = true;
      haloPulse = pulse;
    }

    // Dot
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(dot.x, dot.y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, dot.r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.dots[colorIndex];
    ctx.fill();
    ctx.restore();

    // Halo ring
    if (drawHalo) {
      const haloR = dot.r + 10 + 6 * haloPulse;
      ctx.save();
      ctx.globalAlpha = 0.10 + 0.18 * haloPulse;
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.dots[colorIndex];
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, haloR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hint efter HINT_DELAY_MS i idle
    if (attractOn && (t - attractStart) >= HINT_DELAY_MS) drawHint();

    if (p < 1 || attractOn) rafId = requestAnimationFrame(draw);
    else rafId = 0;
  }

  function newGame() {
    taps = 0;
    colorIndex = 0;
    setStatus();
    spawnDot();
  }

  function startAttract() {
    if (attractOn) return;
    attractOn = true;
    attractStart = performance.now();

    // gør pulsen synlig med det samme (maskér ikke af spawn)
    animStart = 0;

    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;

    rafId = requestAnimationFrame(draw);
  }

  function stopAttract() {
    if (!attractOn) return;
    attractOn = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    requestAnimationFrame(draw);
  }

  function canvasPointFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onTap(e) {
    const p = canvasPointFromEvent(e);

    if (dist(p, dot) <= dot.r) {
      taps += 1;
      setStatus();
      colorIndex = (colorIndex + 1) % COLORS.dots.length;
      spawnDot();
    }
  }

  canvas.addEventListener(
    "pointerdown",
    e => {
      e.preventDefault();
      onTap(e);
    },
    { passive: false }
  );

  newBtn.addEventListener("click", () => {
    stopAttract();
    newGame();
  });

  window.addEventListener("resize", () => {
    fitCanvas();
    requestAnimationFrame(draw);
  });

  // idle events fra ui.js
  document.addEventListener("idle-enter", e => {
    if (e.detail?.viewId === "dotsView") startAttract();
  });

  document.addEventListener("idle-exit", e => {
    if (e.detail?.viewId === "dotsView") stopAttract();
  });

  // long idle -> soft reset
  document.addEventListener("idle-long", e => {
    if (e.detail?.viewId !== "dotsView") return;
    stopAttract();
    newGame();
  });

  fitCanvas();
  newGame();
})();

document.addEventListener("view-hide", (e) => {
  if (e.detail?.viewId !== "dotsView") return;
  stopAttract();
});

document.addEventListener("view-show", (e) => {
  if (e.detail?.viewId !== "dotsView") return;
  fitCanvas();
  requestAnimationFrame(draw);
});

document.addEventListener("view-hide", (e) => {
  if (e.detail?.viewId !== "dotsView") return;
  stopAttract();
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
});

document.addEventListener("view-show", (e) => {
  if (e.detail?.viewId !== "dotsView") return;
  fitCanvas();
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  requestAnimationFrame(draw);
});
