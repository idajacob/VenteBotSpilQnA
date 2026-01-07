(() => {
  const EVENTS = window.EVENTS || Object.freeze({
    IDLE_ENTER: "idle-enter",
    IDLE_EXIT: "idle-exit",
    IDLE_LONG: "idle-long",
    VIEW_SHOW: "view-show",
    VIEW_HIDE: "view-hide"
  });

  const canvas = document.getElementById("snakeCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("snakeScore");
  const toggleBtn = document.getElementById("snakeToggle");
  const resetBtn = document.getElementById("snakeReset");

  const GRID = 20;

  let cssSize = 400;
  let CELL = cssSize / GRID;

  function fitCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    cssSize = Math.min(420, parentW || cssSize);

    canvas.style.width = cssSize + "px";
    canvas.style.height = cssSize + "px";
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CELL = cssSize / GRID;
  }

  const COLORS = {
    bg: "#BECDD6",
    food: "#F05041",
    body: "#00AFAB",
    head: "#54585A",
    headInner: "#002F6C"
  };

  let snake = null;
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = null;
  let score = 0;

  let running = false;
  let lastStep = 0;
  let stepMs = 120;

  let isActiveView = false;

  let rafId = 0;

  let attractOn = false;
  let attractStart = 0;
  let attractRafId = 0;
  const HINT_DELAY_MS = 3000;

  function randCell() {
    return { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  }
  function same(a, b) { return a.x === b.x && a.y === b.y; }

  function spawnFood() {
    let f;
    do { f = randCell(); } while (snake && snake.some(s => same(s, f)));
    return f;
  }

  function stopLoop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function drawBase() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, cssSize, cssSize);

    if (!snake || !food) return;

    ctx.fillStyle = COLORS.food;
    ctx.fillRect(food.x * CELL, food.y * CELL, CELL, CELL);

    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? COLORS.head : COLORS.body;
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);

      if (i === 0) {
        ctx.fillStyle = COLORS.headInner;
        ctx.fillRect(s.x * CELL + 5, s.y * CELL + 5, CELL - 10, CELL - 10);
      }
    });
  }

  function draw() { drawBase(); }

  function reset() {
    stopAttract(false);
    stopLoop();

    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    food = spawnFood();

    score = 0;
    running = false;
    lastStep = 0;
    stepMs = 120;

    scoreEl.textContent = String(score);
    toggleBtn.textContent = "Start";
    draw();
  }

  function toggle() {
    stopAttract(true);

    if (running) {
      stopLoop();
      toggleBtn.textContent = "Start";
      draw();
      return;
    }

    running = true;
    toggleBtn.textContent = "Pause";
    startLoop();
  }

  function isReverse(d1, d2) {
    return d1.x === -d2.x && d1.y === -d2.y;
  }

  function step() {
    if (!running || !snake || !food) return;

    if (!isReverse(nextDir, dir)) dir = nextDir;

    const head = snake[0];
    const newHead = {
      x: (head.x + dir.x + GRID) % GRID,
      y: (head.y + dir.y + GRID) % GRID
    };

    if (snake.some(s => same(s, newHead))) {
      stopLoop();
      toggleBtn.textContent = "Start";
      setTimeout(reset, 600);
      return;
    }

    snake.unshift(newHead);

    if (same(newHead, food)) {
      score++;
      scoreEl.textContent = String(score);
      food = spawnFood();
      stepMs = Math.max(70, 120 - score * 2);
    } else {
      snake.pop();
    }

    draw();
  }

  function loop(ts) {
    if (!running) return;

    if (ts - lastStep >= stepMs) {
      lastStep = ts;
      step();
    }
    rafId = requestAnimationFrame(loop);
  }

  function drawAttract(ts) {
    drawBase();
    const p = 0.5 - 0.5 * Math.cos(((ts - attractStart) / 1300) * Math.PI * 2);

    ctx.save();
    ctx.globalAlpha = 0.12 + 0.20 * p;
    ctx.lineWidth = 6;
    ctx.strokeStyle = COLORS.headInner;
    ctx.strokeRect(8, 8, cssSize - 16, cssSize - 16);
    ctx.restore();

    if ((ts - attractStart) >= HINT_DELAY_MS) {
      ctx.fillStyle = COLORS.headInner;
      ctx.font = "600 16px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("Tryk Start eller Space", cssSize / 2, cssSize - 28);
    }
  }

  function attractLoop(ts) {
    if (!attractOn) return;
    drawAttract(ts);
    attractRafId = requestAnimationFrame(attractLoop);
  }

  function startAttract() {
    if (attractOn) return;
    attractOn = true;
    attractStart = performance.now();
    attractRafId = requestAnimationFrame(attractLoop);
  }

  function stopAttract(drawAfter = true) {
    attractOn = false;
    cancelAnimationFrame(attractRafId);
    attractRafId = 0;
    if (drawAfter) draw();
  }

  window.addEventListener("keydown", e => {
    if (!isActiveView) return;

    if (e.key === "ArrowUp") nextDir = { x: 0, y: -1 };
    if (e.key === "ArrowDown") nextDir = { x: 0, y: 1 };
    if (e.key === "ArrowLeft") nextDir = { x: -1, y: 0 };
    if (e.key === "ArrowRight") nextDir = { x: 1, y: 0 };
    if (e.key === " ") toggle();
  }, { passive: true });

  toggleBtn.addEventListener("click", toggle);
  resetBtn.addEventListener("click", reset);

  document.addEventListener(EVENTS.VIEW_SHOW, e => {
    if (e.detail?.viewId !== "snakeView") return;
    isActiveView = true;
    fitCanvas();
    draw();
  });

  document.addEventListener(EVENTS.VIEW_HIDE, e => {
    if (e.detail?.viewId !== "snakeView") return;
    isActiveView = false;
    stopAttract(false);
    stopLoop();
    toggleBtn.textContent = "Start";
    draw();
  });

  document.addEventListener(EVENTS.IDLE_ENTER, e => {
    if (e.detail?.viewId === "snakeView") {
      stopLoop();
      toggleBtn.textContent = "Start";
      startAttract();
    }
  });

  document.addEventListener(EVENTS.IDLE_EXIT, e => {
    if (e.detail?.viewId === "snakeView") stopAttract(true);
  });

  document.addEventListener(EVENTS.IDLE_LONG, e => {
    if (e.detail?.viewId === "snakeView") reset();
  });

  // 🔑 VIGTIGT: sæt korrekt initial state
  const snakeViewEl = document.getElementById("snakeView");
  isActiveView = snakeViewEl && !snakeViewEl.classList.contains("hidden");

  fitCanvas();
  reset();
})();
