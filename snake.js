(() => {
    const canvas = document.getElementById("snakeCanvas");
    const ctx = canvas.getContext("2d");
  
    const scoreEl = document.getElementById("snakeScore");
    const toggleBtn = document.getElementById("snakeToggle");
    const resetBtn = document.getElementById("snakeReset");
  
    const GRID = 20;

    let cssSize = 400;  // canvas-størrelse i CSS-pixels (responsiv)
    let CELL = cssSize / GRID;

    function fitCanvas() {
      const dpr = window.devicePixelRatio || 1;

      // matcher din canvas max-width i CSS (du kan justere 420)
      cssSize = Math.min(420, canvas.parentElement.clientWidth);

      canvas.style.width = cssSize + "px";
      canvas.style.height = cssSize + "px";

      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);

      // Tegn i CSS-pixels
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      CELL = cssSize / GRID;
    }
    ;
  
    // Farver (ret dem som du vil)
    const COLORS = {
      bg: "#BECDD6",
      food: "#F05041",      // rød/pink
      body: "#00AFAB",      // grøn
      head: "#54585A",      // mørk
      headInner: "#002F6C"  // ekstra mørk
    };
  
    let snake, dir, nextDir, food, score, running;
    let lastStep = 0;
    let stepMs = 120;
  
    function randCell() {
      return { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    }
    function same(a, b) { return a.x === b.x && a.y === b.y; }
  
    function spawnFood() {
      let f;
      do { f = randCell(); } while (snake.some(s => same(s, f)));
      return f;
    }
  
    function reset() {
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
      dir = { x: 1, y: 0 };
      nextDir = dir;
      food = spawnFood();
      score = 0;
      running = false;
      scoreEl.textContent = String(score);
      toggleBtn.textContent = "Start";
      draw();
    }
  
    function toggle() {
      running = !running;
      toggleBtn.textContent = running ? "Pause" : "Start";
      if (running) requestAnimationFrame(loop);
    }
  
    function isReverse(d1, d2) {
      return d1.x === -d2.x && d1.y === -d2.y;
    }
  
    function step() {
      if (!running) return;
  
      if (!isReverse(nextDir, dir)) dir = nextDir;
  
      const head = snake[0];
      const newHead = { x: head.x + dir.x, y: head.y + dir.y };
  
      // wrap around walls
      newHead.x = (newHead.x + GRID) % GRID;
      newHead.y = (newHead.y + GRID) % GRID;

      // self collision
      if (snake.some(s => same(s, newHead))) {
        running = false;
        setTimeout(() => {
          stepMs = 120;
          reset();
        }, 800);
        return;
      }
  
      snake.unshift(newHead);
  
      if (same(newHead, food)) {
        score += 1;
        scoreEl.textContent = String(score);
        food = spawnFood();
        stepMs = Math.max(70, 120 - score * 2);
      } else {
        snake.pop();
      }
  
      draw();
    }
  
    function draw() {
      // baggrund
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, cssSize, cssSize);
  
      // food
      ctx.fillStyle = COLORS.food;
      ctx.fillRect(food.x * CELL, food.y * CELL, CELL, CELL);
  
      // snake
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? COLORS.head : COLORS.body;
        ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
  
        // lille "kerne" i hovedet
        if (i === 0) {
          ctx.fillStyle = COLORS.headInner;
          ctx.fillRect(s.x * CELL + 5, s.y * CELL + 5, CELL - 10, CELL - 10);
        }
      });
    }
  
    function loop(ts) {
      if (!running) return;
      if (ts - lastStep >= stepMs) {
        lastStep = ts;
        step();
      }
      requestAnimationFrame(loop);
    }
  
    // Tastatur: stop scroll + styring
    window.addEventListener("keydown", (e) => {
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowUp") nextDir = { x: 0, y: -1 };
      if (e.key === "ArrowDown") nextDir = { x: 0, y: 1 };
      if (e.key === "ArrowLeft") nextDir = { x: -1, y: 0 };
      if (e.key === "ArrowRight") nextDir = { x: 1, y: 0 };
      if (e.key === " ") toggle();
    }, { passive: false, capture: true });
  
    toggleBtn.addEventListener("click", toggle);
    resetBtn.addEventListener("click", () => { stepMs = 120; reset(); });
  
    // Mobil-knapper (dpad)
    document.querySelectorAll(".dpad-btn").forEach(btn => {
      const dirName = btn.dataset.dir;
      const dirMap = {
        up:    { x: 0, y: -1 },
        down:  { x: 0, y:  1 },
        left:  { x: -1, y: 0 },
        right: { x:  1, y: 0 }
      };
  
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const d = dirMap[dirName];
        if (d) nextDir = d;
      });
    });
    
    window.addEventListener("resize", () => {
      fitCanvas();
      draw();
    });    

    fitCanvas();
    reset();
  })();