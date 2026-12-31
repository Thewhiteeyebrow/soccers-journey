/* ---------- avatar travel ---------- */
const avatarEl = $("#avatar");
let moving = false;
function setAvatar(x, y, hop){ avatarEl.style.left = x+"px"; avatarEl.style.top = (y-6)+"px"; avatarEl.style.setProperty("--hop", hop+"px"); avatarEl.style.setProperty("--hopn", Math.min(1, hop/60)); }
function restOff(id){ const n = byId[id]; return (n && (n.k==="fn"||n.k==="bridge")) ? 58 : 30; }
function restAvatar(id){ const n = byId[id]; if(n) setAvatar(n.x, n.y - restOff(id), 0); }
function avatarColor(id){ const n = byId[id]; if(!n) return; avatarEl.style.setProperty("--c", n.c || REGIONS[n.r].color); }
function bez(g, t, rev){ let p0=[g.ax,g.ay], p1=[g.cx,g.cy], p2=[g.bx,g.by]; if(rev){ const tmp=p0; p0=p2; p2=tmp; } const u=1-t; return [u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0], u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]]; }
function findPath(from, to){
  if(from===to) return [from];
  const prev = {[from]:null}; const q=[from];
  while(q.length){ const cur=q.shift(); for(const nx of (adj[cur]||[])){ if(nx in prev) continue; prev[nx]=cur; if(nx===to){ const path=[to]; let p=cur; while(p){ path.unshift(p); p=prev[p]; } return path; } q.push(nx); } }
  return null;
}
function camOffsets(){
  const cos = Math.cos((state.flat?0:state.tilt)*Math.PI/180) || 1;
  if(isMobile()) return { ox:0, oy:(innerHeight*0.26)/(state.zoom*cos) };
  return { ox:(parseInt(getComputedStyle(document.documentElement).getPropertyValue("--card-w"))/2 + 8)/state.zoom, oy:0 };
}
function travel(targetId, done){
  const from = byId[state.at] ? state.at : "you";
  const T = byId[targetId];
  if(from===targetId){ done(); return; }
  const path = findPath(from, targetId);
  const segs = path ? path.slice(1).map((id,i)=>({ from:path[i], to:id })) : [{ from, to:targetId, jump:true }];
  const slow = window.sjSlowWalk ? 1.8 : 1; window.sjSlowWalk = false;
  const per = (segs.length>1 ? Math.max(240, Math.min(520, 2000/segs.length)) : 650) * slow;
  const z0 = state.zoom, z1 = state.zoom < 0.72 ? (isMobile()?0.7:0.9) : state.zoom;
  const total = per*segs.length; const tStart = performance.now();
  moving = true; avatarEl.classList.add("moving"); world.classList.remove("fly"); closeCard(false);
  let i = 0;
  const runSeg = () => {
    if(i >= segs.length){ moving=false; avatarEl.classList.remove("moving"); state.at = targetId; avatarColor(targetId); restAvatar(targetId); done(); return; }
    const sg = segs[i]; const A = byId[sg.from], B = byId[sg.to];
    const g = sg.jump ? null : roadGeom[rkey(sg.from, sg.to)]; const rev = g && g.a !== sg.from;
    const el = g ? document.querySelector(`#roads path[data-k="${rkey(sg.from, sg.to)}"]`) : null;
    if(el) el.classList.add("show");
    const t0 = performance.now(); Snd.step();
    const frame = (now) => {
      const t = Math.min(1, (now - t0)/per); const e = t<.5 ? 2*t*t : -1+(4-2*t)*t;
      let x, y; if(g){ [x,y] = bez(g, e, rev); } else { x = A.x+(B.x-A.x)*e; y = A.y+(B.y-A.y)*e; }
      const hop = Math.sin(e*Math.PI) * (g ? 22 : 90);
      setAvatar(x, y, hop);
      window.sjSeg = g ? { g, rev, e } : null;
      const gt = Math.min(1, (now - tStart)/total); state.zoom = z0 + (z1-z0)*gt;
      const { ox, oy } = camOffsets(); state.px = (W/2 - x) - ox; state.py = (H/2 - y) - oy; clampCam(); applyCam();
      if(t < 1) requestAnimationFrame(frame);
      else { window.sjSeg = null; if(g){ pushTrail(rkey(sg.from, sg.to)); lightRoads(); } i++; runSeg(); }
    };
    requestAnimationFrame(frame);
  };
  runSeg();
}

function showRoadsFor(id){
  document.querySelectorAll("#roads path.road.show").forEach(p => p.classList.remove("show"));
  document.querySelectorAll(".node.hilite").forEach(d => d.classList.remove("hilite"));
  if(!id) return;
  document.querySelectorAll(`#roads path.road[data-a="${id}"], #roads path.road[data-b="${id}"]`).forEach(p => p.classList.add("show"));
  (adj[id]||[]).forEach(n => { const el = $("#n_"+n); if(el) el.classList.add("hilite"); });
}

