(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const root = document.documentElement;
  const bootCount = document.querySelector(".boot__count");

  let count = 0;
  const bootTimer = window.setInterval(() => {
    count += Math.ceil((100 - count) * 0.22);
    if (count > 99) count = 100;
    bootCount.textContent = String(count).padStart(3, "0");
    if (count === 100) {
      window.clearInterval(bootTimer);
      window.setTimeout(() => root.classList.add("is-ready"), reducedMotion ? 10 : 220);
    }
  }, reducedMotion ? 5 : 28);

  const menuButton = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".site-menu");
  const main = document.querySelector("main");
  const setMenu = (open) => {
    menuButton.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-hidden", String(!open));
    menu.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    main.toggleAttribute("inert", open);
    if (open) window.setTimeout(() => menu.querySelector("a")?.focus(), 100);
  };
  const toggleMenu = () => setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  let menuPointerActivated = false;
  menuButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    menuPointerActivated = true;
    toggleMenu();
  });
  menuButton.addEventListener("click", () => {
    if (menuPointerActivated) {
      menuPointerActivated = false;
      return;
    }
    toggleMenu();
  });
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

  const reveals = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.16 });
  reveals.forEach((element) => revealObserver.observe(element));

  const progress = document.querySelector(".scroll-progress");
  window.addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
  }, { passive: true });

  if (!coarsePointer) {
    const cursor = document.querySelector(".cursor");
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty;
    window.addEventListener("pointermove", (event) => { tx = event.clientX; ty = event.clientY; });
    document.querySelectorAll("a, button, .project-teaser").forEach((item) => {
      item.addEventListener("pointerenter", () => cursor.classList.add("is-active"));
      item.addEventListener("pointerleave", () => cursor.classList.remove("is-active"));
    });
    const moveCursor = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      cursor.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(moveCursor);
    };
    moveCursor();

    document.querySelectorAll(".magnetic").forEach((item) => {
      item.addEventListener("pointermove", (event) => {
        const rect = item.getBoundingClientRect();
        item.style.transform = `translate(${(event.clientX - rect.left - rect.width / 2) * 0.12}px, ${(event.clientY - rect.top - rect.height / 2) * 0.15}px)`;
      });
      item.addEventListener("pointerleave", () => { item.style.transform = ""; });
    });
  }

  const content = window.SITE_CONTENT;
  const dialog = document.querySelector(".project-dialog");
  const dialogClose = dialog.querySelector(".project-dialog__close");
  let previousFocus = null;
  const linkLabels = { project: "PROJECT", paper: "PAPER", repository: "REPOSITORY", venue: "VENUE" };

  const closeProject = () => {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    dialog.classList.remove("is-entered");
    window.setTimeout(() => {
      dialog.close();
      dialog.classList.remove("is-closing");
      document.body.style.overflow = "";
      main.removeAttribute("inert");
      previousFocus?.focus();
    }, reducedMotion ? 10 : 720);
  };

  const openProject = (projectId, trigger) => {
    const project = content.projects.find((item) => item.id === projectId);
    if (!project) return;
    previousFocus = trigger;
    dialog.querySelector(".project-dialog__count").textContent = `PROJECT / ${project.number}`;
    dialog.querySelector(".project-dialog__meta").textContent = `${project.period} · ${project.venue} · ${project.role} · ${project.areas.join(" / ")}`;
    dialog.querySelector("#dialog-title").innerHTML = `${project.title}<small>${project.fullTitle}</small>`;
    dialog.querySelector(".project-dialog__summary").textContent = project.summary;
    const image = dialog.querySelector(".project-dialog__visual img");
    image.src = project.image;
    image.alt = project.imageAlt;
    dialog.querySelector(".project-dialog__approach").textContent = `${project.approach} ${project.result}`;
    dialog.querySelector(".project-dialog__contribution").textContent = project.contribution;
    dialog.querySelector(".project-dialog__metrics").innerHTML = project.metrics.map((metric) => `<div class="project-dialog__metric"><strong>${metric.value}</strong><span>${metric.label}</span></div>`).join("");
    dialog.querySelector(".project-dialog__links").innerHTML = Object.entries(project.links).map(([kind, href]) => `<a href="${href}" target="_blank" rel="noreferrer">${linkLabels[kind] || kind.toUpperCase()} ↗</a>`).join("");
    const dialogScroll = dialog.querySelector(".project-dialog__scroll");
    dialogScroll.scrollTop = 0;
    document.body.style.overflow = "hidden";
    main.setAttribute("inert", "");
    dialog.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      dialog.classList.add("is-entered");
      dialogScroll.scrollTop = 0;
      dialogClose.focus();
    }));
  };

  document.querySelectorAll("[data-open-project]").forEach((button) => {
    button.addEventListener("click", () => openProject(button.dataset.openProject, button));
  });
  dialogClose.addEventListener("pointerdown", (event) => { event.preventDefault(); closeProject(); });
  dialogClose.addEventListener("click", (event) => { if (event.detail === 0) closeProject(); });
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); closeProject(); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) closeProject(); });

  const transmission = document.querySelector(".transmission");
  let transmissionTimer = 0;
  document.querySelector(".easter-egg").addEventListener("click", () => {
    window.clearTimeout(transmissionTimer);
    transmission.classList.add("is-visible");
    transmissionTimer = window.setTimeout(() => transmission.classList.remove("is-visible"), 2600);
  });

  if (content.analytics.provider === "ga4" && /^G-[A-Z0-9]+$/.test(content.analytics.siteId)) {
    const analyticsScript = document.createElement("script");
    analyticsScript.async = true;
    analyticsScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(content.analytics.siteId)}`;
    document.head.appendChild(analyticsScript);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(){ window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", content.analytics.siteId, { anonymize_ip: true });
  }

  const canvas = document.querySelector("#field");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, powerPreference: "high-performance" });
  if (!gl) return;

  const vertexSource = `
    attribute vec2 a_position;
    void main(){ gl_Position = vec4(a_position, 0.0, 1.0); }
  `;
  const fragmentSource = `
    precision highp float;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    uniform float u_time;
    uniform float u_scroll;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
    }
    float fbm(vec2 p) {
      float v=0.0, a=.5;
      for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+17.7; a*=.5; }
      return v;
    }
    void main() {
      vec2 uv=(gl_FragCoord.xy-.5*u_resolution.xy)/min(u_resolution.x,u_resolution.y);
      vec2 mouse=(u_mouse-.5*u_resolution)/min(u_resolution.x,u_resolution.y);
      float t=u_time*.12;
      vec2 p=uv;
      p.x += .13*sin(p.y*3.0+t*2.0);
      p.y += .10*cos(p.x*2.5-t);
      float n=fbm(p*2.2+vec2(t,-t*.7));
      float d=length(p-vec2(.28+.12*sin(t), .02+.08*cos(t*.7)));
      d += .18*sin(3.2*atan(p.y,p.x)+n*4.0+t);
      d -= .15*n;
      d -= .08/(.07+length(p-mouse))*(1.0-smoothstep(.0,.9,length(mouse)));
      float body=smoothstep(.59,.25,d);
      float edge=smoothstep(.09,.0,abs(d-.34));
      float bands=.5+.5*sin((d+n*.15)*42.0-u_time*.42);
      vec3 silver=mix(vec3(.035),vec3(.88),smoothstep(.2,.95,n+bands*.26));
      silver*=.5+1.2*edge;
      vec3 red=vec3(1.0,.025,.012)*pow(max(0.0,edge),2.0)*2.8;
      float scan=smoothstep(.992,1.0,sin((uv.y+u_scroll*.2)*220.0+u_time*1.8));
      vec3 color=mix(vec3(.0),silver,body*.72)+red+scan*.035;
      float vignette=1.0-smoothstep(.45,1.2,length(uv));
      color*=vignette;
      gl_FragColor=vec4(color,body*.68+edge*.7+scan*.2);
    }
  `;
  const compile = (type, source) => {
    const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program); gl.useProgram(program);
  const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "u_resolution");
  const mouse = gl.getUniformLocation(program, "u_mouse");
  const time = gl.getUniformLocation(program, "u_time");
  const scroll = gl.getUniformLocation(program, "u_scroll");
  const pointer = { x: innerWidth * .5, y: innerHeight * .5 };
  window.addEventListener("pointermove", (event) => { pointer.x=event.clientX; pointer.y=innerHeight-event.clientY; }, { passive:true });
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 1.6);
    canvas.width = Math.floor(innerWidth * ratio); canvas.height = Math.floor(innerHeight * ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
  };
  resize(); window.addEventListener("resize", resize);
  const start = performance.now();
  let animationFrame = 0;
  let pageVisible = !document.hidden;
  const render = (now) => {
    const ratio = canvas.width / innerWidth;
    gl.uniform2f(resolution,canvas.width,canvas.height);
    gl.uniform2f(mouse,pointer.x*ratio,pointer.y*ratio);
    gl.uniform1f(time,reducedMotion?0:(now-start)/1000);
    gl.uniform1f(scroll,window.scrollY/Math.max(innerHeight,1));
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (!reducedMotion && pageVisible) animationFrame = requestAnimationFrame(render);
  };
  animationFrame = requestAnimationFrame(render);
  document.addEventListener("visibilitychange", () => {
    pageVisible = !document.hidden;
    if (pageVisible && !reducedMotion) {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(render);
    }
  });
})();
