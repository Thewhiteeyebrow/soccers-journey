/* =====================================================================
   BUILD YOUR JOURNEY
   Six taps place the dot. The board lights up as yours. A card to share.
   ===================================================================== */
function track(ev, props){ try{ props = Object.assign({ src: (typeof SRC !== "undefined" ? SRC.first : "direct") }, props||{}); if(window.va) window.va("event", { name: ev, data: props }); if(window.posthog) window.posthog.capture(ev, props); }catch(e){} }
// Six funnel counters. Each event is sent once per visit; "returned" means this device saw the map before, at least six hours ago. Nothing about the visitor leaves the device.
const sjCount = (() => {
  const sent = new Set(); let url = null;
  function hit(ev){ if(sent.has(ev) || !url) return; sent.add(ev); try{ const body = JSON.stringify({ fn:"hit", body:{ event: ev } }); if(navigator.sendBeacon){ navigator.sendBeacon(url, new Blob([body], { type:"text/plain" })); } else { fetch(url, { method:"POST", headers:{ "Content-Type":"text/plain" }, body, keepalive:true }).catch(()=>{}); } }catch(e){} }
  function start(base){ url = base + "/functions/v1/sj-count"; if(location.hostname !== "soccersjourney.com" && location.hostname !== "www.soccersjourney.com") url = null;
    let last = 0; try{ last = Number(localStorage.getItem("sj.seen") || 0); localStorage.setItem("sj.seen", String(Date.now())); }catch(e){}
    hit("landed"); if(last && Date.now() - last > 6*3600e3) hit("returned");
    window.addEventListener("beforeprint", () => hit("printed"));
    document.addEventListener("sjplace:open", e => { hit("opened"); if(typeof e.detail === "string" && /^[a-z0-9]{1,16}$/.test(e.detail)) hit("pl:" + e.detail); }, true);
  }
  return { hit, start };
})();

const JQ = [
  { id:"who",    q:"Who's looking at the map?", opts:[["player","The player"],["parent","A parent"],["coach","A coach"],["club","A club or program"]] },
  { id:"age",    q:"How old is the player?", opts:[["6-9","6 to 9"],["10-12","10 to 12"],["13-15","13 to 15"],["16-18","16 to 18"],["19-22","19 to 22"],["23+","23 and up"]] },
  { id:"fn",     q:"Where is the player mostly, right now?", opts:[["play","Playing for fun. Rec, pickup, the backyard."],["test","Competing. A team, a league, games that count."],["learn","Training to get better. Sessions, reps, a trainer."],["choose","In a selection stretch. Tryouts, ID camps, recruiting."],["bridge","Backed. A club or school is covering the cost."]] },
  { id:"recent", q:"What happened most recently?", opts:[["picked","Picked. Made the team or got the offer."],["notpicked","Not picked. Cut, or no offer came."],["released","Released. Was backed, isn't anymore."],["none","No selection event yet."]] },
  { id:"pay",    q:"Who pays?", opts:[["family","The family pays"],["mix","Family pays some, a club or school covers some"],["backed","A club or school covers it"],["strain","The family can't keep paying"]] },
  { id:"dist",   q:"How far away is the right program?", opts:[["local","Local"],["drive","An hour or more each way"],["move","We'd have to move"],["abroad","It's in another country"]] }
];
const LABEL = {}; JQ.forEach(q => q.opts.forEach(([v,l]) => LABEL[q.id+":"+v] = l));

const AGE_OPEN = { "6-9":["play","g1","pickup"], "10-12":["test","g2","learn","futsal"], "13-15":["learn","g3","choose","futsal","g4"], "16-18":["choose","bridge","recruit","academy","notpicked"], "19-22":["recruit","degree","draft","clubintra","semipro","trials"], "23+":["sunday","pickup","coaching","coachkid","masters","hobby"] };
const AGE_ATTRS = { "6-9":["lead"], "10-12":["lead","losing","reps"], "13-15":["lead","losing","reps","reading","voice"], "16-18":["lead","losing","reps","reading","voice","role","time"], "19-22":["lead","losing","reps","reading","voice","role","time","system"], "23+":["lead","losing","reps","reading","voice","role","time","system","fit"] };