function openNode(id, fromHistory){
  const n = byId[id]; if(!n || moving) return;
  Snd.click();
  travel(id, () => {
    if(state.current && !fromHistory && state.current!==id) state.hist.push(state.current);
    state.current = id;
    const first = !state.visited.has(id);
    state.visited.add(id); $("#n_"+id).classList.add("visited");
    if(first || state.path[state.path.length-1]!==id) state.path.push(id);
    if(n.k==="fn") Snd.tone(n.tone); else if(n.k==="bridge") Snd.gold(); else if(n.k==="break") Snd.thud(); else Snd.click();
    let earnedNow = null;
    if(n.attr && !state.attrs.has(n.attr)){ state.attrs.add(n.attr); earnedNow = n.attr; setTimeout(()=> Snd.chime(), 240); }
    renderCarry(); lightRoads(); showRoadsFor(id); persist();
    renderNodeCard(n, earnedNow);
    card.classList.add("open"); document.body.classList.add("cardopen"); $("#mine").classList.remove("open");
    const { ox, oy } = camOffsets(); world.classList.add("fly"); state.px = (W/2 - n.x) - ox; state.py = (H/2 - n.y) - oy; clampCam(); applyCam();
    clearTimeout(flyTo._t); flyTo._t = setTimeout(()=> world.classList.remove("fly"), 850);
  });
}
function renderNodeCard(n, earnedNow){
  const r = regionOf(n); const color = n.c || r.color;
  card.style.setProperty("--c", color); $("#crumb").textContent = r.name;
  let html = `<h2>${n.t}${n.sub && n.k!=="fn" ? ` <span style="font-weight:500;color:var(--muted);font-size:18px">· ${n.sub}</span>`:""}</h2>`;
  html += `<div class="kind"><b>${n.kind||""}</b>${n.k==="fn" ? ` · ${n.sub}`:""}</div>`;
  if(n.k==="attr"){
    const a = ATTR[n.attrRef]; const have = state.attrs.has(a.id);
    const sources = NODES.filter(x => x.attr===a.id).map(x => `<b>${x.t}</b>`).join(", ");
    html += `<p class="short">${a.carries}</p>`;
    html += `<div class="sec"><h4>Where it's earned on this map</h4><p>${sources}</p></div>`;
    html += `<div class="sec"><h4>Where it goes</h4><p>${a.goes}</p></div>`;
    html += `<div class="sec"><h4>The question it leaves you with</h4><p class="povtext" style="--c:var(--beyond)">${a.q}</p></div>`;
    html += have ? `<div class="earn"><div class="coin">${svgIcon(ATTR_ICON[a.id])}</div><div><b>You carry this.</b>Picked up on your way here.</div></div>` : `<div class="earn" style="opacity:.6"><div class="coin" style="background:#2a3156;color:#8a90ad">${svgIcon(ATTR_ICON[a.id])}</div><div><b>Not yet carried.</b>Visit one of the places above to pick it up.</div></div>`;
  } else if(n.k==="tryit" && n.input){
    html += `<p class="short">${n.s}</p><input id="indInput" placeholder="e.g. nursing, carpentry, music, software" autocomplete="off"><div class="five" id="fiveOut"></div>`;
  } else if(n.k==="tryit"){
    const labels = [["Hobbyists","var(--play)"],["Markets","var(--test)"],["Training","var(--learn)"],["Hiring","var(--choose)"],["Backing","var(--path)"]];
    html += `<div class="five">${n.five.map((f,i)=>`<div style="--fc:${labels[i][1]}"><b>${labels[i][0]}</b>${f}</div>`).join("")}</div>`;
    html += `<div class="sec"><h4>What soccer already gave you here</h4><p>${n.gave}</p></div>`;
  } else {
    html += `<p class="short">${n.s}</p>`;
    if(n.m){ html += `<button class="morebtn" id="moreBtn">Read more</button><div class="more" id="moreBox"><p>${n.m}</p></div>`; }
    if(n.pov){
      html += `<div class="sec povsec"><h4 id="povHead">As a ${POV_LABEL[state.pov]}</h4><p class="povtext" id="povText">${n.pov[state.pov]}</p><button class="lenslink" id="lensLink">Change lens ↑</button></div>`;
    }
  }
  const nb = neighbors(n.id);
  if(nb.length){ html += `<div class="sec"><h4>Roads from here</h4><div class="roads">${nb.map(id => { const m = byId[id]; const c = m.c || REGIONS[m.r].color; return `<button data-go="${id}" style="--rc:${c}"><i></i>${m.t}${state.visited.has(id)?" ✓":""}</button>`; }).join("")}</div></div>`; }
  if(earnedNow){ const a = ATTR[earnedNow]; html += `<div class="earn"><div class="coin">${svgIcon(ATTR_ICON[a.id])}</div><div><b>Picked up: ${a.t}</b>${a.carries}</div></div>`; }
  else if(n.attr){ const a = ATTR[n.attr]; html += `<p class="tiny" style="margin-top:14px">Carries: ${a.t}</p>`; }
  if(n.k==="bridge") html += `<p class="tiny" style="margin-top:14px">You don't carry pathway. It carries you.</p>`;
  cardBody.innerHTML = html; cardBody.scrollTop = 0;
  // wire
  const mb = $("#moreBtn"); if(mb) mb.addEventListener("click", ()=>{ Snd.click(); const box=$("#moreBox"); box.classList.toggle("open"); mb.textContent = box.classList.contains("open") ? "Less" : "Read more"; });
  const ll = $("#lensLink"); if(ll) ll.addEventListener("click", ()=>{ Snd.click(); const L=$("#lens"); L.classList.add("attn"); setTimeout(()=> L.classList.remove("attn"), 1400); });
  cardBody.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", ()=> openNode(b.dataset.go)));
  const inp = $("#indInput"); if(inp){ const render = ()=>{ const v = inp.value.trim(); const out = $("#fiveOut"); if(!v){ out.innerHTML=""; return; }
      const qs = [["Hobbyists","var(--play)",`Who does ${v} for love, with no scoreboard?`],["Markets","var(--test)",`Where does ${v} get scored by someone else?`],["Training","var(--learn)",`Where do people in ${v} actually get better, and who pays for it?`],["Hiring","var(--choose)",`Who sorts newcomers into rooms in ${v}, and what do they need?`],["Backing","var(--path)",`Who bears the risk on a newcomer in ${v}? That's where pathway begins.`]];
      out.innerHTML = qs.map(([l,c,q])=>`<div style="--fc:${c}"><b>${l}</b>${q}</div>`).join(""); }; inp.addEventListener("input", render); setTimeout(()=> inp.focus(), 500); }
  $("#backBtn").style.visibility = state.hist.length ? "visible" : "hidden";
  const unv = nb.filter(id => !state.visited.has(id) && id!=="you");
  const next = unv.find(id => byId[id].r !== n.r) || unv[0] || nb.find(id => id!=="you") || nb[0];
  $("#nextBtn").style.visibility = next ? "visible" : "hidden"; $("#nextBtn").dataset.go = next || "";
}
function openRegion(id){
  const r = REGIONS[id]; state.current = null;
  card.style.setProperty("--c", r.color); $("#crumb").textContent = "Territory";
  const list = NODES.filter(n => n.r===id);
  const seen = list.filter(n => state.visited.has(n.id)).length;
  let html = `<h2>${r.name}</h2><div class="kind"><b>${r.sub}</b></div><p class="short">${r.blurb}</p>`;
  html += `<div class="sec"><h4>Places here · ${seen} of ${list.length} explored</h4><div class="roads">${list.map(n => { const c = n.c || r.color; return `<button data-go="${n.id}" style="--rc:${c}"><i></i>${n.t}${state.visited.has(n.id)?" ✓":""}</button>`; }).join("")}</div></div>`;
  cardBody.innerHTML = html; cardBody.scrollTop = 0;
  cardBody.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", ()=> openNode(b.dataset.go)));
  $("#backBtn").style.visibility = "hidden"; $("#nextBtn").style.visibility = "hidden";
  card.classList.add("open"); document.body.classList.add("cardopen"); $("#mine").classList.remove("open");
  showRoadsFor(null);
  if(id==="field") flyTo(FIELD.x, FIELD.y, isMobile()?0.5:0.7); else { const p = PLATES.find(p=>p.id===id); flyTo(p.x, p.y + 40, isMobile()?0.5:0.72); }
  Snd.whoosh();
}
function closeCard(clear=true){ card.classList.remove("open"); document.body.classList.remove("cardopen"); if(clear){ showRoadsFor(null); } }
$("#closeCard").addEventListener("click", ()=>{ Snd.click(); closeCard(); });
$("#backBtn").addEventListener("click", ()=>{ const prev = state.hist.pop(); if(prev) openNode(prev, true); });
$("#nextBtn").addEventListener("click", e => { const go = e.currentTarget.dataset.go; if(go) openNode(go); });

