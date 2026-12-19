// Full-bleed effects. The CSS panorama remains in place throughout loading and on GPU failure.
(() => {
  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const artwork = hero?.querySelector(".artwork");
  if (!artwork || !window.WebGL2RenderingContext || !window.IntersectionObserver ||
      !window.ResizeObserver || location.protocol === "file:") return;

  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
      uv = vec2(p.x, 1.0 - p.y);
      gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
    }`;

  // Compile only the selected scene. Positions in the image are normalized top-left
  // coordinates. Multiplying distances by unit converts them to image-height units.
  const common = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 pixel;
    uniform sampler2D photo;
    uniform vec4 crop;
    uniform vec2 mouse, unit;
    uniform float power, time, lod;

    float hash(vec2 p) {
      vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
      a += dot(a, a.yzx + 33.33);
      return fract((a.x + a.y) * a.z);
    }
    float band(float x, float width) {
      return 1.0 - smoothstep(0.0, width, abs(x));
    }
    vec3 prism(float x) {
      return .54 + .46 * cos(x + vec3(.0, 2.0944, 4.1888));
    }
    mat2 rot(float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a));
    }
    vec3 sampleArt(vec2 p) {
      return textureLod(photo, p, lod).rgb;
    }
    void main() {
      vec2 p = crop.xy + uv * crop.zw;
      vec2 d = (uv - mouse) * crop.zw * unit;
      float r = length(d);
      float lens = power * exp(-10.0 * r * r);
      vec2 tilt = (mouse - .5) * power;
      float t = time;
      vec3 color;
  `;

  const scenes = {
    aero: `
      // Refracted wave fronts, then two layers of rising thin-film bubbles.
      vec2 q = p * unit;
      vec2 wave = sin(q.yx * vec2(16., 10.) + t * vec2(1.5, .9)
                    + sin(q * 8. - t));
      vec2 water = p + (wave * .0045 + .012 * tilt +
                   lens * d * (.115 * sin(53. * r - t * 6.) - .23)) / unit;
      color = sampleArt(water);
      vec2 f = q * 17. + wave + .8 * sin(q.yx * 23. - t);
      float light = sin(f.x + t) + sin(f.y - t) + sin(dot(f, vec2(.7, .8)));
      float caustic = band(light, .31) + .36 * band(light + .55, .68);
      color += (1. - color) * vec3(.50, .89, 1.) * caustic *
               (.09 + .25 * smoothstep(.44, .88, p.y) + .32 * lens);
      for (int i = 0; i < 2; i++) {
        float layer = float(i);
        float size = .21 + .23 * layer;
        vec2 grid = (q + tilt * (.035 + .08 * layer)) / size;
        grid.x += .09 * sin(t + q.y * 5. + layer);
        grid.y += t * (.21 + .08 * layer) + hash(vec2(floor(grid.x), layer)) * 10.;
        vec2 cell = floor(grid);
        float id = hash(cell + vec2(37.7, 81.2) * (layer + 1.));
        vec2 v = fract(grid) - .27 - .46 * vec2(id, hash(cell));
        float clear = smoothstep(.03, .22, length((p - vec2(.656, .4)) * unit));
        float radius = (.034 + .112 * id) * (1. + .36 * lens) * (.49 + .51 * clear);
        v /= radius;
        float b = length(v);
        if (b < 1.) {
          float z = sqrt(1. - b * b);
          vec3 glass = sampleArt(water - v * radius * size * (1.65 * z) / unit);
          vec3 iridescence = prism(5. * v.y - 3. * v.x + t + id * 8.);
          float rim = band(b - .91, .115);
          float spec = band(length(v - vec2(-.4, -.58)), .24);
          vec3 film = mix(glass, iridescence, .16 + .28 * rim);
          film += (1. - film) * min(1., rim + spec + .25 * band(b - .72, .13));
          color = mix(color, film, .84 * band(max(0., b - .93), .07));
        }
      }
    `,
    retro: `
      // Push into the CRT's own vanishing point in successively smaller copies.
      vec2 center = vec2(.703, .379);
      vec2 local = (p - center) * unit;
      float scan = floor(p.y * 270.);
      float roll = band(fract(p.y + .15 * t) - .5, .08);
      vec2 pos = p;
      pos.x += (floor(2. * sin(scan * .092 + 2. * t)) * roll +
                floor(6. * sin(scan * .08 - 4. * t)) * lens) / 540.;
      color = sampleArt(pos);
      vec2 gate = local + tilt * .025;
      gate.y += .12 * gate.x;
      gate.x += .07 * gate.y;
      float box = max(abs(gate.x) * .78, abs(gate.y));
      float depth = -log2(max(.0005, box / .178));
      if (depth > 0.) {
        float phase = fract(t * .21);
        vec2 tunnel = (pos - center) * exp2(floor(depth - phase) + phase);
        vec2 offset = .015 * sin(vec2(1.3, .9) * t) + .09 * tilt;
        vec2 coord = center + tunnel * 2.25 + offset;
        vec3 copy = sampleArt(floor(coord * 480.) / 480.);
        float stripe = band(fract(depth - phase) - .48, .04);
        copy += vec3(.22, .92, 1.) * stripe * .65;
        color = mix(color, copy, .87 * smoothstep(.0, .76, depth));
      }
      vec2 stars = vec2(floor(p.x * 440.), floor(p.y * 246.));
      stars.x -= floor(t * 46. + hash(vec2(floor(stars.y / 11.), 0.)) * 80.);
      float spark = step(.945, hash(floor(stars / 11.)));
      vec2 dx = abs(mod(stars, 11.) - 5.);
      float ray = step(min(dx.x, dx.y), .1) * band(max(dx.x, dx.y), 4.);
      color += spark * ray * vec3(.66, .72, 1.);
      color *= 1. - .09 * (.5 + .5 * cos(6.283 * scan * .5)) + .16 * roll;
    `,
    glitch: `
      // Row time delays and block motion vectors tear separate colour channels.
      float row = floor(p.y * 115.);
      float phase = t * 1.85 + hash(vec2(row, 1.));
      float seed = hash(vec2(row, floor(phase)));
      float sweep = band(fract(.25 * t - p.y) - .5, .15);
      vec2 block = floor(p * vec2(19., 37.));
      float m = hash(block + floor(t * 2.1));
      float grab = lens * (.055 + .2 * m);
      vec2 pos = p - d * grab / unit;
      pos.x += (.5 - seed) * (.015 + .08 * sweep + .12 * lens) *
               smoothstep(.56, 1., seed) * sin(fract(phase) * 3.1416);
      pos.x += step(.90, m) * (.02 + .24 * tilt.x + .1 * sweep) * sin(t * 4. + m);
      vec2 eye = (p - vec2(.31, .46)) * unit;
      pos -= tilt * .078 * exp(-42. * dot(eye, eye));
      vec2 split = vec2(.003 + .005 * sin(17. * p.y - t * 2.) +
                         .016 * sweep + grab * .17, .005 * lens);
      color = vec3(sampleArt(pos + split).r, sampleArt(pos).g, sampleArt(pos - split).b);
      color += (.1 + .15 * lens) * step(.88, seed) * vec3(.02, .6, .9) * (.4 + sweep);
      color += (hash(floor(p * vec2(780., 470.)) + floor(12. * t)) - .5) * .082;
    `,
    acid: `
      // The chrome sun stays coherent as its orbit twists the op-art landscape.
      vec2 center = vec2(.71, .49);
      vec2 v = (p - center) * unit;
      float radius = length(v);
      float melt = smoothstep(.17, .59, radius);
      float swirl = .085 * sin(radius * 11. - t * 1.18) * melt +
                    .25 * sin(t * .81) * exp(-radius * 2.) + tilt.x * .52;
      vec2 spiral = rot(swirl) * v;
      spiral += (rot(-1.48 * lens) * d - d) * (.49 + .32 * melt);
      float drips = sin(22. * spiral.x + 4. * sin(spiral.y * 6. - t) + t);
      spiral.y += .041 * melt * drips * sin(6. * spiral.y + .89 * t);
      spiral.x += .026 * melt * sin(17. * spiral.y + drips + 1.6 * t);
      vec2 pos = center + spiral / unit;
      // Mirror overflow back into the world, without a stretched border.
      pos = 1. - abs(1. - abs(pos));
      // Follow the local texture derivatives to prevent shimmering in compressed spirals.
      color = texture(photo, pos, -.14).rgb;
      float phase = 33. * radius - 3.5 * t + drips + 5. * lens;
      vec3 ink = prism(phase * .37 + 1.6);
      float ring = band(sin(phase), .25);
      color = mix(color, ink * (.15 + color), (.15 + .24 * lens) * melt);
      color += (1. - color) * (.25 + .44 * lens) * ink * ring;
    `,
    holo: `
      // Delayed diffracted silhouettes separate, trail and fuse across a moving foil.
      vec2 face = (p - vec2(.5, .5)) * unit;
      vec2 flow = vec2(sin(6. * face.y + t), cos(6. * face.x + .83 * t));
      vec2 pos = p + (.012 * flow - .046 * tilt - d * lens * .28) / unit;
      vec2 split = (.009 * flow + vec2(.009, 0.) + .056 * lens *
                   vec2(cos(t + d.y * 7.), sin(t + d.x * 4.))) / unit;
      vec3 body = sampleArt(pos);
      vec3 film = vec3(sampleArt(pos + split).r, body.g, sampleArt(pos - split).b);
      float bright = max(body.r, max(body.g, body.b));
      float phase = dot(face, vec2(15., 7.)) + 3. * sin(4. * face.y + 1.3 * t)
                    + bright * 3. - t * 2.3 + lens * 6.;
      color = mix(body, film, .57 + .36 * lens);
      color *= .82 + .36 * prism(phase);
      vec2 trail = (.065 * vec2(sin(t * .86), cos(t * .71) * .48) - .23 * tilt) / unit;
      for (int i = 1; i <= 3; i++) {
        float k = float(i);
        vec2 lag = trail * k + vec2(.016 * k * sin(t + k + p.y * 8.), 0.);
        vec3 ghost = sampleArt(pos + lag);
        color += (1. - color) * (.58 - k * .10) * prism(.3 * phase + k * 2.) *
                 ghost * (1. - bright * .69);
      }
      color += (1. - color) * prism(phase + 1.) * bright *
               (.15 + .42 * lens + .45 * band(sin(.41 * phase), .19));
    `,
    y2k: `
      // Polar lanes give each star its own depth, acceleration and exposure streak.
      vec2 vanishing = vec2(.90, .24) + .29 * tilt;
      vec2 v = (p - vanishing) * unit;
      float dist = max(.002, length(v));
      float angle = atan(v.y, v.x + .00001);
      vec2 pos = p + vec2(.007 * sin(2.6 * t), .01 * cos(1.9 * t)) + tilt * .038;
      pos -= lens * d * .18 / unit;
      color = sampleArt(pos);
      vec3 speed = vec3(0.);
      for (int i = 0; i < 2; i++) {
        float layer = float(i);
        float lane = angle * (35. + 25. * layer);
        float id = hash(vec2(floor(lane), layer));
        float run = log2(dist) * .58 - t * (.55 + .45 * id) + id * 19.;
        float tail = fract(run);
        float width = .048 + layer * .029 + power * .069;
        float footprint = max(width, fwidth(lane) * .94);
        float line = band(fract(lane) - .2 - .6 * id, footprint) * width / footprint;
        float lengthen = .11 + layer * .12 + .22 * power;
        speed += line * band(tail - lengthen, lengthen) * mix(vec3(.21, .54, 1.), vec3(1.), id);
      }
      float blue = clamp(color.b - color.r, 0., 1.);
      float sweep = p.x + .45 * p.y + .12 * blue + .56 * tilt.x;
      float glint = band(fract(.57 * sweep + .3 * t) - .5, .025);
      float gloss = band(fract(.57 * sweep + .3 * t) - .5, .117);
      color += (1. - color) * (glint * .67 + gloss * .28 + .45 * lens) * vec3(.8, .95, 1.);
      float fade = smoothstep(.07, .46, dist);
      color = mix(color, vec3(.18, .44, 1.), .28 * speed.b * fade);
      color += speed * (.55 + power * .19) * fade;
      // A rotating four-point specular highlight pinned to the canopy.
      vec2 star = rot(.28 * sin(1.8 * t)) * ((pos - vec2(.596, .337)) * unit);
      float sparkle = band(star.x * star.y, .00027) * band(length(star), .18);
      color += vec3(.72, .84, 1.) * sparkle * (.6 + .34 * sin(3. * t));
    `
  };

  function mount(scene, image, controller) {
    const { signal } = controller;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
    if (!gl) return;
    const program = gl.createProgram();
    const texture = gl.createTexture();
    let frame;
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
    const compilation = gl.getExtension("KHR_parallel_shader_compile");
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, common + scene + "pixel = vec4(color, 1.0); }");
    gl.linkProgram(program);

    function start() {
      if (compilation && !gl.getProgramParameter(program, compilation.COMPLETION_STATUS_KHR)) {
        frame = requestAnimationFrame(start);
        return;
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return controller.abort();
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      } catch {
        return controller.abort();
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) return controller.abort();
      animate();
    }

    function animate() {
      const uniform = name => gl.getUniformLocation(program, name);
      const mouse = uniform("mouse"), time = uniform("time"), power = uniform("power");
      const crop = uniform("crop"), lod = uniform("lod");
      const aspect = image.naturalWidth / image.naturalHeight;
      gl.uniform2f(uniform("unit"), aspect, 1);
      let dirty = true;
      let mobile;

      function resize() {
        const w = artwork.clientWidth, h = artwork.clientHeight;
        if (!w || !h) return;
        mobile = w <= 800 || matchMedia("(pointer: coarse)").matches;
        const limit = mobile ? 680000 : 1500000;
        const scale = Math.min(devicePixelRatio, Math.sqrt(limit / (w * h)), 2560 / Math.max(w, h));
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        gl.viewport(0, 0, canvas.width, canvas.height);
        // Reproduce background-size: cover, including off-centre portrait crops.
        const css = getComputedStyle(artwork);
        const sx = Math.min(1, w / h / aspect), sy = Math.min(1, aspect * h / w);
        const x = parseFloat(css.backgroundPositionX || css.getPropertyValue("--focus-x") || "50%") / 100;
        const y = parseFloat(css.backgroundPositionY || css.getPropertyValue("--focus-y") || "50%") / 100;
        if (!Number.isFinite(x + y)) return controller.abort();
        gl.uniform4f(crop, (1 - sx) * x, (1 - sy) * y, sx, sy);
        gl.uniform1f(lod, Math.max(0, Math.log2(image.naturalWidth * sx / canvas.width) - .28));
        dirty = false;
      }
      function invalidate() { dirty = true; }
      const observer = new ResizeObserver(invalidate);
      observer.observe(artwork);
      signal.addEventListener("abort", () => observer.disconnect(), { once: true });
      window.addEventListener("resize", invalidate, { signal });

      let x = .5, y = .5, tx = .5, ty = .5, strength = 0;
      let until = 0, elapsed = 0, previous = 0;
      function aim(event) {
        const rect = artwork.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        tx = (event.clientX - rect.left) / rect.width;
        ty = (event.clientY - rect.top) / rect.height;
        until = performance.now() + 1050;
      }
      function release() { until = 0; }
      for (const name of ["pointermove", "pointerdown"]) {
        hero.addEventListener(name, aim, { passive: true, signal });
      }
      hero.addEventListener("pointerleave", event => {
        if (event.pointerType === "mouse") release();
      }, { signal });
      hero.addEventListener("pointercancel", release, { signal });

      function draw(now) {
        frame = requestAnimationFrame(draw);
        const active = now < until;
        const fps = mobile ? (active ? 30 : 24) : (active ? 60 : 30);
        if (now - previous < 1000 / fps - 1 && !dirty) return;
        if (dirty) resize();
        if (dirty) return;
        const dt = Math.min(.08, (now - previous) / 1000);
        previous = now;
        const ease = 1 - Math.exp(-dt * 12);
        x += (tx - x) * ease;
        y += (ty - y) * ease;
        strength += ((active ? 1 : 0) - strength) * (1 - Math.exp(-dt * (active ? 10 : 3)));
        elapsed += dt * (1 + strength * (scene === scenes.y2k ? 1.55 : .36));
        gl.uniform1f(time, elapsed);
        gl.uniform1f(power, strength);
        gl.uniform2f(mouse, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!canvas.isConnected) {
          if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return controller.abort();
          artwork.append(canvas);
          artwork.dataset.gpu = "";
        }
      }
      frame = requestAnimationFrame(draw);
    }
    start();
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false, current;
  async function sync() {
    current?.abort();
    const theme = root.dataset.theme;
    if (!visible || reduced.matches || document.hidden || root.hasAttribute("data-paused") ||
        !Object.hasOwn(scenes, theme)) return;
    const controller = new AbortController();
    current = controller;
    const css = getComputedStyle(artwork);
    const source = css.backgroundImage.match(/^url\(["']?(.+?)["']?\)$/)?.[1];
    if (!source) return;
    const image = new Image();
    image.src = source;
    try {
      await image.decode();
      if (!controller.signal.aborted) mount(scenes[theme], image, controller);
    } catch {
      controller.abort();
    }
  }

  new MutationObserver(sync).observe(root, { attributeFilter: ["data-theme", "data-paused"] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(artwork);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
})();
