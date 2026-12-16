(() => {
  "use strict";
  const root = document.documentElement;
  const pages = Array.from(document.querySelectorAll(".page"));
  const nav = Array.from(document.querySelectorAll("[data-nav]"));
  const motionToggle = document.querySelector("#motion-toggle");
  const motionLabel = document.querySelector("#motion-label");
  const hero = document.querySelector("#hero");
  const logo = document.querySelector("#logo-position");
  const canvas = document.querySelector("#world");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover:hover) and (pointer:fine)");
  const videos = Array.from(document.querySelectorAll(".art-motion"));
  let active = "home", motion = !reduced.matches;
  let frame = 0, last = 0, elapsed = 0;
  let width = 0, height = 0, dpr = 1, x = 0, y = 0, targetX = 0, targetY = 0;
  const visible = new Set();
  // All links are ordinary fragment links. Browser history and deep links work.
  root.classList.add("js");
  motionToggle.hidden = false;

  function route(shouldFocus = true) {
    const id = location.hash.slice(1);
    if (id === "main") return;
    const next = pages.some(page => page.id === id) ? id : "home";
    active = next;
    for (const page of pages) page.hidden = page.id !== active;
    const selected = active === "nike-snkrs" ? "work" : active;
    for (const link of nav) {
      if (link.dataset.nav === selected) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    const titles = {"home":"Independent Design House","work":"Work","partners":"Partners","about":"About Us","nike-snkrs":"Nike SNKRS / 2019"};
    document.title = "Palace Creeps — " + titles[active];
    window.scrollTo(0,0);
    if (shouldFocus) {
      const title = document.querySelector("#" + active + " h1");
      title.setAttribute("tabindex","-1");
      title.focus({preventScroll:true});
    }
    if (active === "nike-snkrs") { for (const v of videos) if (!v.poster) v.poster=v.dataset.poster; }
    if (active === "home") resize();
    else for (const v of videos) if (active !== "nike-snkrs") v.pause();
    syncFrame();
  }
  window.addEventListener("hashchange", () => route());
  // Store only the visitor's motion preference. No tracking or analytics.
  try {
    const saved = localStorage.getItem("pc-motion");
    if (saved === "off") motion = false;
    if (saved === "on" && !reduced.matches) motion = true;
  } catch (_) {}
  function updateMotion() {
    root.classList.toggle("motion-off", !motion);
    motionToggle.setAttribute("aria-pressed", String(!motion));
    motionLabel.textContent = motion ? "MOTION ON" : "MOTION OFF";
    if (!motion) {
      targetX = targetY = x = y = 0;
      logo.style.setProperty("--logo-x","0px");
      logo.style.setProperty("--logo-y","0px");
      for (const v of videos) v.pause();
    } else for (const v of visible) startVideo(v);
    if (active === "home") draw();
    syncFrame();
  }
  motionToggle.addEventListener("click", () => {
    motion = !motion;
    try { localStorage.setItem("pc-motion",motion ? "on" : "off"); } catch (_) {}
    updateMotion();
  });
  reduced.addEventListener("change", event => {
    motion = !event.matches;
    updateMotion();
  });

  // Wireframe sphere: original mathematical geometry, no external model or SVG.
  const lines = [];
  const tau = Math.PI * 2;
  const meridians = 28, parallels = 15;
  function point(lat, lon) {
    const r = Math.cos(lat);
    return [r*Math.cos(lon), Math.sin(lat), r*Math.sin(lon)];
  }
  for (let j=0;j<meridians;j++) {
    let line=[];
    for (let i=0;i<=64;i++) line.push(point(-Math.PI/2+Math.PI*i/64,tau*j/meridians));
    lines.push(line);
  }
  for (let j=1;j<parallels;j++) {
    let line=[];
    for(let i=0;i<=104;i++) line.push(point(-Math.PI/2+Math.PI*j/parallels,tau*i/104));
    lines.push(line);
  }
  function resize() {
    if (!ctx || active !== "home") return;
    const box=hero.getBoundingClientRect();
    width=Math.round(box.width);height=Math.round(box.height);
    if (!width || !height) return;
    dpr=Math.min(devicePixelRatio||1,1.65);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    draw();
  }
  function draw() {
    if (!ctx || !width || !height) return;
    ctx.clearRect(0,0,width,height);
    const mobile=width<650;
    const radius = mobile ? Math.max(width*.76,height*.39) : Math.min(width*.47,height*.77);
    const cx=width*.5-x*11, cy=height*(mobile?.54:.57)-y*10;
    const yaw=elapsed*.00007+x*.13+0.15;
    const tilt=.47+y*.10;
    const roll=-.22;
    const sx=Math.sin(tilt),cxr=Math.cos(tilt),sy=Math.sin(yaw),cyr=Math.cos(yaw),sr=Math.sin(roll),cr=Math.cos(roll);
    const camera=4.7;
    function project(p) {
      let px=p[0]*cyr+p[2]*sy;
      let pz=-p[0]*sy+p[2]*cyr;
      let py=p[1]*cxr-pz*sx;
      pz=p[1]*sx+pz*cxr;
      let qx=px*cr-py*sr, qy=px*sr+py*cr;
      const perspective=camera/(camera-pz);
      return [cx+qx*radius*perspective,cy+qy*radius*perspective,pz];
    }
    const back=new Path2D(),front=new Path2D();
    for (const line of lines) {
      let a=project(line[0]);
      for(let i=1;i<line.length;i++){
        const b=project(line[i]);
        const path=(a[2]+b[2])*.5>1/camera ? front : back;
        path.moveTo(a[0],a[1]);path.lineTo(b[0],b[1]);
        a=b;
      }
    }
    ctx.lineWidth=.65;ctx.strokeStyle="rgba(96,64,255,.22)";ctx.stroke(back);
    ctx.lineWidth=mobile?.9:1.12;ctx.strokeStyle="rgba(130,90,255,.86)";ctx.stroke(front);
    // Silhouette is the perspective-projected tangent of the sphere.
    const outline=radius*camera/Math.sqrt(camera*camera-1);
    ctx.beginPath();ctx.arc(cx,cy,outline,0,tau);ctx.lineWidth=1;ctx.strokeStyle="rgba(164,148,255,.50)";ctx.stroke();
  }
  function tick(now) {
    frame=0;
    if (!motion || active !== "home" || document.hidden || !ctx) return;
    const dt=last ? Math.min(48,now-last) : 16;
    if(!last || now-last>=22) {
      elapsed+=dt;last=now;
      const smooth=1-Math.pow(.9,dt/16);
      x+=(targetX-x)*smooth;y+=(targetY-y)*smooth;
      logo.style.setProperty("--logo-x",`${x*18}px`);
      logo.style.setProperty("--logo-y",`${y*12}px`);
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function syncFrame() {
    if(motion && active==="home" && !document.hidden && ctx) {
      if(!frame){ last=0;frame=requestAnimationFrame(tick); }
    } else if(frame) {cancelAnimationFrame(frame);frame=0;}
  }
  hero.addEventListener("pointermove", e => {
    if (!motion || !finePointer.matches || e.pointerType==="touch") return;
    const b=hero.getBoundingClientRect();
    targetX=Math.max(-1,Math.min(1,(e.clientX-b.left)/b.width*2-1));
    targetY=Math.max(-1,Math.min(1,(e.clientY-b.top)/b.height*2-1));
  });
  hero.addEventListener("pointerleave", () => {targetX=targetY=0;});
  if(window.ResizeObserver) new ResizeObserver(resize).observe(hero);
  else window.addEventListener("resize",resize);

  // Fetch moving artwork only when the case study and the clip are visible.
  function loadVideo(v) {
    if(!v.poster) v.poster=v.dataset.poster;
    if(!v.getAttribute("src")) v.src=v.dataset.video;
  }
  function startVideo(v) {
    if(active!=="nike-snkrs"||!motion||document.hidden)return;
    loadVideo(v);
    v.play().catch(()=>{});
  }
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const v=entry.target;
        if(entry.isIntersecting && entry.intersectionRatio>=.25){
          visible.add(v);loadVideo(v);startVideo(v);
        }else{
          visible.delete(v);v.pause();
        }
      }
    },{threshold:[0,.25]});
    videos.forEach(v=>io.observe(v));
  }else{
    videos.forEach(v=>loadVideo(v));
  }
  // Native controls remain available for manual playback even when autoplay is off.
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden) videos.forEach(v=>v.pause());
    else for(const v of visible)startVideo(v);
    syncFrame();
  });
  updateMotion();
  route(false);
})();
