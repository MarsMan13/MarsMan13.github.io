(() => {
  const root = document.documentElement;
  const themes = window.stylesById;
  const requested = new URL(location.href).searchParams.has("theme");
  function apply(id) {
    root.dataset.theme = id;
    document.querySelector('meta[name="theme-color"]').content = themes[id][1];
    try { sessionStorage.setItem("gc:lastStyle", id); } catch { /* Optional */ }
  }
  const picker = document.querySelector("[data-picker]");
  const dialog = document.querySelector("#themes");
  const options = dialog.querySelector(".options");
  const status = document.querySelector('[role="status"]');
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  function sync() {
    const current = root.dataset.theme;
    const label = themes[current][0];
    picker.querySelector("span").textContent = label;
    picker.setAttribute("aria-label", "Change style, currently " + label);
    for (const option of options.children) {
      option.setAttribute("aria-pressed", option.dataset.theme === current);
    }
  }

  function choose(id, option) {
    const box = option.getBoundingClientRect();
    dialog.close();
    if (id === root.dataset.theme) return;
    function change() {
      apply(id);
      sync();
      status.textContent = themes[id][0] + " selected";
      if (requested && location.protocol !== "file:") {
        const url = new URL(location.href);
        url.searchParams.delete("theme");
        history.replaceState(null, "", url);
      }
    }
    if (reduce.matches || root.hasAttribute("data-paused") || !document.startViewTransition) return change();
    root.style.setProperty("--origin-x", box.left + box.width / 2 + "px");
    root.style.setProperty("--origin-y", box.top + box.height / 2 + "px");
    const image = new Image();
    image.src = "assets/" + id + ".webp?v=visions1";
    document.startViewTransition(async () => {
      change();
      // Avoid freezing the current page while waiting on a slow connection.
      await Promise.race([
        Promise.allSettled([image.decode(), document.fonts.ready]),
        new Promise(resolve => setTimeout(resolve, 240))
      ]);
    });
  }

  function buildOptions() {
    for (const [id, [label]] of Object.entries(themes)) {
      const option = document.createElement("button");
      option.dataset.theme = id;
      const preview = new Image();
      preview.alt = "";
      preview.src = "assets/previews/" + id + ".webp?v=visions1";
      option.append(preview, label);
      option.addEventListener("click", () => choose(id, option));
      options.append(option);
    }
    sync();
  }
  if (typeof dialog.showModal === "function") {
    sync();
    picker.hidden = false;
    picker.addEventListener("click", () => {
      if (!options.childElementCount) buildOptions();
      dialog.showModal();
      options.querySelector('[aria-pressed="true"]').focus();
    });
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }

  const pause = document.querySelector(".pause");
  function updateMotion() {
    const stopped = root.hasAttribute("data-paused");
    pause.hidden = reduce.matches;
    pause.title = stopped ? "Resume motion" : "Pause motion";
    pause.setAttribute("aria-label", pause.title);
  }
  pause.addEventListener("click", () => {
    root.toggleAttribute("data-paused");
    updateMotion();
  });
  reduce.addEventListener("change", updateMotion);
  updateMotion();

  const copy = document.querySelector(".copy");
  const email = document.querySelector(".mail").textContent.trim();
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    let reset;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
        copy.textContent = "Copied!";
      } catch {
        const select = document.getSelection();
        select.selectAllChildren(document.querySelector(".mail"));
        copy.textContent = "Select and copy manually";
      }
      status.textContent = copy.textContent;
      clearTimeout(reset);
      reset = setTimeout(() => { copy.textContent = "Copy email"; }, 2300);
    });
  }

  const clock = document.querySelector(".ornament time");
  const seoul = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit"
  });
  const updateClock = () => { clock.textContent = seoul.format(new Date()); };
  updateClock();
  setInterval(updateClock, 15000);
})();
