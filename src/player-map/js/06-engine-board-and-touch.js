/* ---------- build DOM ---------- */
function build(){
  // plates
  const pl = $("#plates");
  PLATES.forEach(p => {
    const r = REGIONS[p.id];
    const d = document.createElement("div"); d.className = "plate"; d.dataset.region = p.id;
    d.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;--c:${r.color}`;
    d.addEventListener("click", e => { if(drag.moved) return; e.stopPropagation(); openRegion(p.id); });
    pl.appendChild(d);
    const s = document.createElement("div"); s.className = "sign"; s.style.cssText = `left:${p.x + (p.sx||0)}px;top:${p.y - p.h/2 + 8}px;--c:${r.color}`;
    s.innerHTML = `<span class="board-t">${r.name}</span><span class="board-s">${r.sub}</span>`;
    $("#signs").appendChild(s);
  });
  // field disc
  const ps = $("#plates-svg");
  ps.innerHTML = `<circle class="fieldDisc" cx="${FIELD.x}" cy="${FIELD.y}" r="${FIELD.r}"/><path d="M970 850h660M1300 520v660" class="fieldRing"/><circle cx="1300" cy="850" r="76" class="fieldRing"/><circle class="fieldRing" cx="${FIELD.x}" cy="${FIELD.y}" r="${FIELD.r-70}"/><circle class="fieldRing" cx="${FIELD.x}" cy="${FIELD.y}" r="${FIELD.r-160}"/>`;
  const fieldSign = document.createElement("div"); fieldSign.className = "sign"; fieldSign.style.cssText = `left:${FIELD.x}px;top:${FIELD.y - FIELD.r - 40}px;--c:#fff`;
  fieldSign.innerHTML = `<span class="board-t">The Field</span><span class="board-s">Five functions around the player</span>`; $("#signs").appendChild(fieldSign);
  const fieldHit = document.createElement("div"); fieldHit.className="plate"; fieldHit.style.cssText = `left:${FIELD.x}px;top:${FIELD.y}px;width:${FIELD.r*2}px;height:${FIELD.r*2}px;border-radius:50%;background:transparent;box-shadow:none;--c:#fff;opacity:0;`;
  fieldHit.addEventListener("click", e => { if(drag.moved) return; e.stopPropagation(); openRegion("field"); }); pl.appendChild(fieldHit);

  // roads
  const rg = $("#roads-g");
  let svg = `<path class="arcGlow" d="${PATHWAY_ARC_OUT}"/><path class="arc" d="${PATHWAY_ARC_OUT}"/><path class="arcPulse" d="${PATHWAY_ARC_OUT}"/><path class="arcIn" d="${PATHWAY_ARC_IN}"/>`;
  ROADS.forEach(([a,b,gold]) => {
    const A = byId[a], B = byId[b]; if(!A||!B){ console.warn("road missing", a, b); return; }
    const mx = (A.x+B.x)/2, my = (A.y+B.y)/2, dx = B.x-A.x, dy = B.y-A.y, len = Math.hypot(dx,dy)||1;
    const bend = Math.min(90, len*0.16); const cx = mx - dy/len*bend, cy = my + dx/len*bend;
    roadGeom[rkey(a,b)] = { a, b, ax:A.x, ay:A.y, cx, cy, bx:B.x, by:B.y };
    (adj[a] = adj[a]||[]).push(b); (adj[b] = adj[b]||[]).push(a);
    svg += `<path class="road${gold==="rare"?" rare":gold?" gold":""}" data-k="${rkey(a,b)}" data-a="${a}" data-b="${b}" d="M ${A.x} ${A.y} Q ${cx} ${cy} ${B.x} ${B.y}"/>`;
  });
  rg.innerHTML = svg;

  // nodes
  const ns = $("#nodes");
  NODES.forEach(n => {
    const d = document.createElement("div"); d.className = "node "+n.k; d.id = "n_"+n.id; d.dataset.id = n.id;
    const color = n.c || REGIONS[n.r].color; d.style.cssText = `left:${n.x}px;top:${n.y}px;--c:${color}`;
    let inner = "", label = "";
    if(n.k==="fn"){ inner = `${n.t}<small>${n.sub}</small>`; }
    else if(n.k==="bridge"){ inner = `${n.t}<small>${n.sub}</small>`; }
    else if(n.k==="center"){ inner = ""; label = `<div class="label"><em>start here</em></div>`; }
    else if(n.k==="attr"){ inner = svgIcon(ATTR_ICON[n.attrRef]); label = `<div class="label">${n.t}</div>`; }
    else if(n.k==="tryit"){ inner = svgIcon(ICON_OF[n.id]); label = `<div class="label">${n.t.replace("Try it: ","")}</div>`; }
    else { inner = svgIcon(ICON_OF[n.id]); label = `<div class="label">${n.t}</div>`; }
    d.innerHTML = `<div class="puck">${inner}</div>${label}`;
    d.addEventListener("pointerenter", ()=> Snd.tick());
    d.addEventListener("pointerdown", ()=> d.classList.add("pressed"));
    d.addEventListener("pointerup", ()=> setTimeout(()=> d.classList.remove("pressed"), 120));
    d.addEventListener("pointerleave", ()=> d.classList.remove("pressed"));
    d.addEventListener("click", e => { if(drag.moved) return; e.stopPropagation(); openNode(n.id); });
    if(n.k !== "center"){ d.tabIndex = 0; d.setAttribute("role", "button"); { const sr = document.createElement("span"); sr.className = "sr"; sr.textContent = `${n.k === "attr" || n.k === "tryit" ? "" : n.t + ". "}${n.kind && n.kind !== n.sub ? n.kind + ". " : ""}In ${REGIONS[n.r] ? REGIONS[n.r].name || n.r : n.r}.`; d.appendChild(sr); }
      d.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); e.stopPropagation(); openNode(n.id); } });
      d.addEventListener("focus", () => { if(!window.__kbd) return; const { ox, oy } = camOffsets(); state.px = (W/2 - n.x) - ox; state.py = (H/2 - n.y) - oy; clampCam(); applyCam(); }); }
    ns.appendChild(d);
  });

  // region chips
  const rc = $("#regions");
  Object.entries(REGIONS).forEach(([id,r]) => { const b = document.createElement("button"); b.className="chip"; b.style.setProperty("--c", r.color); b.innerHTML = `<i></i>${r.name}`; b.addEventListener("click", ()=>{ Snd.click(); openRegion(id); }); rc.appendChild(b); });

  // pov seg
  const seg = $("#povseg"); POVS.forEach(([id,label]) => { const b = document.createElement("button"); b.textContent = label; b.dataset.pov = id; b.addEventListener("click", ()=>{ Snd.tone([329.63,277.18,220,164.81][POVS.findIndex(x=>x[0]===id)], 0.25); setPov(id); }); seg.appendChild(b); });

  // coins
  const coins = $("#coins"); if(coins) ATTRS.forEach(a => { const i = document.createElement("i"); i.className="coin"; i.dataset.attr=a.id; i.title=a.t; coins.appendChild(i); });

  // intro dots
  const dots = $("#dots"); document.querySelectorAll(".slide").forEach((s,i)=>{ const d=document.createElement("i"); if(i===0) d.className="on"; dots.appendChild(d); });
}

