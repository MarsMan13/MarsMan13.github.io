// Tilt the typography independently of WebGL. Spawn short-lived cursor trails in two styles.
(() => {
  const hero = document.querySelector(".hero");
  const root = document.documentElement;
  const allow = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame, lastTrail = 0, pointer;

  function clear() {
    cancelAnimationFrame(frame);
    frame = null;
    for (const prop of ["--x", "--y"]) hero.style.removeProperty(prop);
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
    hero.style.setProperty("--x", dx.toFixed(3));
    hero.style.setProperty("--y", dy.toFixed(3));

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
    if (root.hasAttribute("data-paused") || !allow.matches || event.pointerType !== "mouse") return;
    pointer = event;
    if (!frame) frame = requestAnimationFrame(render);
  }, {passive: true});
  hero.addEventListener("pointerleave", clear);
  hero.addEventListener("pointercancel", clear);
  allow.addEventListener("change", clear);
  new MutationObserver(clear).observe(root, {attributeFilter:["data-paused","data-theme"]});
  document.querySelector("[data-picker]").addEventListener("click", clear);
})();