function deriveJourney(a){
  let pos = a.fn === "bridge" ? "bridge" : a.fn;
  if(a.recent === "notpicked") pos = "notpicked";
  if(a.recent === "released") pos = "released";
  if(a.pay === "strain" && a.recent !== "released" && a.recent !== "notpicked") pos = "money";
  const flags = [];
  if(a.recent === "notpicked") flags.push("notpicked"); if(a.recent === "released") flags.push("released");
  if(a.pay === "strain") flags.push("money"); if(a.dist === "move" || a.dist === "abroad") flags.push("geo");
  const open = []; const push = id => { if(id && id !== pos && byId[id] && !open.includes(id)) open.push(id); };
  (adj[pos]||[]).forEach(push); (AGE_OPEN[a.age]||[]).forEach(push); flags.forEach(push);
  const attrs = new Set(AGE_ATTRS[a.age]||[]);
  if(a.recent === "notpicked" || a.recent === "released"){ attrs.add("selection"); attrs.add("losing"); }
  if(a.dist === "move" || a.dist === "abroad") attrs.add("range");
  if(a.pay === "strain" || a.pay === "mix") attrs.add("system");
  if(a.fn === "bridge" || a.pay === "backed") attrs.add("time");
  return { pos, flags, open: open.slice(0, 10), attrs: [...attrs] };
}
function journeyLine(a){
  const who = a.who === "player" ? "Player" : a.who === "parent" ? "Parent" : a.who === "coach" ? "Coach" : "Club";
  const fn = { play:"in PLAY", test:"in TEST", learn:"in LEARN", choose:"in CHOOSE", bridge:"on PATHWAY" }[a.fn];
  const recent = { picked:"picked", notpicked:"not picked", released:"released", none:"no tryout yet" }[a.recent];
  return `${who} · age ${a.age} · ${fn} · ${recent}`;
}

/* ---------- question overlay ---------- */
const J = { i:0, answers:{} };
const jEl = $("#journey");
function openJourney(){
  J.i = 0; J.answers = Object.assign({}, (state.journey && state.journey.answers) || {});
  closeCard(); $("#mine").classList.remove("open"); $("#intro").classList.add("hide");
  jEl.classList.remove("hide"); renderJQ(); track("journey_start");
}
function renderJQ(){
  const q = JQ[J.i];
  $("#jq").textContent = q.q;
  $("#jopts").innerHTML = q.opts.map(([v,l]) => `<button data-v="${v}" class="${J.answers[q.id]===v?"on":""}">${l}</button>`).join("");
  $("#jdots").innerHTML = JQ.map((_,k) => `<i class="${k===J.i?"on":k<J.i?"done":""}"></i>`).join("");
  $("#jback").style.visibility = J.i ? "visible" : "hidden";
  $("#jstep").textContent = `${J.i+1} of ${JQ.length}`;
  $("#jopts").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    Snd.click(); J.answers[q.id] = b.dataset.v;
    if(q.id === "who") setPov(b.dataset.v === "club" ? "club" : b.dataset.v);
    if(J.i < JQ.length - 1){ J.i++; renderJQ(); } else finishJourney();
  }));
}
$("#jback").addEventListener("click", () => { Snd.click(); if(J.i > 0){ J.i--; renderJQ(); } });
$("#jclose").addEventListener("click", () => { Snd.click(); jEl.classList.add("hide"); track("journey_abandon", { step: J.i }); });

