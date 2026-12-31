;
/* ---------- the passport: get one from the journey card, stamp from any place card ---------- */

/* ---------- places that open on zoom: one image per environment, mapped to the existing place ids ---------- */
(function(){
  const IMG = {}; "play test learn choose bridge g1 g2 g3 g4 notpicked injury money geo burnout academy scholar pro released trials recruit divisions walkon clubintra transfer degree draft pickup futsal semipro masters coachkid coaching referee analysis scouting media clubops agency medical league owner hobby markets training hiring backing sunday medicine building finance law teaching".split(" ").forEach(id => IMG[id] = "env/p/" + id + ".webp");
  const EYE = {};
  const el = $("#place"); if(!el) return;
  Object.keys(IMG).forEach(id => { const d = $("#n_"+id); if(d){ d.classList.add("opens"); d.style.setProperty("--thumb", `url("${new URL("env/t/" + id + ".webp", document.baseURI).href}")`); } });
  let openId = null;
  function figFor(id){ for(const k in EV){ const [a,b] = k.split("|"); if(a === id || b === id){ const e = EV[k]; const o = byId[a === id ? b : a]; const v = e.rate != null ? fmtRate(e.rate) : e.range ? `${fmtRate(e.range[0])} to ${fmtRate(e.range[1])}` : e.men != null ? `${fmtRate(e.men)} / ${fmtRate(e.women)}` : null; if(v){ const src = String(e.src || "").split(",").filter(x => !/^https?:/.test(x.trim())).map(x => x.trim()).filter(Boolean).slice(0,2).join(" · "); return `<b>${v} of 100</b>${e.pop} take the road ${a === id ? "to" : "from"} ${o ? o.t : "here"}.${src ? " " + src + "." : ""} <span style="color:#9aa3c4">Level ${e.lvl || "D"} · ${e.period || ""}</span>`; } } } return ""; }
  function render(n){
    if(IMG[n.id]) $("#place .pimg").src = IMG[n.id]; $("#place .peye").textContent = EYE[n.id] || (REGIONS[n.r] ? REGIONS[n.r].name : "") + " · " + (n.kind || "");
    $("#place .ptitle").textContent = n.t; $("#place .pshort").textContent = n.s || ""; $("#place .pfig").innerHTML = figFor(n.id); { const f = $("#place .pfig"), tp = $("#place .ptop"); if(f.parentElement !== tp) tp.appendChild(f); }
    const lb = $("#place .plbtns"); lb.innerHTML = Object.keys(POV_LABEL).map(k => `<button data-pov="${k}" class="${state.pov === k ? "on" : ""}">${POV_LABEL[k]}</button>`).join("");
    const setPov = k => { lb.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.pov === k)); $("#place .pltext").textContent = (n.pov && n.pov[k]) || n.m || ""; };
    lb.querySelectorAll("button").forEach(b => b.onclick = () => { state.pov = b.dataset.pov; persist(); setPov(b.dataset.pov); }); setPov(state.pov);
    const nb = neighbors(n.id); $("#place .pchips").innerHTML = nb.map(id => { const m = byId[id]; const c = m.c || REGIONS[m.r].color; return `<button data-go="${id}" style="--rc:${c}"><i></i>${m.t}${state.visited.has(id) ? " ✓" : ""}</button>`; }).join("");
    $("#place .pchips").querySelectorAll("[data-go]").forEach(b => b.onclick = () => { close(true); openNode(b.dataset.go); });
    const sb = $("#place [data-pp-stamp]"); const have = window.sjPassport && sjPassport.get() && sjPassport.get().stamps.some(s => s.ref === n.id);
    sb.textContent = have ? "In your passport ✓" : (window.sjGuided === n.id ? "You're here · stamp it" : "Were you here? · stamp it"); sb.disabled = !!have;
    sb.onclick = async () => { if(!window.sjPassport) return; await sjPassport.stamp({ ref: n.id, kind: "place", season: (() => { const d = new Date(); const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return y + "/" + String(y + 1).slice(2); })(), claim: n.t }); sb.textContent = "In your passport ✓"; sb.disabled = true; };
    $("#place [data-read]").onclick = () => { close(false); card.classList.add("open"); document.body.classList.add("cardopen"); $("#closeCard").focus({preventScroll:true}); };
    { let f = $("#place [data-forum]"); if(!f){ f = document.createElement("a"); f.className = "ppb"; f.setAttribute("data-forum", ""); f.target = "_blank"; f.rel = "noopener"; $("#place .pact").insertBefore(f, $("#place .pfine")); } if(n.r === "cross"){ f.href = "/forum#" + n.id; f.textContent = "Talk about this road"; f.style.display = ""; } else f.style.display = "none"; }
  }
  let returnTo;
  function open(id){ const n = byId[id]; if(!n || !(IMG[id] || n.k === "attr")) return; if(!openId)returnTo=document.activeElement;openId = id; render(n); el.dispatchEvent(new CustomEvent("sjplace:open", { detail: id })); closeCard(false); [60,700].forEach(delay=>setTimeout(() => {if(openId===id)closeCard(false)},delay)); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); el.querySelector(".pcontent").scrollTop=0; el.querySelector(".pclose").focus({preventScroll:true}); requestAnimationFrame(() => requestAnimationFrame(() => {if(openId===id)el.classList.add("in")})); Snd.whoosh && Snd.whoosh(); }
  function close(restoreRoads){ if(!openId) return; armed = false; el.classList.remove("in"); openId = null; if(returnTo?.isConnected && !el.contains(returnTo))returnTo.focus({preventScroll:true}); setTimeout(() => { if(openId) return; el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); }, 420); if(restoreRoads !== false) showRoadsFor(state.current); }
  $("#place .pdim").addEventListener("click", () => close()); $("#place .pclose").addEventListener("click", () => close());
  document.addEventListener("keydown", e => { if(e.key === "Escape" && openId) close(); });
  // zoom out while open closes it; zoom in on a puck that opens, opens it
  scene.addEventListener("wheel", e => { if(openId && e.deltaY > 0) close(); }, { passive: true });
  el.addEventListener("wheel", e => { const area=el.querySelector(".pcontent");if(e.deltaY > 0 && area.scrollHeight<=area.clientHeight) close(); }, { passive: true });
  el.addEventListener("keydown",e=>{
    if(e.key!=="Tab"||!openId)return;
    const controls=[...el.querySelectorAll("button:not(:disabled),a[href]")].filter(b=>b.getClientRects().length);
    const first=controls[0],last=controls[controls.length-1];
    if(e.shiftKey&&e.target===first){e.preventDefault();last?.focus()}
    else if(!e.shiftKey&&e.target===last){e.preventDefault();first?.focus()}
  });
  // zoom-in opens a puck only when you push into it: wheel toward it, past the threshold, once per approach
  const THR = () => isMobile() ? 0.75 : 0.95; let armed = true;
  const _applyCamNow = window.applyCamNow; window.applyCamNow = function(){ _applyCamNow.apply(this, arguments); if(state.zoom < THR() * 0.85) armed = true; };
  scene.addEventListener("wheel", e => { if(openId || moving || e.deltaY >= 0 || !armed || state.zoom < THR()) return; for(const id in IMG){ const d = $("#n_"+id); if(!d) continue; const r = d.getBoundingClientRect(); if(Math.hypot(r.left + r.width/2 - e.clientX, r.top + r.height/2 - e.clientY) < 90){ armed = false; open(id); break; } } }, { passive: true });
  const _node = window.renderNodeCard; window.renderNodeCard = function(n, earnedNow){ _node.apply(this, arguments); if(IMG[n.id] || n.k === "attr"){ open(n.id); } };
  window.sjPlace = { open, close, IMG };
})();

