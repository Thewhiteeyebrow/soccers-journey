/* counters: one number per day, nothing about the visitor */
var sjHit = (function(){ var U = "https://jacakuicfwclkvjzxdgh.supabase.co/functions/v1/sj-count", ok = /^(www\.)?soccersjourney\.com$/.test(location.hostname), sent = {};
  return function(ev){ if(!ok || sent[ev]) return; sent[ev] = 1; try{ var b = JSON.stringify({ fn:"hit", body:{ event: ev } }); if(navigator.sendBeacon) navigator.sendBeacon(U, new Blob([b], { type:"text/plain" })); else fetch(U, { method:"POST", headers:{ "Content-Type":"text/plain" }, body:b, keepalive:true }).catch(function(){}); }catch(e){} }; })();
sjHit("museum");
/* The museum wall. Reads the data files, draws the wall, and turns the page's real links into in-place navigation. */
(function(){
"use strict";
const $ = s => document.querySelector(s), el = (t,c,h) => { const e = document.createElement(t); if(c) e.className = c; if(h != null) e.innerHTML = h; return e; };
const YR = window.YR || {};
const PT = window.PT || {}, PD = window.PD || {};
const pathOf = id => (PT[id] || [])[0] || ("/museum/#" + id);
const idByPath = Object.fromEntries(Object.keys(PT).map(k => [PT[k][0], k]));
const HOME_TITLE = document.title;
function setUrl(path, title, mode){ try{ if(mode !== "none" && (location.pathname !== path || location.hash)) history[mode === "replace" ? "replaceState" : "pushState"]({p:path}, "", path); }catch(_){ } if(title) document.title = title; }
const COL = {world:"var(--world)",imm:"var(--imm)",soc:"var(--soc)",rr:"var(--rr)"};
const yr = e => YR[e.id] || String(Math.floor(e.y));
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
EV.forEach(e => { e.tags = e.tags || []; e.th = e.th || []; });
EV.sort((a,b) => a.y - b.y);
const byId = Object.fromEntries(EV.map(e => [e.id, e]));
function mini(e){ const v = V[e.id]; if(!v) return ""; return v.k === "img" ? '<i class="tm' + (v.rec ? ' rec' : '') + '" style="background-image:url(/museum/img/' + v.f + ')"></i>' : v.m ? '<i class="tm">' + esc(v.m) + '</i>' : ""; }
function vis(e){ const v = V[e.id]; let h = "";
  if(!v) h = '<div class="vyear">' + esc(String(Math.floor(e.y))) + '</div>';
  else if(v.k === "img" && !v.rec) h = '<figure class="vimg"><img src="/museum/img/' + v.f + '" alt="' + esc(v.alt) + '" loading="lazy"><figcaption>' + esc(v.cap) + ' <a href="' + esc(v.link) + '" target="_blank" rel="noopener">Image record</a></figcaption></figure>';
  else if(v.k === "img") h = '<figure class="vimg"><img src="/museum/img/' + v.f + '" alt="Illustration: ' + esc(v.alt) + '" loading="lazy"><span class="rtag">Illustration</span><figcaption><b>Illustration, not a photograph.</b> ' + esc(v.cap) + ' A modern recreation drawn for this museum with an AI image tool. It shows no real person.</figcaption></figure>';
  else if(v.k === "num") h = '<div class="vnum"><b>' + esc(v.n) + '</b><span>' + esc(v.u) + '</span></div>';
  else if(v.k === "score") h = '<div class="vscore">' + v.rows.map(r => '<div><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b><em>to</em><b>' + r[3] + '</b><span>' + esc(r[2]) + '</span></div>').join("") + '</div>';
  else if(v.k === "bar"){ const mx = Math.max(...v.rows.map(r => r[1])); h = '<div class="vbar">' + v.rows.map(r => { const w = Math.max(1, r[1]/mx*100); return '<div><span>' + esc(r[0]) + '</span><i' + (w < 34 ? ' class="out"' : '') + ' style="width:' + w.toFixed(1) + '%">' + esc(r[2]) + '</i></div>'; }).join("") + '<span class="vcap">' + esc(v.u) + '</span></div>'; }
  else if(v.k === "split") h = '<div class="vsplit"><div class="bar">' + v.parts.map(p => '<i class="c-' + p[2] + '" style="width:' + p[1] + '%"></i>').join("") + '</div><ul>' + v.parts.map(p => '<li><i class="c-' + p[2] + '"></i>' + esc(p[0]) + ' ' + p[1] + '</li>').join("") + '</ul><span class="vcap">' + esc(v.u) + ', per 100</span></div>';
  else if(v.k === "years") h = '<div class="vyears">' + v.list.map(y => '<b>' + y + '</b>').join("") + '</div><span class="vcap">' + esc(v.u) + '</span>';
  else if(v.k === "span") h = '<div class="vspan"><b>' + v.a + '</b><b>' + v.b + '</b><i></i><span>' + esc(v.n) + '</span></div>';
  return '<div class="vis">' + h + '</div>'; }
const state = {tracks:{world:true,imm:true,soc:true,rr:true}, thread:"", tag:"", hl:false, sel:null};

/* ---------- filters ---------- */
const match = e => chosen(e) && state.tracks[e.tr] && (!state.thread || e.th.includes(state.thread)) && (!state.tag || e.tags.includes(state.tag)) && (!state.hl || !!e.hl);
Object.keys(TRACKS).forEach(k => { const b = el("button","", '<i style="background:' + COL[k] + '"></i>' + esc(TRACKS[k])); b.type = "button"; b.setAttribute("aria-pressed","true");
  b.onclick = () => { state.tracks[k] = !state.tracks[k]; b.setAttribute("aria-pressed", state.tracks[k]); apply(); }; $("#tracks").appendChild(b); });
Object.keys(THREADS).forEach(k => { const o = el("option","",esc(THREADS[k])); o.value = k; $("#thread").appendChild(o); });
[...new Set(EV.flatMap(e => e.tags))].filter(t => t !== "Law").sort().forEach(t => { const o = el("option","",esc(t)); o.value = t; $("#tag").appendChild(o); });
$("#thread").onchange = e => { state.thread = e.target.value; apply(true); };
$("#tag").onchange = e => { state.tag = e.target.value; apply(true); };
$("#hl").onclick = e => { state.hl = !state.hl; e.currentTarget.setAttribute("aria-pressed", state.hl); apply(); };

/* ---------- the wall ---------- */
const PX = 58, X0 = 150, Y0 = 1858, Y1 = 2030, BW = 204, BH = 52, GAP = 6;
const X = y => X0 + (y - Y0)*PX, W = X(Y1) + 40;
const canvas = $("#canvas"), lanes = $("#lanes");
function stack(items){ const ends = []; items.forEach(e => { const x = X(e.y); let r = ends.findIndex(v => v + 8 <= x); if(r < 0){ r = ends.length; ends.push(0); } ends[r] = x + BW; e._r = r; }); return ends.length; }
let top = 30; const laneTop = {};
function lane(key, h, label, color){ laneTop[key] = top; const d = el("div","lane"); d.style.top = top + "px"; d.style.height = h + "px"; canvas.appendChild(d);
  const l = el("div","",esc(label)); l.style.top = (top + 1) + "px"; l.style.height = Math.min(h - 2, 44) + "px"; l.style.color = color; lanes.appendChild(l); top += h; }
function place(e, y, stemTo){ const b = el("a","ev" + (e.hl ? " " + e.hl : ""), "<b>" + esc(yr(e)) + (e.hl ? "<u>" + (e.hl === "high" ? "High" : "Low") + "</u>" : "") + "</b><span>" + esc(e.t) + "</span>" + mini(e));
  if(V[e.id] && (V[e.id].k === "img" || V[e.id].m)) b.classList.add("hasth");
  b.href = pathOf(e.id); b.dataset.go = e.id; b.dataset.scroll = "0"; b.style.cssText = "left:" + X(e.y) + "px;top:" + y + "px;--c:" + COL[e.tr]; b.dataset.id = e.id; canvas.appendChild(b); e._b = b;
  if(stemTo != null){ const s = el("div","stem"); const a = Math.min(y + (stemTo < y ? 0 : BH), stemTo), h = Math.abs(stemTo - (stemTo < y ? y : y + BH)); s.style.cssText = "left:" + X(e.y) + "px;top:" + a + "px;height:" + h + "px;--c:" + COL[e.tr]; canvas.appendChild(s); e._s = s; } }
// world
const wv = EV.filter(e => e.tr === "world"), wr = stack(wv); lane("world", 26 + wr*(BH+GAP) + 4, TRACKS.world, COL.world);
wv.forEach(e => place(e, laneTop.world + 24 + e._r*(BH+GAP)));
// immigration
const iv = EV.filter(e => e.tr === "imm"), ir = stack(iv); lane("imm", 8 + ir*(BH+GAP) + SPANS.length*20 + 6, TRACKS.imm, COL.imm);
iv.forEach(e => place(e, laneTop.imm + 8 + e._r*(BH+GAP)));
SPANS.forEach((s,k) => { const d = el("div","span",esc(s.t)); d.style.cssText = "left:" + X(s.a) + "px;width:" + (X(s.b) - X(s.a)) + "px;top:" + (laneTop.imm + 8 + ir*(BH+GAP) + k*20) + "px"; canvas.appendChild(d); });
// the game: highs and neutral above the axis, lows below
const sv = EV.filter(e => e.tr === "soc"), up = sv.filter(e => e.hl !== "low"), dn = sv.filter(e => e.hl === "low");
const ur = stack(up), dr = stack(dn), sH = 8 + ur*(BH+GAP) + 34 + dr*(BH+GAP) + 6; lane("soc", sH, TRACKS.soc, COL.soc);
const axis = laneTop.soc + 8 + ur*(BH+GAP) + 16;
up.forEach(e => place(e, laneTop.soc + 8 + (ur - 1 - e._r)*(BH+GAP), axis));
dn.forEach(e => place(e, axis + 18 + e._r*(BH+GAP), axis));
// race and religion
const rv = EV.filter(e => e.tr === "rr"), rr = stack(rv); lane("rr", 8 + rr*(BH+GAP) + 6, TRACKS.rr, COL.rr);
rv.forEach(e => place(e, laneTop.rr + 8 + e._r*(BH+GAP)));
// charts
const CH = 300; lane("chart", CH, "The numbers", "var(--mute)");
[["Born abroad, per 100",34],["Region of birth, per 100",146],["US Youth Soccer, millions",244]].forEach(c => { const l = el("div","",c[0]); l.style.cssText = "top:" + (laneTop.chart + c[1]) + "px;height:34px;color:var(--mute);letter-spacing:.04em;text-transform:none;font-weight:600"; lanes.appendChild(l); });
const total = top + 28; canvas.style.width = W + "px"; canvas.style.height = total + "px"; lanes.style.height = total + "px";
for(let y = 1860; y <= 2020; y += 10){ const r = el("div","rule"); r.style.left = X(y) + "px"; canvas.insertBefore(r, canvas.firstChild);
  [8, total - 18].forEach(t => { const d = el("div","dec",String(y)); d.style.left = X(y) + "px"; d.style.top = t + "px"; canvas.appendChild(d); }); }
ERAS.forEach(a => { const d = el("div","era","<b>" + esc(a.t) + "</b>"); d.style.left = X(a.a) + "px"; d.style.width = Math.max(40, X(a.b) - X(a.a)) + "px"; d.style.bottom = (CH + 28) + "px"; canvas.insertBefore(d, canvas.firstChild); });

/* ---------- svg: the game's line, and the charts ---------- */
const NS = "http://www.w3.org/2000/svg";
function svgEl(t, a, txt){ const e = document.createElementNS(NS, t); for(const k in a) e.setAttribute(k, a[k]); if(txt != null) e.textContent = txt; return e; }
function drawCharts(svg, x, y0, wide){
  const add = (t,a,txt) => svg.appendChild(svgEl(t,a,txt));
  const fs = wide ? 12 : 10.5;
  // foreign-born share
  const h1 = 84, t1 = y0 + 26, fy = v => t1 + h1 - (v/16)*h1;
  add("text",{x:x(1860),y:y0+14,fill:"#17392e","font-size":fs+0.5,"font-weight":600},"Born abroad, per 100 residents");
  if(wide) add("text",{x:x(1860)+250,y:y0+14,fill:"#465d52","font-size":fs-1},"U.S. Census Bureau");
  add("line",{x1:x(1860),x2:x(2026),y1:fy(0),y2:fy(0),stroke:"#d4dcd3"});
  add("polyline",{points:FB.map(p => x(p[0]) + "," + fy(p[1])).join(" "),fill:"none",stroke:"#6a9fd4","stroke-width":2});
  FB.forEach((p,i) => { add("circle",{cx:x(p[0]),cy:fy(p[1]),r:3,fill:"#6a9fd4"});
    if(wide || [1860,1890,1930,1970,2000,2024].includes(p[0])) add("text",{x:x(p[0]),y:fy(p[1]) - 8,fill:"#17392e","font-size":fs-1,"text-anchor":"middle"},String(p[1])); });
  // region of birth
  const t2 = t1 + h1 + 34, h2 = 56, bw = wide ? 150 : 26;
  add("text",{x:x(1860),y:t2 - 10,fill:"#17392e","font-size":fs+0.5,"font-weight":600},"Where the foreign-born were born, per 100");
  const cols = ["#6a9fd4","#d9894a","#86b36f","#6b7390"], names = ["Europe","Latin America","Asia","Other"];
  names.forEach((n,i) => { const lx = x(1860) + (wide ? i*150 : [0,62,160,214][i]), ly = t2 + (wide ? 8 : 0); add("rect",{x:lx,y:ly,width:9,height:9,fill:cols[i]}); add("text",{x:lx+14,y:ly+9,fill:"#465d52","font-size":fs-1},n); });
  if(wide) add("text",{x:x(1860),y:t2+40,fill:"#465d52","font-size":fs-1},"1850: 92 in 100 from Europe. Region tables for 1860 to 1950 are not on the wall yet.");
  REG.forEach(r => { let bx = x(r[0]) - (wide ? 0 : bw/2), acc = 0; if(!wide){ for(let i=1;i<=4;i++){ const hh = r[i]/100*h2; add("rect",{x:bx,y:t2+18+h2-acc-hh,width:bw,height:hh,fill:cols[i-1]}); acc += hh; } add("text",{x:x(r[0]),y:t2+18+h2+12,fill:"#465d52","font-size":fs-1.5,"text-anchor":"middle"},String(r[0])); }
    else { let ax = 0; for(let i=1;i<=4;i++){ const ww = r[i]/100*bw; add("rect",{x:bx+ax,y:t2+8,width:ww,height:22,fill:cols[i-1]}); if(ww > 18) add("text",{x:bx+ax+4,y:t2+23,fill:"#0b0f1d","font-size":11,"font-weight":700},String(Math.round(r[i]))); ax += ww; } add("text",{x:bx,y:t2+46,fill:"#465d52","font-size":11},String(r[0])); } });
  // registrations
  const t3 = t2 + h2 + (wide ? 34 : 64), h3 = 54, uy = v => t3 + h3 - (v/3.4)*h3;
  add("text",{x:wide ? x(1905) : x(1860),y:wide ? t3 + 30 : t3 - 8,fill:"#17392e","font-size":fs+0.5,"font-weight":600},"Players registered with US Youth Soccer, millions");
  add("line",{x1:x(1970),x2:x(2026),y1:uy(0),y2:uy(0),stroke:"#d4dcd3"});
  add("polyline",{points:USYS.map(p => x(p[0]) + "," + uy(p[1])).join(" "),fill:"none",stroke:"#e2b94f","stroke-width":2});
  USYS.forEach(p => { add("circle",{cx:x(p[0]),cy:uy(p[1]),r:3,fill:"#e2b94f"}); if(wide || [1974,1990,2000,2025].includes(p[0])) add("text",{x:x(p[0]),y:uy(p[1]) - 8,fill:"#17392e","font-size":fs-1,"text-anchor":"middle"},p[1].toFixed(2)); });
}
const svg = svgEl("svg",{id:"chart",width:W,height:total,style:"position:absolute;left:0;top:0;pointer-events:none"});
canvas.insertBefore(svg, canvas.firstChild);
svg.appendChild(svgEl("line",{x1:X(1860),x2:X(2027),y1:axis,y2:axis,stroke:"#819687"}));
svg.appendChild(svgEl("polyline",{points:sv.map(e => X(e.y) + "," + (axis + (e.hl === "high" ? -11 : e.hl === "low" ? 11 : 0))).join(" "),fill:"none",stroke:"#86b36f","stroke-width":1.5}));
sv.forEach(e => svg.appendChild(svgEl("circle",{cx:X(e.y),cy:axis + (e.hl === "high" ? -11 : e.hl === "low" ? 11 : 0),r:3.5,fill:e.hl === "high" ? "#e2b94f" : e.hl === "low" ? "#d0766a" : "#86b36f"})));
drawCharts(svg, X, laneTop.chart + 8, true);

/* ---------- exhibit panel ---------- */
const panel = $("#panel");
function welcome(){ panel.innerHTML = '<p class="k">Start here</p><h2>Pick anything on the wall</h2><p>Seventeen rooms, one per decade, run across the top. Open a room for its high points and low points, or open any card on the wall to read it, check its source, see what else was happening in the same years, and follow its thread forward or back.</p><p>In the lane called The game, highs hang above the line and lows hang below it.</p><p>Photographs and documents are real archive items with their records linked. Pictures marked Illustration are modern recreations drawn for this museum, not photographs from the time. Where neither exists, the exhibit shows a drawn plate of its own numbers.</p><h3>Scope of the collection</h3><p id="gaps">The wall covers national events, the major leagues and cups, and the communities the published record describes best. It holds less on early Asian American and Native American clubs, on Muslim communities in the game, and on Latino leagues, which historians say were long overlooked. Region-of-birth figures run from 1960 onward. The collection grows as records are added.</p>'; }
function moreHtml(e){ const m = window.MORE && MORE[e.id]; return m ? '<p>' + esc(m[0]) + '</p>' : ''; }
function srcHtml(e){ const m = window.MORE && MORE[e.id], all = e.src.concat(m ? m[1].filter(x => !e.src.some(y => y[1] === x[1])) : []); return all.map(s => s[1] ? '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>' : '<span class="none">' + esc(s[0]) + '</span>').join("<br>"); }
function select(id, scroll, mode){ sjHit("exhibit"); sjHit("ex:" + id);
  const e = byId[id]; if(!e) return; state.sel = id;

  EV.forEach(v => v._b.classList.toggle("sel", v.id === id));
  const near = EV.filter(v => v.tr !== e.tr && Math.abs(v.y - e.y) <= 4.5);
  let h = '<p class="k" style="color:' + COL[e.tr] + '">' + esc(TRACKS[e.tr]) + (e.hl ? " · " + (e.hl === "high" ? "High" : "Low") : "") + '</p><h2><span class="yr">' + esc(yr(e)) + '</span>' + esc(e.t) + '</h2>' + vis(e) + '<p>' + esc(e.d) + '</p>' + moreHtml(e);
  if(e.tags.length) h += '<div class="tags">' + e.tags.map(esc).join(" · ") + '</div>';
  h += '<div class="src"><h3>Sources</h3>' + srcHtml(e) + '</div>';
  h += '<h3>On the wall in the same years</h3>' + (near.length ? '<ul>' + near.map(v => '<li><small>' + esc(yr(v)) + '</small><a href="' + pathOf(v.id) + '" data-go="' + v.id + '">' + esc(v.t) + '</a></li>').join("") + '</ul>' : '<p class="none">Nothing else within four years.</p>');
  if(e.th.length){ h += '<h3>Threads through this exhibit</h3>';
    e.th.forEach(t => { const line = EV.filter(v => v.th.includes(t)), i = line.indexOf(e), p = line[i-1], n = line[i+1];
      h += '<div class="th"><b>' + esc(THREADS[t]) + ' (' + (i+1) + ' of ' + line.length + ')</b>' + (p ? '<a href="' + pathOf(p.id) + '" data-go="' + p.id + '">Back: ' + esc(yr(p)) + '</a>' : '') + (n ? '<a href="' + pathOf(n.id) + '" data-go="' + n.id + '">Next: ' + esc(yr(n)) + '</a>' : '') + '<button type="button" data-thread="' + t + '">Show only this thread</button></div>'; }); }
  panel.innerHTML = h; panel.scrollTop = 0;
  panel.querySelectorAll("[data-thread]").forEach(b => b.onclick = () => { state.thread = b.dataset.thread; $("#thread").value = state.thread; apply(false); });
  if(scroll !== false) $("#wall").scrollTo({left: X(e.y) - $("#wall").clientWidth/2 + BW/2, behavior:"smooth"});
  setUrl(pathOf(id), (PT[id] || [])[1], mode || "push");
}
function apply(jump){
  let n = 0, first = null;
  EV.forEach(e => { const m = match(e); if(m){ n++; first = first || e; } e._b.classList.toggle("dim", !m); if(e._s) e._s.classList.toggle("dim", !m); if(e._d) e._d.hidden = !m; });
  renderGallery();
  document.querySelectorAll("#list h2").forEach(h => { let s = h.nextElementSibling, any = false; while(s && s.tagName !== "H2"){ if(s.tagName === "DETAILS" && !s.hidden) any = true; s = s.nextElementSibling; } h.hidden = !any; });
  document.querySelectorAll("#list h2").forEach(h=>{ let next=h.nextElementSibling;while(next&&next.tagName==="P"){next.hidden=h.hidden;next=next.nextElementSibling;} });
  if(jump && first) $("#wall").scrollTo({left: Math.max(0, X(first.y) - 220), behavior:"smooth"});
}
document.querySelectorAll("#nudge button").forEach(b => b.onclick = () => $("#wall").scrollBy({left: +b.dataset.d * $("#wall").clientWidth * 0.7, behavior:"smooth"}));
addEventListener("keydown", ev => {
 if(reading && state.sel && ["ArrowLeft","ArrowRight"].includes(ev.key)){
  ev.preventDefault();
  reader.querySelector(ev.key==="ArrowLeft"?'[data-step="-1"]':'[data-step="1"]').click();
 }
});
/* ---------- phone list ---------- */
const list = $("#list");
const mc = svgEl("svg",{id:"mchart",viewBox:"0 0 360 350",width:"100%",role:"img","aria-label":"Charts: share of residents born abroad 1860 to 2024, where the foreign-born were born 1960 to 2024, and US Youth Soccer registrations 1974 to 2025."});
drawCharts(mc, y => 14 + (y - 1860)/(2026 - 1860)*332, 0, false); list.appendChild(mc);
let curDec = null;
EV.forEach(e => { const d10 = Math.floor(e.y/10)*10; if(d10 !== curDec){ curDec = d10; const hd = el("h2","",d10 + "s"); hd.id = "d-" + d10; list.appendChild(hd); if(window.DEC && DEC[d10]) list.appendChild(el("p","dintro",esc(DEC[d10])));
    ERAS.filter(a => Math.floor(a.a/10)*10 === d10).forEach(a => list.appendChild(el("p","era",esc(a.t) + ", " + Math.floor(a.a) + " to " + Math.floor(a.b)))); }
  const d = el("details", e.hl || ""); d.style.setProperty("--c", COL[e.tr]); d.id = "m-" + e.id;
  d.innerHTML = "<summary><b>" + esc(yr(e)) + " · " + esc(TRACKS[e.tr]) + (e.hl ? "<u>" + (e.hl === "high" ? "High" : "Low") + "</u>" : "") + "</b>" + esc(e.t) + '</summary><div class="in">' + vis(e) + '<p>' + esc(e.d) + "</p>" + moreHtml(e) + (e.tags.length ? '<p class="tags">' + e.tags.map(esc).join(" · ") + "</p>" : "") + srcHtml(e).replace(/<br>/g,"") + "</div>";
  d.querySelector(".in").insertAdjacentHTML("afterbegin",'<a href="'+pathOf(e.id)+'" data-go="'+e.id+'">Full exhibit and related stories →</a>');
  list.appendChild(d); e._d = d; });

const decOf = e => Math.floor(e.y/10)*10;
function decade(d, mode){
  const ev = EV.filter(e => decOf(e) === d), hi = ev.filter(e => e.hl === "high" && e.tr !== "world"), lo = ev.filter(e => e.hl === "low" && e.tr !== "world"), fb = FB.find(p => p[0] === d);
  const li = a => a.length ? '<ul>' + a.map(v => '<li><small>' + esc(yr(v)) + '</small><a href="' + pathOf(v.id) + '" data-go="' + v.id + '">' + esc(v.t) + '</a></li>').join("") + '</ul>' : '<p class="none">None on the wall yet.</p>';
  state.sel = null; EV.forEach(v => v._b.classList.remove("sel"));
  panel.innerHTML = '<p class="k">Decade room</p><h2>The ' + d + 's</h2><p>' + esc(DEC[d] || "") + '</p>' + (fb ? '<div class="vis"><div class="vnum"><b>' + fb[1] + '</b><span>of every 100 residents were born abroad at the ' + d + ' census</span></div></div>' : '') +
    '<h3>High points (' + hi.length + ')</h3>' + li(hi) + '<h3>Low points (' + lo.length + ')</h3>' + li(lo) + '<h3>Everything in the room (' + ev.length + ')</h3>' + li(ev);
  panel.scrollTop = 0;
  document.querySelectorAll("#rooms a").forEach(b => b.classList.toggle("cur", +b.dataset.dec === d));
  if(PD[d]) setUrl(PD[d][0], PD[d][1], mode || "push");
}
function sourcesRoom(){ const m = new Map(); EV.forEach(e => { const mm = window.MORE && MORE[e.id]; e.src.concat(mm ? mm[1] : []).forEach(x => { const k = x[1] || x[0]; if(!m.has(k)) m.set(k, {n:x[0], u:x[1], c:0}); m.get(k).c++; }); });
  const rows = [...m.values()].sort((a,b) => b.c - a.c);
  state.sel = null; EV.forEach(v => v._b.classList.remove("sel"));
  panel.innerHTML = '<p class="k">Reading room</p><h2>Sources</h2><p>' + rows.length + ' sources stand behind ' + EV.length + ' exhibits. The number beside each is how many exhibits lean on it. The collection is built from published histories, federation timelines and reference works. Each exhibit names its sources so any claim can be checked.</p><p>Pictures come in two kinds. Archive photographs and prints carry a link to their record. Pictures marked Illustration are modern recreations drawn for this museum with an AI image tool. They are not evidence of how any match or person looked.</p><ul>' + rows.map(r => '<li><small>' + r.c + '</small>' + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.n) + '</a>' : esc(r.n)) + '</li>').join("") + '</ul>'; panel.scrollTop = 0; }