function finishJourney(){
  const a = J.answers; const d = deriveJourney(a);
  state.journey = { answers: a, derived: d, at: Date.now() }; restoreJourney();
  d.attrs.forEach(id => state.attrs.add(id)); renderCarry(); persist();
  jEl.classList.add("hide"); Snd.whoosh(); track("journey_complete", { pos: d.pos, age: a.age, who: a.who, recent: a.recent }); recordJourney(a, d.pos);
  const n = byId[d.pos];
  travel(d.pos, () => {
    state.visited.add(d.pos); $("#n_"+d.pos).classList.add("visited"); if(!state.path.includes(d.pos)) state.path.push(d.pos);
    state.current = d.pos; lightRoads(); showRoadsFor(d.pos);
    d.open.forEach(id => { const el = $("#n_"+id); if(el) el.classList.add("hilite"); });
    renderJourneyCard(); card.classList.add("open"); document.body.classList.add("cardopen"); persist();
    const { ox, oy } = camOffsets(); world.classList.add("fly"); state.px = (W/2 - n.x) - ox; state.py = (H/2 - n.y) - oy; clampCam(); applyCam();
    setTimeout(() => world.classList.remove("fly"), 850); setTimeout(() => Snd.chime(), 300);
  });
}
function renderJourneyCard(){
  const j = state.journey; if(!j) return; const a = j.answers, d = j.derived; const n = byId[d.pos]; const r = REGIONS[n.r]; const color = n.c || r.color;
  card.style.setProperty("--c", color); $("#crumb").textContent = "Your journey";
  let html = `<h2>${a.who === "parent" ? "Your player is here." : "You are here."}</h2><div class="kind"><b>${journeyLine(a)}</b></div>`;
  html += `<div class="sec jpos"><div class="jchip" style="--c:${color}"><i></i>${n.t}${n.sub?` · ${n.sub}`:""}</div><p class="short">${n.s}</p></div>`;
  html += `<div class="sec jfrom" id="jfrom"></div>`;
  if(n.pov) html += `<div class="sec"><p class="povtext" style="--c:${color};margin-top:0">${n.pov[state.pov]}</p></div>`;
  if(d.flags.length){ html += `<div class="sec"><h4>Also in play</h4><div class="roads">${d.flags.filter(f=>f!==d.pos).map(id => { const m = byId[id]; return `<button data-go="${id}" style="--rc:${m.c||REGIONS[m.r].color}"><i></i>${m.t}</button>`; }).join("")}</div></div>`; }
  html += `<div class="sec"><h4>Roads open from here</h4><div class="roads">${d.open.map(id => { const m = byId[id]; return `<button data-go="${id}" style="--rc:${m.c||REGIONS[m.r].color}"><i></i>${m.t}</button>`; }).join("")}</div></div>`;
  html += `<div class="sec"><h4>What ${a.who === "player" ? "you" : "the player"} already carr${a.who === "player" ? "y" : "ies"}</h4><div class="roads">${d.attrs.map(id => `<button data-go="a_${id}" style="--rc:var(--beyond)"><i></i>${ATTR[id].t}</button>`).join("")}</div></div>`;
  html += `<div class="sec jactions"><button class="btn primary" id="shareJ">Share my journey</button><button class="btn" id="updateJ">Update my journey</button></div>`;
  html += `<p class="tiny" style="margin-top:12px">Saved on this device. Come back when things change.</p>`;
  cardBody.innerHTML = html; cardBody.scrollTop = 0;
  cardBody.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => openNode(b.dataset.go)));
  if(window.sjEvidence){ window.sjEvidence.fillFromHere($("#jfrom"), d.pos); window.sjEvidence.refreshChips(); } if(window.sjAskCtx) window.sjAskCtx();
  $("#shareJ").addEventListener("click", () => { Snd.click(); shareJourney(); });
  $("#updateJ").addEventListener("click", () => { Snd.click(); openJourney(); });
  $("#backBtn").style.visibility = "hidden"; $("#nextBtn").style.visibility = "hidden";
}

