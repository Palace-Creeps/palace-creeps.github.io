// Palace Creeps • portfolio images. Use data-allow-save on an image or wrapper to opt out.
;(() => {
  const art = 'main :is(img,canvas,video:not([controls])):not([data-allow-save],[data-allow-save] *,a[download] *,button *,nav *,[role="button"] *)';
  const style = document.createElement('style');
  style.textContent = art + '{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none;-webkit-user-select:none}' +
    art + ':is(a *){pointer-events:none} main a:has(img):not([download],[data-allow-save],[data-allow-save] *){-webkit-user-drag:none}';
  document.head.append(style);
  // Keep direct artwork links inside a full-resolution viewer.
  const imageLink=t=>{
    const a=t.closest('main a[href]');
    if(!a||a.closest('[data-allow-save],[download]')||a.origin!==location.origin)return;
    if(/\.(webp|png|jpe?g|gif|avif)$/i.test(a.pathname))return a;
  };
  document.addEventListener('contextmenu',e=>{
    if(e.target instanceof Element && imageLink(e.target))e.preventDefault();
  },true);
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!(e.target instanceof Element))return;
    const a=imageLink(e.target);
    if(!a||!window.HTMLDialogElement||a.closest('dialog'))return;
    const d=document.createElement('dialog'),img=new Image(),close=document.createElement('button');
    d.setAttribute('aria-label','Full artwork');
    d.style.cssText='position:fixed;inset:0;margin:auto;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#09090b;overflow:auto;overscroll-behavior:contain';
    img.src=a.href;
    img.alt=a.closest('figure')?.querySelector('img')?.alt||a.querySelector('img')?.alt||'Full artwork';
    img.style.cssText='display:block;width:100%;height:100%;object-fit:contain;cursor:zoom-in;-webkit-touch-callout:none;user-select:none';
    img.draggable=false;
    img.oncontextmenu=event=>event.preventDefault();
    img.onclick=()=>{
      const zoom=img.style.width==='100%';
      img.style.width=zoom?'auto':'100%';
      img.style.height=zoom?'auto':'100%';
      img.style.maxWidth='none';
      img.style.maxHeight='none';
      img.style.margin='auto';
      img.style.cursor=zoom?'zoom-out':'zoom-in';
    };
    close.type='button';
    close.textContent='CLOSE ×';
    close.style.cssText='position:fixed;top:16px;right:16px;background:#09090b;color:white;border:1px solid white;padding:14px;cursor:pointer;z-index:2';
    close.onclick=()=>d.close();
    d.onclose=()=>d.remove();
    d.append(close,img);
    document.body.append(d);
    d.showModal();
    e.preventDefault();
  });
  function guard(e) {
    const t=e.target;
    if (!(t instanceof Element)) return;
    if (t.matches(art) || (e.type==='dragstart' && t.closest('main a')?.querySelector(art) && !t.closest('[data-allow-save]'))) e.preventDefault();
  }
  document.addEventListener('contextmenu',guard,true);
  document.addEventListener('dragstart',guard,true);
})();
(() => {
  "use strict";

  // Palace Creeps maintenance switch: edit site-config.json, then commit.
  // Check on every page; a missing/unavailable config never breaks the live site.
  const maintenancePage = document.documentElement.hasAttribute("data-maintenance");
  async function checkMaintenance() {
    try {
      const response = await fetch("/site-config.json", {cache: "no-store"});
      if (!response.ok) return;
      const config = await response.json();
      if (typeof config.maintenanceMode !== "boolean") return;
      if (maintenancePage) {
        const preview = new URLSearchParams(location.search).get("preview") === "1";
        if (!config.maintenanceMode && !preview) location.replace("/");
      } else if (config.maintenanceMode) {
        location.replace("/maintenance/");
      }
    } catch (_) {} // Network/config failures leave the current page usable.
  }
  checkMaintenance();
  if (maintenancePage) return;

  // PALACE UPLINK — public navigation only. Auth remains on the separate Worker.
  // Keep this enhancement independent of the existing motion and maintenance code.
  try {
    const uplinkURL = "https://palace-creeps-access.palacecreeps.workers.dev/";
    const nav = document.querySelector(".site-header .primary-nav");
    const about = nav?.querySelector('a[data-nav="about"][href="/about/"]');
    if (about && nav.querySelector('a[data-nav="work"]') && nav.querySelector('a[data-nav="partners"]')) {
      // Scope the four-column mobile layout to the enhanced header. Keeping these
      // rules with the link avoids version mismatches with cached style.css files.
      if (!document.getElementById("pc-uplink-nav-layout")) {
        const style = document.createElement("style");
        style.id = "pc-uplink-nav-layout";
        style.textContent = [
          "@media(max-width:700px){",
          "  .primary-nav.pc-uplink-ready{grid-template-columns:repeat(4,minmax(0,1fr))}",
          "  .primary-nav.pc-uplink-ready > a{padding:0 4px;text-align:center;line-height:1.2}",
          "}",
          "@media(max-width:370px){",
          "  .primary-nav.pc-uplink-ready > a{font-size:11px;padding:0 2px}",
          "}"
        ].join("\n");
        document.head.appendChild(style);
      }

      if (!nav.querySelector('a[data-nav="uplink"]')) {
        const link = document.createElement("a");
        link.href = uplinkURL;
        link.dataset.nav = "uplink";
        link.textContent = "PALACE UPLINK";
        about.insertAdjacentElement("afterend", link);
      }
      nav.classList.add("pc-uplink-ready");
    }
  } catch (_) {
    // Navigation enhancement must never interrupt the public portfolio.
  }

  const root = document.documentElement;
  const motionToggle = document.querySelector("#motion-toggle");
  const motionLabel = document.querySelector("#motion-label");
  const hero = document.querySelector("#hero");
  const logo = document.querySelector("#logo-position");
  const canvas = document.querySelector("#world");
  const ctx = canvas?.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover:hover) and (pointer:fine)");
  const videos = Array.from(document.querySelectorAll(".art-motion"));
  const active = document.querySelector(".page").id;
  let motion = !reduced.matches;
  let frame = 0, last = 0, elapsed = 0;
  let width = 0, height = 0, dpr = 1, x = 0, y = 0, targetX = 0, targetY = 0;
  const visible = new Set();
  // Each page is a real static document, with native browser navigation.
  // Redirect old bookmarked fragment links from V1 to their new URLs.
  const oldRoutes = {"#home":"/","#work":"/work/","#partners":"/partners/","#about":"/about/","#nike-snkrs":"/work/nike-snkrs/"};
  function redirectLegacy() {
    if (active !== "home" || !Object.hasOwn(oldRoutes,location.hash)) return false;
    location.replace(oldRoutes[location.hash]);
    return true;
  }
  if (redirectLegacy()) return;
  if (active === "home") window.addEventListener("hashchange",redirectLegacy);
  root.classList.add("js");
  motionToggle.hidden = false;
  for (const v of videos) if (!v.poster) v.poster = v.dataset.poster;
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
      logo?.style.setProperty("--logo-x","0px");
      logo?.style.setProperty("--logo-y","0px");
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
  hero?.addEventListener("pointermove", e => {
    if (!motion || !finePointer.matches || e.pointerType==="touch") return;
    const b=hero.getBoundingClientRect();
    targetX=Math.max(-1,Math.min(1,(e.clientX-b.left)/b.width*2-1));
    targetY=Math.max(-1,Math.min(1,(e.clientY-b.top)/b.height*2-1));
  });
  hero?.addEventListener("pointerleave", () => {targetX=targetY=0;});
  if (hero) {
    if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);
    else window.addEventListener("resize",resize);
  }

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
  if (active === "home") resize();
})();
