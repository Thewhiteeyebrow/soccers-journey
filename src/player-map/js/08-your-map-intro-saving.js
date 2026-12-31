/* ---------- Your Map ---------- */
window.resetMap = function(){ state.visited.clear(); state.attrs.clear(); state.path=[]; state.hist=[]; state.current=null; state.at="you"; state.trail = []; state.journey = null; restAvatar("you"); avatarColor("you"); document.querySelectorAll(".node").forEach(d=>d.classList.remove("visited","earned","hilite")); renderCarry(); lightRoads(); showRoadsFor(null); persist(); renderMine(); closeCard(); $("#mine").classList.remove("open"); if(window.sjEvidence){ window.sjEvidence.setTraffic(false); window.sjEvidence.refreshChips(); } if(window.sjAskCtx) window.sjAskCtx(); Snd.click(); flyTo(FIELD.x, FIELD.y, isMobile()?0.42:0.62); if(typeof track==="function") track("reset_map", {}); };
  (function(){ let arm = 0; const b = $("#resetMapBtn"); const toast = (m) => { let el = $("#toast"); if(!el){ el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); } el.textContent = m; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600); };
    /* one tap asks, and the answer is a button on the message itself: on phones the View menu closes after a tap, so a second tap on the same button was never reachable */
    b.addEventListener("click", () => { Snd.click(); let el = $("#toast"); if(!el){ el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
      el.innerHTML = `<span>${state.journey ? "Take yourself off the map and start over?" : "Clear the map and start over?"}</span><span class="tbtns"><button type="button" data-y>Start over</button><button type="button" data-n>Keep it</button></span>`;
      el.classList.add("on", "ask"); clearTimeout(toast.t); const done = () => { el.classList.remove("on", "ask"); };
      toast.t = setTimeout(done, 8000);
      el.querySelector("[data-n]").onclick = () => { clearTimeout(toast.t); done(); };
      el.querySelector("[data-y]").onclick = () => { clearTimeout(toast.t); el.classList.remove("ask"); window.resetMap(); toast("Map reset. Start here."); }; }); })();
function renderMine(){
  const total = NODES.length;
  let html = `<div class="stat"><b>${state.visited.size}</b> of ${total} places explored · <b>${state.attrs.size}</b> of 12 attributes carried</div>`;
  html += `<div class="grid">${ATTRS.map(a => `<div class="tok ${state.attrs.has(a.id)?"on":""}" data-go="a_${a.id}"><span class="coin">${svgIcon(ATTR_ICON[a.id])}</span>${a.t}</div>`).join("")}</div>`;
  html += `<h4>Your path</h4><div class="path">${state.path.length ? state.path.map((id,i) => { const n = byId[id]; const c = n.c || REGIONS[n.r].color; return `${i?'<span class="arrow">→</span>':""}<span style="--c:${c}" data-go="${id}">${n.t}</span>`; }).join("") : '<span style="--c:#888">Nothing yet. Click something on the map.</span>'}</div>`;
  html += `<div class="row"><button class="btn primary" id="mineJourney">${state.journey ? "Update my journey" : "Build my journey"}</button></div>`;
  html += `<div class="row"><button class="btn" id="resetBtn">Start over</button><button class="btn" id="fieldBtn">Back to the field</button></div>`;
  $("#mineBody").innerHTML = html;
  $("#mineBody").querySelectorAll("[data-go]").forEach(el => el.addEventListener("click", ()=> openNode(el.dataset.go)));
  $("#mineJourney").addEventListener("click", ()=>{ Snd.click(); openJourney(); });
  $("#resetBtn").addEventListener("click", e=>{ const b=e.currentTarget; if(!b.dataset.arm){ b.dataset.arm="1"; b.textContent="Tap again to clear"; Snd.click(); setTimeout(()=>{ b.dataset.arm=""; b.textContent="Start over"; }, 2500); return; } window.resetMap(); });

  $("#fieldBtn").addEventListener("click", ()=>{ $("#mine").classList.remove("open"); Snd.whoosh(); flyTo(FIELD.x, FIELD.y, isMobile()?0.42:0.62); });
}
function toggleMine(){ const m = $("#mine"); const open = !m.classList.contains("open"); if(open){ renderMine(); closeCard(); } m.classList.toggle("open", open); Snd.click(); }
$("#mineBtn").addEventListener("click", toggleMine); $("#carry").addEventListener("click", toggleMine); $("#closeMine").addEventListener("click", ()=>{ $("#mine").classList.remove("open"); Snd.click(); });