/* ---------- interactions: drag / zoom / pinch ---------- */
const drag = { on:false, moved:false, x:0, y:0, pts:new Map(), dist:0 };
scene.addEventListener("pointerdown", e => {
  Snd.ensure();
  drag.pts.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(drag.pts.size===1){ drag.on = true; drag.moved=false; drag.x=e.clientX; drag.y=e.clientY; world.classList.remove("fly"); cancelAnimationFrame(flyTo._raf); }
  if(drag.pts.size===2){ const [a,b]=[...drag.pts.values()]; drag.dist = Math.hypot(a.x-b.x,a.y-b.y); drag.mid = {x:(a.x+b.x)/2, y:(a.y+b.y)/2}; }
  document.body.classList.add("gesturing");
});
scene.addEventListener("pointermove", e => {
  if(!drag.pts.has(e.pointerId)) return;
  drag.pts.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if(drag.pts.size===2){
    const [a,b]=[...drag.pts.values()]; const d = Math.hypot(a.x-b.x,a.y-b.y); const mx = (a.x+b.x)/2, my = (a.y+b.y)/2;
    document.body.classList.add("gesturing");
    if(drag.dist){
      const z0 = state.zoom; state.zoom *= d/drag.dist; clampCam(); const z1 = state.zoom;
      const cos = Math.cos((state.flat?0:state.tilt)*Math.PI/180) || 1;
      const sx = mx - innerWidth/2, sy = my - innerHeight/2;
      // keep the point under the fingers still, then follow the fingers
      state.px += sx*(1/z1 - 1/z0); state.py += (sy/cos)*(1/z1 - 1/z0);
      if(drag.mid){ state.px += (mx - drag.mid.x)/z1; state.py += (my - drag.mid.y)/(z1*cos); }
      clampCam(); applyCam();
    }
    drag.dist = d; drag.mid = {x:mx, y:my}; drag.moved = true; return;
  }
  if(!drag.on) return;
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  if(!drag.moved && Math.hypot(dx,dy) < 6) return;
  if(!drag.moved){ try{ scene.setPointerCapture(e.pointerId); }catch(err){} document.querySelectorAll(".node.pressed").forEach(d=>d.classList.remove("pressed")); }
  drag.moved = true; scene.classList.add("dragging");
  const cos = Math.cos((state.flat?0:state.tilt)*Math.PI/180) || 1;
  state.px += dx/state.zoom; state.py += dy/(state.zoom*cos);
  drag.x = e.clientX; drag.y = e.clientY; clampCam(); applyCam();
  $("#hint").classList.add("hide");
});
function endPtr(e){ drag.pts.delete(e.pointerId); if(drag.pts.size<2){ drag.dist=0; drag.mid=null; } if(drag.pts.size===0){ drag.on=false; scene.classList.remove("dragging"); document.body.classList.remove("gesturing"); try{ scene.releasePointerCapture(e.pointerId); }catch(err){} setTimeout(()=> drag.moved=false, 0); } }
scene.addEventListener("pointerup", endPtr); scene.addEventListener("pointercancel", endPtr);
scene.addEventListener("wheel", e => { e.preventDefault(); world.classList.remove("fly"); const f = Math.exp(-e.deltaY*0.0012); const z0 = state.zoom; state.zoom *= f; clampCam(); const z1 = state.zoom; const cos = Math.cos((state.flat?0:state.tilt)*Math.PI/180) || 1; const sx = e.clientX - innerWidth/2, sy = e.clientY - innerHeight/2; state.px += sx*(1/z1 - 1/z0); state.py += (sy/cos)*(1/z1 - 1/z0); clampCam(); applyCam(); $("#hint").classList.add("hide"); }, {passive:false});
scene.addEventListener("click", e => { if(drag.moved) return; if(e.target && e.target.id === "pcv"){ const hit = window.sjCanvasHit ? window.sjCanvasHit(e.clientX, e.clientY) : null; if(hit){ openNode(hit); } else closeCard(); return; } if(e.target===scene || e.target===world || e.target.id==="board") { /* click on empty board closes card */ closeCard(); } });

