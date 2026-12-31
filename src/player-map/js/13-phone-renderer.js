;
/* ---------- phone renderer: one canvas the size of the screen, drawn from the same state the page already keeps ---------- */
(function(){
  if(!document.body.classList.contains("phone")) return;
  const cv = document.getElementById("pcv"), ctx = cv.getContext("2d", { alpha: false });
  const img = document.getElementById("boardImg");
  const DPR = Math.min(devicePixelRatio || 1, 2);
  let cw = 0, ch = 0, ver = 0, dirty = true;
  function size(){ cw = innerWidth; ch = innerHeight; cv.width = Math.round(cw*DPR); cv.height = Math.round(ch*DPR); dirty = true; }
  addEventListener("resize", size); size();
  // geometry cache for roads
  const paths = new Map();
  function path2d(el){ let p = paths.get(el); if(!p){ p = new Path2D(el.getAttribute("d")); paths.set(el, p); } return p; }
  // what changed: classes on pieces and roads, body flags
  const mo = new MutationObserver(() => { ver++; dirty = true; });
  mo.observe(document.getElementById("nodes"), { attributes: true, attributeFilter: ["class"], subtree: true });
  mo.observe(document.getElementById("roads"), { attributes: true, attributeFilter: ["class"], subtree: true, childList: true });
  mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  const origApply = window.applyCamNow; window.applyCamNow = function(){ origApply(); dirty = true; };
  img.addEventListener("load", () => { dirty = true; });
  const nodeEls = {}; NODES.forEach(n => { nodeEls[n.id] = document.getElementById("n_"+n.id); });
  const R = { fn: 70, bridge: 60, gate: 36, place: 33, attr: 30, tryit: 30, break: 36, lens: 33, center: 16 };
  const radius = (n) => R[n.k] || 33;
  function cam(){ const z = state.zoom; return { z, ox: cw/2 + z*(state.px - 1650), oy: ch/2 + z*(state.py - 1190) }; }
  window.sjCanvasHit = function(sx, sy){
    const { z, ox, oy } = cam(); const wx = (sx - ox)/z, wy = (sy - oy)/z; let best = null, bd = 1e9;
    NODES.forEach(n => { const d = Math.hypot(n.x - wx, n.y - wy); const r = radius(n) + 14/z; if(d < r && d < bd){ bd = d; best = n.id; } });
    return best;
  };
  let lastSig = "", lastT = 0;
  function bezPts(g, rev, e, n){ const pts = []; for(let i=0;i<=n;i++){ pts.push(bez(g, e*i/n, rev)); } return pts; }
  function draw(){
    if(document.hidden) return;
    const { z, ox, oy } = cam();
    const av = avatarEl; const ax = parseFloat(av.style.left)||1300, ay = parseFloat(av.style.top)||850, hop = parseFloat(av.style.getPropertyValue("--hop"))||0, ac = av.style.getPropertyValue("--c") || "#fff";
    const now = performance.now();
    const tr = window.sjTraffic && window.sjTraffic.isOn();
    const live = tr || !!window.sjSeg || (state.at && byId[state.at]);   /* something is breathing, walking or flowing */
    const sig = [z.toFixed(4), ox.toFixed(1), oy.toFixed(1), ax, ay, hop, ac, ver, img.complete].join("|");
    if(sig === lastSig && !dirty && !(live && now - lastT >= 33)) return;   /* idle motion at 30fps, gestures at full rate */
    lastSig = sig; dirty = false; lastT = now;
    ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle = "#f4f0dc"; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.setTransform(DPR*z, 0, 0, DPR*z, DPR*ox, DPR*oy);
    if(img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, 3300, 2380);
    // roads that are lit
    const traffic = document.body.classList.contains("traffic");
    ctx.lineCap = "round";
    document.querySelectorAll("#roads path.road").forEach(el => {
      const c = el.classList; let stroke = null, width = 3, dash = null;
      if(c.contains("season") || c.contains("trail")){ stroke = "rgba(226,185,79,.85)"; width = 4; }
      else if(c.contains("show")){ stroke = "rgba(30,102,68,.6)"; width = 2.5; }
      else if(c.contains("lit")){ stroke = "rgba(56,101,68,.33)"; width = 2; }
      else if(traffic && c.contains("tr")){ stroke = c.contains("hit") ? "rgba(255,211,77,.9)" : "rgba(33,103,72,.6)"; width = c.contains("t3") ? 5 : c.contains("t2") ? 4 : c.contains("t1") ? 3 : 2; if(c.contains("t0")) dash = [6, 10]; }
      if(!stroke) return;
      ctx.strokeStyle = stroke; ctx.lineWidth = width/Math.max(z, 0.25)*0.6; ctx.setLineDash(dash || []); ctx.stroke(path2d(el));
    });
    ctx.setLineDash([]);
    // the trail drawing itself in behind the dot
    if(window.sjPPTrail && window.sjPPTrail.length > 1 && state.trailOn){ const pts = window.sjPPTrail; ctx.save(); ctx.strokeStyle = "#e2b94f"; ctx.lineWidth = 3.5/Math.max(z,0.25)*0.6; ctx.setLineDash([1/Math.max(z,0.25)*0.6, 9/Math.max(z,0.25)*0.6]); ctx.lineCap = "round"; ctx.beginPath(); pts.forEach((p,i) => { if(!i){ ctx.moveTo(p[0],p[1]); return; } const q = pts[i-1]; ctx.quadraticCurveTo((q[0]+p[0])/2, (q[1]+p[1])/2 - Math.abs(p[0]-q[0])*0.12, p[0], p[1]); }); ctx.stroke(); ctx.setLineDash([]); pts.forEach(p => { ctx.fillStyle = "#0d1120"; ctx.strokeStyle = p[2] === "self" ? "#dfe5ff" : "#e2b94f"; ctx.lineWidth = 2/Math.max(z,0.25)*0.6; ctx.beginPath(); ctx.arc(p[0],p[1],7/Math.max(z,0.25)*0.6,0,Math.PI*2); ctx.fill(); ctx.stroke(); }); ctx.restore(); }
    if(window.sjSeg){ const sg = window.sjSeg; const pts = bezPts(sg.g, sg.rev, sg.e, 24); ctx.strokeStyle = "#e2b94f"; ctx.lineWidth = 5/Math.max(z,0.25)*0.6; ctx.beginPath(); pts.forEach((p,i) => i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1])); ctx.stroke(); }
    // traffic: travelling light and arrival rings, moved by the traffic module, drawn here
    if(tr){ const T = window.sjTraffic; ctx.globalCompositeOperation = "lighter";
      for(const p of T.P){ if(p.x == null) continue;
        for(let i=1;i<p.tail.length;i++){ const f = 1 - i/p.tail.length; ctx.globalAlpha = f*0.35*(0.4 + p.w*0.6); ctx.fillStyle = "#dceeff"; ctx.beginPath(); ctx.arc(p.tail[i][0], p.tail[i][1], (p.r*1.6*f + 1)/Math.max(z,.3)*.7, 0, Math.PI*2); ctx.fill(); }
        ctx.globalAlpha = 0.9; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x, p.y, (p.r + 1)/Math.max(z,.3)*.7, 0, Math.PI*2); ctx.fill(); }
      for(const h of T.halos){ const n = byId[h.id]; if(!n) continue; const f = (now - h.t0)/700; if(f < 0 || f > 1) continue; ctx.globalAlpha = (1-f)*0.55; ctx.strokeStyle = "#dceeff"; ctx.lineWidth = (2.5*(1-f)+0.5)/z*0.6; ctx.beginPath(); ctx.arc(n.x, n.y, radius(n) + 6 + f*22, 0, Math.PI*2); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
    // a breath on the place you are standing on
    if(state.at && byId[state.at] && !window.sjSeg){ const n = byId[state.at]; const b = 0.5 + 0.5*Math.sin(now/1100); ctx.strokeStyle = n.c || "#fff"; ctx.globalAlpha = 0.18 + 0.22*b; ctx.lineWidth = 2/z*0.6; ctx.beginPath(); ctx.arc(n.x, n.y, radius(n) + 10 + 6*b, 0, Math.PI*2); ctx.stroke(); ctx.globalAlpha = 1; }
    // piece states: visited, hilite (next to the dot), current
    NODES.forEach(n => {
      const el = nodeEls[n.id]; if(!el) return; const c = el.classList; const r = radius(n);
      if(c.contains("hilite")){ ctx.strokeStyle = n.c || "#fff"; ctx.lineWidth = 4/z*0.6; ctx.beginPath(); ctx.arc(n.x, n.y, r + 8, 0, Math.PI*2); ctx.stroke(); }
      if(c.contains("visited")){ ctx.strokeStyle = n.c || "#9ccfff"; ctx.lineWidth = 2.5/z*0.6; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(n.x, n.y, r + 3, 0, Math.PI*2); ctx.stroke(); ctx.globalAlpha = 1; }
    });
    // the dot
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(ax, ay + 10, 16 + hop*0.15, 7, 0, 0, Math.PI*2); ctx.fill();
    const by = ay - 6 - hop;
    ctx.strokeStyle = ac; ctx.lineWidth = 2/z*0.6; ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(ax, ay, 26, 0, Math.PI*2); ctx.stroke(); ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(ax - 6, by - 6, 2, ax, by, 19); g.addColorStop(0, "#ffffff"); g.addColorStop(0.6, "#dfe6ff"); g.addColorStop(1, "#aeb8e6");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ax, by, 17, 0, Math.PI*2); ctx.fill();
  }
  function loop(){ try{ draw(); }catch(e){} requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();
