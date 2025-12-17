(() => {
    const canvas = document.getElementById("dotsCanvas");
    const ctx = canvas.getContext("2d");
  
    const newBtn = document.getElementById("dotsNew");
    const statusEl = document.getElementById("dotsStatus");
  
    // Farver (BV palette)
    const COLORS = {
        bg: "#EFF2F5",
        dots: [
          "#00677F", // blågrøn
          "#00AFAB", // turkis
          "#002F6C"  // mørk blå
        ]
      };
      
  
    let taps = 0;
    let colorIndex = 0;
    let dot = { x: 160, y: 160, r: 26 };
  
    let animStart = 0;
    const ANIM_MS = 260;

    function fitCanvas() {
      const dpr = window.devicePixelRatio || 1;
    
      // CSS-størrelse (passer med din max-width i CSS)
      const cssSize = Math.min(360, canvas.parentElement.clientWidth);
    
      canvas.style.width = cssSize + "px";
      canvas.style.height = cssSize + "px";
    
      // Intern opløsning (for skarphed)
      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);
    
      // Tegn i CSS-pixels (ikke device pixels)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    
  
    function setStatus() {
      statusEl.textContent = `Tryk: ${taps}`;
    }
  
    function clear() {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  
    function drawDot(t = 0) {
      clear();
  
      // 0..1 progress
      const p = animStart ? Math.min(1, (t - animStart) / ANIM_MS) : 1;
  
      // Blød indtoning + meget lille "pop"
      const alpha = 0.35 + 0.65 * p; // 0.35 -> 1.0
      const scale = 0.98 + 0.02 * p; // 0.92 -> 1.0
  
      ctx.save();
      ctx.globalAlpha = alpha;
  
      ctx.translate(dot.x, dot.y);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.arc(0, 0, dot.r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.dots[colorIndex];
      ctx.fill();
  
      ctx.restore();
  
      if (p < 1) requestAnimationFrame(drawDot);
    }
  
    function rand(min, max) {
      return Math.random() * (max - min) + min;
    }
  
    function spawnDot() {
      // Lidt margin så dotten ikke rammer kanten
      const margin = 18;
      const r = 24; // fast radius = roligere oplevelse
  
      dot = {
        r,
        x: Math.round(rand(margin + r, canvas.width - margin - r)),
        y: Math.round(rand(margin + r, canvas.height - margin - r))
      };
  
      // START animationen her (punkt 3)
      animStart = performance.now();
      requestAnimationFrame(drawDot);
    }
  
    function dist(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return Math.sqrt(dx * dx + dy * dy);
    }
  
    function canvasPointFromEvent(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
  
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }
  
    function onTap(e) {
      const p = canvasPointFromEvent(e);
  
      // Kun “hit”, hvis man rammer dotten
      if (dist(p, dot) <= dot.r) {
        taps += 1;
        setStatus();
      
        colorIndex = (colorIndex + 1) % COLORS.dots.length;
      
        spawnDot();
      }
    }
  
    function newGame() {
      taps = 0;
      setStatus();
      spawnDot();
    }
  
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      onTap(e);
    });
  
    newBtn.addEventListener("click", newGame);
  
    window.addEventListener("resize", () => {
      fitCanvas();
      spawnDot();
    });
    
    // Init
    fitCanvas();
    newGame();
  })();
  