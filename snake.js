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
  canvas.setAttribute("tabindex", "0");
  canvas.style.outline = "none";
  const scoreEl = document.getElementById("snakeScore");
  const toggleBtn = document.getElementById("snakeToggle");
  const resetBtn = document.getElementById("snakeReset");

  const GRID = 20;
  let cssSize = 420;
  let CELL = cssSize / GRID;

  const COLORS = {
    bg: "#0F172A",
    food: "#FF2D55",
    body: "#00F2FF",
    head: "#F8FAFC",
    boost: "#AFFE00",
    trail: "rgba(0, 242, 255, 0.15)"
  };

  let snake = [];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = null;
  let boost = null;
  let score = 0;
  let highscore = 0;
  try { highscore = localStorage.getItem("snake_highscore") || 0; } catch (_) {}

  let running = false;
  let lastStep = 0;
  let stepMs = 120;
  let particles = [];
  let trail = []; // Head trails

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

  function createParticles(x, y, color) {
    for (let i = 0; i < 20; i++) {
      particles.push({
        x: x * CELL + CELL / 2,
        y: y * CELL + CELL / 2,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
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
      p.life -= 0.03;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, cssSize, cssSize);

    // Draw Trail
    trail.forEach((p, i) => {
      ctx.globalAlpha = (i / (trail.length || 1)) * 0.3;
      ctx.fillStyle = COLORS.body;
      ctx.beginPath();
      ctx.roundRect(p.x * CELL + 3, p.y * CELL + 3, CELL - 6, CELL - 6, 4);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    updateParticles();
    drawParticles();

    if (!food || !snake.length) return;

    // Boost
    if (boost) {
      ctx.shadowBlur = 15;
      ctx.shadowColor = COLORS.boost;
      ctx.fillStyle = COLORS.boost;
      ctx.beginPath();
      ctx.arc(boost.x * CELL + CELL / 2, boost.y * CELL + CELL / 2, CELL / 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Food
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLORS.food;
    ctx.fillStyle = COLORS.food;
    ctx.beginPath();
    ctx.roundRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Snake
    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? COLORS.head : COLORS.body;
      const r = i === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.roundRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2, r);
      ctx.fill();
    });

    if (!running && !particles.length) {
      ctx.fillStyle = "#fff";
      ctx.font = "700 18px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TRYK PÅ START FOR AT SPILLE", cssSize / 2, cssSize - 30);
    }

    // Fokus-prompt: kun på desktop, kun når spillet er stoppet
    const hasMouse = window.matchMedia("(pointer: fine)").matches;
    if (hasMouse && !running && !particles.length && document.activeElement !== canvas) {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, cssSize, cssSize);
      ctx.fillStyle = "#fff";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Klik her for at styre med tastatur", cssSize / 2, cssSize / 2);
    }
  }

  function spawnFood() {
    let f;
    do {
      f = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (snake.some(s => s.x === f.x && s.y === f.y));
    return f;
  }

  function spawnBoost() {
    if (Math.random() > 0.2) return; // 20% chance after eating
    let b;
    do {
      b = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (snake.some(s => s.x === b.x && s.y === b.y) || (food && food.x === b.x && food.y === b.y));
    boost = b;
    setTimeout(() => { boost = null; }, 5000); // 5 sec lifespan
  }

  function reset() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    trail = [];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    food = spawnFood();
    boost = null;
    score = 0;
    running = false;
    stepMs = 120;
    updateScore();
    draw();
  }

  function updateScore() {
    scoreEl.textContent = `${score} (Best: ${highscore})`;
  }

  function toggle() {
    if (running) {
      running = false;
      toggleBtn.textContent = "Start";
    } else {
      running = true;
      toggleBtn.textContent = "Pause";
      lastStep = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function shake() {
    const view = document.getElementById("snakeView");
    view.classList.remove("shake");
    void view.offsetWidth;
    view.classList.add("shake");
  }

  function gameOver() {
    running = false;
    toggleBtn.textContent = "Start";
    shake();
    snake.forEach(s => createParticles(s.x, s.y, COLORS.body));
    createParticles(snake[0].x, snake[0].y, COLORS.head);

    if (score > highscore) {
      highscore = score;
      try { localStorage.setItem("snake_highscore", highscore); } catch (_) {}
    }

    setTimeout(reset, 1000);
  }

  function step() {
    if (nextDir.x !== -dir.x || nextDir.y !== -dir.y) dir = nextDir;

    const head = snake[0];
    const newHead = {
      x: (head.x + dir.x + GRID) % GRID,
      y: (head.y + dir.y + GRID) % GRID
    };

    if (snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
      gameOver();
      return;
    }

    trail.push({ x: head.x, y: head.y });
    if (trail.length > 6) trail.shift();

    snake.unshift(newHead);
    if (newHead.x === food.x && newHead.y === food.y) {
      score++;
      food = spawnFood();
      stepMs = Math.max(60, 120 - score * 2);
      updateScore();
      if (!boost) spawnBoost();
    } else if (boost && newHead.x === boost.x && newHead.y === boost.y) {
      score += 5;
      boost = null;
      updateScore();
      shake();
      createParticles(newHead.x, newHead.y, COLORS.boost);
    } else {
      snake.pop();
    }
  }

  function loop(ts) {
    if (!running && !particles.length) return;

    if (running && ts - lastStep >= stepMs) {
      lastStep = ts;
      step();
    }
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", e => {
    if (document.getElementById("snakeView").classList.contains("hidden")) return;
    if (e.key === "ArrowUp") nextDir = { x: 0, y: -1 };
    if (e.key === "ArrowDown") nextDir = { x: 0, y: 1 };
    if (e.key === "ArrowLeft") nextDir = { x: -1, y: 0 };
    if (e.key === "ArrowRight") nextDir = { x: 1, y: 0 };
    if (e.key === " ") toggle();
  });

  document.querySelectorAll(".dpad-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const d = btn.dataset.dir;
      if (d === "up") nextDir = { x: 0, y: -1 };
      if (d === "down") nextDir = { x: 0, y: 1 };
      if (d === "left") nextDir = { x: -1, y: 0 };
      if (d === "right") nextDir = { x: 1, y: 0 };
    });
  });

  canvas.addEventListener("pointerdown", () => canvas.focus());
  canvas.addEventListener("focus", draw);
  canvas.addEventListener("blur", draw);

  toggleBtn.addEventListener("click", toggle);
  resetBtn.addEventListener("click", reset);

  document.addEventListener(EVENTS.VIEW_SHOW, e => {
    if (e.detail?.viewId === "snakeView") {
      fitCanvas();
      draw();
    }
  });

  document.addEventListener(EVENTS.VIEW_HIDE, e => {
    if (e.detail?.viewId === "snakeView" && running) {
      toggle();
    }
  });

  fitCanvas();
  reset();
})();
