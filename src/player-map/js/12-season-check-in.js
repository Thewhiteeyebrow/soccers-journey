;
/* =====================================================================
   SEASON CHECK-IN
   Same dot, next season. Four or five taps. The trail between seasons
   stays on the board. Records to sj.checkins by the journey's public key.
   ===================================================================== */
(function(){
  const CQ_ALL = [
    { id:"change", q:"Since last time, what changed?", opts:[["same","Same place, still going"],["picked","Picked. Made the team or got the offer"],["notpicked","Not picked. Cut, or no offer came"],["released","Released. Was backed, isn't anymore"],["injured","Injured"],["stopped","Stopped playing organized soccer"],["adult","Playing adult or pickup soccer now"],["role","Coaching, refereeing or another role now"]] },
    { id:"reason", q:"What was the main reason?", when: a => a.change === "stopped", opts:[["cost","Cost"],["distance","Distance"],["interest","Lost interest"],["unwelcome","Didn't feel welcome"],["school","School came first"],["family","Family"],["injury","Injury"],["other","Something else"]] },
    { id:"age",    q:"How old is the player now?", opts:[["6-9","6 to 9"],["10-12","10 to 12"],["13-15","13 to 15"],["16-18","16 to 18"],["19-22","19 to 22"],["23+","23 and up"]] },
    { id:"fn",     q:"Where is the player mostly, right now?", when: a => !["stopped","role"].includes(a.change), opts:[["play","Playing for fun. Rec, pickup, the backyard."],["test","Competing. A team, a league, games that count."],["learn","Training to get better. Sessions, reps, a trainer."],["choose","In a selection stretch. Tryouts, ID camps, recruiting."],["bridge","Backed. A club or school is covering the cost."],["none","Not playing right now"]] },
    { id:"intend", q:"Planning to try out or move up next season?", opts:[["yes","Yes"],["no","No"],["notsure","Not sure yet"]] }
  ];
  const C = { i:0, a:{}, qs:[] };
  const activeQs = () => CQ_ALL.filter(q => !q.when || q.when(C.a));
  const jboxTitle = () => $("#journey .jtop span:nth-child(2)");
  const SEASON_MS = 90 * 24 * 3600 * 1000;

  function seasonsOf(){ const j = state.journey; if(!j) return []; if(!j.seasons || !j.seasons.length){ j.seasons = [{ season:1, at:j.at, pos:j.derived.pos, answers:j.answers }]; } return j.seasons; }
  const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month:"short", year:"numeric" });

  function posAfter(prev, a){
    const fn = a.fn && a.fn !== "none" ? a.fn : prev.fn;
    switch(a.change){
      case "picked": return fn === "bridge" ? "bridge" : fn;
      case "notpicked": return "notpicked";
      case "released": return "released";
      case "injured": return "injury";
      case "stopped": return { cost:"money", distance:"geo", interest:"burnout", unwelcome:"burnout", injury:"injury" }[a.reason] || "g4";
      case "adult": return (a.age === "19-22" || a.age === "23+") ? "sunday" : "pickup";
      case "role": return prev.who === "parent" ? "coachkid" : "coaching";
      default: { const a2 = Object.assign({}, prev, { age:a.age, fn }); return deriveJourney(a2).pos; }
    }
  }

  window.openCheckin = function(){
    if(!state.journey){ openJourney(); return; }
    C.i = 0; C.a = {}; closeCard(); $("#mine").classList.remove("open"); $("#intro").classList.add("hide");
    jEl.classList.remove("hide"); jEl.classList.add("checkin"); jboxTitle().textContent = "Season check-in"; renderCQ(); track("checkin_start");
  };
  function renderCQ(){
    C.qs = activeQs(); const q = C.qs[C.i]; const last = seasonsOf().slice(-1)[0]; const ln = byId[last.pos];
    $("#jq").textContent = q.q;
    let lastLine = $("#journey .jlast"); if(!lastLine){ lastLine = document.createElement("div"); lastLine.className = "jlast"; $("#jq").after(lastLine); }
    lastLine.innerHTML = `Last time (${fmtDate(last.at)}): you were at <b>${ln ? ln.t : last.pos}</b>.`;
    $("#jopts").innerHTML = q.opts.map(([v,l]) => `<button data-v="${v}" class="${C.a[q.id]===v?"on":""}">${l}</button>`).join("");
    $("#jdots").innerHTML = C.qs.map((_,k) => `<i class="${k===C.i?"on":k<C.i?"done":""}"></i>`).join("");
    $("#jback").style.visibility = C.i ? "visible" : "hidden";
    $("#jstep").textContent = `${C.i+1} of ${C.qs.length}`;
    $("#jopts").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      Snd.click(); C.a[q.id] = b.dataset.v; C.qs = activeQs();
      const idx = C.qs.findIndex(x => x.id === q.id);
      if(idx < C.qs.length - 1){ C.i = idx + 1; renderCQ(); } else finishCheckin();
    }));
  }
  // route the shared Back / Close buttons when in check-in mode
  $("#jback").addEventListener("click", (e) => { if(!jEl.classList.contains("checkin")) return; e.stopImmediatePropagation(); if(C.i > 0){ C.i--; renderCQ(); } }, true);
  $("#jclose").addEventListener("click", () => { if(jEl.classList.contains("checkin")){ jEl.classList.remove("checkin"); jboxTitle().textContent = "Build my journey"; const l = $("#journey .jlast"); if(l) l.remove(); } });
  const _openJourney = window.openJourney; window.openJourney = function(){ jEl.classList.remove("checkin"); jboxTitle().textContent = "Build my journey"; const l = $("#journey .jlast"); if(l) l.remove(); return _openJourney.apply(this, arguments); };

  function finishCheckin(){
    const j = state.journey; const prev = j.answers; const a = C.a; const seasons = seasonsOf(); const from = seasons.slice(-1)[0].pos;
    const fn = a.fn && a.fn !== "none" ? a.fn : prev.fn;
    const recent = { picked:"picked", notpicked:"notpicked", released:"released" }[a.change] || prev.recent;
    const a2 = Object.assign({}, prev, { age:a.age, fn, recent });
    const d2 = deriveJourney(a2); d2.pos = posAfter(prev, a);
    if(a.change === "injured" && !d2.attrs.includes("body")) d2.attrs.push("body");
    if(["notpicked","released","stopped","injured"].includes(a.change) && !d2.attrs.includes("losing")) d2.attrs.push("losing");
    const season = { season: seasons.length + 1, at: Date.now(), pos: d2.pos, from, change: a.change, reason: a.reason || null, intend: a.intend || null, answers: a2 };
    seasons.push(season); j.answers = a2; j.derived = d2; j.at = Date.now();
    d2.attrs.forEach(id => state.attrs.add(id)); renderCarry();
    jEl.classList.add("hide"); jEl.classList.remove("checkin"); jboxTitle().textContent = "Build my journey"; const l = $("#journey .jlast"); if(l) l.remove();
    Snd.whoosh(); track("checkin_complete", { season: season.season, change: a.change, reason: a.reason || "", from, to: d2.pos });
    recordCheckin(season); drawSeasonTrails(); persist();
    const n = byId[d2.pos];
    travel(d2.pos, () => {
      state.visited.add(d2.pos); $("#n_"+d2.pos).classList.add("visited"); if(!state.path.includes(d2.pos)) state.path.push(d2.pos);
      state.current = d2.pos; lightRoads(); showRoadsFor(d2.pos); drawSeasonTrails();
      d2.open.forEach(id => { const el = $("#n_"+id); if(el) el.classList.add("hilite"); });
      renderJourneyCard(); card.classList.add("open"); document.body.classList.add("cardopen"); persist();
      const { ox, oy } = camOffsets(); world.classList.add("fly"); state.px = (W/2 - n.x) - ox; state.py = (H/2 - n.y) - oy; clampCam(); applyCam();
      setTimeout(() => world.classList.remove("fly"), 850); setTimeout(() => Snd.chime(), 300);
    });
  }
  window.drawSeasonTrails = function(){
    document.querySelectorAll("#roads path.road.season").forEach(p => p.classList.remove("season"));
    const seasons = state.journey && state.journey.seasons; if(!seasons || seasons.length < 2) return;
    for(let i=1;i<seasons.length;i++){ const path = findPath(seasons[i-1].pos, seasons[i].pos); if(!path) continue; for(let k=1;k<path.length;k++){ const el = document.querySelector(`#roads path.road[data-k="${rkey(path[k-1], path[k])}"]:not(.hit)`); if(el) el.classList.add("season"); } }
  };
  async function recordCheckin(season){
    const j = state.journey; if(!j.key) return;
    try{ const t = await sjCall("sj_checkin", { a: { key: j.key, change: season.change, reason: season.reason, age: season.answers.age, fn: (C.a.fn || season.answers.fn || "none"), intend: season.intend, pos: season.pos, src: SRC.first } }); renderTotals(t); }catch(e){}
  }

  /* ----- journey card additions: season timeline, check-in button, email nudge ----- */
  const _renderJourneyCard = window.renderJourneyCard;
  window.renderJourneyCard = function(){
    _renderJourneyCard.apply(this, arguments);
    const j = state.journey; if(!j) return; const seasons = seasonsOf(); const a = j.answers;
    // timeline
    if(seasons.length > 1){
      const items = seasons.map(sn => { const n = byId[sn.pos]; const why = sn.change ? ({ same:"Same place", picked:"Picked", notpicked:"Not picked", released:"Released", injured:"Injured", stopped:"Stopped" + (sn.reason ? " · " + ({cost:"cost",distance:"distance",interest:"lost interest",unwelcome:"didn't feel welcome",school:"school",family:"family",injury:"injury",other:"other"}[sn.reason]) : ""), adult:"Adult game", role:"New role" })[sn.change] : "Mapped"; return `<div class="sn" style="--c:${n ? (n.c||REGIONS[n.r].color) : "#fff"}"><i>${sn.season}</i><div><b>${n ? n.t : sn.pos}</b><span>Season ${sn.season} · ${fmtDate(sn.at)} · ${why}</span></div></div>`; }).join("");
      const sec = document.createElement("div"); sec.className = "sec"; sec.innerHTML = `<h4>The dot, season by season</h4><div class="seasons">${items}</div>`;
      const jpos = cardBody.querySelector(".jpos"); if(jpos) jpos.after(sec); else cardBody.appendChild(sec);
    }
    // check-in button
    const actions = cardBody.querySelector(".jactions");
    if(actions){ const b = document.createElement("button"); b.className = "btn"; b.id = "checkinJ"; b.textContent = seasons.length > 1 ? "Next season check-in" : "Season check-in"; b.title = "Where is the dot now? Four or five taps."; b.addEventListener("click", () => { Snd.click(); openCheckin(); }); actions.insertBefore(b, actions.querySelector("#updateJ")); }
    // email nudge
    const minorPlayer = a.who === "player" && !["19-22","23+"].includes(a.age);
    const box = document.createElement("div"); box.className = "nudge" + (j.subscribed ? " done" : "");
    if(j.subscribed){ box.innerHTML = `<h4>Your place is saved</h4><p>You'll get one note when the season turns, with a link that brings you back here. Nothing else.</p>`; }
    else if(minorPlayer){ box.innerHTML = `<h4>Your place is saved</h4><p>Come back when the season ends and tell the map what happened. If a parent adds their email on their device, they'll get one note when the season turns.</p><p class="fine">Players under 18 don't give an email here.</p>`; }
    else { box.innerHTML = `<h4>Your place is saved</h4><p>Come back when the season ends and tell the map what happened. One note when the season turns, with a link that brings you back here on any device.</p><form id="nudgeForm"><input type="email" id="nudgeEmail" placeholder="your@email.com" required autocomplete="email"><button type="submit">Remind me</button></form><p class="fine">Email only, no name. One note a season. Unsubscribe in one click.</p>`; }
    const jfrom = cardBody.querySelector("#jfrom"); const tiny = cardBody.querySelector("p.tiny"); if(jfrom) jfrom.after(box); else if(tiny) tiny.before(box); else cardBody.appendChild(box);
    const f = $("#nudgeForm"); if(f) f.addEventListener("submit", async e => { e.preventDefault(); const em = $("#nudgeEmail").value.trim(); if(!em) return; if(!j.key){ box.querySelector("p.fine").textContent = "Saving your place first; try again in a moment."; return; } try{ await sjCall("sj_subscribe", { k: j.key, e: em }); j.subscribed = true; persist(); box.className = "nudge done"; box.innerHTML = `<h4>Your place is saved</h4><p>Done. One note when the season turns, with a link back to where you are.</p>${j.key ? `<p class="fine">Bookmark it: <a href="https://soccersjourney.com/?j=${j.key}" style="color:#9ccfff">soccersjourney.com/?j=${j.key.slice(0,8)}…</a></p>` : ""}`; track("subscribe", { at: "landing", pos: (state.journey && state.journey.derived) ? state.journey.derived.pos : "" }); }catch(err){ box.querySelector("p.fine").textContent = "That email didn't go through. Check it and try again."; } });
    // link to this dot
    if(j.key){ const p = document.createElement("p"); p.className = "tiny"; p.innerHTML = `Your place on the map has its own link: <a href="https://soccersjourney.com/?j=${j.key}" style="color:#9ccfff">soccersjourney.com/?j=${j.key.slice(0,8)}…</a> · opens it on any device`; const t2 = cardBody.querySelector("p.tiny"); if(t2) t2.after(p); }
  };

  /* ----- record the key when a journey is saved ----- */
  const _recordJourney = window.recordJourney;
  window.recordJourney = async function(a, pos){
    try{ const t = await sjCall("sj_journey", { a: Object.assign({}, a, { pos, src: SRC.first }) }); renderTotals(t); if(state.journey){ state.journey.n = t.journeys; if(t.key) state.journey.key = t.key; seasonsOf(); persist(); if(card.classList.contains("open") && $("#crumb").textContent === "Your journey") renderJourneyCard(); } }catch(e){}
  };

  /* ----- arrival: ?j=<key> restores a dot; a dot older than a season opens the check-in ----- */
  const JKEY = (() => { try{ const q = new URLSearchParams(location.search); const k = q.get("j"); if(k){ q.delete("j"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); } return k && /^[0-9a-f-]{36}$/i.test(k) ? k : null; }catch(e){ return null; } })();
  const FORCE = /[?&]checkin=1/.test(location.search);
  // unsubscribe landing: soccersjourney.com/?unsub=<token>
  (async () => { try{ const q = new URLSearchParams(location.search); const t = q.get("unsub"); if(!t) return; q.delete("unsub"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
    let el = $("#toast"); if(!el){ el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
    const r = await sjCall("sj_unsubscribe", { t }); el.textContent = r && r.ok ? "You're unsubscribed. No more notes. The dot stays on the map, and you can always come back to it." : "That unsubscribe link has already been used or isn't valid. If notes keep coming, reply to one and we'll stop them by hand.";
    if(state.journey) state.journey.subscribed = false; persist(); requestAnimationFrame(() => el.classList.add("on")); setTimeout(() => el.classList.remove("on"), 9000); }catch(e){} })();
  async function arrive(){
    if(JKEY && !(state.journey && state.journey.key === JKEY)){
      try{
        const r = await sjCall("sj_journey_get", { k: JKEY });
        if(r && r.answers){
          const d = deriveJourney(r.answers); d.pos = r.pos || d.pos;
          const seasons = [{ season:1, at: Date.parse(r.at), pos: r.pos, answers: r.answers }];
          (r.checkins||[]).forEach(ci => seasons.push({ season: ci.season, at: Date.parse(ci.at), pos: ci.pos, from: seasons.slice(-1)[0].pos, change: ci.change, reason: ci.reason, intend: ci.intend, answers: Object.assign({}, r.answers, { age: ci.age, fn: ci.fn === "none" ? r.answers.fn : ci.fn }) }));
          const last = seasons.slice(-1)[0];
          state.journey = { answers: last.answers, derived: Object.assign(deriveJourney(last.answers), { pos: last.pos }), at: last.at, key: JKEY, seasons, subscribed: !!r.has_contact };
          d.attrs.forEach(id => state.attrs.add(id)); renderCarry(); restoreJourney(); persist();
          $("#intro").classList.add("hide"); drawSeasonTrails();
          travel(last.pos, () => { state.current = last.pos; showRoadsFor(last.pos); drawSeasonTrails(); openCheckin(); });
          return;
        }
      }catch(e){}
    }
    if(state.journey){
      drawSeasonTrails();
      if(FORCE || (Date.now() - (state.journey.at||0) > SEASON_MS)){ $("#intro").classList.add("hide"); setTimeout(openCheckin, 600); }
    }
  }
  setTimeout(arrive, 300);
})();