/* The collection and timeline share one set of filters and exhibit URLs. */
const gallery = $("#gallery"), collection = $("#collection"), reader = $("#reader");
const rooms = $("#rooms"), query = $("#search-wall");
const featured = ["s-1914","r-1974","s-1985","r-2004","r-1926","r-1945","r-1893w","r-2021","r-2015"];
const normalize = s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const searchIndex = new Map(EV.map(e=>[e.id,normalize([yr(e),e.t,e.d,window.MORE?.[e.id]?.[0], ...e.tags,...e.th.map(k=>THREADS[k]),TRACKS[e.tr]].join(" "))]));
let decadeFilter=0, terms=[], limit=9, timeline=false, result=[], reading=false;
const browsePath=()=>PD[decadeFilter]?.[0]||"/museum/";
const browseTitle=()=>PD[decadeFilter]?.[1]||"History Museum: American soccer from the 1860s to today | Soccer’s Journey";
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const scrollMode=()=>reduce.matches?"instant":"smooth";
function item(e){
  const art=V[e.id], pic=art?.k==="img", href=pathOf(e.id);
  const a=el("a","exhibit");
  a.dataset.go=e.id; a.href=href; a.style.setProperty('--accent',COL[e.tr]);
  const media=pic?`<img loading="lazy" src="/museum/img/${art.f}" alt="${esc(art.alt)}"><small>${art.rec?"Illustration":"Archive"}</small>`:`<span class="year-art">${esc(yr(e))}</span>`;
  a.innerHTML=`<div class="frame">${media}</div><div class="ex-label"><span>${esc(yr(e))}</span> · ${esc(TRACKS[e.tr])}</div><h3>${esc(e.t)} <span aria-hidden="true">↗</span></h3>`;
  return a;
}
function chosen(e){return (!decadeFilter||decOf(e)===decadeFilter) && terms.every(term=>searchIndex.get(e.id).includes(term))}
function renderGallery(){
  result=EV.filter(match);
  const unfiltered=!decadeFilter && !terms.length && result.length===EV.length;
  if(unfiltered&&!timeline) result=[...featured.map(k=>byId[k]).filter(Boolean),...result.filter(e=>!featured.includes(e.id))];
  $("#wall-heading").textContent=timeline?"The timeline":decadeFilter?"The "+decadeFilter+"s":unfiltered&&limit===9?"Featured exhibits":"Exhibits";
  $("#count").textContent=(result.length===EV.length?"":result.length+" of ")+EV.length+" exhibits";
  $("#empty").hidden=result.length>0;
  $("#decade-intro").textContent=decadeFilter?DEC[decadeFilter]||"":"";
  $("#filters").classList.toggle('filtered',!!(state.tag||state.thread||state.hl||Object.values(state.tracks).includes(false)));
  $("#show-more").hidden=limit>=result.length;
  if(!timeline)collection.replaceChildren(...result.slice(0,limit).map(item));
  paintPicks();
  rooms.querySelectorAll("a").forEach(a=>{
    const active=+a.dataset.dec===decadeFilter;
    a.classList.toggle("cur",active);
    if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
}
function chooseDecade(d,mode){
  decadeFilter=d;limit=9;state.sel=null;
  if(timeline && d) decade(d,"none"); else welcome();
  apply();
  const active=rooms.querySelector(".cur");
  if(active)rooms.scrollLeft=active.offsetLeft-(rooms.clientWidth-active.clientWidth)/2;
  if(timeline)$("#wall").scrollLeft=d?Math.max(0,X(d)-150):0;
  setUrl(browsePath(),browseTitle(),mode);
}
function resetFilters(){
  query.value=$("#thread").value=$("#tag").value=state.thread=state.tag="";
  terms=[];state.hl=false;Object.keys(state.tracks).forEach(k=>state.tracks[k]=true);
  document.querySelectorAll('#tracks button').forEach(b=>b.setAttribute("aria-pressed","true"));
  $("#hl").setAttribute("aria-pressed","false");
  chooseDecade(0,"push");
}
function view(wall){
  timeline=wall;gallery.hidden=wall;$("#hall").hidden=!wall;
  $("#show-gallery").setAttribute("aria-pressed",!wall);
  $("#show-wall").setAttribute("aria-pressed",wall);
  chooseDecade(decadeFilter,"none");
}
$("#show-gallery").onclick=()=>view(false);
$("#show-wall").onclick=()=>view(true);
$("#clear-filter").onclick=$("#empty button").onclick=resetFilters;
$("#filters").onclick=()=>{
 const bar=$("#bar");bar.hidden=!bar.hidden;$("#filters").setAttribute("aria-expanded",!bar.hidden);
};
query.oninput=()=>{terms=normalize(query.value.trim()).split(/\s+/).filter(Boolean);limit=9;apply(true)};
$("#show-more").onclick=()=>{
 const last=limit;limit+=12;renderGallery();
 collection.children[last]?.focus({preventScroll:true});
 collection.children[last]?.scrollIntoView({block:'nearest'});
};
function updateArrows(){
 $("#earlier").disabled=rooms.scrollLeft<2;
 $("#later").disabled=rooms.scrollLeft+rooms.clientWidth>=rooms.scrollWidth-2;
}
rooms.replaceChildren();
for(const d of [0,...Object.keys(PD).map(Number)]){
 const a=el("a","",d?d+"s":"All decades");
 a.href=d?PD[d][0]:"/museum/";a.dataset.dec=d;rooms.append(a);
}
rooms.addEventListener('scroll',updateArrows);
addEventListener('resize',updateArrows);
$("#earlier").onclick=()=>rooms.scrollBy({left:-rooms.clientWidth*.72,behavior:scrollMode()});
$("#later").onclick=()=>rooms.scrollBy({left:rooms.clientWidth*.72,behavior:scrollMode()});
function returnPanel(){
 if(!reader.open)return;
 reader.close();
 $("#hall").insertBefore(panel,list);
 reading=false;
}
function dismiss(){
 returnPanel();
 state.sel=null;
 setUrl(browsePath(),browseTitle(),"replace");
 if(timeline&&decadeFilter)decade(decadeFilter,"none");else welcome();
 EV.forEach(e=>e._b.classList.remove("sel"));
}
function showReader(id,mode){
 if(id)select(id,false,mode);else sourcesRoom();
 reading=true;$("#reading").appendChild(panel);
 if(!reader.open)reader.showModal();
 reader.scrollTop=panel.scrollTop=0;
 $(".reader-tools").hidden=!id;
 const i=result.findIndex(e=>e.id===id);
 reader.querySelectorAll("[data-step]").forEach(b=>{
   const next=i>=0?result[i+Number(b.dataset.step)]:null;
   b.disabled=!next;
   b.onclick=()=>{if(next)showReader(next.id,"replace")};
 });
 panel.querySelectorAll("[data-thread]").forEach(b=>b.onclick=()=>{
    resetFilters();state.thread=b.dataset.thread;$("#thread").value=state.thread;
    $("#bar").hidden=false;$("#filters").setAttribute('aria-expanded','true');dismiss();apply(true);
    $("#museum-ui").scrollIntoView();
 });
}
reader.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
reader.onclick=e=>{if(e.target===reader)dismiss()};
$(".reader-head button").onclick=dismiss;
$("#srcbtn").onclick=()=>showReader(null,"none");
document.addEventListener("click",ev=>{
 const a=ev.target.closest?.("a[data-go],a[data-dec]");
 if(!a||ev.defaultPrevented||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
 ev.preventDefault();
 if(picking&&a.dataset.go&&a.closest("#collection,#canvas")){togglePick(a.dataset.go);return}
 if(a.dataset.go)showReader(a.dataset.go,"push");
 else chooseDecade(Number(a.dataset.dec),"push");
});
function route(){
 const id=byId[location.hash.slice(1)]?.id || idByPath[location.pathname.replace(/\/?$/, "/")];
 const d=Number(location.pathname.match(/\/museum\/(\d{4})s\/?$/)?.[1])||0;
 if(id){showReader(id,location.hash?"replace":"none");return}
 returnPanel();chooseDecade(PD[d]?d:0,"none");
}
/* ---------- make a post: one to three exhibits become Instagram-size pictures, drawn on the visitor's device ---------- */
const picks=[], MAXPICK=3; let picking=false;
const tray=$("#post-tray"), pickBtn=$("#post-pick");
function postItem(e){
 const v=V[e.id], pic=v&&v.k==="img";
 return {year:yr(e),track:TRACKS[e.tr],hl:e.hl?(e.hl==="high"?"High":"Low"):"",title:e.t,text:e.d,source:(e.src[0]||[])[0]||"",
  img:pic?"/museum/img/"+v.f:"",tag:pic?(v.rec?"Illustration, not a photograph":"Archive image"):"",
  credit:pic?(v.rec?"Illustration, not a photograph.":"Image: "+v.cap):"",big:v&&v.k==="num"?String(v.n):"",unit:v&&v.k==="num"?v.u:""};
}
function makePost(ids){
 const list=ids.map(k=>byId[k]).filter(Boolean).sort((a,b)=>a.y-b.y); if(!list.length||!window.SJPost)return;
 const caption=list.map(e=>yr(e)+": "+e.t+(/[.!?]$/.test(e.t)?"":".")+" "+e.d).join("\n\n")+
  "\n\nFrom the History Museum at Soccer’s Journey: "+EV.length+" exhibits on American soccer since the 1860s, each with its sources. soccersjourney.com/museum\n\n#soccerhistory #americansoccer #ussoccer #soccersjourney";
 SJPost.exhibits(list.map(postItem),{caption,link:"https://soccersjourney.com"+pathOf(list[0].id)});
}
function paintPicks(){
 if(!tray)return;
 collection.querySelectorAll(".exhibit").forEach(a=>{const i=picks.indexOf(a.dataset.go);a.classList.toggle("picked",i>=0);const f=a.querySelector(".frame");if(i>=0)f.dataset.n=i+1;else delete f.dataset.n;
  if(picking)a.setAttribute("aria-pressed",i>=0);else a.removeAttribute("aria-pressed")});
 EV.forEach(e=>e._b.classList.toggle("picked",picks.includes(e.id)));
 tray.hidden=!picking;
 $("#post-count").textContent=picks.length?picks.length+" of "+MAXPICK+" chosen":"Tap up to "+MAXPICK+" exhibits";
 $("#post-make").disabled=!picks.length;
}
function togglePick(id){
 const i=picks.indexOf(id);
 if(i>=0)picks.splice(i,1);else if(picks.length<MAXPICK)picks.push(id);else{$("#post-count").textContent="Three is the most. Tap one to take it off.";return}
 paintPicks();
}
function setPicking(on){picking=on;document.body.classList.toggle("picking",on);pickBtn.setAttribute("aria-pressed",on);if(!on)picks.length=0;paintPicks()}
if(pickBtn){
 pickBtn.onclick=()=>setPicking(!picking);
 $("#post-cancel").onclick=()=>setPicking(false);
 $("#post-make").onclick=()=>makePost(picks.slice());
 $("#post-one").onclick=()=>{if(state.sel)makePost([state.sel])};
 addEventListener("keydown",ev=>{if(ev.key==="Escape"&&picking&&!document.querySelector("dialog[open]"))setPicking(false)});
}
document.documentElement.classList.add('js');
apply();route();updateArrows();document.fonts.ready.then(updateArrows);
addEventListener('popstate',route);addEventListener('hashchange',route);
})();