$("#zinBtn").addEventListener("click", ()=>{ Snd.click(); world.classList.add("fly"); state.zoom*=1.25; clampCam(); applyCam(); });
$("#zoutBtn").addEventListener("click", ()=>{ Snd.click(); world.classList.add("fly"); state.zoom/=1.25; clampCam(); applyCam(); });
$("#homeBtn").addEventListener("click", ()=>{ Snd.whoosh(); flyTo(FIELD.x, FIELD.y, isMobile()?0.42:0.62); });
$("#trailBtn").addEventListener("click", ()=>{ Snd.click(); state.trailOn = !state.trailOn; $("#trailBtn").style.opacity = state.trailOn ? 1 : .5; lightRoads(); persist(); });
$("#tiltBtn").addEventListener("click", ()=>{ Snd.click(); state.flat = !state.flat; world.classList.add("fly"); applyCam(); setTimeout(()=> world.classList.remove("fly"), 800); });
addEventListener("keydown", e => {
  if(e.target.tagName==="INPUT" || e.target.closest?.("#place, #intro")) return;
  const step = 60/state.zoom;
  if(e.key==="ArrowLeft") state.px += step; if(e.key==="ArrowRight") state.px -= step; if(e.key==="ArrowUp") state.py += step; if(e.key==="ArrowDown") state.py -= step;
  if(e.key==="+"||e.key==="=") state.zoom*=1.15; if(e.key==="-") state.zoom/=1.15;
  if(e.key==="Escape"){ closeCard(); $("#mine").classList.remove("open"); }
  clampCam(); applyCam();
});

/* ---------- cards ---------- */
const card = $("#card"), cardBody = $("#cardBody");
function regionOf(n){ return REGIONS[n.r]; }
function neighbors(id){ const out = []; ROADS.forEach(([a,b]) => { if(a===id && !out.includes(b)) out.push(b); if(b===id && !out.includes(a)) out.push(a); }); return out; }

