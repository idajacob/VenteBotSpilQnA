(() => {
  const EVENTS = window.EVENTS || Object.freeze({
    IDLE_ENTER: "idle-enter",
    IDLE_EXIT: "idle-exit",
    IDLE_LONG: "idle-long",
    VIEW_SHOW: "view-show",
    VIEW_HIDE: "view-hide"
  });

  const boardEl = document.getElementById("puzzleBoard");
  const newBtn = document.getElementById("puzzleNew");
  const previewBtn = document.getElementById("puzzlePreview");
  const statusEl = document.getElementById("puzzleStatus");

  let N = 3;
  let tiles = [];
  let moves = 0;
  let solved = false;

  const IMAGES = ["./puzzle1_solnedgang.png", "./puzzle2_blå_bjerge.png", "./puzzle3_fugle_og_bjerge.jpg"];
  let imgIndex = 0;

  // Attract
  let attractOn = false;
  let attractStart = 0;
  let attractRaf = 0;
  const HINT_DELAY_MS = 3000;

  function setPuzzleImage(src) {
    boardEl.style.setProperty("--puzzle-image", `url("${src}")`);
  }

  function swap(i, j) {
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  function neighbors(idx) {
    const r = Math.floor(idx / N), c = idx % N;
    const n = [];
    if (r > 0) n.push(idx - N);
    if (r < N - 1) n.push(idx + N);
    if (c > 0) n.push(idx - 1);
    if (c < N - 1) n.push(idx + 1);
    return n;
  }

  function shuffle() {
    let empty = tiles.indexOf(0);
    for (let i = 0; i < 200; i++) {
      const n = neighbors(empty);
      const pick = n[Math.floor(Math.random() * n.length)];
      swap(empty, pick);
      empty = pick;
    }
  }

  function isSolved() {
    for (let i = 0; i < N * N - 1; i++) if (tiles[i] !== i + 1) return false;
    return true;
  }

  let particles = [];
  function celebrate() {
    solved = true;
    statusEl.innerHTML = `<span style="color:var(--accent-tertiary); font-weight:800;">🎉 LØST PÅ ${moves} TRÆK!</span>`;

    // Simple confetti
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: boardEl.clientWidth / 2,
        y: boardEl.clientHeight / 2,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 1) * 20,
        color: ["#00F2FF", "#FF2D55", "#AFFE00"][Math.floor(Math.random() * 3)],
        life: 1.0
      });
    }
    requestAnimationFrame(animConfetti);
  }

  function animConfetti() {
    if (particles.length === 0) return;
    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.5; // Gravity
      p.life -= 0.01;
      if (p.life <= 0) particles.splice(i, 1);
    });
    // Draw particles? (Since this is DOM based, we'll just glow the board for now as in plan)
    boardEl.style.boxShadow = `0 0 50px var(--accent-tertiary)`;
    if (particles.length > 0) requestAnimationFrame(animConfetti);
    else setTimeout(() => boardEl.style.boxShadow = "", 2000);
  }

  function render() {
    boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    boardEl.innerHTML = "";

    tiles.forEach((v, i) => {
      const d = document.createElement("button");
      d.className = "tile" + (v === 0 ? " empty" : "");
      d.type = "button";

      if (v !== 0) {
        const correctIndex = v - 1;
        const r = Math.floor(correctIndex / N);
        const c = correctIndex % N;
        d.style.backgroundSize = `${N * 100}% ${N * 100}%`;
        d.style.backgroundPosition = `${(c / (N - 1)) * 100}% ${(r / (N - 1)) * 100}%`;
      }

      d.onclick = () => {
        if (solved || v === 0) return;
        const empty = tiles.indexOf(0);
        if (neighbors(empty).includes(i)) {
          swap(i, empty);
          moves++;
          render();
          if (isSolved()) celebrate();
          else statusEl.textContent = `Moves: ${moves}`;
        }
      };

      boardEl.appendChild(d);
    });
  }

  function newGame() {
    solved = false;
    boardEl.style.boxShadow = "";
    N = 3;
    setPuzzleImage(IMAGES[imgIndex]);
    imgIndex = (imgIndex + 1) % IMAGES.length;

    tiles = Array.from({ length: N * N - 1 }, (_, i) => i + 1);
    tiles.push(0);

    shuffle();
    moves = 0;
    statusEl.textContent = "Løs puslespillet";
    render();
  }

  newBtn.addEventListener("click", newGame);

  function hidePreview() {
    boardEl.querySelectorAll(".tile").forEach(t => t.style.opacity = "");
    boardEl.style.backgroundImage = "none";
  }

  previewBtn.addEventListener("pointerdown", e => {
    previewBtn.setPointerCapture(e.pointerId);
    boardEl.querySelectorAll(".tile").forEach(t => t.style.opacity = "0.2");
    boardEl.style.backgroundImage = boardEl.style.getPropertyValue("--puzzle-image");
    boardEl.style.backgroundSize = "cover";
  });
  previewBtn.addEventListener("pointerup", hidePreview);
  previewBtn.addEventListener("pointercancel", hidePreview);

  document.addEventListener(EVENTS.VIEW_SHOW, e => {
    if (e.detail?.viewId === "puzzleView") render();
  });

  newGame();
})();
