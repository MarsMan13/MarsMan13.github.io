// Keep cursor effects confined to artwork. The page needs no continuous render loop.
(() => {
  const hero = document.querySelector(".hero");
  const art = hero.querySelector(".art");
  const allow = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame, lastTrail = 0, pointer;

  function clear() {
    cancelAnimationFrame(frame);
    frame = null;
    delete hero.dataset.tracking;
    for (const prop of ["--x", "--y", "--scan"]) art.style.removeProperty(prop);
    hero.querySelectorAll(".particle").forEach(p => p.remove());
  }
  function render() {
    frame = null;
    const theme = document.documentElement.dataset.theme;
    const bounds = hero.getBoundingClientRect();
    const x = pointer.clientX - bounds.left;
    const y = pointer.clientY - bounds.top;
    const dx = 2 * x / bounds.width - 1;
    const dy = 2 * y / bounds.height - 1;
    hero.dataset.tracking = "";
    art.style.setProperty("--x", dx.toFixed(3));
    art.style.setProperty("--y", dy.toFixed(3));

    if (theme === "glitch") {
      const rect = art.getBoundingClientRect();
      const scan = (pointer.clientY - rect.top) / rect.height;
      art.style.setProperty("--scan", Math.min(0.93, Math.max(0.03, scan)));
    }
    if (theme !== "aero" && theme !== "retro") return;
    const now = performance.now();
    if (now - lastTrail < (theme === "aero" ? 100 : 62)) return;
    lastTrail = now;

    const p = document.createElement("i");
    p.className = "particle";
    p.setAttribute("aria-hidden", "true");
    p.style.left = x + "px";
    p.style.top = y + "px";
    p.style.setProperty("--r", Math.random().toFixed(2));
    p.addEventListener("animationend", () => p.remove(), {once: true});
    hero.append(p);
  }
  hero.addEventListener("pointermove", event => {
    if (!allow.matches || event.pointerType !== "mouse") return;
    pointer = event;
    if (!frame) frame = requestAnimationFrame(render);
  }, {passive: true});
  hero.addEventListener("pointerleave", clear);
  hero.addEventListener("pointercancel", clear);
  allow.addEventListener("change", clear);
  document.querySelector("[data-picker]").addEventListener("click", clear);
})();
