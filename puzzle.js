(() => {
  const boardEl = document.getElementById("puzzleBoard");
  const newBtn = document.getElementById("puzzleNew");
  const statusEl = document.getElementById("puzzleStatus");

  let N = 3;        // LÅST til 3×3
  let tiles = [];   // 0 = empty
  let moves = 0;

  const IMAGES = ["./puzzle1.jpg", "./puzzle2.jpg", "./puzzle3.jpg"];
  let imgIndex = 0;

  function setPuzzleImage(src) {
  // Sætter CSS-variablen på selve boardet (arves af .tile)
  boardEl.style.setProperty("--puzzle-image", `url("${src}")`);
  }


  function idx(r, c) { return r * N + c; }
  function rc(i) { return { r: Math.floor(i / N), c: i % N }; }

  function isSolved() {
    for (let i = 0; i < N * N - 1; i++) if (tiles[i] !== i + 1) return false;
    return tiles[N * N - 1] === 0;
  }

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

  // Sæt brikkens billed-udsnit (v: 1..N*N-1)
  function applyTileImage(el, v) {
    const correctIndex = v - 1;
    const row = Math.floor(correctIndex / N);
    const col = correctIndex % N;

    // Skaler så hele billedet svarer til N×N brikker
    el.style.backgroundSize = `${N * 100}% ${N * 100}%`;

    // Responsiv placering med procenter
    const x = (col / (N - 1)) * 100;
    const y = (row / (N - 1)) * 100;
    el.style.backgroundPosition = `${x}% ${y}%`;
  }

  function setStatus() {
    statusEl.textContent = isSolved()
      ? `✅ Løst! Træk: ${moves}`
      : `Træk: ${moves}`;
  }

  function render() {
    boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    boardEl.innerHTML = "";

    tiles.forEach((v, i) => {
      const d = document.createElement("button");
      d.className = "tile" + (v === 0 ? " empty" : "");
      d.type = "button";
      d.setAttribute("role", "gridcell");

      if (v === 0) {
        d.textContent = "";
        d.removeAttribute("aria-label");
      } else {
        d.textContent = "";
        d.setAttribute("aria-label", `Brik ${v}`);
        applyTileImage(d, v);
      }

      d.addEventListener("click", () => {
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
  }

  function newGame() {
    N = 3; // (for tydelighed) låst til 3×3
  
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
  

  newBtn.addEventListener("click", newGame);

  newGame();
})();
