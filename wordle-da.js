(() => {
    const boardEl = document.getElementById("wordleBoard");
    const kbEl = document.getElementById("wordleKeyboard");
    const msgEl = document.getElementById("wordleMsg");
    const newBtn = document.getElementById("wordleNew");
  
    const ROWS = 6, COLS = 5;
  
    // Minimal dansk ordliste (5 bogstaver). Du kan udvide senere.
    const WORDS = [
      "HUSKE","SNAKE","SPILLET","", // (fjernes nedenfor)
    ].filter(Boolean);
  
    // En mere realistisk lille liste:
    const WORDS_DA = [
      "BILEN","BØGER","BØLGE","DØREN","FALDE","FARVE","FESTE","FJORD","FLADE","FLODE",
      "FROST","FUGLE","GÅTUR","GAVER","GLADE","GRØNT","HÅNDE","HØJRE","HØRER","HJEMME",
      "HUSKE","KAPPE","KASSE","KOMME","KRONE","KUNDE","LILLE","LYSET","LØBER","MANGE",
      "MØDER","NATUR","NEDER","NOGLE","ORDEN","PLADS","RENDE","RIGEL","RØGTE","SAGDE",
      "SAMLE","SENDE","SKOLE","SKRIV","SKÆRE","SMILE","SNART","SOMME","STOLE","STØRE",
      "TÆLLE","TÆNKE","UDENI","VENNE","VÆRDI","VINDU","VÆKKE","ØJENE","ÅBENT","ÅNDET"
    ];
  
    // Brug samme liste til både svar og tilladte gæt (simpelt).
    const ALLOWED = new Set(WORDS_DA);
    let answer = "";
    let row = 0, col = 0;
    let grid = Array.from({ length: ROWS }, () => Array(COLS).fill(""));
  
    const keyState = new Map(); // letter -> "correct"|"present"|"absent"
  
    function upperDA(s) { return s.toLocaleUpperCase("da-DK"); }
  
    function pickAnswer() {
      answer = WORDS_DA[Math.floor(Math.random() * WORDS_DA.length)];
    }
  
    function buildBoard() {
      boardEl.innerHTML = "";
      for (let r = 0; r < ROWS; r++) {
        const rowEl = document.createElement("div");
        rowEl.className = "wordleRow";
        for (let c = 0; c < COLS; c++) {
          const cell = document.createElement("div");
          cell.className = "cell";
          cell.id = `cell-${r}-${c}`;
          rowEl.appendChild(cell);
        }
        boardEl.appendChild(rowEl);
      }
    }
  
    function buildKeyboard() {
      kbEl.innerHTML = "";
      const rows = ["QWERTYUIOPÅ", "ASDFGHJKLÆØ", "ZXCVBNM"];
      rows.forEach((letters, i) => {
        const r = document.createElement("div");
        r.className = "krow";
  
        if (i === 2) r.appendChild(makeKey("ENTER", true));
  
        [...letters].forEach(ch => r.appendChild(makeKey(ch)));
  
        if (i === 2) r.appendChild(makeKey("⌫", true));
  
        kbEl.appendChild(r);
      });
    }
  
    function makeKey(label, wide = false) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "key" + (wide ? " wide" : "");
      b.textContent = label;
      b.addEventListener("click", () => onKey(label));
      return b;
    }
  
    function setMsg(text) { msgEl.textContent = text; }
  
    function renderGrid() {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = document.getElementById(`cell-${r}-${c}`);
          const v = grid[r][c];
          cell.textContent = v;
          cell.classList.toggle("filled", Boolean(v));
        }
      }
    }
  
    function updateKeyboardColors() {
      document.querySelectorAll(".key").forEach(k => {
        const label = k.textContent;
        if (label.length !== 1) return;
        k.classList.remove("correct","present","absent");
        const st = keyState.get(label);
        if (st) k.classList.add(st);
      });
    }
  
    function scoreGuess(guess, ans) {
      // Wordle scoring med dubletter
      const res = Array(COLS).fill("absent");
      const counts = new Map();
  
      for (let i = 0; i < COLS; i++) {
        const a = ans[i];
        counts.set(a, (counts.get(a) || 0) + 1);
      }
  
      // Først: correct
      for (let i = 0; i < COLS; i++) {
        if (guess[i] === ans[i]) {
          res[i] = "correct";
          counts.set(guess[i], counts.get(guess[i]) - 1);
        }
      }
  
      // Så: present
      for (let i = 0; i < COLS; i++) {
        if (res[i] === "correct") continue;
        const g = guess[i];
        if ((counts.get(g) || 0) > 0) {
          res[i] = "present";
          counts.set(g, counts.get(g) - 1);
        }
      }
  
      return res;
    }
  
    function applyKeyState(letter, state) {
      const prev = keyState.get(letter);
      const rank = { absent: 1, present: 2, correct: 3 };
      if (!prev || rank[state] > rank[prev]) keyState.set(letter, state);
    }
  
    function paintRow(r, states) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.getElementById(`cell-${r}-${c}`);
        cell.classList.add(states[c]);
        applyKeyState(grid[r][c], states[c]);
      }
      updateKeyboardColors();
    }
  
    function commitGuess() {
      if (col < COLS) { setMsg("Skriv 5 bogstaver."); return; }
  
      const guess = grid[row].join("");
      if (!ALLOWED.has(guess)) { setMsg("Ordet findes ikke i (den lille) ordliste endnu."); return; }
  
      const states = scoreGuess(guess, answer);
      paintRow(row, states);
  
      if (guess === answer) { setMsg("✅ Du gættede ordet!"); return; }
      if (row === ROWS - 1) { setMsg(`❌ Slut. Ordet var: ${answer}`); return; }
  
      row += 1;
      col = 0;
      setMsg("");
    }
  
    function onKey(k) {
      if (msgEl.textContent.startsWith("✅") || msgEl.textContent.startsWith("❌")) return;
  
      if (k === "ENTER") { commitGuess(); return; }
      if (k === "⌫" || k === "BACKSPACE") {
        if (col > 0) { col--; grid[row][col] = ""; renderGrid(); }
        return;
      }
  
      if (k.length === 1) {
        const ch = upperDA(k);
        // Tillad A-Z + ÆØÅ
        if (!/^[A-ZÆØÅ]$/u.test(ch)) return;
        if (col < COLS) {
          grid[row][col] = ch;
          col++;
          renderGrid();
        }
      }
    }
  
    function newGame() {
      pickAnswer();
      row = 0; col = 0;
      grid = Array.from({ length: ROWS }, () => Array(COLS).fill(""));
      keyState.clear();
      setMsg("");
      buildBoard();
      buildKeyboard();
      renderGrid();
    }
  
    window.addEventListener("keydown", (e) => {
      const k = e.key;
      if (k === "Enter") onKey("ENTER");
      else if (k === "Backspace") onKey("BACKSPACE");
      else onKey(upperDA(k));
    });
  
    newBtn.addEventListener("click", newGame);
  
    newGame();
  })();
  