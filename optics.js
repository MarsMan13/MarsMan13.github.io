// A temporary optical layer over the original CSS artwork. No clocks run at rest.
(() => {
  if (!/^https?:$/.test(location.protocol) || !window.WebGL2RenderingContext) return;

  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const artwork = hero.querySelector(".artwork");
  const allowed = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");

  // Feed a single oversized triangle to the GPU, with UVs starting at the top left.
  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
      uv = vec2(p.x, 1.0 - p.y);
      gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
    }`;

  // Only compile the current material. Keep pale backgrounds clear of reflections.
  const effects = {
    holo: `
      float foil = smoothstep(.09, .26, 1.0 - low);
      float fold = .14 * (.75 - light) + .04 * (base.b - base.g);
      float path = d.x + (.18 + mouse.y) * d.y + fold;
      float phase = 19.0 * path + 4.0 * uv.y + 6.0 * mouse.y;
      vec3 spectrum = .54 + .46 * cos(phase + vec3(0.0, 2.094, 4.189));
      float bloom = exp(-6.0 * path * path);
      vec3 film = mix(base, spectrum * (.38 + light * .68) + .12, .65 * bloom);
      float glint = .83 * band(path, .042) + .39 * band(path + .08, .014);
      color = mix(base, film + (.12 * bloom + glint) * (1.0 - film), foil);
    `,
    y2k: `
      float metal = smoothstep(.035, .16, 1.0 - low);
      float blue = smoothstep(.08, .35, base.b - base.r);
      float path = d.x + .49 * d.y + .25 * uv.y * (1.0 - uv.y) - .09 * light;
      float specular = .77 * band(path, .04) + .52 * band(path - .085, .012);
      float shine = specular + .32 * band(path, .21);
      vec3 steel = base * (1.0 - .24 * band(path + .135, .09));
      vec3 gloss = mix(vec3(.78, .94, 1.0), vec3(.20, .72, 1.0), blue);
      color = mix(base, steel + gloss * shine * (1.0 - steel), metal);
    `,
    acid: `
      // A magnifying, twisting lens with the outer boundary pinned in place.
      float r = length(d);
      vec2 edge = min(uv, 1.0 - uv);
      float lens = force * exp(-13.0 * r * r) * smoothstep(.0, .14, min(edge.x, edge.y));
      float angle = .86 * lens;
      float scale = 1.0 - (.41 + .11 * cos(33.0 * r)) * lens;
      vec2 twist = cos(angle) * d + sin(angle) * vec2(-d.y, d.x);
      color = texture(photo, mouse + twist * scale, -.5).rgb;
    `,
    glitch: `
      // Coherent moving scan strips instead of flashing random frames.
      float field = band(d.x, .75);
      float strips = band(d.y, .024) - .72 * band(d.y + .056, .007)
                   + .40 * band(d.y + .085, .003) - .88 * band(d.y - .058, .012)
                   + .5 * band(d.y - .096, .004);
      float lines = sin(uv.y * 340.0) * band(d.y, .115);
      float shift = field * (.10 * strips + .007 * lines);
      float split = field * (.042 * abs(strips) + .014 * band(d.y, .14));
      vec2 q = uv + vec2(shift, 0.0);
      vec2 offset = vec2(split, 0.0);
      // Derive mip levels from the source so the torn rows stay sharp.
      vec2 dx = dFdx(uv) * .72, dy = dFdy(uv) * .72;
      color = vec3(textureGrad(photo, q + offset, dx, dy).r,
                   textureGrad(photo, q, dx, dy).g,
                   textureGrad(photo, q - offset, dx, dy).b);
    `
  };

  function fragment(theme) {
    return `#version 300 es
      precision highp float;
      in vec2 uv;
      uniform sampler2D photo;
      uniform vec3 cursor;
      out vec4 pixel;
      float band(float x, float radius) {
        return 1.0 - smoothstep(0.0, radius, abs(x));
      }
      void main() {
        vec2 mouse = cursor.xy;
        vec2 d = uv - mouse;
        float force = cursor.z;
        vec3 base = texture(photo, uv, -.5).rgb;
        float light = dot(base, vec3(.2126, .7152, .0722));
        float low = min(min(base.r, base.g), base.b);
        vec3 color;
        ${effects[theme]}
        pixel = vec4(${theme === "acid" ? "color" : "mix(base, color, force)"}, 1.0);
      }`;
  }

  function mount(theme, image, controller) {
    const { signal } = controller;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    canvas.setAttribute("aria-hidden", "true");
    canvas.hidden = true;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
    if (!gl) return;
    const program = gl.createProgram();
    const texture = gl.createTexture();
    let frame = 0;
    signal.addEventListener("abort", () => {
      cancelAnimationFrame(frame);
      canvas.remove();
      delete artwork.dataset.gpu;
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      if (!gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
    }, { once: true });
    canvas.addEventListener("webglcontextlost", () => controller.abort(), { signal });

    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, fragment(theme));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return controller.abort();
    gl.useProgram(program);
    const cursor = gl.getUniformLocation(program, "cursor");
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (gl.getError() !== gl.NO_ERROR) return controller.abort();

    let x, y, targetX, targetY, lastMove, lastFrame, pointer;
    let power = 0;
    // Reflect movement in the text column back across the image, continuously
    // crossing either edge of the artwork. The small inset keeps the lens visible.
    function aim(value, origin, size, span) {
      const local = (value - origin) / size;
      if (local < 0) return .06 + .78 * (origin - value) / Math.max(origin, size);
      if (local > 1) return .94 - .78 * (value - origin - size) / Math.max(span - origin - size, size);
      return .06 + .88 * local;
    }

    function draw(now) {
      frame = 0;
      if (pointer) {
        const box = artwork.getBoundingClientRect();
        const area = hero.getBoundingClientRect();
        if (!box.width || !box.height) {
          power = 0;
          canvas.hidden = true;
          return;
        }
        targetX = aim(pointer.clientX - area.left, box.left - area.left, box.width, area.width);
        targetY = aim(pointer.clientY - area.top, box.top - area.top, box.height, area.height);
        pointer = null;
      }
      if (!power) {
        const size = Math.min(1200, Math.ceil(artwork.clientWidth * devicePixelRatio));
        if (!size) return;
        if (canvas.width !== size) canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
        x = targetX;
        y = targetY;
        lastFrame = now - 16;
      }
      const dt = Math.max(1, now - lastFrame);
      lastFrame = now;
      const ease = 1 - Math.exp(-dt / 60);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      const active = now - lastMove < 150;
      power += ((active ? 1 : 0) - power) * (1 - Math.exp(-dt / (active ? 40 : 100)));
      if (power < .01) {
        power = 0;
        canvas.hidden = true;
        return;
      }
      gl.uniform3f(cursor, x, y, power);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (canvas.hidden) canvas.hidden = false;
      frame = requestAnimationFrame(draw);
    }
    function release() { lastMove = -Infinity; }
    hero.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      pointer = event;
      lastMove = performance.now();
      if (!frame) frame = requestAnimationFrame(draw);
    }, { passive: true, signal });
    hero.addEventListener("pointerleave", release, { signal });
    hero.addEventListener("pointercancel", release, { signal });
    artwork.append(canvas);
    artwork.dataset.gpu = "";
  }

  let current;
  async function sync() {
    current?.abort();
    const theme = root.dataset.theme;
    if (!allowed.matches || !Object.hasOwn(effects, theme)) return;
    const controller = new AbortController();
    current = controller;
    const image = new Image();
    image.src = "assets/" + theme + ".webp";
    try {
      await image.decode();
      if (!controller.signal.aborted) mount(theme, image, controller);
    } catch {
      controller.abort(); // Leave the CSS fallback intact on unsupported devices.
    }
  }
  new MutationObserver(sync).observe(root, { attributeFilter: ["data-theme"] });
  allowed.addEventListener("change", sync);
  sync();
})();