/* ---------- sound toggle ---------- */
function renderSnd(){ $("#sndBtn").textContent = state.sound ? "Sound" : "Sound off"; $("#sndBtn").setAttribute("data-s", state.sound ? "♪" : "∅"); $("#sndBtn").style.opacity = state.sound ? 1 : .6; }
$("#sndBtn").addEventListener("click", ()=>{ state.sound = !state.sound; renderSnd(); if(state.sound) Snd.click(); persist(); });
/* phone View legend: tap the title to open, tap anywhere else to fold */
(function(){ const vt = $("#viewtools"); if(!vt) return;
  vt.addEventListener("click", (e) => { if(e.target === vt||e.target.id==="view-options"){ vt.classList.toggle("open"); } });
  document.addEventListener("pointerdown", (e) => { if(vt.classList.contains("open") && !vt.contains(e.target)) vt.classList.remove("open"); }, { capture: true, passive: true });
  vt.addEventListener("click", (e) => { if(e.target !== vt && e.target.id!=="view-options" && matchMedia("(max-width:760px)").matches) setTimeout(() => vt.classList.remove("open"), 150); });
})();

new MutationObserver(()=>$("#view-options").setAttribute("aria-expanded",$("#viewtools").classList.contains("open"))).observe($("#viewtools"),{attributes:true,attributeFilter:["class"]});
/* ---------- intro ---------- */
let slideI = 0; const slides = document.querySelectorAll(".slide");
(function(){ const intro = $("#intro"); let was = null;
  function sync(){ const open = document.body.contains(intro) && !intro.classList.contains("hide"); if(open === was) return; was = open;
    [...document.body.children].forEach(c => { if(c !== intro && c.tagName !== "SCRIPT" && c.tagName !== "STYLE"){ if(open) c.setAttribute("inert", ""); else c.removeAttribute("inert"); } });
    if(open){ intro.scrollTop=0; const f = intro.querySelector(".slide.on [data-guide], .slide.on button, .slide.on input"); if(f && window.__kbd) setTimeout(() => f.focus({ preventScroll: true }), 50); } }
  new MutationObserver(sync).observe(intro, { attributes: true, attributeFilter: ["class"] }); new MutationObserver(sync).observe(document.body, { childList: true }); sync(); })();
function showSlide(i){ slideI = i; $("#intro").classList.toggle("onguide", i===0); slides.forEach((s,j)=> s.classList.toggle("on", j===i)); document.querySelectorAll("#dots i").forEach((d,j)=> d.classList.toggle("on", j===i)); const last = i===slides.length-1; $("#nextSlide").textContent = last ? "Build my journey" : "Next"; $("#skipIntro").textContent = last ? "Just explore" : "Skip"; }
function hideIntro(){ $("#intro").classList.add("hide"); store.set("introOff", !!$("#introOff").checked); Snd.whoosh(); }
$("#wayDot").addEventListener("click", ()=>{ Snd.click(); hideIntro(); openJourney(); });
$("#wayExplore").addEventListener("click", ()=>{ Snd.click(); hideIntro(); });
$("#gaskForm").addEventListener("submit", e => { e.preventDefault(); const q = $("#gaskIn").value.trim(); if(!q) return; Snd.click(); hideIntro(); const i = $("#askIn"); if(i) i.value = q; setTimeout(() => { if(window.sjAskNow) sjAskNow(q); else $("#askForm").requestSubmit(); }, 350); });
$("#wayAsk").addEventListener("click", ()=>{ Snd.click(); hideIntro(); setTimeout(() => { const i = $("#askIn"); if(i){ i.focus(); i.placeholder = "Ask anything about youth soccer. The map answers from its evidence."; } }, 350); });
function guideGo(id){
  const n = byId[id]; if(!n) return; window.sjGuided = id; store.set("introOff", true); $("#intro").classList.add("hide"); document.body.classList.add("askquiet"); Snd.whoosh(); sjCount.hit("placed"); track("guide_place", { pos: id });
  setTimeout(() => { window.sjSlowWalk = true;
  travel(id, () => {
    state.visited.add(id); const el = $("#n_"+id); if(el) el.classList.add("visited"); if(!state.path.includes(id)) state.path.push(id);
    state.current = id; lightRoads(); showRoadsFor(id); persist();
    let dy = 0; if(document.body.classList.contains("phone")){
      /* land the puck in the clear band: below the ask bar and the You're-here line, above the region chips */
      const ab = $("#ask").getBoundingClientRect().bottom || 0; const rg = $("#regions"); const rt = rg ? rg.getBoundingClientRect().top : innerHeight - 120;
      const top = ab + 10 + 92 + 12, bottom = rt - 16; const want = Math.min(bottom - 50, Math.max(top + 50, (top + bottom) / 2)); dy = (want - innerHeight/2) / state.zoom; }
    flyTo(n.x, n.y - dy);
    setTimeout(() => world.classList.remove("fly"), 850);
    setTimeout(() => hereCall(n), 700);
  }); }, 650);
}
// a small line beside the puck after the guided walk. Goes away when the world opens or the visitor moves on.
function hereCall(n){
  const phone = document.body.classList.contains("phone");
  let c = $("#herecall"); if(!c){ c = document.createElement("div"); c.id = "herecall"; (phone ? document.body : $("#nodes")).appendChild(c); }
  c.classList.toggle("fixed", phone);
  if(phone){ c.style.left = ""; c.style.top = ""; c.style.setProperty("--call-top", (($("#ask").getBoundingClientRect().bottom || 0) + 10) + "px"); c.innerHTML = `<b>You're here, at ${n.t}.</b> Select this spot to look inside, or follow a road.`; }
  else { const flip = n.x > 2200; c.classList.toggle("flip", flip);
  c.style.left = (n.x + (flip ? -70 : 70)) + "px"; c.style.top = (n.y - 10) + "px";
  c.innerHTML = `<b>You're here.</b> Select this spot to look inside, or follow a road.`; }
  requestAnimationFrame(() => c.classList.add("on"));
  const off = () => { c.classList.remove("on"); document.removeEventListener("sjplace:open", off, true); scene.removeEventListener("pointerdown", off2); };
  const off2 = e => { if(e.target.closest("#herecall")) return; setTimeout(off, 250); };
  document.addEventListener("sjplace:open", off, true); setTimeout(() => scene.addEventListener("pointerdown", off2), 400);
  c.onclick = () => openNode(n.id);
}
document.querySelectorAll("[data-guide]").forEach(b => b.addEventListener("click", () => { Snd.click(); guideGo(b.dataset.guide); }));
$("#mapTour").addEventListener("click",()=>{showSlide(1);$("#nextSlide").focus()});
$("#nextSlide").addEventListener("click", ()=>{ Snd.click(); if(slideI < slides.length-1) showSlide(slideI+1); else { hideIntro(); openJourney(); } });
$("#skipIntro").addEventListener("click", ()=>{ Snd.click(); hideIntro(); });
$("#helpBtn").addEventListener("click", ()=>{ Snd.click(); showSlide(0); $("#intro").classList.remove("hide"); });