/* ---------- share card: post (1080 x 1350) or story (1080 x 1920) ---------- */
function roundRect(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function cssColor(v){ if(!v) return "#fff"; if(v.startsWith("var(")){ return getComputedStyle(document.documentElement).getPropertyValue(v.slice(4,-1)).trim() || "#fff"; } return v; }
const CARD_FMT = {
  post:  { W:1080, H:1350, titleY:190, cy:560,  R:215, ctaY:1245 },
  story: { W:1080, H:1920, titleY:400, cy:830,  R:240, ctaY:1590 }   // keeps clear of the Instagram story UI (top 250, bottom 250)
};
const CARD_LOGO = (() => { const im = new Image(); im.src = "/assets/home/ball.svg"; return im; })();
function drawShareCard(fmtName){
  /* cream, green and gold, matching the site. Sans is DM Sans, display is Fraunces. */
  const j = state.journey; const a = j.answers, d = j.derived; const F = CARD_FMT[fmtName] || CARD_FMT.post; const W = F.W, H = F.H;
  const INK = "#112F29", GREEN = "#0F5943", GRASS = "#167450", SUN = "#F6B637", MUTED = "#56665F", LINE = "#DEDED0", SANS = '"DM Sans", system-ui, sans-serif', SERIF = "Fraunces, Georgia, serif";
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  c.fillStyle = "#FFFBF1"; c.fillRect(0,0,W,H);
  c.fillStyle = SUN; c.fillRect(0,0,W,14);
  // brand line
  const by = F.titleY - 118; let bx = 72;
  if(CARD_LOGO.complete && CARD_LOGO.naturalWidth){ try{ c.drawImage(CARD_LOGO, 72, by - 34, 36, 41); bx = 120; }catch(e){} }
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = GREEN; c.font = `730 30px ${SERIF}`; c.fillText("Soccer’s", bx, by);
  const sw = c.measureText("Soccer’s ").width; c.fillStyle = GRASS; c.font = `italic 625 30px ${SERIF}`; c.fillText("Journey", bx + sw, by);
  // title
  c.fillStyle = INK; c.font = `660 72px ${SERIF}`; c.fillText(a.who === "parent" ? "Our soccer journey" : a.who === "player" ? "My soccer journey" : "A soccer journey", 72, F.titleY);
  c.font = `500 30px ${SANS}`; c.fillStyle = MUTED; c.fillText(journeyLine(a), 72, F.titleY + 52);
  if(j.seasons && j.seasons.length > 1){ const sn = j.seasons; let line = `Season ${sn.length}: ` + sn.map(x => (byId[x.pos] ? byId[x.pos].t : x.pos)).join("  →  "); c.font = `650 26px ${SANS}`; c.fillStyle = GREEN; while(c.measureText(line).width > 936 && line.length > 12) line = line.slice(0, -2); if(c.measureText(line).width > 930) line += "…"; c.fillText(line, 72, F.titleY + 96); }
  // the field
  const cx = 540, cy = F.cy, R = F.R;
  c.fillStyle = "rgba(15,89,67,.07)"; c.beginPath(); c.arc(cx, cy, R+44, 0, Math.PI*2); c.fill();
  const fg = c.createRadialGradient(cx, cy - R*0.3, R*0.1, cx, cy, R); fg.addColorStop(0,"#BFE3A6"); fg.addColorStop(1,"#8FCB78"); c.fillStyle = fg; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI*2); c.fill();
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R-8, 0, Math.PI*2); c.stroke();
  c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(cx, cy, R*0.32, 0, Math.PI*2); c.moveTo(cx-R+8, cy); c.lineTo(cx+R-8, cy); c.moveTo(cx, cy-R+8); c.lineTo(cx, cy+R-8); c.stroke();
  const pads = { play:[cx-R*0.68, cy, "PLAY"], test:[cx, cy-R*0.68, "TEST"], learn:[cx+R*0.68, cy, "LEARN"], choose:[cx, cy+R*0.68, "CHOOSE"], bridge:[cx+R*0.78, cy+R*0.78, "PATHWAY"] };
  // the gold road out of the Pathway
  c.strokeStyle = SUN; c.lineWidth = 10; c.lineCap = "round"; c.beginPath(); c.moveTo(cx+R*1.42, cy+R*1.22); c.quadraticCurveTo(cx+R*1.08, cy+R*1.06, pads.bridge[0], pads.bridge[1]); c.stroke();
  Object.entries(pads).forEach(([id,[x,y,label]]) => { const gold = id === "bridge"; const r = gold ? 58 : 58;
    c.fillStyle = gold ? SUN : "#123729"; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); c.strokeStyle = "#FFFBF1"; c.lineWidth = 4; c.stroke();
    c.fillStyle = gold ? INK : "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; let fs = 22; c.font = `800 ${fs}px ${SANS}`; while(c.measureText(label).width > r*2 - 22 && fs > 12){ fs--; c.font = `800 ${fs}px ${SANS}`; } c.fillText(label, x, y+1); });
  c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 11, 0, Math.PI*2); c.fill(); c.stroke();
  // crossroads row
  const cross = ["notpicked","injury","money","geo","burnout"]; const rowY = cy + R + 150; const gap = 190; const startX = cx - gap*2;
  cross.forEach((id,i) => { const x = startX + i*gap; const on = d.pos===id || d.flags.includes(id); roundRect(c, x-84, rowY-30, 168, 60, 18); c.fillStyle = on ? "#FBEEEE" : "#FFFFFF"; c.fill(); c.strokeStyle = on ? "#A8434F" : LINE; c.lineWidth = 2; c.stroke();
    c.fillStyle = on ? "#7C2F39" : MUTED; c.textAlign = "center"; c.textBaseline = "middle"; let fs = 21; const t = byId[id] ? byId[id].t : id; c.font = `${on?700:550} ${fs}px ${SANS}`; while(c.measureText(t).width > 150 && fs > 13){ fs--; c.font = `${on?700:550} ${fs}px ${SANS}`; } c.fillText(t, x, rowY+1); });
  // position marker
  const onPad = !!pads[d.pos], onCross = cross.indexOf(d.pos) >= 0; let px = 72, py = rowY - 66;
  if(onPad){ [px,py] = pads[d.pos]; } else if(onCross){ px = startX + cross.indexOf(d.pos)*gap; py = rowY; }
  if(onPad || onCross){ c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); if(onPad){ c.arc(px, py, 72, 0, Math.PI*2); } else { roundRect(c, px-94, py-40, 188, 80, 24); } c.stroke(); }
  { /* a place that is neither on the field nor at the crossroads is named in the label itself */
    const t = (onPad || onCross) ? "YOU ARE HERE" : "YOU ARE HERE · " + String(byId[d.pos] ? byId[d.pos].t : "").toUpperCase(); c.font = `800 20px ${SANS}`; const tw = c.measureText(t).width + 26; const ly = onPad ? py - 104 : onCross ? py - 66 : py; const lx = (onPad || onCross) ? Math.min(Math.max(px, 72 + tw/2), W - 72 - tw/2) : 72 + tw/2; roundRect(c, lx - tw/2, ly - 17, tw, 34, 17); c.fillStyle = INK; c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, lx, ly+1); }
  // attributes
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = GREEN; c.font = `770 22px ${SANS}`; c.fillText("ALREADY CARRYING", 72, rowY + 112);
  let x = 72, y = rowY + 140; c.font = `600 24px ${SANS}`;
  const maxY = F.ctaY - 46 - 56; // last chip row must clear the divider
  const chip = (t) => { const w = c.measureText(t).width + 44; if(x + w > 1008){ x = 72; y += 58; } if(y > maxY) return false; roundRect(c, x, y, w, 46, 23); c.fillStyle = "#FFF4D9"; c.fill(); c.strokeStyle = "#F0CF7C"; c.lineWidth = 2; c.stroke(); c.fillStyle = INK; c.textBaseline = "middle"; c.fillText(t, x + 22, y + 24); x += w + 12; return true; };
  const list = d.attrs.map(id => ATTR[id].t);
  // if everything will not fit, keep room for a "+N more" chip
  const fits = (n) => { let xx = 72, yy = y; const items = list.slice(0, n).concat(n < list.length ? [`+${list.length - n} more`] : []); for(const t of items){ const w = c.measureText(t).width + 44; if(xx + w > 1008){ xx = 72; yy += 58; } if(yy > maxY) return false; xx += w + 12; } return true; };
  let n = list.length; while(n > 0 && !fits(n)) n--;
  list.slice(0, n).forEach(t => chip(t)); if(n < list.length) chip(`+${list.length - n} more`);
  // call to action
  const cy2 = F.ctaY;
  c.fillStyle = LINE; c.fillRect(72, cy2 - 46, 936, 2);
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  c.fillStyle = GREEN; c.font = `770 22px ${SANS}`; c.fillText("WHERE ARE YOU IN THE GAME?", 72, cy2);
  c.fillStyle = INK; c.font = `660 42px ${SERIF}`; c.fillText("Map yours at soccersjourney.com", 72, cy2 + 48);
  c.fillStyle = MUTED; c.font = `500 23px ${SANS}`; c.fillText((j.n ? `Journey #${fmt(j.n)} · ` : "") + "The Five Functions · @JeremiahWhiteIII · © 2026 White Sports Ventures", 72, cy2 + 86);
  return cv;
}
let shareFmt = store.get("sj.cardfmt", matchMedia("(hover:none)").matches ? "story" : "post");
function renderShareImage(){
  /* make sure the serif is in before the card draws, then redraw once it lands */
  if(document.fonts && !renderShareImage._fontsReady){ Promise.all([document.fonts.load('660 72px Fraunces'),document.fonts.load('italic 625 30px Fraunces'),document.fonts.load('800 22px "DM Sans"')]).then(() => { renderShareImage._fontsReady = true; if(!$("#share").classList.contains("hide")) renderShareImage(); }); }
  const cv = drawShareCard(shareFmt); const url = cv.toDataURL("image/png");
  $("#shareImg").src = url; $("#shareDl").href = url; $("#shareDl").download = shareFmt === "story" ? "soccers-journey-story.png" : "soccers-journey.png";
  $("#share").classList.toggle("story", shareFmt === "story");
  document.querySelectorAll("#sharefmt button").forEach(b => b.classList.toggle("on", b.dataset.fmt === shareFmt));
  return url;
}
const SHARE_URL = "https://soccersjourney.com/player-map?ref=share";
async function shareJourney(){
  if(!state.journey){ openJourney(); return; }
  track("share_open", { fmt: shareFmt });
  renderShareImage();
  $("#share").classList.remove("hide");
  $("#shareNative").style.display = navigator.share ? "" : "none";
  $("#shareNative").onclick = async () => { try{ const url = $("#shareImg").src; const blob = await (await fetch(url)).blob(); const file = new File([blob], $("#shareDl").download, { type:"image/png" }); if(navigator.canShare && navigator.canShare({ files:[file] })) await navigator.share({ files:[file], title:"Soccer's Journey", text:"Where the dot is right now. " + SHARE_URL }); else await navigator.share({ title:"Soccer's Journey", text:"Where the dot is right now.", url: SHARE_URL }); track("share_done", { how:"native", fmt: shareFmt }); }catch(e){} };
  $("#shareCopy").onclick = async () => { try{ await navigator.clipboard.writeText(SHARE_URL); $("#shareCopy").textContent = "Link copied"; setTimeout(()=> $("#shareCopy").textContent = "Copy link", 1800); track("share_done", { how:"copy" }); }catch(e){} };
}
document.querySelectorAll("#sharefmt button").forEach(b => b.addEventListener("click", () => { Snd.tick(); shareFmt = b.dataset.fmt; store.set("sj.cardfmt", shareFmt); renderShareImage(); }));
$("#shareClose").addEventListener("click", () => { Snd.click(); $("#share").classList.add("hide"); });
$("#shareDl").addEventListener("click", () => track("share_done", { how:"download", fmt: shareFmt }));
[["#shareDl","jcard_saved"],["#shareNative","jcard_shared"],["#shareCopy","jcard_copy"]].forEach(p => $(p[0]).addEventListener("click", () => { try{ window.sjHit && window.sjHit(p[1]); }catch(e){} }));

/* ---------- entry points ---------- */
$("#journeyBtn").addEventListener("click", () => { Snd.click(); if(state.journey){ const d = state.journey.derived; openNode(d.pos); setTimeout(() => { if(state.current === d.pos) renderJourneyCard(); }, 2600); } else openJourney(); });
$("#shareBtn").addEventListener("click", () => { Snd.click(); shareJourney(); });
function restoreJourney(){ const b = $("#journeyBtn"); const t = state.journey ? "Your journey: back to where you are" : "Build my journey"; b.removeAttribute("title"); b.dataset.tip = t; }
restoreJourney();

