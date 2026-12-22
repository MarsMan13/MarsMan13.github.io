// A single type atlas, one photograph and one compiled scene per visit.
(() => {
  const root = document.documentElement;
  const artwork = document.querySelector(".artwork");
  if (!artwork || !window.WebGL2RenderingContext ||
      !window.ResizeObserver || location.protocol === "file:") return;

  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
      uv = vec2(p.x, 1.0 - p.y);
      gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
    }`;


  const common = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 pixel;
    uniform sampler2D photo, atlas;
    uniform float t, aspect, energy, pressure, travel;
    uniform vec2 mouse;
    const float PI = 3.14159265359, TAU = 6.28318530718;
    mat2 rot(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
    float hash(vec2 p) {
      vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
      a += dot(a, a.yzx + 33.33);
      return fract((a.x + a.y) * a.z);
    }
    float typeAt(int row, vec2 pos) {
      vec2 p = vec2(.01 + .98*pos.x, (float(row) + .08 + .84*pos.y)*.125);
      float ink = texture(atlas, p, -0.55).r;
      return all(equal(pos,clamp(pos,0.,1.))) ? ink : 0.;
    }
  `;
  const compose = `
    void main() {
      // Fold the whole scene across a moving crease as papers enter the frame.
      float entering = smoothstep(.02,.94,travel);
      vec2 q = uv-.5;
      q.x *= aspect;
      float a = atan(q.y,q.x) + .44*travel;
      float r = length(q);
      float wave = cos(a * 4. - r*3. - t*.24);
      q = rot(entering*(.62*wave + travel*.41)) * q;
      q.x /= aspect;
      q *= mix(1., .7 + .35*wave, entering);
      vec2 p = 1.-abs(mod(q+.5,2.)-1.);
      vec3 c = scene(p);
      // At the end of a sustained press the papers form a second, moving text surface.
      if (pressure > .58) {
        vec2 d = (uv - mouse) * vec2(aspect,1.);
        float theta = atan(d.y,d.x+.00001);
        float depth = log(max(.009,length(d)));
        float reveal = smoothstep(.58,.98,pressure);
        float wound = 1.34*depth - .29*t + theta/TAU;
        float x = fract(theta/TAU + .08*t + .18*sin(depth*4.-t));
        float y = fract(wound);
        float names = typeAt(4,vec2(x*1.04,(y-.18)*4.6));
        float cuts = typeAt(3,vec2(x*1.04,(y-.45)*12.));
        float seam = 1.-smoothstep(.002,.008,abs(y-.125));
        vec3 inv = mix(vec3(.98),vec3(.018),smoothstep(.25,.65,dot(c,vec3(.25,.63,.12))));
        c = mix(c,inv,reveal*(names+.85*cuts+.7*seam)*smoothstep(.04,.17,length(d)));
      }
      c += .023 * (hash(gl_FragCoord.xy)-.5);
      // Invalid fragments must not hide the artwork underneath.
      pixel = any(isnan(c)) || any(isinf(c)) ? vec4(0.) : vec4(c,1.);
    }`;

  // Text comes from the same HTML as the non-GL fallback. Normalize by glyph ink bounds
  // so the shaders can bend, repeat or stretch each line in its own coordinate system.
  const fonts = {
    aero:"800 140px Nunito", retro:"700 140px Pixel", glitch:"400 140px Anton",
    acid:"400 140px Anton", holo:"italic 500 140px Bodoni", y2k:"900 140px Orbitron"
  };
  async function makeType(theme) {
    const font = fonts[theme];
    await document.fonts.load(font);
    const map = document.createElement("canvas");
    map.width = map.height = 2048;
    const ctx = map.getContext("2d", {alpha:false});
    ctx.font = font;
    ctx.fillStyle = "white";
    const names = Array.from(document.querySelectorAll("#name span"), el => el.textContent);
    const lines = [...names, names.join(" "), document.querySelector(".role").textContent,
      Array.from(document.querySelectorAll("article h3"), el => el.textContent).join(" / "),
      "SEOUL 37°27′ N / 126°57′ E", "STRUCTURE CONSTRAINT SYSTEM", "AIDAS LAB SEOUL NATIONAL UNIVERSITY"];
    lines.forEach((line,i) => {
      const value = i < 3 && (theme === "holo" || theme === "aero") ? line : line.toUpperCase();
      const b = ctx.measureText(value);
      const sx = .98*2048 / (b.actualBoundingBoxRight + b.actualBoundingBoxLeft);
      const sy = .84*256 / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent);
      ctx.setTransform(sx,0,0,sy,20.48 + b.actualBoundingBoxLeft*sx,
        256*i + 20.48 + b.actualBoundingBoxAscent*sy);
      ctx.fillText(value,0,0);
    });
    return map;
  }

  function mount(scene, image, map, controller) {
    const { signal } = controller;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
    if (!gl) return;
    const program = gl.createProgram();
    const textures = [gl.createTexture(), gl.createTexture()];
    let frame;
    signal.addEventListener("abort", () => {
      cancelAnimationFrame(frame);
      canvas.remove();
      delete artwork.dataset.gpu;
      for (const texture of textures) gl.deleteTexture(texture);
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
    attach(gl.FRAGMENT_SHADER, common + scene + compose);
    gl.linkProgram(program);

    function start() {
      if (compilation && !gl.getProgramParameter(program, compilation.COMPLETION_STATUS_KHR)) {
        frame = requestAnimationFrame(start);
        return;
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn(gl.getAttachedShaders(program).map(shader => gl.getShaderInfoLog(shader)).join(" "));
        return controller.abort();
      }
      gl.useProgram(program);

      for (const [i, source] of [image,map].entries()) {
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.uniform1i(gl.getUniformLocation(program, i ? "atlas" : "photo"), i);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        } catch {
          return controller.abort();
        }
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      if (gl.getError() !== gl.NO_ERROR) return controller.abort();
      animate();
    }

    function animate() {
      const uniform = name => gl.getUniformLocation(program, name);
      const uniforms = Object.fromEntries(["mouse","t","travel","energy","pressure","aspect"].map(n=>[n,uniform(n)]));
      let width, height, mobile, dirty = true, verify = true, last = 0, time = 0;
      let pointer = null;
      let x=.5, y=.5, tx=.5, ty=.5, until=0, strength=0, press=0, down=false;
      function resize() {
        width = artwork.clientWidth;
        height = artwork.clientHeight;
        if (!width || !height) return;
        mobile = width <= 800 || matchMedia("(pointer: coarse)").matches;
        const limit = mobile ? 730000 : 1600000;
        const scale = Math.min(devicePixelRatio, Math.sqrt(limit/(width*height)), 2560/Math.max(width,height));
        const w = Math.max(1, Math.round(width*scale));
        const h = Math.max(1, Math.round(height*scale));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.uniform1f(uniforms.aspect,width/height);
        dirty = false;
      }

      // A successful GL call can still produce an empty picture. Check one row
      // before covering the still, and on page return, never in the steady loop.
      function hasPicture() {
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        if (!w || !h || gl.isContextLost()) return false;
        const row = new Uint8Array(w * 4);
        try {
          gl.readPixels(0, Math.floor(h/2), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
        } catch {
          return false;
        }
        if (gl.getError() !== gl.NO_ERROR) return false;
        for (let i=0; i<row.length; i+=4) {
          if (row[i+3] && (row[i] > 8 || row[i+1] > 8 || row[i+2] > 8)) return true;
        }
        return false;
      }

      function schedule() {
        if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
      }
      function invalidate() { dirty = true; schedule(); }
      const observer = new ResizeObserver(invalidate);
      observer.observe(artwork);
      signal.addEventListener("abort", () => observer.disconnect(), {once:true});
      function move(e) {
        // Events can arrive before the first ResizeObserver callback or frame.
        // Keep client pixels until the drawing surface has a positive size.
        if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
        pointer = {x:e.clientX, y:e.clientY};
        until = performance.now() + 1150;
      }
      function release() { down=false; }
      const passive = { signal, passive:true };
      document.addEventListener("pointermove", move, passive);
      document.addEventListener("pointerdown", e => {
        if (e.target.closest("a,button,dialog,summary,details") || e.button) return;
        move(e);
        down=true;
      }, passive);
      for (const name of ["pointerup","pointercancel","pointerleave"]) document.addEventListener(name,release,passive);
      window.addEventListener("blur",release,passive);
      function resume() {
        release();
        if (document.hidden) return;
        verify = true;
        invalidate();
      }
      document.addEventListener("visibilitychange",resume,passive);
      window.addEventListener("pageshow",resume,passive);
      reduced.addEventListener("change",schedule,passive);
      const paused = new MutationObserver(schedule);
      paused.observe(root,{attributeFilter:["data-paused"]});
      signal.addEventListener("abort", () => paused.disconnect(), {once:true});
      function draw(now) {
        frame=0;
        if (document.hidden) return;
        const still = reduced.matches || root.hasAttribute("data-paused");
        const active = down || now < until;
        const fps = mobile ? (active ? 30 : 24) : (active ? 60 : 32);
        if (!dirty && still) return;
        if (!dirty && now-last < 1000/fps-1) return schedule();
        if (dirty) resize();
        if (dirty) return;
        if (pointer) {
          tx = Math.max(0,Math.min(1,pointer.x/width));
          ty = Math.max(0,Math.min(1,pointer.y/height));
          pointer = null;
        }
        const dt = still ? 0 : Math.min(.07,(now-last)/1000);
        last=now;
        const ease = 1-Math.exp(-dt*10);
        x += (tx-x)*ease;
        y += (ty-y)*ease;
        strength += ((active?1:0)-strength) * (1-Math.exp(-dt*(active?9:2.8)));
        press += ((down?1:0)-press) * (1-Math.exp(-dt*4));
        time += dt;
        gl.uniform1f(uniforms.t,time);
        gl.uniform1f(uniforms.travel,still?0:Math.max(0,scrollY/height));
        gl.uniform1f(uniforms.energy,strength);
        gl.uniform1f(uniforms.pressure,press);
        gl.uniform2f(uniforms.mouse,x,y);
        gl.drawArrays(gl.TRIANGLES,0,3);
        if (verify) {
          if (!hasPicture()) return controller.abort();
          verify = false;
        }
        if (!canvas.isConnected) {
          artwork.append(canvas);
          artwork.dataset.gpu="";
        }
        if (!still) schedule();
      }
      frame=0;
      schedule();
    }
    start();
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let current;
  async function sync() {
    current?.abort();
    const theme = root.dataset.theme;
    const scene = window.afterimage?.[theme];
    if (!scene) return;
    const controller = current = new AbortController();
    const image = new Image();
    image.src = "assets/" + theme + ".webp?v=visions1";
    try {
      const [map] = await Promise.all([makeType(theme),image.decode()]);
      if (!controller.signal.aborted) mount(scene,image,map,controller);
    } catch {
      controller.abort();
    }
  }
  new MutationObserver(sync).observe(root,{attributeFilter:["data-theme"]});
  sync();
})();