/* ---------- persistence ---------- */
function persist(){ store.set("state", { visited:[...state.visited], attrs:[...state.attrs], path:state.path, pov:state.pov, sound:state.sound, at:state.at, trail:state.trail, trailOn:state.trailOn, journey:state.journey||null, current: state.current||null, guided: window.sjGuided||null }); }
function restore(){
  const s = store.get("state", null);
  if(s){ if(s.guided && byId[s.guided]) window.sjGuided = s.guided; if(s.current && byId[s.current]) state.current = s.current; state.visited = new Set(s.visited||[]); state.attrs = new Set(s.attrs||[]); state.path = s.path||[]; state.pov = s.pov||"player"; state.sound = s.sound!==false; state.at = byId[s.at] ? s.at : "you"; state.trail = Array.isArray(s.trail) ? s.trail : []; state.trailOn = s.trailOn !== false; state.journey = (s.journey && s.journey.derived && byId[s.journey.derived.pos]) ? s.journey : null; }
  if(!PHONE){
    state.flat=true;
    const origin = byId[state.at]||FIELD;
    state.px=W/2-origin.x; state.py=H/2-origin.y+53;
    state.zoom=Math.max(.46,Math.min(.85,(innerHeight-285)/830, innerWidth/1120));
  }
  if(typeof PHONE !== "undefined" && PHONE){ state.flat = true; state.px = W/2 - FIELD.x; state.py = H/2 - FIELD.y + 55; } // phones start flat and centred on the Field
  restAvatar(state.at); avatarColor(state.at);
  state.visited.forEach(id => { const el = $("#n_"+id); if(el) el.classList.add("visited"); });
  renderCarry(); lightRoads(); if(state.current && byId[state.current]) showRoadsFor(state.current); setPov(state.pov); renderSnd(); $("#trailBtn").style.opacity = state.trailOn ? 1 : .5;
  if(store.get("introOff", false) && !/[?&]guide\b/.test(location.search)) $("#intro").classList.add("hide");
}

/* iOS Safari ignores user-scalable=no; block page pinch and double-tap zoom directly */
document.addEventListener("gesturestart", e => e.preventDefault(), { passive:false });
document.addEventListener("gesturechange", e => e.preventDefault(), { passive:false });
document.addEventListener("touchmove", e => { if(e.touches.length > 1 && !scene.contains(e.target)) e.preventDefault(); }, { passive:false });
let lastTap = 0; document.addEventListener("touchend", e => { const now = Date.now(); if(now - lastTap < 300 && !e.target.closest("button,a,input")) e.preventDefault(); lastTap = now; }, { passive:false });

/* ---------- go ---------- */
const LITE = isMobile() || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || /iPhone|iPad|Android/i.test(navigator.userAgent);
if(PHONE){ document.body.classList.add("phone"); const im = document.getElementById("boardImg"); if(im && !im.src) im.src = "assets/journey/board.webp"; }
if(LITE) document.body.classList.add("lite");
build(); restore(); applyCam();
addEventListener("resize", ()=>{ clampCam(); applyCam(); });
setTimeout(()=> $("#hint").classList.add("hide"), 9000);

