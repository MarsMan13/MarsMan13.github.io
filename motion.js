// The paper titles become reversible, scroll-driven type paths.
// Only their accessible originals in index.html need to be maintained.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ink = document.querySelector(".ink");
  const hero = document.querySelector(".hero");
  const articles = Array.from(document.querySelectorAll("article"));
  const paths = [
    "M-620 200 C-400 -200 50 790 300 568 S605 12 970 232 S1440 870 1690 396",
    "M-490 393 C-180 25 790 -46 920 292 C1110 812 28 890 52 414 C64 174 568 143 845 416 S1480 940 1700 227",
    "M-930 140 C-400 660 -83 -124 480 370 S1000 910 1430 455 S1850 75 2300 84"
  ];
  function create(tag, attrs={}) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    return node;
  }
  const scrolls = articles.map((article,i) => {
    const title = article.querySelector("h3").textContent;
    const svg = create("svg",{class:"inscription", "aria-hidden":"true", viewBox:"0 0 1000 820", preserveAspectRatio:"none"});
    const id = "track-"+i;
    svg.append(create("path",{fill:"none", id, d:paths[i%paths.length]}));
    const tracks = [0,1].map(j => {
      const text = create("text",{dy: j ? 164 : -8});
      const path = create("textPath",{href:"#"+id, startOffset:"-420"});
      path.textContent=(title+" / ").repeat(15);
      text.append(path);
      svg.append(text);
      return path;
    });
    article.prepend(svg);
    return {article,tracks};
  });
  const still = () => reduced.matches || root.hasAttribute("data-paused");
  let frame;
  function update() {
    frame = 0;
    const h = innerHeight;
    const offset = Math.min(1,Math.max(0,scrollY/(hero.offsetHeight*.88)));
    ink.style.opacity = (.77*offset).toFixed(3);
    for (const {article,tracks} of scrolls) {
      const box=article.getBoundingClientRect();
      if (box.top>h+200 || box.bottom < -200) continue;
      const phase=still()?0:(box.top+.5*box.height-h*.5)/h;
      tracks[0].setAttribute("startOffset",Math.round(-700+phase*672));
      tracks[1].setAttribute("startOffset",Math.round(-870-phase*544));
    }
  }
  const schedule = () => { if(!frame) frame=requestAnimationFrame(update); };
  update();
  document.addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  document.addEventListener("toggle",schedule,true);

  // Leave a trace of actual words from the section being explored.
  let index=0, last=0, prevX=0, prevY=0;
  const points=new Set();
  const release = () => { delete root.dataset.hold; };
  function clean() {
    release();
    points.forEach(p=>p.remove());
    points.clear();
    schedule();
  }
  document.addEventListener("pointerdown",e=>{
    if(!still() && e.button===0 && !e.target.closest("a,button,dialog,summary,details")) root.dataset.hold="";
  });
  for (const name of ["pointerup","pointerleave","pointercancel"]) document.addEventListener(name,release);
  addEventListener("blur",release);
  document.addEventListener("pointermove",e=>{
    if(still() || e.pointerType!=="mouse" || e.target.closest("dialog") || performance.now()-last<34) return;
    const dx=e.clientX-prevX,dy=e.clientY-prevY;
    if(dx*dx+dy*dy<240) return;
    last=performance.now();
    prevX=e.clientX;
    prevY=e.clientY;
    const source=(e.target.closest("article")?.querySelector("h3") || document.querySelector("h1")).textContent.replace(/\s/g,"");
    const ch=document.createElement("span");
    ch.setAttribute("aria-hidden","true");
    ch.className="cursor-type";
    ch.textContent=source[index++%source.length];
    ch.style.left=e.clientX+"px";
    ch.style.top=e.clientY+"px";
    ch.style.setProperty("--twist",Math.atan2(dy,dx)+"rad");
    const remove=()=>{ch.remove(); points.delete(ch);};
    ch.addEventListener("animationend",remove,{once:true});
    document.body.append(ch);
    points.add(ch);
    if(points.size>40) {
      const first=points.values().next().value;
      first.remove();
      points.delete(first);
    }
  },{passive:true});
  reduced.addEventListener("change",clean);
  new MutationObserver(clean).observe(root,{attributeFilter:["data-paused","data-theme"]});
})();
