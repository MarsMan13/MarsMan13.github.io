// Orthographic sketches in a 200 × 125 viewing volume.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {sin, cos, PI} = Math;
  const turn = 2 * PI;
  const sample = (n, fn) => Array.from({length: n}, (_, i) => fn(i, i / (n - 1)));

  function plot({ctx, id, ink, accent, time: t, yaw, pitch}) {
    const angle = yaw + .19 * sin(t * .55);
    const tilt = .34 + pitch + .04 * sin(t * .7);
    const a = cos(angle), b = sin(angle), c = cos(tilt), d = sin(tilt);
    const view = (x, y, z) => [x * a + z * b, y * c + (z * a - x * b) * d];
    ctx.clearRect(-112, -76, 224, 152);
    function line(points, opacity = .4, width = .8, color = ink) {
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...p);
      ctx.strokeStyle = color;
      ctx.globalAlpha = opacity;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function dot(p, r, color = ink, opacity = 1) {
      ctx.beginPath();
      ctx.arc(...p, r, 0, turn);
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.fill();
    }
    function ring(p, r, color = accent) {
      line(sample(33, (_, u) => [p[0] + r * cos(turn * u), p[1] + r * sin(turn * u)]), .95, 1, color);
    }
    if (id === "hvmap") {
      // Two warped embedding spaces and bidirectional correspondences.
      function sheet(side) {
        const rows = sample(11, (i, u) => sample(13, (j, v) => {
          const x = 2 * v - 1, z = 2 * u - 1;
          const y = 19 * sin(x * 2.3 + side * z + .3 * sin(t)) + 8 * z * z;
          return view(side * 52 + x * 33 + 7 * z, y * side - 11 * side, z * 42);
        }));
        rows.forEach((row, i) => {
          line(row, i % 5 ? .24 : .7);
          row.forEach((p, j) => dot(p, .65 + i * .05, side < 0 ? ink : accent, .85));
        });
        rows[0].forEach((_, j) => line(rows.map(row => row[j]), j % 6 ? .23 : .6));
        return rows;
      }
      const left = sheet(-1), right = sheet(1);
      [[2, 5, 2, 4], [4, 9, 6, 2], [8, 8, 7, 7]].forEach(([i, j, k, l], n) => {
        const path = [left[i][j], right[k][l]];
        if (n === 1) path.reverse();
        const [p, q] = path;
        const dir = Math.atan2(q[1] - p[1], q[0] - p[0]);
        const tip = s => [q[0] - 9 * cos(dir + s), q[1] - 9 * sin(dir + s)];
        line(path, .87, 1.2, accent);
        line([tip(.35), q, tip(-.35)], 1, 1.4, accent);
        ring(p, 3.6);
        dot(q, 2, accent);
        const f = (t * .26 + n / 3) % 1;
        dot(p.map((x, m) => x + (q[m] - x) * f), 2.15, accent);
      });
    } else if (id === "chat") {
      // A nested set of vertices with local and long-range links at each level.
      const layer = (i, level) => {
        const r = 86 * Math.sqrt((i + 1) / 40);
        const theta = i * 2.4 + t * .105;
        return view(r * cos(theta), level * 39 - 36, r * .53 * sin(theta));
      };
      const route = [];
      [5, 14, 40].forEach((count, level) => {
        const nodes = sample(count, i => layer(i, level));
        nodes.forEach((p, i) => {
          if (level < 2) {
            ctx.setLineDash([2, 3]);
            line([p, layer(i, level + 1)], .39);
            ctx.setLineDash([]);
          }
          for (const gap of [3, 5, 8, 13]) {
            if (i >= gap) line([p, nodes[i - gap]], gap === 13 ? .21 : .5);
          }
        });
        if (!level) line([nodes[3], nodes[1], nodes[2], nodes[4]], .55);
        nodes.forEach((p, i) => dot(p, i < 5 ? 2.6 : 1.65, i < 5 ? accent : ink));
        [ [3, 0], [0, 5, 10], [10, 18, 31] ][level].forEach(i => route.push(nodes[i]));
      });
      line(route, .96, 1.6, accent);
      const f = (t * .65) % (route.length - 1), i = Math.floor(f);
      ring(route[i].map((x, k) => x + (route[i+1][k] - x) * (f - i)), 4.5);
    } else {
      // A revolute manipulator with a bundle of converging action trajectories.
      const end = view(-3, -8, 0);
      for (let j = 0; j < 16; j++) {
        const phase = j * turn / 16;
        const path = sample(64, (_, u) => {
          const r = 19 * (1 - u * u);
          const theta = phase + 7 * u - t * .47;
          return view(-90 + u * 87, -8 - 24 * sin(turn * u) + r * cos(theta), r * sin(theta));
        });
        line(path, j % 4 ? .36 : .88, .9, accent);
        if (!(j % 4)) dot(path[Math.floor(((t * .22 + j / 16) % 1) * 64)], 1.9, accent);
      }
      const loop = y => sample(49, (_, u) => view(65 + 21 * cos(turn * u), y, 21 * sin(turn * u)));
      [39, 41, 48].forEach(y => line(loop(y), .8));
      const joints = [[65, 39], [65, 25], [79, -22], [32, -48], [17, -8], [10, -8]];
      joints.forEach(([x, y], i) => {
        const r = i < 2 ? 9 : 10 - i;
        if (i) {
          const [px, py] = joints[i-1], theta = Math.atan2(y - py, x - px);
          for (const s of [-1, -.55, .55, 1]) {
            const dx = .8 * r * s * sin(theta), dy = -.8 * r * s * cos(theta);
            line([view(px+dx, py+dy, 0), view(x+dx, y+dy, 0)], Math.abs(s) === 1 ? .94 : .28, 1.15);
          }
        }
        const p = view(x, y, 0);
        ring(p, r, ink);
        ring(p, r * .63, ink);
        dot(p, r * .33, accent);
      });
      for (const s of [-1, 1]) line([view(10,-8,0), view(6,-8+s*7,0), view(-4,-8+s*4,0)], 1, 1.5);
      dot(end, 2.5, accent);
    }
  }

  document.querySelectorAll(":is(#hvmap,#chat,#dynin) .figure").forEach(el => {
    const article = el.closest("article");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.style.cssText = "width:100%;height:100%;display:block";
    el.append(canvas);
    const state = {ctx, id: article.id, time: 0, yaw: 0, pitch: 0};
    let visible = false, last = 0, frame, hover = false, x = 0, y = 0;
    function animate(now) {
      if (now - last >= 33) {
        const dt = Math.min(65, now - last) / 1000;
        last = now;
        state.time += dt * (hover ? 2.45 : 1);
        state.yaw += (x - state.yaw) * dt * 6;
        state.pitch += (y - state.pitch) * dt * 6;
        plot(state);
      }
      frame = requestAnimationFrame(animate);
    }
    function reset() {
      cancelAnimationFrame(frame);
      if (document.hidden || !el.clientWidth) return;
      const css = getComputedStyle(el);
      state.ink = css.getPropertyValue("--ink").trim();
      state.accent = css.getPropertyValue("--accent").trim();
      const scale = el.clientWidth * Math.min(2.5, Math.max(devicePixelRatio, 1.5)) / 200;
      canvas.width = Math.round(200 * scale);
      canvas.height = Math.round(125 * scale);
      const size = scale * (state.id === "dynin" ? .92 : .95);
      const center = state.id === "chat" ? .44 : .49;
      ctx.setTransform(size, 0, 0, size, canvas.width / 2, canvas.height * center);
      ctx.lineJoin = ctx.lineCap = "round";
      plot(state);
      if (visible && !reduced.matches && !root.hasAttribute("data-paused")) frame = requestAnimationFrame(animate);
    }
    article.addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      const box = article.getBoundingClientRect();
      hover = true;
      x = .53 * ((e.clientX - box.left) / box.width - .5);
      y = .22 * ((e.clientY - box.top) / box.height - .5);
    });
    article.addEventListener("pointerleave", () => { hover = false; x = y = 0; });
    new ResizeObserver(reset).observe(el);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; reset(); }).observe(el);
    new MutationObserver(reset).observe(root, {attributeFilter: ["data-paused", "data-theme"]});
    document.addEventListener("visibilitychange", reset);
    reduced.addEventListener("change", reset);
  });
})();
