(() => {
    const tabs = document.querySelectorAll(".tab");
    const views = document.querySelectorAll(".view");
  
    tabs.forEach(btn => {
      btn.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        btn.classList.add("active");
  
        const target = btn.dataset.view;
        views.forEach(v => v.classList.toggle("hidden", v.id !== target));
      });
    });
  })();
  
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) {
      e.preventDefault();
    }
  }, { passive: false, capture: true });
  