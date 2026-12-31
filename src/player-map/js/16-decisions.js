/* ---------- Decisions: weigh a fork at the kitchen table ---------- */
(function(){
  const KEY = "sj.dec";
  const load = () => { try{ return JSON.parse(localStorage.getItem(KEY)) || []; }catch(e){ return []; } };
  const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(decs)); }catch(e){} };
  let decs = load(); let cur = null;
  const el = $("#dec"); if(!el) return;
  const FIELD_FN = { play:"PLAY", test:"TEST", learn:"LEARN", choose:"CHOOSE" };
  const PRESETS = [
    { id:"pay-next-level", title:"Pay for the next level?", cur:"g2", a:{ target:"learn", label:"The paid club offer" }, b:{ target:"test", label:"Stay where we are" } },
    { id:"try-out", title:"Try out or not?", cur:"g3", a:{ target:"choose", label:"Go to the tryout" }, b:{ target:"learn", label:"Keep training, try next year" } },
    { id:"travel-rec", title:"Travel or rec?", cur:"g1", a:{ target:"test", label:"The travel team" }, b:{ target:"play", label:"The rec league" } },
    { id:"move-clubs", title:"Move clubs?", cur:"learn", a:{ target:"g3", label:"Try out at the new club" }, b:{ target:"g2", label:"Stay and ask the question again" } },
    { id:"academy-scholar", title:"Academy or scholarship?", cur:"bridge", a:{ target:"academy", label:"The academy offer" }, b:{ target:"scholar", label:"The college road" } },
    { id:"quit-keep", title:"Quit or keep going?", cur:"burnout", a:{ target:"g4", label:"Come back on our terms" }, b:{ target:"pickup", label:"Keep it free and unorganized" } },
    { id:"money", title:"The money is running out?", cur:"money", a:{ target:"scholar", label:"Chase the scholarship" }, b:{ target:"play", label:"Play where it is free" } },
    { id:"after-release", title:"After a release?", cur:"released", a:{ target:"trials", label:"Go on trial" }, b:{ target:"recruit", label:"The college route" } }
  ];
  const CHIPS = ["Still looking forward to training?", "Getting real minutes and real feedback?", "Still affordable in money and in family time?"];
  const pickable = NODES.filter(n => !/^a_/.test(n.id) && n.id !== "yours");
  const roadsFrom = id => { const out = []; ROADS.forEach(([a,b,f]) => { const o = a===id ? b : b===id ? a : null; if(o && byId[o] && !/^a_/.test(o) && !out.some(r => r.to===o)) out.push({ to:o, gold: f==="gold" }); }); return out; };
  const isGold = (from,to) => ROADS.some(([a,b,f]) => f==="gold" && ((a===from&&b===to)||(a===to&&b===from)));
  const fnOf = n => n.id==="released" ? "released" : n.r==="backed" ? "PATHWAY" : FIELD_FN[n.id] || (n.r==="field" ? "THE FIELD" : (REGIONS[n.r] || {}).name || "");
  const warnings = id => neighbors(id).filter(x => byId[x] && byId[x].r==="cross").map(x => byId[x]);
  const offramps = (from,to) => neighbors(to).filter(x => x!==from && x!=="you" && x!=="bridge" && byId[x] && !/^a_/.test(x) && (x==="g4" || ["field","adult"].includes(byId[x].r)) && !isGold(to,x)).map(x => byId[x]);
  const evFor = (a,b) => EV[a+"|"+b] || EV[b+"|"+a] || null;
  const FN_LINE = {
    PLAY:"<b>PLAY.</b> Recreation. Cheap or free, and nobody is measuring. That is the point. The one function that never closes.",
    TEST:"<b>TEST.</b> Competition. You pay for a place in a league or a tournament. You are buying games, not a future. Fine with that?",
    LEARN:"<b>LEARN.</b> Development. You pay for coaching. Are you fine with that if it never becomes more than development?",
    CHOOSE:"<b>CHOOSE.</b> Selection. Someone decides whether to keep the player. You can pay to be seen; you cannot pay to be picked.",
    PATHWAY:"<b>PATHWAY.</b> A club or a school is paying or waiving something because they are betting on the player. What is your plan the day they stop?",
    field:"<b>A gate.</b> Not a function, the door between two. Nobody pays to pass it; the field decides.",
    cross:"<b>A Crossroads.</b> Not a function, a junction. Nothing is bought here. What you are choosing is the road out.",
    college:"<b>College Country.</b> All five functions inside a school. Paid by tuition, unless a scholarship makes it Pathway.",
    adult:"<b>The Adult Game.</b> Mostly PLAY and TEST. Cheap, local, lifelong. You pay a little and nobody is grading you.",
    work:"<b>The Working Game.</b> A job, not a program. Nobody pays to be here; someone pays you once they hire you.",
    released:"<b>Released.</b> The institution took its bet back. Nothing is bought here. What you are choosing is the road out.",
    lens:"<b>The Lens.</b> Another industry seen through the five functions. Same questions, different field."
  };
  const LVL = { A:"measured", B:"published counts", C:"modeled", D:"observed" };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const plus6 = () => { const d = new Date(); d.setMonth(d.getMonth()+6); return d.toISOString().slice(0,10); };
  const uid = () => "dec_" + Date.now().toString(36);
  const num = v => { const n = parseFloat(v); return isFinite(n) && n > 0 ? n : null; };
  const money = n => "$" + Math.round(n).toLocaleString("en-US");

  function blank(curId, a, b){ return { id: uid(), title: "", presetId: null, currentNodeId: curId, roadA: { targetNodeId: a, customLabel: "", annualCost: null, hoursPerWeek: null, yearsToNextFork: null }, roadB: { targetNodeId: b, customLabel: "", annualCost: null, hoursPerWeek: null, yearsToNextFork: null }, deadlineDate: "", checkInDate: plus6(), checkInCondition: "", createdAt: new Date().toISOString() }; }

  /* ----- step 1: pick the fork ----- */
  function picker(){
    const sel = (id, opts, val) => `<select id="${id}">${opts.map(o => `<option value="${o.v}"${o.v===val?" selected":""}>${esc(o.t)}</option>`).join("")}</select>`;
    const curId = cur ? cur.currentNodeId : "g2"; const roads = roadsFrom(curId);
    const a = cur ? cur.roadA.targetNodeId : (roads[0] || {}).to, b = cur ? cur.roadB.targetNodeId : (roads[1] || roads[0] || {}).to;
    el.querySelector(".dbody").innerHTML = `
      <div class="deye">Weigh a decision</div>
      <h2 class="dh">Which fork are you standing at?</h2>
      <p class="dm">Start from a common fork, or build your own from any place on the map. Nothing here is a verdict. It is terrain.</p>
      <div class="dlab" style="margin-top:18px">Eight forks families face</div><div class="dpre">${PRESETS.map(p => `<button class="ppb" data-preset="${p.id}">${esc(p.title)} <small>${esc(byId[p.cur].t)} · ${esc(byId[p.a.target].t)} vs ${esc(byId[p.b.target].t)}</small></button>`).join("")}</div>
      <div class="dlab">Or build your own</div>
      <div class="dform">
        <label>Where you are now ${sel("dcur", pickable.map(n => ({ v:n.id, t:n.t })), curId)}</label>
        <label>Road A ${sel("dA", roads.map(r => ({ v:r.to, t: byId[r.to].t + (r.gold ? " · pathway" : "") })), a)}</label>
        <label>Road B ${sel("dB", roads.map(r => ({ v:r.to, t: byId[r.to].t + (r.gold ? " · pathway" : "") })), b)}</label>
      </div>
      <div class="drow"><button class="ppb" id="dgo">Compare these two</button><button class="ppb ghost" data-close>Cancel</button></div>`;
    el.querySelectorAll("[data-preset]").forEach(btn => btn.onclick = () => { const p = PRESETS.find(x => x.id === btn.dataset.preset); cur = blank(p.cur, p.a.target, p.b.target); cur.title = p.title; cur.presetId = p.id; cur.roadA.customLabel = p.a.label; cur.roadB.customLabel = p.b.label; compare(); });
    $("#dcur").onchange = () => { cur = blank($("#dcur").value, null, null); const r = roadsFrom(cur.currentNodeId); cur.roadA.targetNodeId = (r[0]||{}).to; cur.roadB.targetNodeId = (r[1]||r[0]||{}).to; picker(); };
    $("#dgo").onclick = () => { const c = $("#dcur").value, A = $("#dA").value, B = $("#dB").value; if(!A || !B){ return; } if(!cur || cur.currentNodeId !== c) cur = blank(c, A, B); cur.roadA.targetNodeId = A; cur.roadB.targetNodeId = B; if(!cur.title) cur.title = `${byId[A].t} or ${byId[B].t}?`; compare(); };
  }

  /* ----- step 2: the kitchen-table compare ----- */
  function col(road, key){
    const from = cur.currentNodeId, n = byId[road.targetNodeId]; if(!n) return "";
    const gold = isGold(from, n.id); const fn = gold ? "PATHWAY" : fnOf(n);
    const fnLine = FN_LINE[fn] || FN_LINE[n.r] || `<b>${esc(fn)}.</b> You pay for it. Are you fine with that if it never becomes more?`;
    const w = warnings(n.id); const wLine = w.length ? w.map(x => `<span class="dwarn" data-go="${x.id}">${esc(x.t)}</span>`).join("") : `<span class="dm">No Crossroads sit next to this place on the map.</span>`;
    const o = offramps(from, n.id); const oLine = o.length ? `Roads out if it is a bad fit: ${o.map(x => `<span class="dchip" data-go="${x.id}">${esc(x.t)}</span>`).join("")}` : `<span class="dm">No lateral road is drawn from here. Ask the club what leaving looks like before you say yes.</span>`;
    const e = evFor(from, n.id); const tLine = e ? `${esc(e.line)} <span class="lvl ${e.lvl}">Level ${e.lvl}</span> <span class="dm">${LVL[e.lvl] || ""}${e.period ? " · " + esc(e.period) : ""}</span>` : `<b>Unknown.</b> No published data.`;
    const c = road.annualCost, h = road.hoursPerWeek, y = road.yearsToNextFork;
    const total = (c || h) && y ? `<div class="dtotal">${c ? money(c*y) : ""}${c && h ? " and " : ""}${h ? "about " + Math.round(h*52*y).toLocaleString("en-US") + " hours" : ""} over ${y} year${y===1?"":"s"}<small>your numbers, at 52 weeks a year</small></div>` : "";
    const pov = n.pov || {};
    return `<div class="dcol">
      <div class="dname"><input class="dlabel" data-k="${key}" value="${esc(road.customLabel)}" placeholder="Your name for this road"><span class="dto">${esc(n.t)}</span></div>
      <div class="drow1"><span class="drl">Which function is this?</span>${fnLine}</div>
      <div class="drow1"><span class="drl">Early warnings</span>${wLine}</div>
      <div class="drow1"><span class="drl">If it goes wrong</span>${oLine}</div>
      <div class="drow1"><span class="drl">Traffic</span>${tLine}</div>
      <div class="drow1"><span class="drl">Your numbers</span>
        <div class="dnums"><label>Cost a year $<input type="number" min="0" data-k="${key}" data-f="annualCost" value="${c ?? ""}"></label><label>Hours a week<input type="number" min="0" step="0.5" data-k="${key}" data-f="hoursPerWeek" value="${h ?? ""}"></label><label>Years to next fork<input type="number" min="0" step="0.5" data-k="${key}" data-f="yearsToNextFork" value="${y ?? ""}"></label></div>${total}</div>
      <div class="drow1"><span class="drl">Parent</span>${esc(pov.parent || n.s)}</div>
      <div class="drow1"><span class="drl">Player</span>${esc(pov.player || n.s)}</div>
    </div>`;
  }
  function compare(){
    const n0 = byId[cur.currentNodeId];
    el.querySelector(".dbody").innerHTML = `
      <div class="deye">Weigh a decision · from ${esc(n0.t)}</div>
      <input class="dtitle" id="dtitle" value="${esc(cur.title)}" placeholder="What are you deciding?">
      <div class="dgrid">${col(cur.roadA, "roadA")}${col(cur.roadB, "roadB")}</div>
      <div class="dcheck">
        <div class="dlab">Check-in</div>
        <p class="dm">Most bad youth soccer decisions were never revisited. Pick a date and one question to ask on that day.</p>
        <div class="dform"><label>Decide by <input type="date" id="ddead" value="${esc(cur.deadlineDate)}"></label><label>Check in on <input type="date" id="dci" value="${esc(cur.checkInDate)}"></label></div>
        <div class="dchips">${CHIPS.map(c => `<button class="dchip${cur.checkInCondition===c?" on":""}" data-chip="${esc(c)}">${esc(c)}</button>`).join("")}</div>
        <input id="dcond" class="dcond" value="${esc(cur.checkInCondition)}" placeholder="Or write your own one-line condition">
      </div>
      <div class="drow dact"><button class="ppb" id="dsave">Save to passport</button><button class="ppb" id="dics">Add check-in to calendar</button><button class="ppb" id="dprint">Print / save as PDF</button><button class="ppb" id="dask">Ask the map about this fork</button><button class="ppb ghost" id="dback">Change the fork</button>${decs.some(d => d.id === cur.id) ? `<button class="ppb ghost" id="ddel">Remove</button>` : ""}<button class="ppb ghost" data-close>Close</button></div>
      <p class="dfine">Nothing here is a verdict. It is terrain. Traffic figures carry their evidence level; where the map has none, it says so. Your numbers stay on this device.</p>`;
    const bind = (q, fn) => el.querySelectorAll(q).forEach(fn);
    bind(".dlabel", i => i.oninput = () => { cur[i.dataset.k].customLabel = i.value; });
    bind(".dnums input", i => i.onchange = () => { cur[i.dataset.k][i.dataset.f] = num(i.value); compare(); });
    $("#dtitle").oninput = e => cur.title = e.target.value;
    $("#ddead").onchange = e => cur.deadlineDate = e.target.value; $("#dci").onchange = e => cur.checkInDate = e.target.value;
    $("#dcond").oninput = e => { cur.checkInCondition = e.target.value; el.querySelectorAll("[data-chip]").forEach(b => b.classList.toggle("on", b.dataset.chip === cur.checkInCondition)); };
    bind("[data-chip]", b => b.onclick = () => { cur.checkInCondition = b.dataset.chip; $("#dcond").value = b.dataset.chip; el.querySelectorAll("[data-chip]").forEach(x => x.classList.toggle("on", x === b)); });
    bind("[data-go]", s => s.onclick = () => { close(); openNode(s.dataset.go); });
    $("#dsave").onclick = () => { persist(); $("#dsave").textContent = "Saved ✓"; };
    $("#dics").onclick = () => { persist(); ics(cur); };
    $("#dprint").onclick = () => { persist(); window.print(); };
    $("#dask").onclick = () => { persist(); close(); if(window.sjAskAbout) sjAskAbout(cur); };
    $("#dback").onclick = picker;
    const del = $("#ddel"); if(del) del.onclick = () => { decs = decs.filter(d => d.id !== cur.id); save(); close(); window.renderMine && renderMine(); };
  }
  function persist(){ if(!cur.title) cur.title = `${byId[cur.roadA.targetNodeId].t} or ${byId[cur.roadB.targetNodeId].t}?`; const i = decs.findIndex(d => d.id === cur.id); if(i >= 0) decs[i] = cur; else decs.push(cur); save(); window.renderMine && renderMine(); }

  /* ----- calendar file, no backend ----- */
  function ics(d){
    const e = s => String(s).replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
    const date = (d.checkInDate || plus6()).replace(/-/g, "");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const A = byId[d.roadA.targetNodeId], B = byId[d.roadB.targetNodeId];
    const desc = `Decision: ${d.title}\nRoad A: ${d.roadA.customLabel || A.t} (${A.t})\nRoad B: ${d.roadB.customLabel || B.t} (${B.t})\nQuestion to ask today: ${d.checkInCondition || "Is this road still delivering what we signed up for?"}\nhttps://www.soccersjourney.com`;
    const body = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Soccer's Journey//Check-in//EN","BEGIN:VEVENT",`UID:${d.id}@soccersjourney.com`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${date}`,`SUMMARY:${e("Soccer's Journey check-in: " + d.title)}`,`DESCRIPTION:${e(desc)}`,"URL:https://www.soccersjourney.com","END:VEVENT","END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type:"text/calendar;charset=utf-8" })); a.download = "soccers-journey-check-in.ics"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ----- open / close ----- */
  function open(d){ cur = d ? JSON.parse(JSON.stringify(d)) : null; if(window.sjPlace) sjPlace.close(); $("#mine").classList.remove("open"); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); if(cur) compare(); else picker(); }
  function close(){ el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); }
  el.addEventListener("click", e => { if(e.target.matches("[data-close]") || e.target === el) close(); });
  document.addEventListener("keydown", e => { if(e.key === "Escape" && el.classList.contains("on")) close(); });

  /* ----- the passport sheet ----- */
  function sheet(){
    const box = $("#decsheet"); if(!box) return;
    box.innerHTML = `<div class="ppq"><div class="ppt">Decisions</div><div class="ppm">Weigh two roads side by side, write down why, and pick a day to check whether it is still true.</div>${decs.length ? `<div class="pplist">${decs.slice().reverse().map(d => `<div class="ppitem" data-dec="${d.id}"><span class="ppst self">${ICON_DEC}</span><div><b>${esc(d.title || "Untitled decision")}</b><span>${esc(byId[d.roadA.targetNodeId] ? byId[d.roadA.targetNodeId].t : "")} vs ${esc(byId[d.roadB.targetNodeId] ? byId[d.roadB.targetNodeId].t : "")}${d.checkInDate ? " · check in " + esc(d.checkInDate) : ""}</span></div><span class="ppmore">›</span></div>`).join("")}</div>` : ""}<div class="pprow"><button class="ppb" data-dec-new>Weigh a decision</button></div></div>`;
    box.querySelector("[data-dec-new]").onclick = () => open(null);
    box.querySelectorAll("[data-dec]").forEach(x => x.onclick = () => open(decs.find(d => d.id === x.dataset.dec)));
  }
  const ICON_DEC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 3v7M12 10l-6 8M12 10l6 8"/></svg>';
  window.sjDecision = { open, close, sheet, list: () => decs };
})();

