(() => {
  const boardEl = document.getElementById("puzzleBoard");
  const newBtn = document.getElementById("puzzleNew");
  const statusEl = document.getElementById("puzzleStatus");

  let N = 3;
  let tiles = [];
  let moves = 0;

  const IMAGES = ["./puzzle1.jpg", "./puzzle2.jpg", "./puzzle3.jpg"];
  let imgIndex = 0;

  // Attract
  let attractOn = false;
  let attractStart = 0;
  let attractRaf = 0;
  const HINT_DELAY_MS = 3000;

  let hintEl = null;
  let lastHighlightIndex = -1;

  function setPuzzleImage(src) {
    boardEl.style.setProperty("--puzzle-image", `url("${src}")`);
  }

  function idx(r, c) { return r * N + c; }
  function rc(i) { return { r: Math.floor(i / N), c: i % N }; }

  function neighbors(emptyIndex) {
    const { r, c } = rc(emptyIndex);
    const opts = [];
    if (r > 0) opts.push(idx(r - 1, c));
    if (r < N - 1) opts.push(idx(r + 1, c));
    if (c > 0) opts.push(idx(r, c - 1));
    if (c < N - 1) opts.push(idx(r, c + 1));
    return opts;
  }

  function swap(i, j) {
    const tmp = tiles[i];
    tiles[i] = tiles[j];
    tiles[j] = tmp;
  }

  function isSolved() {
    for (let i = 0; i < N * N - 1; i++) if (tiles[i] !== i + 1) return false;
    return tiles[N * N - 1] === 0;
  }

  // Shuffle via gyldige træk => altid løsbart
  function shuffle(steps = 200) {
    let empty = tiles.indexOf(0);
    for (let k = 0; k < steps; k++) {
      const opts = neighbors(empty);
      const pick = opts[Math.floor(Math.random() * opts.length)];
      swap(empty, pick);
      empty = pick;
    }
  }

  function applyTileImage(el, v) {
    const correctIndex = v - 1;
    const row = Math.floor(correctIndex / N);
    const col = correctIndex % N;

    el.style.backgroundSize = `${N * 100}% ${N * 100}%`;

    const x = (col / (N - 1)) * 100;
    const y = (row / (N - 1)) * 100;
    el.style.backgroundPosition = `${x}% ${y}%`;
  }

  function setStatus() {
    statusEl.textContent = isSolved()
      ? `✅ Løst! Træk: ${moves}`
      : `Træk: ${moves}`;
  }

  function ensureHintEl() {
    if (hintEl) return;
    hintEl = document.createElement("div");
    hintEl.className = "puzzle-hint";
    hintEl.textContent = "Træk en brik";
    boardEl.appendChild(hintEl);
  }

  function showHint() {
    ensureHintEl();
    hintEl.classList.add("show");
  }

  function hideHint() {
    if (!hintEl) return;
    hintEl.classList.remove("show");
  }

  function clearTileHighlights() {
    boardEl.querySelectorAll(".tile.attract").forEach(el => el.classList.remove("attract"));
    lastHighlightIndex = -1;
  }

  function chooseHighlightIndex() {
    const empty = tiles.indexOf(0);
    const movable = neighbors(empty);
    if (movable.length > 1 && movable.includes(lastHighlightIndex)) {
      const filtered = movable.filter(i => i !== lastHighlightIndex);
      return filtered[Math.floor(Math.random() * filtered.length)];
    }
    return movable[Math.floor(Math.random() * movable.length)];
  }

  function applyHighlight() {
    clearTileHighlights();
    const i = chooseHighlightIndex();
    lastHighlightIndex = i;

    const tileEl = boardEl.querySelector(`.tile:nth-child(${i + 1})`);
    if (tileEl && !tileEl.classList.contains("empty")) tileEl.classList.add("attract");
  }

  function attractLoop(t) {
    if (!attractOn) return;

    // Hint efter 3 sekunder i idle
    if (t - attractStart >= HINT_DELAY_MS) showHint();

    // Skift fremhævet flytbar brik roligt hver ~1.4s
    if (!isSolved()) {
      const phase = Math.floor((t - attractStart) / 1400);
      if (phase !== attractLoop._phase) {
        attractLoop._phase = phase;
        applyHighlight();
      }
    }

    attractRaf = requestAnimationFrame(attractLoop);
  }
  attractLoop._phase = -1;

  function startAttract() {
    if (attractOn) return;
    attractOn = true;
    attractStart = performance.now();

    boardEl.classList.add("attracting");
    hideHint();
    applyHighlight();

    cancelAnimationFrame(attractRaf);
    attractLoop._phase = -1;
    attractRaf = requestAnimationFrame(attractLoop);
  }

  function stopAttract() {
    if (!attractOn) {
      // Ryd alligevel DOM/CSS state (robusthed)
      boardEl.classList.remove("attracting");
      hideHint();
      clearTileHighlights();
      cancelAnimationFrame(attractRaf);
      attractRaf = 0;
      return;
    }

    attractOn = false;
    boardEl.classList.remove("attracting");
    hideHint();
    clearTileHighlights();

    cancelAnimationFrame(attractRaf);
    attractRaf = 0;
  }

  function render() {
    boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    boardEl.innerHTML = "";

    tiles.forEach((v, i) => {
      const d = document.createElement("button");
      d.className = "tile" + (v === 0 ? " empty" : "");
      d.type = "button";

      if (v !== 0) applyTileImage(d, v);

      d.addEventListener("click", () => {
        // defensivt: hvis der kommer input, stop attract
        stopAttract();

        if (v === 0) return;

        const empty = tiles.indexOf(0);
        if (!neighbors(empty).includes(i)) return;

        swap(i, empty);
        moves++;

        render();
        setStatus();
      });

      boardEl.appendChild(d);
    });

    // Hvis attract er aktivt, skal vi re-opbygge hint/highlight efter innerHTML reset
    if (attractOn) {
      boardEl.classList.add("attracting");
      hintEl = null; // hint blev fjernet sammen med innerHTML
      hideHint();
      applyHighlight();
    }
  }

  function newGame() {
    stopAttract();

    N = 3;

    setPuzzleImage(IMAGES[imgIndex]);
    imgIndex = (imgIndex + 1) % IMAGES.length;

    tiles = [];
    for (let i = 1; i <= N * N - 1; i++) tiles.push(i);
    tiles.push(0);

    shuffle(120);

    moves = 0;
    render();
    setStatus();
  }

  newBtn.addEventListener("click", () => {
    stopAttract();
    newGame();
  });

  // ---- View lifecycle ----
  document.addEventListener("view-hide", (e) => {
    if (e.detail?.viewId !== "puzzleView") return;
    stopAttract();
  });

  document.addEventListener("view-show", (e) => {
    if (e.detail?.viewId !== "puzzleView") return;
    // Start ikke attract her — hold det "rent", attract starter via idle igen
    stopAttract();
  });

  // ---- Idle events fra ui.js ----
  document.addEventListener("idle-enter", (e) => {
    if (e.detail?.viewId === "puzzleView") startAttract();
  });

  document.addEventListener("idle-exit", (e) => {
    if (e.detail?.viewId === "puzzleView") stopAttract();
  });

  // ---- Long idle -> soft reset ----
  document.addEventListener("idle-long", (e) => {
    if (e.detail?.viewId !== "puzzleView") return;
    stopAttract();
    newGame();
  });

  // Init
  newGame();
})();