function setPov(p){ state.pov = p; document.querySelectorAll("#povseg button").forEach(b => b.classList.toggle("on", b.dataset.pov===p)); const n = byId[state.current]; const pt = $("#povText"), ph = $("#povHead"); if(n && n.pov && pt){ pt.textContent = n.pov[p]; pt.classList.remove("swap"); void pt.offsetWidth; pt.classList.add("swap"); } if(ph) ph.textContent = "As a " + POV_LABEL[p]; persist(); }

const RECENT = 8;
function pushTrail(k){ const i = state.trail.indexOf(k); if(i>=0) state.trail.splice(i,1); state.trail.push(k); }
function lightRoads(){ const n = state.trail.length; document.querySelectorAll("#roads path.road").forEach(p => { const i = state.trail.indexOf(p.dataset.k); p.classList.toggle("trail", i>=0); p.classList.toggle("old", i>=0 && i < n - RECENT); }); document.body.classList.toggle("notrail", !state.trailOn); }
function renderCarry(){ document.querySelectorAll("#coins .coin").forEach(c => c.classList.toggle("on", state.attrs.has(c.dataset.attr))); if($("#carryN")) $("#carryN").textContent = state.attrs.size; NODES.filter(n=>n.k==="attr").forEach(n => $("#n_"+n.id).classList.toggle("earned", state.attrs.has(n.attrRef))); }

