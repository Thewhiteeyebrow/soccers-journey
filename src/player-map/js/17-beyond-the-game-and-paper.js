/* ---------- Beyond the Game: each attribute plays as a short sequence over the places that earned it ---------- */
(function(){
  const el = $("#place"); if(!el || !window.sjPlace) return; const IMG = sjPlace.IMG;
  const layer = document.createElement("div"); layer.className = "story"; layer.innerHTML = `<img class="sa" alt="" decoding="async"><img class="sb" alt="" decoding="async"><div class="sdim"></div><div class="scap"><div class="seye"></div><div class="sbig"></div><div class="sline"></div><div class="schips"></div></div><div class="sbar"><i></i></div><button class="sskip" type="button">Skip</button>`;
  el.querySelector(".pframe").appendChild(layer);
  const A = $("#place .story .sa"), B = $("#place .story .sb"); let front = A; let timer = null; let run = 0;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const attrOf = id => ATTRS.find(a => "a_" + a.id === id);
  const earnedAt = aid => NODES.filter(n => n.attr === aid && IMG[n.id]);
  const handoffs = id => neighbors(id).filter(x => byId[x] && byId[x].r === "lens").map(x => byId[x]);
  const stamped = () => { const p = window.sjPassport && sjPassport.get(); return new Set(p ? p.stamps.map(s => s.ref) : []); };
  function show(src){ const next = front === A ? B : A; next.src = src; next.classList.remove("in"); next.offsetWidth; next.classList.add("in"); front.classList.remove("in"); front = next; }
  function cap(eye, big, line, chips){ const c = el.querySelector(".scap"); c.classList.remove("in"); c.querySelector(".seye").textContent = eye || ""; c.querySelector(".sbig").textContent = big || ""; c.querySelector(".sline").textContent = line || ""; c.querySelector(".schips").innerHTML = chips || ""; c.offsetWidth; c.classList.add("in"); }
  function beats(n){
    const a = attrOf(n.id); const places = earnedAt(a.id); const have = stamped(); const lens = handoffs(n.id); const pov = n.pov || {};
    const img = i => places[i % Math.max(1, places.length)] ? IMG[places[i % places.length].id] : IMG.sunday;
    return [
      { ms: 5200, img: img(0), eye: "Beyond the Game", big: a.t, line: a.carries },
      { ms: 6000, img: img(1), eye: "Earned at", big: places.length ? places.map(p => p.t).join(" · ") : "Places on the map", line: places.length ? (have.size ? "The ones you have stamped are lit." : "Stamp a place and it lights up here.") : "", chips: places.map(p => `<span class="sch${have.has(p.id) ? " on" : ""}">${esc(p.t)}</span>`).join("") },
      { ms: 5600, img: img(2), eye: "On the field", big: pov.player || a.carries, line: "" },
      { ms: 6000, img: lens.length && IMG[lens[0].id] ? IMG[lens[0].id] : IMG.hiring, eye: "Where it goes", big: a.goes, line: lens.length ? "The map draws the road to " + lens.map(x => x.t).join(" and ") + "." : "", chips: lens.map(x => `<span class="sch on">${esc(x.t)}</span>`).join("") },
      { ms: 6200, img: img(0), eye: "The question", big: a.q || pov.parent || "", line: pov.parent && a.q ? pov.parent : "" }
    ];
  }
  function play(n){
    const seq = beats(n); const me = ++run; let i = 0; const bar = el.querySelector(".sbar i");
    el.classList.add("storying"); layer.classList.add("on");
    const step = () => { if(me !== run) return; if(i >= seq.length){ end(); return; } const b = seq[i]; show(b.img); cap(b.eye, b.big, b.line, b.chips); bar.style.transition = "none"; bar.style.width = (i / seq.length * 100) + "%"; bar.offsetWidth; bar.style.transition = `width ${b.ms}ms linear`; bar.style.width = ((i + 1) / seq.length * 100) + "%"; i++; timer = setTimeout(step, b.ms); };
    step();
  }
  function end(){ run++; clearTimeout(timer); layer.classList.remove("on"); el.classList.remove("storying"); const r = el.querySelector("[data-replay]"); if(r) r.style.display = ""; }
  el.querySelector(".sskip").onclick = end;
  // the still that remains after the sequence: the first earned place, the attribute's own words, a replay button
  function still(n){ const a = attrOf(n.id); const places = earnedAt(a.id); $("#place .pimg").src = places.length ? IMG[places[0].id] : IMG.sunday; $("#place .peye").textContent = "Beyond the Game · " + (places.length ? "earned at " + places.map(p => p.t).join(", ") : "an attribute"); $("#place .ptitle").textContent = a.t; $("#place .pshort").textContent = a.carries; $("#place .pfig").innerHTML = "";
    let r = el.querySelector("[data-replay]"); if(!r){ r = document.createElement("button"); r.className = "ppb ghost"; r.setAttribute("data-replay", ""); r.textContent = "Play it again"; $("#place .pact").insertBefore(r, $("#place .pfine")); r.onclick = () => { r.style.display = "none"; play(n); }; } r.style.display = "none"; }
  el.addEventListener("sjplace:open", e => { const n = byId[e.detail]; const r = el.querySelector("[data-replay]"); if(n && n.k === "attr" && attrOf(n.id)){ still(n); play(n); } else { end(); if(r) r.style.display = "none"; } });
  const _close = sjPlace.close; window.sjPlace.close = function(){ end(); return _close.apply(this, arguments); };
  ATTRS.forEach(a => { const d = $("#n_a_" + a.id); const p = earnedAt(a.id)[0]; if(d && p){ d.classList.add("opens"); d.style.setProperty("--thumb", `url("${new URL("env/t/" + p.id + ".webp", document.baseURI).href}")`); } });
})();

/* ---------- Paper: white reading surfaces ---------- */
(function(){
  const k = "sj.paper"; const b = $("#paperBtn"); if(!b) return;
  function apply(on){ document.body.classList.toggle("paper", on); b.setAttribute("data-w", on ? "Ink" : "Paper"); b.title = on ? "Back to ink: dark reading panels" : "Paper: white reading panels"; }
  let saved = null; try{ saved = localStorage.getItem(k); }catch(e){}
  apply(saved !== "0");
  b.addEventListener("click", () => { const on = !document.body.classList.contains("paper"); try{ localStorage.setItem(k, on ? "1" : "0"); }catch(e){} apply(on); Snd.click && Snd.click(); });
})();
