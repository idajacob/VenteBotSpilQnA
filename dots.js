(() => {
  const EVENTS = window.EVENTS || Object.freeze({
    IDLE_ENTER: "idle-enter",
    IDLE_EXIT: "idle-exit",
    IDLE_LONG: "idle-long",
    VIEW_SHOW: "view-show",
    VIEW_HIDE: "view-hide"
  });

  const canvas = document.getElementById("dotsCanvas");
  const ctx = canvas.getContext("2d");
  const newBtn = document.getElementById("dotsNew");
  const statusEl = document.getElementById("dotsStatus");

  const COLORS = {
    bg: "#0A0F14",
    dots: ["#00F2FF", "#FF2D55", "#AFFE00"],
    glow: "rgba(0, 242, 255, 0.5)"
  };

  let taps = 0;
  let colorIndex = 0;
  let cssSize = 420;
  let dot = { x: 160, y: 160, r: 28 };

  // Juice
  let combo = 0;
  let lastTapTime = 0;
  let particles = [];
  let bgPulse = 0;

  // Spawn anim
  let animStart = 0;
  const ANIM_MS = 300;

  // Attract
  let attractOn = false;
  let attractStart = 0;
  const HINT_DELAY_MS = 3000;

  let rafId = 0;

  function fitCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    if (parentW > 0) cssSize = Math.min(420, parentW);

    canvas.style.width = cssSize + "px";
    canvas.style.height = cssSize + "px";
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function shake() {
    const view = document.getElementById("dotsView");
    view.classList.remove("shake");
    void view.offsetWidth; // trigger reflow
    view.classList.add("shake");
  }

  function createParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 1.0,
        color
      });
    }
  }

  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function setStatus(perfect = false) {
    let html = `Points: ${taps}`;
    if (perfect) {
      html += ` <span style="color:var(--accent-tertiary); font-weight:900; margin-left:10px; text-shadow:var(--glow);">PERFECT!</span>`;
    } else if (combo > 1) {
      html += ` <span style="color:var(--accent-secondary); font-weight:800; margin-left:10px;">COMBO x${combo}!</span>`;
    }
    statusEl.innerHTML = html;
  }

  function spawnDot() {
    const margin = 30;
    const r = 28;
    dot = {
      r,
      x: Math.round(rand(margin + r, cssSize - margin - r)),
      y: Math.round(rand(margin + r, cssSize - margin - r))
    };
    animStart = performance.now();
  }

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function draw(t = 0) {
    // BG
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, cssSize, cssSize);

    // Dynamic BG Pulse
    if (bgPulse > 0) {
      ctx.fillStyle = `rgba(0, 242, 255, ${bgPulse * 0.1})`;
      ctx.fillRect(0, 0, cssSize, cssSize);
      bgPulse *= 0.9;
    }

    updateParticles();
    drawParticles();

    const p = animStart ? Math.min(1, (t - animStart) / ANIM_MS) : 1;
    let scale = (0.5 + 0.5 * p);
    let alpha = p;

    if (attractOn) {
      const elapsed = (t - attractStart) / 1000;
      const pulse = 0.5 - 0.5 * Math.cos(elapsed * Math.PI * 2);
      scale *= 1.0 + 0.1 * pulse;
    }

    // Dot Glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLORS.dots[colorIndex];

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(dot.x, dot.y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, dot.r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.dots[colorIndex];
    ctx.fill();
    ctx.restore();

    ctx.shadowBlur = 0;

    if (attractOn && (t - attractStart) >= HINT_DELAY_MS) {
      ctx.fillStyle = "#fff";
      ctx.font = "700 18px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TRYK PÅ CIRKLEN!", cssSize / 2, cssSize - 30);
    }

    rafId = requestAnimationFrame(draw);
  }

  function onTap(e) {
    const rect = canvas.getBoundingClientRect();
    const p = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    const d = dist(p, dot);
    if (d <= dot.r) {
      const isPerfect = d < dot.r * 0.35;
      const now = performance.now();

      if (now - lastTapTime < 1000) combo++;
      else combo = 1;

      lastTapTime = now;
      const points = combo * (isPerfect ? 2 : 1);
      taps += points;
      bgPulse = isPerfect ? 2.0 : 1.0;

      if (combo > 5 || isPerfect) shake();

      createParticles(dot.x, dot.y, isPerfect ? "#FFFFFF" : COLORS.dots[colorIndex]);
      colorIndex = (colorIndex + 1) % COLORS.dots.length;
      spawnDot();
      setStatus(isPerfect);
    } else {
      combo = 0;
      setStatus();
    }
  }

  function startAttract() {
    if (attractOn) return;
    attractOn = true;
    attractStart = performance.now();
  }

  function stopAttract() {
    attractOn = false;
  }

  canvas.addEventListener("pointerdown", e => {
    e.preventDefault();
    onTap(e);
    stopAttract();
  });

  newBtn.addEventListener("click", () => {
    taps = 0; combo = 0; lastTapTime = 0;
    setStatus();
    spawnDot();
  });

  window.addEventListener("resize", fitCanvas);

  document.addEventListener(EVENTS.VIEW_SHOW, e => {
    if (e.detail?.viewId === "dotsView") {
      fitCanvas();
      if (!rafId) rafId = requestAnimationFrame(draw);
    }
  });

  document.addEventListener(EVENTS.VIEW_HIDE, e => {
    if (e.detail?.viewId === "dotsView") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });

  document.addEventListener(EVENTS.IDLE_ENTER, e => {
    if (e.detail?.viewId === "dotsView") startAttract();
  });

  document.addEventListener(EVENTS.IDLE_EXIT, e => {
    if (e.detail?.viewId === "dotsView") stopAttract();
  });

  fitCanvas();
  spawnDot();
  setStatus();
  rafId = requestAnimationFrame(draw);
})();
