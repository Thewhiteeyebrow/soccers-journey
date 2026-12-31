;
/* =====================================================================
   TRAFFIC LAYER, prototype. Additive. Reads a separate movement table
   (TRAFFIC_DEMO, illustrative) and animates traveling light along the
   existing road geometry. Nothing in the journey map is modified.
   ===================================================================== */
(function(){
  // Illustrative weights 0..1 for prototype review only. null = unknown (no evidence).
  // dir: 1 = a→b as listed in ROADS, 2 = both ways.
  const TRAFFIC_DEMO = {
    "you|play":[.9,1],"you|test":[.5,1],"you|learn":[.6,1],"you|choose":[.35,1],
    "play|g1":[.8,1],"g1|test":[.8,1],"test|g2":[.6,1],"g2|learn":[.6,1],"learn|g3":[.5,1],"g3|choose":[.5,1],"choose|g4":[.45,1],"g4|play":[.45,1],
    "choose|bridge":[.12,1],"learn|bridge":[null,1],"test|choose":[null,1],"choose|recruit":[.5,1],"g3|notpicked":[.4,1],"choose|notpicked":[.55,1],"g4|pickup":[.35,1],"g4|burnout":[.3,1],
    "notpicked|recruit":[.15,1],"notpicked|sunday":[.4,1],"notpicked|coaching":[null,1],"notpicked|learn":[.35,2],
    "injury|learn":[.5,2],"injury|medical":[null,1],"money|play":[.5,1],"money|scholar":[.1,1],"money|futsal":[null,1],
    "geo|learn":[null,1],"geo|sunday":[.35,1],"burnout|pickup":[.45,1],
    "bridge|academy":[.3,1],"bridge|scholar":[.5,1],"bridge|pro":[.06,1],"academy|pro":[.08,1],"academy|released":[.45,1],"academy|recruit":[.4,1],
    "scholar|recruit":[.9,1],"pro|released":[.3,1],"pro|trials":[.25,1],"released|trials":[.3,1],"released|recruit":[.3,1],"released|sunday":[.4,1],"released|coaching":[.2,1],
    "trials|semipro":[.4,1],"recruit|divisions":[.7,1],"recruit|walkon":[.3,1],"recruit|clubintra":[.5,1],"divisions|transfer":[.3,1],"divisions|degree":[.75,1],
    "walkon|degree":[.6,1],"transfer|degree":[.6,1],"clubintra|sunday":[.5,1],"degree|draft":[.06,1],"degree|analysis":[.15,1],"draft|pro":[.2,1],"draft|semipro":[.4,1],
    "pickup|sunday":[.5,2],"sunday|futsal":[.4,2],"futsal|semipro":[.08,1],"sunday|masters":[.45,1],"masters|coachkid":[.5,1],"coachkid|play":[.7,1],"coachkid|coaching":[.25,1],
    "semipro|pro":[.05,1],"coaching|clubops":[.25,1],"clubops|league":[.1,1],"league|owner":[.04,1],"analysis|scouting":[.2,1],"scouting|agency":[.1,1],"agency|owner":[.05,1],
    "referee|league":[null,1],"referee|coaching":[.2,1],"media|agency":[null,1],"media|analysis":[.15,1],"medical|analysis":[.1,1],"owner|bridge":[.1,1]
  };
  const T = {}; // key (rkey) -> {w, dir, a, b}; rebuilt by buildT() for the current mode
  let tmode = store.get("sj.tmode", "evidence"); // "evidence" | "demo"
  const EVK = {}; // rkey -> evidence entry with from/to (filled after EV is defined, see below)
  // evidence weight: log scale so 79 of 100 and 6 of 100 both read as traffic, unknown gets none
  const evWeight = (e) => { const v = e.rate!=null ? e.rate : e.men!=null ? Math.max(e.men, e.women) : e.range ? (e.range[0]+e.range[1])/2 : e.trend ? 25 : null; if(v==null) return null; return Math.min(1, Math.max(0.1, Math.log10(v+1)/2)); };
  function buildT(){
    Object.keys(T).forEach(k => delete T[k]);
    if(tmode === "demo"){ Object.entries(TRAFFIC_DEMO).forEach(([k,[w,dir]]) => { const [a,b] = k.split("|"); T[rkey(a,b)] = { w, dir, a, b }; }); }
    else { Object.entries(TRAFFIC_DEMO).forEach(([k]) => { const [a,b] = k.split("|"); T[rkey(a,b)] = { w:null, dir:1, a, b }; }); Object.values(EVK).forEach(e => { T[e.k] = { w: evWeight(e), dir:1, a:e.from, b:e.to }; }); }
    Object.entries(T).forEach(([k,t]) => { const p = paths[k]; if(!p) return; p.classList.remove("t0","t1","t2","t3"); p.classList.add(t.w==null ? "t0" : t.w>=.6 ? "t3" : t.w>=.3 ? "t2" : "t1"); });
  }

  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const W = 3300, H = 2380, SCALE = isMobile() ? 0.3 : 0.5; const FRAME_MS = isMobile() ? 33 : 0;
  const cv = document.createElement("canvas"); cv.id = "traffic"; cv.width = W*SCALE; cv.height = H*SCALE;
  world.insertBefore(cv, $("#plates"));
  const c = cv.getContext("2d");

  // classify existing road paths and add wide invisible hit paths
  const paths = {}; const hits = [];
  document.querySelectorAll("#roads path.road").forEach(p => {
    const k = p.dataset.k; if(!k) return; paths[k] = p;
    if(!TRAFFIC_DEMO[k] && !TRAFFIC_DEMO[k.split("|").reverse().join("|")]) return;
    p.classList.add("tr");
    const h = p.cloneNode(false); h.setAttribute("class","road hit"); h.dataset.k = k; h.removeAttribute("data-a"); h.removeAttribute("data-b"); hits.push(h);
  });
  hits.forEach(h => $("#roads-g").appendChild(h));

  // sample road curves (board space)
  const samples = {};
  function sample(k){
    if(samples[k]) return samples[k];
    const g = roadGeom[k]; if(!g) return null;
    const pts = []; const N = 48; let len = 0;
    for(let i=0;i<=N;i++){ const t=i/N, u=1-t; const x = u*u*g.ax + 2*u*t*g.cx + t*t*g.bx, y = u*u*g.ay + 2*u*t*g.cy + t*t*g.by; if(i){ len += Math.hypot(x-pts[i-1][0], y-pts[i-1][1]); } pts.push([x,y,len]); }
    return samples[k] = { pts, len };
  }
  const at = (s, d) => { // point at distance d along sampled path
    const pts = s.pts; let lo=0, hi=pts.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(pts[m][2] < d) lo=m; else hi=m; }
    const a=pts[lo], b=pts[hi]; const f = (d-a[2])/((b[2]-a[2])||1); return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
  };

  const nodePos = {}; NODES.forEach(n => nodePos[n.id] = [n.x, n.y]);
  // particles
  const P = []; const halos = []; const SPEED = 0.085; // px per ms, constant: speed is not volume
  function seed(){
    buildT(); buildBreath();
    P.length = 0; const lite = document.body.classList.contains("lite");
    Object.entries(T).forEach(([k,t]) => {
      if(t.w==null) return; const s = sample(k); if(!s) return;
      const g = roadGeom[k]; const fwdIsAB = (g.a === t.a); // listed a→b vs geometry order
      let n = Math.max(1, Math.round(t.w * (lite ? 4 : 7)));
      for(let i=0;i<n;i++){
        const rev = t.dir===2 ? (i%2===1) : false;
        P.push({ k, s, d: Math.random()*s.len, dir: (fwdIsAB ? 1 : -1) * (rev ? -1 : 1), w: t.w, r: 2.2 + t.w*2.6, tail: [] });
      }
    });
  }
  // pre-rendered sprites: no per-particle gradients in the hot loop
  const glowSprite = (() => { const sz = 64, k = document.createElement("canvas"); k.width = k.height = sz; const g = k.getContext("2d"); const gr = g.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2); gr.addColorStop(0,"rgba(220,240,255,1)"); gr.addColorStop(.35,"rgba(220,240,255,.45)"); gr.addColorStop(1,"rgba(220,240,255,0)"); g.fillStyle = gr; g.fillRect(0,0,sz,sz); return k; })();
  const breathSprite = (() => { const sz = 96, k = document.createElement("canvas"); k.width = k.height = sz; const g = k.getContext("2d"); const gr = g.createRadialGradient(sz/2,sz/2,4,sz/2,sz/2,sz/2); gr.addColorStop(0,"rgba(190,225,255,1)"); gr.addColorStop(1,"rgba(190,225,255,0)"); g.fillStyle = gr; g.fillRect(0,0,sz,sz); return k; })();
  let breathList = []; function buildBreath(){ breathList = []; const seen = new Set(); let ph = 0; Object.values(T).forEach(t => { if(t.w==null) return; [t.a,t.b].forEach(id => { if(seen.has(id) || !nodePos[id]) return; seen.add(id); breathList.push([nodePos[id][0], nodePos[id][1], ph]); ph += 0.9; }); }); }

  let raf = 0, last = 0, on = false;
  const PHONEMODE = document.body.classList.contains("phone");
  window.sjTraffic = { P, halos, get breath(){ return breathList; }, isOn: () => on };
  function frame(ts){
    if(!on) return; raf = requestAnimationFrame(frame);
    if(FRAME_MS && last && ts - last < FRAME_MS) return;
    const dt = Math.min(80, ts - (last||ts)); last = ts;
    if(PHONEMODE){ /* the phone canvas draws these; here we only move them */
      for(const p of P){
        p.d += p.dir * SPEED * dt; let arrived = null;
        if(p.d > p.s.len){ p.d -= p.s.len; arrived = p.dir>0 ? roadGeom[p.k].b : roadGeom[p.k].a; p.tail.length = 0; }
        if(p.d < 0){ p.d += p.s.len; arrived = p.dir>0 ? roadGeom[p.k].a : roadGeom[p.k].b; p.tail.length = 0; }
        if(arrived) halos.push({ id: arrived, t0: ts });
        const [x,y] = at(p.s, p.d); p.x = x; p.y = y; p.tail.unshift([x,y]); if(p.tail.length > 7) p.tail.pop();
      }
      for(let i=halos.length-1;i>=0;i--) if(ts - halos[i].t0 > 700) halos.splice(i,1);
      return;
    }
    c.setTransform(SCALE,0,0,SCALE,0,0); c.clearRect(0,0,W,H);
    c.globalCompositeOperation = "lighter";
    // soft breathing on eligible nodes
    for(const [x,y,ph] of breathList){ c.globalAlpha = 0.06 + 0.05*Math.sin(ts/900 + ph); c.drawImage(breathSprite, x-48, y-48, 96, 96); }
    // particles
    for(const p of P){
      p.d += p.dir * SPEED * dt;
      let arrived = null;
      if(p.d > p.s.len){ p.d -= p.s.len; arrived = p.dir>0 ? roadGeom[p.k].b : roadGeom[p.k].a; p.tail.length = 0; }
      if(p.d < 0){ p.d += p.s.len; arrived = p.dir>0 ? roadGeom[p.k].a : roadGeom[p.k].b; p.tail.length = 0; }
      if(arrived) halos.push({ id: arrived, t0: ts });
      const [x,y] = at(p.s, p.d);
      p.tail.unshift([x,y]); if(p.tail.length > 7) p.tail.pop();
      for(let i=1;i<p.tail.length;i++){ const [tx,ty] = p.tail[i]; const f = 1 - i/p.tail.length; c.globalAlpha = f * 0.5 * (0.4 + p.w*0.6); const r = p.r*2.6*f + 2; c.drawImage(glowSprite, tx-r, ty-r, r*2, r*2); }
      const R = p.r*4.5; c.globalAlpha = 0.45 + p.w*0.4; c.drawImage(glowSprite, x-R, y-R, R*2, R*2);
      c.globalAlpha = 0.8 + p.w*0.2; c.fillStyle = "#fff"; c.beginPath(); c.arc(x,y,p.r,0,Math.PI*2); c.fill();
    }
    c.globalAlpha = 1;
    // arrival halos
    for(let i=halos.length-1;i>=0;i--){ const h = halos[i]; const age = ts - h.t0; if(age > 700){ halos.splice(i,1); continue; } const p = nodePos[h.id]; if(!p) continue; const f = age/700; c.strokeStyle = `rgba(220,240,255,${(1-f)*0.55})`; c.lineWidth = 2.5*(1-f)+0.5; c.beginPath(); c.arc(p[0],p[1],26 + f*34,0,Math.PI*2); c.stroke(); }
    c.globalCompositeOperation = "source-over";
  }

  function setTraffic(v){
    on = !!v && !reduced; document.body.classList.toggle("traffic", !!v); $("#trafficBtn").classList.toggle("on", !!v);
    if(document.body.classList.contains("lite")) document.body.classList.toggle("tlite", !!v);
    cancelAnimationFrame(raf); last = 0;
    if(on){ seed(); raf = requestAnimationFrame(frame); }
    else { c.setTransform(SCALE,0,0,SCALE,0,0); c.clearRect(0,0,W,H); }
    store.set("sj.traffic", !!v); if(typeof track==="function") track("traffic_toggle", { on: !!v });
  }
  function setMode(m){ tmode = m; store.set("sj.tmode", m); document.body.classList.toggle("tdemo", m==="demo"); document.querySelectorAll("#tlegend .tmode button").forEach(b => b.classList.toggle("on", b.dataset.m===m));
    $("#tbannerB").textContent = m==="demo" ? "ILLUSTRATIVE" : "EVIDENCE"; $("#tbannerT").textContent = m==="demo" ? "road glow is a placeholder for review · nothing in this view is measured · answers still come only from evidence" : "17 roads carry published or modeled numbers · the other 61 are unknown and drawn as such";
    if(on) seed(); else buildT(); }
  document.querySelectorAll("#tlegend .tmode button").forEach(b => b.addEventListener("click", () => { Snd.tick(); setMode(b.dataset.m); }));
  $("#trafficBtn").addEventListener("click", () => { Snd.tick(); setTraffic(!document.body.classList.contains("traffic")); });
  addEventListener("keydown", e => { if(e.key==="t" || e.key==="T"){ if(document.activeElement && /input|textarea/i.test(document.activeElement.tagName)) return; $("#trafficBtn").click(); } });
  document.addEventListener("visibilitychange", () => { if(document.hidden){ cancelAnimationFrame(raf); } else if(on){ last = 0; raf = requestAnimationFrame(frame); } });

  // road inspection
  function openRoad(k){
    const t = T[k]; const g = roadGeom[k]; if(!t || !g) return;
    const A = byId[t.a], B = byId[t.b]; Snd.click && Snd.click();
    document.querySelectorAll("#roads path.road.show").forEach(p => p.classList.remove("show")); paths[k].classList.add("show");
    const e = EVK[k]; const Af = e ? byId[e.from] : A, Bt = e ? byId[e.to] : B;
    const lvl = e ? `${e.lvl} · ${e.lvl==="B" ? "published counts" : e.lvl==="C" ? "modeled" : "observed"}` : (tmode==="demo" && t.w!=null ? "Illustrative · not measured" : "D · Unknown");
    const vol = e ? (e.rate!=null ? `${fmtRate(e.rate)} of 100 ${e.pop}` : e.men!=null ? `${fmtRate(e.men)} of 100 boys, ${fmtRate(e.women)} of 100 girls` : e.range ? `${fmtRate(e.range[0])} to ${fmtRate(e.range[1])} of 100 ${e.pop}` : e.trend) : (t.w==null ? "No evidence yet" : `Illustrative glow only`);
    card.style.setProperty("--c", "#9ccfff"); $("#crumb").textContent = "Road";
    cardBody.innerHTML = `<h2>${Af.t} <span style="color:var(--muted);font-weight:500">${t.dir===2?"⇄":"→"}</span> ${Bt.t}</h2>
      <div class="kind"><b>Movement</b> · ${t.dir===2 ? "both directions" : "one direction"} <span class="tbadge${e ? " lv"+e.lvl : ""}">${e ? "Level " + e.lvl : (tmode==="demo" && t.w!=null ? "Illustrative" : "Unknown")}</span></div>
      <p class="short">${e ? e.line : t.w==null ? "This road is on the map because it is real, not because anyone has counted it. Nobody has measured how many people take it. It stays open." : "No published evidence for this road yet. The glow is an illustrative placeholder for prototype review; it is not a measurement."}</p>
      ${e && (e.rate!=null || e.men!=null || e.range) ? `<div class="tmeter"><i style="width:${Math.min(100, e.rate!=null ? e.rate : e.men!=null ? e.men : e.range[1])}%"></i></div>` : ""}
      <div class="tgrid"><b>Volume</b><span>${vol}</span><b>Evidence</b><span>${lvl}</span><b>Population</b><span>${e ? e.pop : "Not defined yet"}</span><b>Period</b><span>${e ? e.period : "None"}</span><b>Source</b><span>${e ? e.src.map(([tt,u]) => `<a href="${u}" target="_blank" rel="noopener" style="color:#9ccfff">${tt}</a>`).join(" · ") : "None. Illustrative placeholder."}</span></div>
      ${e && e.note ? `<p style="font-size:13px;color:var(--muted)">${e.note}</p>` : ""}
      <p style="font-size:13px;color:var(--muted)">Heavy traffic is not a better road. Light traffic is not a closed one. Group patterns do not predict one person.</p>
      <div class="sec"><h4>Go to</h4><div class="roads"><button class="rd" data-go="${t.a}"><i style="--c:${A.c||REGIONS[A.r].color}"></i>${A.t}</button><button class="rd" data-go="${t.b}"><i style="--c:${B.c||REGIONS[B.r].color}"></i>${B.t}</button></div></div>`;
    cardBody.scrollTop = 0; cardBody.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", ()=> openNode(b.dataset.go)));
    card.classList.add("open"); document.body.classList.add("cardopen");
    if(typeof track==="function") track("road_open", { road: k });
  }
  $("#roads").addEventListener("click", e => {
    if(!document.body.classList.contains("traffic")) return; if(drag && drag.moved) return;
    const p = e.target.closest("path.road"); if(!p || !p.dataset.k || !T[p.dataset.k]) return; e.stopPropagation(); openRoad(p.dataset.k);
  });


  /* ---------- Evidence registry (v1, from the Research Coverage Matrix, 2026-11-10) ----------
     Only roads with published or modeled evidence appear here. Everything else is Unknown (level D).
     rate = "of 100" of the named population. range = [low, high] for modeled values. */
  const EV = {
    "recruit|divisions": { lvl:"B", pop:"high school varsity soccer players", period:"2024-25", men:5.9, women:7.9,
      line:"About 6 of 100 high school boys and 8 of 100 girls go on to play NCAA soccer (DI 1.4 / 2.8, DII 1.7 / 2.2, DIII 2.8 / 3.0).",
      note:"Comparison of two annual counts, not a cohort. Club-only players are not in the 100, so the true rate is lower.",
      src:[["NCAA Research, Mar 2026","https://ncaaorg.s3.amazonaws.com/research/pro_beyond/RES_ProbabilityBeyondHSFiguresMethod.pdf"],["NFHS 2024-25 survey","https://a-us.storyblok.com/f/1022696/x/85a6414d04/2024-25-nfhs-high-school-athletics-participation-survey.pdf"]] },
    "bridge|scholar": { lvl:"B", pop:"high school varsity soccer players", period:"2024-25", men:3.1, women:5.0,
      line:"About 3 of 100 high school boys and 5 of 100 girls reach NCAA Division I or II, the divisions that can offer athletic money.",
      note:"Reaching DI or DII is not the same as a full scholarship. Since the House settlement, soccer rosters are capped at 28 with no sport-specific scholarship caps.",
      src:[["NCAA Research, Mar 2026","https://ncaaorg.s3.amazonaws.com/research/pro_beyond/RES_ProbabilityBeyondHSFiguresMethod.pdf"]] },
    "injury|learn": { lvl:"B", pop:"youth athletes after ACL reconstruction (mean age 14)", period:"2018 meta-analysis", rate:79, alt:{ label:"return to any sport", rate:92 },
      line:"After an ACL reconstruction, 79 of 100 young athletes return to their previous level and 92 of 100 return to some sport. Up to 32 of 100 suffer a second ACL injury.",
      note:"One injury type only. Adults return to prior level at 65 of 100. No comparable data for concussion, growth-plate or overuse injuries.",
      src:[["Kay et al., KSSTA 2018","https://doi.org/10.1007/s00167-018-4830-9"],["Pediatric RTS scoping review, 2023","https://pmc.ncbi.nlm.nih.gov/articles/PMC10606966"]] },
    "degree|draft": { lvl:"C", pop:"NCAA men's soccer seniors", period:"2025-26", range:[1.2,1.4], women:{ range:[0.3,0.6], pop:"NCAA women's soccer seniors" },
      line:"About 1 of 100 NCAA men's seniors is taken in the MLS SuperDraft (90 picks in December 2025). On the women's side there is no draft since 2024; roughly 30 to 45 college players sign NWSL deals a year, under 1 of 100 seniors.",
      note:"Picks are published; the eligible pool (about 6,500 to 7,500 men) is estimated from NCAA participation. Women's figure is modeled from reported signings.",
      src:[["2026 MLS SuperDraft","https://en.wikipedia.org/wiki/2026_MLS_SuperDraft"],["AP on NWSL without a draft","https://www.knkx.org/sports/2025-02-03/would-be-pro-soccer-players-navigate-nwsl-futures-without-a-college-draft"]] },
    "draft|pro": { lvl:"B", pop:"2026 MLS SuperDraft picks", period:"as of Mar 2026", rate:12,
      line:"12 of 100 SuperDraft picks (11 of 90) had signed an MLS first-team contract by March 2026.",
      note:"Partial-season tally; signings continue through the year.",
      src:[["2026 MLS SuperDraft","https://en.wikipedia.org/wiki/2026_MLS_SuperDraft"],["Spotrac recap","https://www.spotrac.com/news/_/id/3188/mls-superdraft-recap"]] },
    "draft|semipro": { lvl:"B", pop:"2026 MLS SuperDraft picks", period:"as of Mar 2026", rate:39,
      line:"39 of 100 SuperDraft picks signed in the second or third tier instead: 32 of 90 with MLS NEXT Pro or USL League One, 3 with USL Championship.",
      note:"Most drafted players start below the first team.",
      src:[["2026 MLS SuperDraft","https://en.wikipedia.org/wiki/2026_MLS_SuperDraft"]] },
    "academy|pro": { lvl:"C", pop:"players in the 30 MLS academies (U15 to U19)", period:"2022-2025", range:[5,15],
      line:"Somewhere between 5 and 15 of 100 MLS academy players get professional minutes with MLS NEXT Pro. 1,300+ academy players have appeared since 2022, and 200 MLS NEXT Pro players have signed MLS first-team deals in four seasons.",
      note:"Numerators are published; the academy pool (roughly 1,000 to 1,500 listed players at a time) is modeled from the 35-per-club limit. The other 243 Elite Academies are not in this 100.",
      src:[["MLS NEXT Pro: 200 signings","https://www.mlsnextpro.com/news/from-mls-next-pro-to-mls-200-first-team-signings"],["MLS Player Development Guidelines","https://matchcenter.mlsnextpro.com/news/mls-announces-updates-to-player-development-guidelines"]] },
    "bridge|pro": { lvl:"C", pop:"all MLS NEXT players", period:"2026", range:[0.05,0.2],
      line:"Fewer than 1 of 100 MLS NEXT players sign an MLS Homegrown contract: 30 Homegrown debuts in 2026 so far against 43,000+ players, and 483 since 2008.",
      note:"Most MLS NEXT players are not in an MLS academy; the rate for the 30 MLS academies is far higher (see Academy Place to Pro Contract).",
      src:[["MLS NEXT 2026-27 season","https://www.mlssoccer.com/news/mls-next-kicks-off-seventh-season-developing-the-next-generation-of-stars"],["MLS NEXT 2025-26","https://www.mlssoccer.com/news/mls-next-unveils-names-of-new-competition-tiers-ahead-of-2025-26-season"]] },
    "choose|bridge": { lvl:"C", pop:"US Youth Soccer registered players (boys)", period:"2025-26", range:[1,2],
      line:"About 1 to 2 of 100 registered youth players are in MLS NEXT (43,000+ players against 2.68 million US Youth Soccer registrations). The girls' side is unknown: ECNL and Girls Academy publish club counts, not players.",
      note:"Registrations overlap across bodies, so the 100 is approximate.",
      src:[["MLS NEXT 2025-26","https://www.mlssoccer.com/news/mls-next-unveils-names-of-new-competition-tiers-ahead-of-2025-26-season"],["US Youth Soccer","https://www.usyouthsoccer.org/newstag/partners"]] },
    "play|g1": { lvl:"C", pop:"children who played soccer in the year", period:"2024-25", range:[40,65],
      line:"Roughly 40 to 65 of 100 children who play soccer are registered with a sanctioning body. US Youth Soccer alone registers 2.68 million; U.S. Soccer's audit shows $6.6 million in membership and registration fees at $1 per registered youth or adult player, so all member bodies together register no more than about 6 million people, against roughly 7 million kids 6 to 17 who played.",
      note:"Registrations overlap across bodies and include adults and recreational programs, so the share in competitive club play is lower. The $1-per-player fee is stated in the audit's notes; the revenue line also includes organizational and pro-league fees.",
      src:[["US Youth Soccer","https://www.usyouthsoccer.org/newstag/partners"],["U.S. Soccer FY2025 audited financial statements","https://www.ussoccer.com/governance/financial-information"],["Aspen State of Soccer via YSBR","https://youthsportsbusinessreport.com/?p=20141"]] },
    "g1|test": { lvl:"C", pop:"registered youth players in three state associations (NC, GA, IN)", period:"2024-25 and 2025-26 seasons", rate:38, alt:{ label:"in a tryout-selected tier in North Carolina alone", rate:41 },
      line:"About 38 of 100 registered youth players are on a team they had to be picked for. Coding three state registrars' own categories onto the functions: recreation is PLAY, every tryout-selected tier (classic, challenge, travel, select) is TEST. North Carolina 41 of 100, Indiana 39, Georgia 30, weighted 38 across 155,883 players.",
      note:"The first function-coded number on the Field. Registration category is a proxy for function: a travel roster can still be a developmental environment. SFIA's CORE share (38 of 100 play 26+ days a year) corroborates it from a different direction. In North Carolina, 205 players moved from recreation onto a competitive or academy roster mid-season, 0.7 of 100 recreation players; most moves happen at tryouts, which registrars do not log.",
      src:[["NCYSA Registrar Report, Jan 2025","https://www.ncsoccer.org/wp-content/uploads/sites/167/2025/01/Registrar-Report-_AGM-Jan-2025.pdf"],["Georgia Soccer credentials report, Aug 2026","https://www.georgiasoccer.org/wp-content/uploads/sites/175/2026/08/26-SAGM-credentials-report_080126.pdf"],["Indiana Soccer President's Report 2023-24","https://soccerindiana.org/wp-content/uploads/sites/173/2025/01/2023-2024-Presidents-Report.pdf"],["SFIA CORE share via Centro","https://withcentro.com/blog/us-youth-soccer-participation-statistics-2026"]] },
    "choose|g4": { lvl:"B", pop:"children who play soccer", period:"U.S. Soccer, 2025", rate:70, alt:{ label:"of 9 to 11 year olds likely to quit within a year", rate:50 },
      line:"U.S. Soccer's own figure: around 70 of 100 children who play soccer have quit by age 14, and almost half of 9 to 11 year olds say they are likely to quit within the next year.",
      note:"Cumulative attrition from early entry, not a one-season rate. The 9 to 11 figure is stated intent, not observed exit. The federation publishes no breakdown of where they go.",
      src:[["U.S. Soccer: Grow the Game","https://www.ussoccer.com/ourvision/grow-the-game"]] },
    "g4|burnout": { lvl:"B", pop:"children who stop playing soccer", period:"McKinsey and U.S. Soccer research, reported 2025", trend:"3x: Latino and Black children vs white children, stopping because they felt unwelcome",
      line:"Research by McKinsey and U.S. Soccer found Latino and Black children are three times more likely than white children to stop playing soccer because they feel unwelcome. Burnout is not only tiredness; sometimes it is the room.",
      note:"A relative risk, not a rate. Reported through the Aspen Institute and NBC; the underlying McKinsey work is not public in full. This is why the season check-in now has \"didn't feel welcome\" as a reason for leaving.",
      src:[["Aspen State of Play 2025","https://projectplay.org/state-of-play-2025/participation-trends"],["NBC Miami on McKinsey and U.S. Soccer","https://www.nbcmiami.com/news/local/soccer-fields-disparity-youth/3804921/"]] },
    "pickup|sunday": { lvl:"C", pop:"adults who play outdoor soccer", period:"2024-25", range:[1.5,2.5],
      line:"About 2 of 100 adults who play soccer are registered in an adult league (229,698 USASA registrations against roughly 11 million adult outdoor players). Almost all adult soccer is pickup and unregistered.",
      note:"Adult share of the 16.8 million outdoor players is estimated from SFIA age bands.",
      src:[["USASA 2024 registrations","https://usadultsoccer.com/wp-content/uploads/2025/02/2025-AGM-Voting-Report-with-2024-numbers.pdf"],["SFIA soccer hub","https://sfia.org/u-s-soccer-participation-data/"]] },
    "sunday|masters": { lvl:"C", pop:"adult outdoor soccer players by age", period:"2018 to 2025", trend:"35 to 44: +118%; 45 to 54: +247%",
      line:"Adults are coming back. Outdoor soccer play among 35 to 44 year olds grew 118% from 2018 to 2025, and 247% among 45 to 54 year olds.",
      note:"Growth, not a rate. SFIA reads this as re-entry by the first youth-soccer generation.",
      src:[["SFIA Soccer Spotlight 2026 (via SGB)","https://sgbonline.com/exec-sfia-sees-ripe-conditions-for-soccer-participation-surge-post-world-cup/"]] },
    "you|play": { lvl:"C", pop:"American children", period:"2025", rate:21, alt:{ label:"ages 6 to 17 who played soccer in the past year", rate:14 },
      line:"21 of 100 six-year-olds play soccer, more than any other sport, and the share falls every year after. Across ages 6 to 17, 14 of 100 played in the past year.",
      note:"Entry is the one road soccer wins. Retention is the problem.",
      src:[["SFIA data via Aspen / YSBR 2025","https://youthsportsbusinessreport.com/?p=29713"],["Aspen State of Soccer 2026 via YSBR","https://youthsportsbusinessreport.com/?p=20141"]] }
  };
  window.EV = EV;
  Object.entries(EV).forEach(([k,e]) => { const [from,to] = k.split("|"); const nk = rkey(from,to); EVK[nk] = Object.assign({ k:nk, from, to }, e); });
  const FACTS = [
    { keys:["track","tracks","tracked","follow a player","follows","followed","between the functions","between functions","move from","moves from","movement between","transition from","transitions","who counts","anyone count","does anyone","is there data","any data","no data","rec to comp","rec to travel","play to test","test to learn","learn to choose","choose to pathway","through the functions","across the functions","whole journey","full journey"], h:"Does anyone track players moving between the five functions?", body:"No. No public source follows a player from one function to the next. Registrars count who is in each program once a year; they do not count who crossed. Nobody registers training, so TEST to LEARN is invisible. Tryouts are run by thousands of clubs and nobody aggregates who showed up or who was cut, so LEARN to CHOOSE is invisible. Only the last leg, CHOOSE to PATHWAY, has numbers, because institutions publish rosters, and even those give the destination, never the origin. Every data holder counts the people inside its own walls; movement happens between walls, and no one owns that space. This site measures it two ways: coding registrations by function (the stocks) and the season check-in (the flows).", lvl:"D", src:[["Research Coverage Matrix v1 (method and sources)","https://claude.ai/artifact/UWkYeBoKX1RzmkYWAyTWnv"],["U.S. Soccer FY2025 audit: the federation collects $1 per registered player and tracks nothing across bodies","https://www.ussoccer.com/governance/financial-information"]] },
    { keys:["how many kids play","how many children play","how many play soccer","how many americans play","participation"], h:"How many people play soccer in the U.S.?", body:"16.8 million Americans aged 6 and over played outdoor soccer in 2025, a record, up 15.8% in a year. 6.6 million played indoor. 5.5 million of the outdoor players were children aged 6 to 12.", lvl:"B", src:[["SFIA soccer hub","https://sfia.org/u-s-soccer-participation-data/"]] },
    { keys:["high school players","how many high school","nfhs"], h:"How many play high school soccer?", body:"877,956 in 2024-25: 484,908 boys at 12,969 schools and 393,048 girls at 12,516 schools.", lvl:"B", src:[["NFHS 2024-25 survey","https://a-us.storyblok.com/f/1022696/x/85a6414d04/2024-25-nfhs-high-school-athletics-participation-survey.pdf"]] },
    { keys:["how many college","ncaa players","how many ncaa"], h:"How many play NCAA soccer?", body:"28,746 men and 31,200 women in 2024-25. Division III has the most programs (406 men's, 416 women's). NAIA adds about 190 men's and 197 women's programs; 48 of 100 NAIA men are international.", lvl:"B", src:[["NCAA Research, Mar 2026","https://ncaaorg.s3.amazonaws.com/research/pro_beyond/RES_ProbabilityBeyondHSFiguresMethod.pdf"],["RosterWise division counts","https://rosterwise-app.pages.dev/soccer/insights/division-by-numbers/"]] },
    { keys:["how many mls next","mls next players","academy players"], h:"How big is MLS NEXT?", body:"273 clubs, 2,189 teams and 43,000+ players in 2025-26; 318 clubs and 53,000+ players in 2026-27. 30 of those clubs are MLS academies.", lvl:"B", src:[["MLS NEXT 2025-26","https://www.mlssoccer.com/news/mls-next-unveils-names-of-new-competition-tiers-ahead-of-2025-26-season"],["MLS NEXT 2026-27","https://www.soccerwire.com/news/mls-next-announces-new-clubs-and-conferences-ahead-of-2026-27-season/"]] },
    { keys:["cost","how much does","expensive","afford","price"], h:"What does youth soccer cost?", body:"$910 a year on average per child (Aspen, 2025). 26.9 of 100 participants say out-of-pocket cost has changed how they take part. The gap in regular play between the highest and lowest income tiers widened to 24.8 points in 2025.", lvl:"B", src:[["Aspen State of Play 2025","https://projectplay.org/state-of-play-2025/participation-trends"],["SFIA mid-year 2026 via SGB","https://sgbonline.com/exec-u-s-sports-and-fitness-participation-reaches-record-high-boosted-by-team-sports/"]] },
    { keys:["what age","which age","how old","at what age","age do kids","age does","start travel","start club","start academy","when do kids start","when does development","when does selection","age groups","u13","typical age","ages for"], h:"At what age does each function usually start?", body:"Recreation: almost everyone enters here, usually at 4 to 7 (U6 is the youngest standard age group). Competition: tryout-based travel teams usually start at 8 to 10, with 9v9 at U11 and U12. Development: training as its own program usually begins at 12 to 13; MLS NEXT's youngest age group is U13, and clubs run pre-academy programs below that. Selection: tryouts happen every year from the first travel team, but the high-stakes window is 13 to 16: MLS NEXT runs talent ID at U13 and U14, and NCAA Division I coaches may first contact a player on June 15 after sophomore year. Pathway: academy backing from about 13, college from 18. Two skips exist and are rare: competition straight to selection, and development straight to pathway. Ages are program rules and common practice, not a measured cohort.", lvl:"C", src:[["U.S. Soccer Player Development Initiatives (U6 to U12)","https://www.azsoccerassociation.org/wp-content/uploads/sites/186/2024/08/US-Soccer-Player-Development-Initiatives-PDI.pdf"],["MLS NEXT 2025-26 initiatives (U13 and U14 talent ID)","https://www.mlssoccer.com/news/mls-next-announces-transformative-sporting-initiatives-for-the-2025-26-season"],["NCAA recruiting dates (SoccerWire)","https://www.soccerwire.com/soccer-blog/ncaa-recruiting-rules-for-youth-soccer-players-what-you-need-to-know/"],["Club soccer age-by-age guide","https://myclubscout.com/blog/club-soccer-age-by-age-guide"]] },
    { keys:["five functions","each function","which function","function split","how many in play","how many in test","how many in learn","registered by program","recreation vs","rec vs","travel vs","classic","academy players nc","north carolina"], h:"Of 100 registered youth players, how many sit in each function?", body:"Coding three state associations' registration categories onto the functions (155,883 players, NC, GA and IN): PLAY 57 (recreation and TOPSoccer), TEST 38 (every tier you must be picked for: classic, challenge, travel, select), LEARN 5 (North Carolina's developmental academy tier; the other two states do not separate it). CHOOSE is an event, not a place to be registered, so it shows up as the 38 who passed through a tryout. PATHWAY is not in state registration at all. Private trainers, camps and futsal are invisible to registrars, so LEARN is undercounted.", lvl:"C", src:[["NCYSA Registrar Report, Jan 2025","https://www.ncsoccer.org/wp-content/uploads/sites/167/2025/01/Registrar-Report-_AGM-Jan-2025.pdf"],["Georgia Soccer credentials report, Aug 2026","https://www.georgiasoccer.org/wp-content/uploads/sites/175/2026/08/26-SAGM-credentials-report_080126.pdf"],["Indiana Soccer President's Report 2023-24","https://soccerindiana.org/wp-content/uploads/sites/173/2025/01/2023-2024-Presidents-Report.pdf"]] },
    { keys:["released mid-season","re-roster","rerostered","switch clubs","change clubs","club pass","dual rostered","play up","guest play","move clubs","left their club"], h:"How many players change clubs during a season?", body:"North Carolina's registrar logs it. In the 2024-25 season, 529 competitive and academy players (1.6 of 100) were released by their association mid-season and 336 (1.0 of 100) re-rostered with a new one; 570 moved between teams inside their club; 961 were dual-rostered and 3,079 used a club pass to play up or across teams (5 of 100 of all registered players). This is the only published, player-level movement log found so far at any state association, and it covers a single state's in-season moves, not the tryout window where most movement happens.", lvl:"B", src:[["NCYSA Registrar Report, Jan 2025","https://www.ncsoccer.org/wp-content/uploads/sites/167/2025/01/Registrar-Report-_AGM-Jan-2025.pdf"]] },
    { keys:["whole system","ecosystem cost","total cost","pay-to-play","pay to play","federation budget","us soccer budget","u.s. soccer revenue","how much money"], h:"What does the whole youth system cost, and who could pay?", body:"Families spend about $1,188 a year on soccer (Aspen, 2022 data) and roughly 4 million youth players are registered, so the system runs on something like $4 to 5 billion of family money a year. U.S. Soccer's entire budget was $264 million of revenue and $262 million of expenses in fiscal 2025, about 5 cents on every dollar families spend. Nobody is in a position to make the whole thing free.", lvl:"C", src:[["U.S. Soccer FY2025 audited financial statements","https://www.ussoccer.com/governance/financial-information"],["Aspen cost data via Centro","https://withcentro.com/blog/us-youth-soccer-participation-statistics-2026"],["Aspen State of Play 2025","https://projectplay.org/state-of-play-2025/participation-trends"]] },
    { keys:["quit","drop out","dropout","stop playing","retention","leave the game","by age 14","quit by"], h:"When do kids stop playing?", body:"Soccer draws 21 of 100 six-year-olds, then loses share every year after. U.S. Soccer's own figure is that around 70 of 100 have quit by age 14, and almost half of 9 to 11 year olds say they are likely to quit within a year. Nobody counts the reason at the moment it happens; that is what the season check-in on this site measures.", lvl:"B", src:[["U.S. Soccer: Grow the Game","https://www.ussoccer.com/ourvision/grow-the-game"],["SFIA data via Aspen / YSBR 2025","https://youthsportsbusinessreport.com/?p=29713"],["Aspen State of Play 2025","https://projectplay.org/state-of-play-2025/participation-trends"]] },
    { keys:["referee","referees","officiating","officials"], h:"How many referees are there?", body:"About 126,000 U.S. Soccer referee licenses in 2024, almost all grassroots. Secondhand figure from a State Referee Committee workshop slide; no source links referees to a playing history.", lvl:"C", src:[["Referee workforce figure","https://redlib.hyperreal.coffee/r/Referees/comments/1jdllsg/total_us_referee_workforce_numbers"]] },
    { keys:["adult league","usasa","sunday league","registered adults"], h:"How many adults play in registered leagues?", body:"229,698 USASA registrations in 2024, plus 22,003 through USSSA. Against about 11 million adult outdoor players, registered league play is about 2 of 100.", lvl:"B", src:[["USASA 2024 registrations","https://usadultsoccer.com/wp-content/uploads/2025/02/2025-AGM-Voting-Report-with-2024-numbers.pdf"]] }
  ];
  /* synonyms -> place ids. Longer phrases first. */
  const SYN = [
    ["high school varsity","recruit"],["high school","recruit"],["hs ","recruit"],["varsity","recruit"],
    ["division i","divisions"],["division 1","divisions"],["d1","divisions"],["d2","divisions"],["d3","divisions"],["ncaa","divisions"],["college soccer","divisions"],["play in college","divisions"],["college","divisions"],["naia","divisions"],["university","divisions"],
    ["walk-on","walkon"],["walk on","walkon"],["transfer","transfer"],["intramural","clubintra"],["college club","clubintra"],["degree","degree"],["graduate","degree"],
    ["superdraft","draft"],["drafted","draft"],["draft","draft"],["pro trial","draft"],
    ["mls next pro","pro"],["first team","pro"],["homegrown","pro"],["pro contract","pro"],["go pro","pro"],["turn pro","pro"],["professional","pro"],["mls","pro"],["nwsl","pro"],["pro","pro"],
    ["academy","academy"],["mls next","academy"],["ecnl","academy"],["girls academy","academy"],
    ["scholarship","scholar"],["released","released"],["cut from","notpicked"],["get cut","notpicked"],["got cut","notpicked"],["not picked","notpicked"],["not selected","notpicked"],["don't make","notpicked"],["dont make","notpicked"],["tryout","g3"],["try out","g3"],["selection","choose"],
    ["acl","injury"],["injured","injury"],["injury","injury"],["injuries","injury"],
    ["money runs out","money"],["can't afford","money"],["pay-to-play","money"],["pay to play","money"],["cost","money"],["afford","money"],["unwelcome","burnout"],["welcome","burnout"],
    ["geography","geo"],["distance","geo"],["drive","geo"],["burnout","burnout"],["burn out","burnout"],["quit","g4"],["quitting","g4"],["drop out","g4"],["dropout","g4"],["stop playing","g4"],["stopped playing","g4"],["leave the game","g4"],["way back","g4"],
    ["sunday league","sunday"],["adult league","sunday"],["adult soccer","sunday"],["adults","sunday",1],["adult","sunday",1],["pickup","pickup"],["pick-up","pickup"],["futsal","futsal"],["over-30","masters"],["over 30","masters"],["masters","masters"],["walking soccer","masters"],
    ["semi-pro","semipro"],["semi pro","semipro"],["semipro","semipro"],["usl","semipro"],["npsl","semipro"],["upsl","semipro"],
    ["coach","coaching"],["coaching","coaching"],["referee","referee"],["ref ","referee"],["scout","scouting"],["agent","agency"],["analyst","analysis"],["analytics","analysis"],["media","media"],["club operations","clubops"],["own a club","owner"],["owner","owner"],["league office","league"],["federation","league"],
    ["recreational","play"],["rec soccer","play"],["rec ","play"],["recreation","play"],["travel","test"],["travel team","test"],["travel soccer","test"],["select team","test"],["classic","test"],["play for fun","play"],["kids","play",1],["children","play",1],["youth","play",1],["players","play",1],["learn","learn"],["training","learn"],["development","learn"],["developing","learn"],["selection","choose"],["tryouts","g3"],["competing","test"],["compete","test"],["competition","test"],["competitive","test"],["keeps score","test"],["games that count","test"],["club soccer","choose"],["club team","choose"],["pathway","bridge"]
  ];
  const ASK_EXAMPLES = ["What percentage of high school players play in college?","How many drafted players make MLS?","Academy vs high school: which road reaches pro?","How many kids come back after an ACL injury?","What happens to kids who get cut?","How many adults still play?"];

  function parseAsk(q){
    const s = " " + q.toLowerCase().replace(/[?!.,;:()]/g," ").replace(/\s+/g," ") + " ";
    const hits = []; // [pos, id]
    const used = [];
    SYN.forEach(([k,id,weak]) => { let i = s.indexOf(" " + k); if(i<0) i = s.indexOf(k); if(i<0) return; if(used.some(([a,b]) => i < b && i + k.length > a)) return; used.push([i, i+k.length]); hits.push([i,id,!!weak]); });
    hits.sort((a,b)=>a[0]-b[0]);
    // generic words (kids, adults, players) only count when nothing specific was named
    const strong = hits.filter(h => !h[2]); const use = strong.length ? strong : hits;
    const ids = []; use.forEach(([,id]) => { if(!ids.includes(id)) ids.push(id); });
    const fromIdx = s.indexOf(" from "); const compare = /\bvs\b|\bversus\b|\bor\b|\bcompared?\b|\bbetter\b|\bwhich\b/.test(s);
    let origin = null; if(fromIdx >= 0){ const h = use.find(([pos]) => pos > fromIdx); if(h) origin = h[1]; }
    if(!origin){ const ofIdx = s.indexOf(" of "); if(ofIdx >= 0){ const h = use.find(([pos]) => pos > ofIdx); if(h && use.length > 1) origin = h[1]; } }
    return { ids, origin, compare, s };
  }
  // path for a trip: never through the center hub unless it is an endpoint; prefer measured roads when lengths tie
  function tripPath(from, to){
    if(from===to) return [from];
    // roads have a direction (the way the game runs); going against it is allowed but costly, so trips follow the flow
    const cost = (a,b) => { const k = rkey(a,b); if(RARE.has(k)) return 6; if(k === rkey("notpicked","recruit")) return 2.5; const t = T[k]; const rev = t && t.dir === 1 && t.a !== a; const base = EVK[k] ? 0.9 : 1; return rev ? base + 7 : base; };
    const dist = { [from]:0 }, prev = {}, seen = new Set(); const q = [from];
    while(q.length){ q.sort((a,b) => dist[a]-dist[b]); const cur = q.shift(); if(seen.has(cur)) continue; seen.add(cur); if(cur===to) break;
      for(const nx of (adj[cur]||[])){ if(nx==="you" && nx!==to) continue; const d = dist[cur] + cost(cur,nx); if(dist[nx]==null || d < dist[nx]){ dist[nx] = d; prev[nx] = cur; if(!seen.has(nx)) q.push(nx); } } }
    if(dist[to]==null) return null; const path=[to]; let p=prev[to]; while(p){ path.unshift(p); p=prev[p]; } return path;
  }
  const roadsTouching = (id) => Object.keys(EVK).filter(k => k.split("|").includes(id));
  const unknownTouching = (id) => Object.keys(roadGeom).filter(k => k.split("|").includes(id) && !EVK[k] && T[k]);
  function findAnswers(q){
    const P = parseAsk(q); const out = { roads:[], facts:[], unknown:[], ids:P.ids };
    FACTS.forEach(f => { if(f.keys.some(k => P.s.includes(k))) out.facts.push(f); });
    const ids = P.ids; const add = (arr,k) => { if(!arr.includes(k)) arr.push(k); };
    if(ids.length >= 2 && !P.compare){
      // a trip: walk the map between each pair of places in the order they were named, leg by leg
      out.chain = [];
      for(let i=0;i<ids.length-1;i++){ const path = tripPath(ids[i], ids[i+1]); if(!path) continue; for(let k=1;k<path.length;k++){ const key = rkey(path[k-1], path[k]); if(!out.chain.some(c => c.k===key)) out.chain.push({ k:key, from:path[k-1], to:path[k], ev: !!EVK[key] }); } }
      if(out.chain.length > 1 || (out.chain.length === 1 && !out.chain[0].ev)){ return out; }
      out.chain = null;
      for(let i=0;i<ids.length;i++) for(let j=i+1;j<ids.length;j++){ const k = rkey(ids[i], ids[j]); if(EVK[k]) add(out.roads,k); else if(roadGeom[k]) add(out.unknown,k); }
      if(out.roads.length === 0){ ids.forEach(a => roadsTouching(a).forEach(k => add(out.roads,k))); }
      ids.forEach(a => { if(!roadsTouching(a).length) unknownTouching(a).slice(0,4).forEach(k => add(out.unknown,k)); });
    } else if(ids.length >= 2){
      for(let i=0;i<ids.length;i++) for(let j=i+1;j<ids.length;j++){ const k = rkey(ids[i], ids[j]); if(EVK[k]) add(out.roads,k); else if(roadGeom[k]) add(out.unknown,k); }
      ids.forEach(a => roadsTouching(a).forEach(k => add(out.roads,k)));
      ids.forEach(a => { if(!roadsTouching(a).length) unknownTouching(a).slice(0,4).forEach(k => add(out.unknown,k)); });
    } else if(ids.length === 1){
      roadsTouching(ids[0]).forEach(k => add(out.roads,k));
      if(!out.roads.length) unknownTouching(ids[0]).slice(0,6).forEach(k => add(out.unknown,k));
    }
    return out;
  }
  const fmtRate = window.fmtRate = (v) => v < 1 ? (v < 0.1 ? "under 0.1" : v.toFixed(1)) : (v >= 10 ? Math.round(v) : (Math.round(v*10)/10)).toString();
  function evCard(k, highlight){
    const e = EVK[k]; const A = byId[e.from], B = byId[e.to];
    let big = "", bar = "";
    if(e.rate != null){ big = `<div class="big">${fmtRate(e.rate)}<small>of 100 ${e.pop}</small></div><div class="bar"><i style="width:${Math.min(100,e.rate)}%"></i></div>`; }
    else if(e.men != null){ big = `<div class="big">${fmtRate(e.men)} <small>of 100 boys</small> &nbsp; ${fmtRate(e.women)} <small>of 100 girls</small></div><div class="bar"><i style="width:${Math.min(100,e.men)}%"></i></div><div class="bar"><i style="width:${Math.min(100,e.women)}%"></i></div>`; }
    else if(e.range){ big = `<div class="big">${fmtRate(e.range[0])} to ${fmtRate(e.range[1])}<small>of 100 ${e.pop}</small></div><div class="bar"><i class="rng" style="width:${Math.min(100,e.range[1])}%"></i></div>`; }
    else if(e.trend){ big = `<div class="big" style="font-size:20px">${e.trend}</div>`; }
    const srcs = e.src.map(([t,u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(" · ");
    return `<div class="ans${highlight?" hi":""}"><h3>${A.t} → ${B.t}<span class="lvl ${e.lvl}">${e.lvl}</span></h3>${big}<p style="margin:6px 0 4px;font-size:14px;line-height:1.5">${e.line}</p><div class="meta">${e.note ? e.note + "<br>" : ""}Period: ${e.period}. Sources: ${srcs}</div><button class="go" data-road="${k}">Show this road on the map →</button></div>`;
  }
  const RARE_K = rkey("learn","bridge"), RARE_K2 = rkey("test","choose"); const RARE = new Set([RARE_K, RARE_K2]);
  function unknownCard(k){
    const g = roadGeom[k]; const A = byId[g.a], B = byId[g.b];
    if(k === rkey("notpicked","recruit")) return `<div class="ans unknown"><h3>Not Picked → The Recruiting Gate<span class="lvl D">D</span></h3><p style="margin:6px 0 4px;font-size:14px;line-height:1.5">The high-school-only road. A player who was not picked by a club keeps playing for the school and is still seen by college coaches. It happens, and it is the thinner road: most college players come through a travel club or an academy first. Nobody counts the split.</p><button class="go" data-road="${k}">Show this road on the map →</button></div>`;
    if(k === RARE_K2) return `<div class="ans unknown"><h3>TEST → CHOOSE<span class="lvl D">D</span></h3><p style="margin:6px 0 4px;font-size:14px;line-height:1.5"><b>Rare.</b> An advanced player is pulled into a selection stretch straight from competition, with no development program in between: a tryout or ID event asks the question before any training block has been done. The usual road runs through Development first. Nobody counts how often the skip happens; it is drawn thin and dashed for that reason.</p><button class="go" data-road="${k}">Show this road on the map →</button></div>`;
    if(k === RARE_K) return `<div class="ans unknown"><h3>LEARN → PATHWAY<span class="lvl D">D</span></h3><p style="margin:6px 0 4px;font-size:14px;line-height:1.5"><b>Rare.</b> An advanced player is backed straight out of training, with no selection event in between: a club or academy decides to invest before any tryout asks the question. The usual road runs through Selection, where skills are tested under rising pressure first. Nobody counts how often the skip happens; it is drawn thin and dashed for that reason.</p><button class="go" data-road="${k}">Show this road on the map →</button></div>`;
    return `<div class="ans unknown"><h3>${A.t} → ${B.t}<span class="lvl D">D</span></h3><p style="margin:6px 0 4px;font-size:14px;line-height:1.5">Nobody has measured this road. Every organization counts the people inside its own walls once a year; nothing follows a player across. It stays open on the map. The season check-in on this site is the instrument that measures it.</p><button class="go" data-road="${k}">Show this road on the map →</button></div>`;
  }
  function factCard(f){ const srcs = f.src.map(([t,u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(" · "); return `<div class="ans"><h3>${f.h}<span class="lvl ${f.lvl}">${f.lvl}</span></h3><p style="margin:6px 0 4px;font-size:14px;line-height:1.5">${f.body}</p><div class="meta">Sources: ${srcs}</div></div>`; }
  function legsHtml(legs){
    return `<div class="legs">${legs.map((l,i) => { const A = byId[l.from], B = byId[l.to]; const e = EVK[l.k]; const v = e ? (e.rate!=null ? fmtRate(e.rate)+" of 100" : e.men!=null ? fmtRate(e.men)+" / "+fmtRate(e.women)+" of 100" : e.range ? fmtRate(e.range[0])+" to "+fmtRate(e.range[1])+" of 100" : "trend") : "not measured"; return `<div class="leg ${e?"":"dark"}"><i>${i+1}</i><div><b>${A.t} → ${B.t}</b><span>${v}</span></div><span class="lvl ${e?e.lvl:"D"}">${e?e.lvl:"D"}</span></div>`; }).join("")}</div>`;
  }
  const LEVELS_NOTE = `<p style="font-size:12px;color:var(--muted);margin-top:10px">Levels: A observed cohort · B published counts · C modeled with stated assumptions · D unknown. Heavy traffic is not a better road. Group numbers do not predict one person.</p>`;
  function parserAnswer(q, note){
    q = (q||"").trim(); if(!q) return; Snd.tick && Snd.tick();
    const r = findAnswers(q);
    card.style.setProperty("--c", "#9ccfff"); $("#crumb").textContent = "Ask the map";
    let html = `<h2 style="font-size:20px">${q.replace(/</g,"&lt;")}</h2>`;
    if(note) html += `<p class="fallnote">${note}</p>`;
    const n = r.roads.length + r.facts.length;
    if(r.chain){
      const legs = r.chain, m = legs.filter(l => l.ev).length, u = legs.length - m;
      html += `<p class="short">That trip is ${legs.length} road${legs.length>1?"s":""} on the map. ${m} ${m===1?"has":"have"} a number, ${u} ${u===1?"has":"have"} never been measured. ${u ? "The legs cannot be multiplied into one figure: each measured one counts a different group of people, and the dark ones are dark." : ""}</p>`;
      html += legsHtml(legs);
      r.facts.forEach(f => html += factCard(f));
      legs.forEach(l => { html += l.ev ? evCard(l.k, false) : unknownCard(l.k); });
      const skipH = `<h4 style="margin:14px 0 6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">The rare skip</h4>`;
      if(r.ids.includes("learn") && r.ids.includes("bridge") && !legs.some(l => l.k === RARE_K)) html += skipH + unknownCard(RARE_K);
      if(r.ids.includes("test") && r.ids.includes("choose") && !legs.some(l => l.k === RARE_K2)) html += skipH + unknownCard(RARE_K2);
      html += LEVELS_NOTE;
    } else if(!n && !r.unknown.length){
      html += `<p class="short">I couldn't match that to a place on the map. Try naming two places, like high school and college, or academy and pro.</p><div class="sec"><h4>Try one of these</h4>${chipsFor(dotPos()).map(x => `<button class="go" data-q="${x}" style="display:block;text-align:left;margin:4px 0">${x}</button>`).join("")}</div>`;
    } else {
      if(r.roads.length > 1) html += `<p class="short">${r.roads.length} measured roads match. Each number is "of 100" of the named group, with its evidence level.</p>`;
      // a direct question (one place or none) leads with the matching fact; a road question leads with the roads
      if(r.facts.length && r.ids.length < 2){ r.facts.forEach(f => html += factCard(f)); r.roads.forEach(k => html += evCard(k, false)); }
      else { r.roads.forEach((k,i) => html += evCard(k, i===0)); r.facts.forEach(f => html += factCard(f)); }
      r.unknown.forEach(k => html += unknownCard(k));
      html += LEVELS_NOTE;
    }
    mountAnswer(withThread(html)); thread.unshift(html);
    lightAnswer(r.chain ? r.chain.map(l => l.k) : r.roads.concat(r.unknown));
    if(typeof track==="function") track("ask", { q: q.slice(0,120), roads: r.roads.length, facts: r.facts.length, unknown: r.unknown.length, via: note ? "fallback" : "parser" });
    const more = chipsFor(dotPos(), q).slice(0,2); if(more.length){ const d = document.createElement("div"); d.className = "sec jfrom"; d.innerHTML = `<div class="askh">Keep going</div><div class="chips">${more.map(x => `<button type="button" data-q="${x}">${x}</button>`).join("")}</div>`; cardBody.appendChild(d); d.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { $("#askIn").value = b.dataset.q; lastQ = b.dataset.q; if(typeof track==="function") track("ask_chip", { q: b.dataset.q.slice(0,80), pos: dotPos(), where:"followup" }); answer(b.dataset.q); })); }
  }
  function mountAnswer(html){
    cardBody.innerHTML = html; cardBody.scrollTop = 0;
    cardBody.querySelectorAll("[data-road]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.road; const g = roadGeom[k]; if(!g) return; flyTo((g.ax+g.bx)/2, (g.ay+g.by)/2, Math.max(state.zoom, 0.7)); openRoad(k); }));
    cardBody.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { $("#askIn").value = b.dataset.q; answer(b.dataset.q); }));
    card.classList.add("open"); document.body.classList.add("cardopen");
  }

  /* ----- Ask the map, answered by a model bound to the registry; the parser is the fallback ----- */
  const AI = { on: true, url: SJ.url + "/functions/v1/ask-map", busy: false };
  const thread = []; // earlier answers in this session, newest first
  function withThread(html){ const old = thread.slice(0, 4); const out = html + (old.length ? `<details class="thread"><summary>Earlier answers (${old.length}) ▾</summary>${old.map(h => `<div class="old">${h}</div>`).join("")}</details>` : ""); return out; }
  function lightAnswer(keys){ document.querySelectorAll("#roads path.road.show").forEach(p => p.classList.remove("show")); keys.forEach(k => { if(paths[k]) paths[k].classList.add("show"); }); }
  function thinkingCard(q){
    card.style.setProperty("--c", "#9ccfff"); $("#crumb").textContent = "Ask the map";
    mountAnswer(`<h2 style="font-size:20px">${q.replace(/</g,"&lt;")}</h2><p class="short thinking"><span class="think"><i></i><i></i><i></i></span> Reading the map…</p>`);
  }
  function renderAI(q, a){
    card.style.setProperty("--c", "#9ccfff"); $("#crumb").textContent = "Ask the map";
    let html = `<h2 style="font-size:20px">${q.replace(/</g,"&lt;")}</h2>`;
    html += `<p class="short">${String(a.text||"").replace(/</g,"&lt;")}</p>`;
    let legs = null;
    if(!a.trip && !a.off_map && /\b(to|into|through)\b|->|→/i.test(q)){ const P = parseAsk(q); if(P.ids.length === 2 && !P.compare && P.ids[0] !== P.ids[1]) a.trip = { from: P.ids[0], to: P.ids[1] }; }
    if(a.trip && byId[a.trip.from] && byId[a.trip.to]){ const path = tripPath(a.trip.from, a.trip.to); if(path && path.length > 1){ legs = []; for(let k=1;k<path.length;k++){ const key = rkey(path[k-1], path[k]); legs.push({ k:key, from:path[k-1], to:path[k], ev: !!EVK[key] }); } } }
    if(legs){ const m = legs.filter(l => l.ev).length, u = legs.length - m; html += `<p class="short" style="font-size:13px;color:var(--muted)">That trip is ${legs.length} road${legs.length>1?"s":""} on the map. ${m} ${m===1?"has":"have"} a number, ${u} ${u===1?"has":"have"} never been measured.</p>` + legsHtml(legs); }
    const shown = new Set();
    if(legs){ legs.forEach(l => { if(shown.has(l.k)) return; shown.add(l.k); html += l.ev ? evCard(l.k, false) : unknownCard(l.k); }); (a.roads||[]).forEach(k => { if(shown.has(k) || !EVK[k]) return; shown.add(k); html += evCard(k, false); }); }
    else (a.roads||[]).forEach((k,i) => { if(shown.has(k)) return; shown.add(k); html += EVK[k] ? evCard(k, i===0) : (roadGeom[k] ? unknownCard(k) : ""); });
    (a.facts||[]).forEach(id => { const f = FACTS[Number(String(id).replace(/^f/,""))]; if(f) html += factCard(f); });
    if(a.place && byId[a.place] && !a.off_map){ const n = byId[a.place]; html += `<div class="sec"><h4>Where this sits on the map</h4><div class="roads"><button data-go="${a.place}" style="--rc:${n.c||REGIONS[n.r].color}"><i></i>${n.t}</button></div></div>`; }
    if(a.off_map && a.place && byId[a.place]){ const n = byId[a.place]; html += `<div class="sec"><h4>Nearest place on the map</h4><div class="roads"><button data-go="${a.place}" style="--rc:${n.c||REGIONS[n.r].color}"><i></i>${n.t}</button></div></div>`; }
    if(a.followups && a.followups.length) html += `<div class="sec jfrom"><div class="askh">Keep going</div><div class="chips">${a.followups.map(x => `<button type="button" data-q="${String(x).replace(/"/g,"&quot;")}">${String(x).replace(/</g,"&lt;")}</button>`).join("")}</div></div>`;
    html += LEVELS_NOTE;
    html += `<p style="font-size:11px;color:var(--muted);margin-top:4px">Answered from the map's own registry. The map picks which roads and facts fit the question; every number comes from a cited source on the map. If it got the question wrong, try naming two places.</p>`;
    mountAnswer(withThread(html)); thread.unshift(html);
    cardBody.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => openNode(b.dataset.go)));
    lightAnswer((legs ? legs.map(l => l.k) : []).concat(a.roads||[]));
    if(typeof track==="function") track("ask", { q: q.slice(0,120), roads: (a.roads||[]).length, facts: (a.facts||[]).length, via: a.cached ? "ai-cache" : "ai", off: !!a.off_map });
  }
  async function answer(q){
    q = (q||"").trim(); if(!q) return;
    if(!AI.on || AI.busy) return parserAnswer(q);
    AI.busy = true; thinkingCard(q); lastQ = q;
    try{
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
      const r = await fetch(AI.url, { method:"POST", headers:{ "content-type":"application/json" }, body: JSON.stringify({ q, pos: dotPos(), dec: window.sjAskFork || undefined }), signal: ctl.signal }); clearTimeout(t);
      const j = await r.json(); if(!r.ok || j.error) throw new Error(j.error || r.status);
      renderAI(q, j); refreshChips();
    }catch(e){ const why = String(e && e.message || e); parserAnswer(q, why.includes("abort") ? "The smart answer didn't come back in time, so this is the word match. Try again in a moment." : "The smart answer isn't available right now, so this is the word match."); if(typeof track==="function") track("ask_fallback", { q: q.slice(0,80), why: why.slice(0,40) }); }
    finally{ AI.busy = false; }
  }
  $("#askForm").addEventListener("submit", e => { e.preventDefault(); if($("#askIn").value.trim()) sjCount.hit("asked"); answer($("#askIn").value); }); window.sjAskNow = answer;
  AI.on = true;
  { const c = document.createElement("div"); c.id = "askCtx"; $("#ask").appendChild(c); }
  /* a saved fork rides along with the question, as three place ids and nothing else */
  window.sjAskFork = null;
  { const f = document.createElement("div"); f.id = "askFork"; $("#ask").insertBefore(f, $("#askChips")); }
  window.sjAskAbout = function(d){ const c = $("#askFork"); if(!d){ window.sjAskFork = null; c.innerHTML = ""; c.classList.remove("on"); return; }
    window.sjAskFork = { cur: d.currentNodeId, a: d.roadA.targetNodeId, b: d.roadB.targetNodeId };
    const A = byId[d.roadA.targetNodeId], B = byId[d.roadB.targetNodeId];
    c.innerHTML = `<span class="afk"><b>Asking about your fork</b> ${(d.roadA.customLabel || (A && A.t) || "").replace(/</g,"&lt;")} vs ${(d.roadB.customLabel || (B && B.t) || "").replace(/</g,"&lt;")} <button type="button" aria-label="Stop asking about this fork">×</button></span>`;
    c.classList.add("on"); c.querySelector("button").onclick = () => sjAskAbout(null);
    const i = $("#askIn"); i.placeholder = "Ask about this fork: what breaks first on each road?"; i.focus(); };
  /* the suggestions sit over the Field: show them briefly, then only while the box has focus */
  (function(){ let t = 0; const quiet = () => document.body.classList.add("askquiet"); const wake = (ms) => { document.body.classList.remove("askquiet"); clearTimeout(t); if(ms) t = setTimeout(quiet, ms); };
    const inp = $("#askIn"); inp.addEventListener("focus", () => wake(0)); inp.addEventListener("blur", () => { clearTimeout(t); t = setTimeout(quiet, 1200); });
    $("#ask").addEventListener("pointerenter", () => { if(!isMobile()) wake(0); }); $("#ask").addEventListener("pointerleave", () => { if(!isMobile() && document.activeElement !== inp) wake(1500); });
    $("#scene").addEventListener("pointerdown", () => { if(document.activeElement !== inp) quiet(); }, { passive: true });
    wake(7000); })();
  window.sjAskCtx = function(){ const el = $("#askCtx"); if(!el) return; const j = state.journey; if(!(j && j.derived && byId[j.derived.pos])){ document.body.classList.remove("hasdot"); return; } const a = j.answers, n = byId[j.derived.pos]; const who = { player:"Player", parent:"Parent", coach:"Coach", club:"Club" }[a.who] || "You"; el.innerHTML = `Asking as <b>${who}</b> · age <b>${a.age}</b> · at <b>${n.t}</b>. Answers use that.`; document.body.classList.add("hasdot"); };
  window.sjAskCtx();
  /* ----- questions that know where the dot is ----- */
  const Q = {
    hs2col:"What percentage of high school players play in college?", draft:"How many drafted players make MLS?", acadVsHs:"Academy vs high school: which road reaches pro?",
    acl:"How many kids come back after an ACL injury?", cut:"What happens to kids who get cut?", adults:"How many adults still play?",
    quit:"When do kids quit soccer?", track:"Does anyone track players moving between the five functions?", split:"Of 100 registered players, how many are in rec vs travel?",
    cost:"What does youth soccer cost?", refs:"How many referees are there?", hsCount:"How many play high school soccer?",
    clubs:"How many players change clubs mid-season?", mlsnext:"How many MLS NEXT players are there?", scholar:"How many high school players get a scholarship?",
    leagues:"How many adults play in registered leagues?", ncaa:"How many NCAA players are there?", ages:"At what age does each function usually start?"
  };
  const REGION_Q = { field:["ages","quit","split","track"], college:["hs2col","scholar","ncaa","hsCount"], backed:["draft","acadVsHs","mlsnext","track"], cross:["cut","acl","cost","quit"], adult:["adults","leagues","quit","track"], work:["refs","track","hsCount","clubs"], lens:["track","split","quit","cost"], beyond:["track","quit","adults","cost"] };
  const NODE_Q = { play:["ages","split","quit"], test:["ages","split","clubs"], learn:["ages","acadVsHs","mlsnext"], choose:["cut","ages","acadVsHs"], g1:["ages","split","quit"], g2:["ages","clubs","acadVsHs"], g3:["ages","cut","acadVsHs"], g4:["quit","cut","adults"], bridge:["draft","hs2col","acadVsHs"], notpicked:["cut","quit","adults"], injury:["acl","quit","cost"], money:["cost","quit","split"], burnout:["quit","cut","adults"], geo:["cost","quit","split"], recruit:["hs2col","scholar","hsCount"], divisions:["hs2col","ncaa","draft"], scholar:["scholar","hs2col","ncaa"], academy:["mlsnext","acadVsHs","draft"], pro:["draft","acadVsHs","mlsnext"], draft:["draft","hs2col","acadVsHs"], released:["cut","acadVsHs","adults"], semipro:["draft","adults","leagues"], sunday:["leagues","adults","quit"], pickup:["adults","quit","cost"], masters:["adults","leagues","refs"], referee:["refs","track","adults"], coaching:["refs","track","quit"] };
  function chipsFor(id, exclude){ const n = byId[id]; let keys = (NODE_Q[id] || (n && REGION_Q[n.r]) || REGION_Q.field).slice(); REGION_Q.field.forEach(k => { if(!keys.includes(k)) keys.push(k); }); ["track","quit","hs2col","cut"].forEach(k => { if(!keys.includes(k)) keys.push(k); }); return keys.map(k => Q[k]).filter(q => q && q !== exclude).slice(0, 4); }
  const dotPos = () => (state.journey && state.journey.derived && byId[state.journey.derived.pos]) ? state.journey.derived.pos : (state.at || "you");
  let lastQ = "";
  function refreshChips(){ const el = $("#askChips"); if(!el) return; const pos = dotPos(); el.innerHTML = chipsFor(pos, lastQ).map(x => `<button type="button" data-q="${x}">${x}</button>`).join(""); el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { $("#askIn").value = b.dataset.q; lastQ = b.dataset.q; if(typeof track==="function") track("ask_chip", { q: b.dataset.q.slice(0,80), pos, where:"panel" }); answer(b.dataset.q); refreshChips(); })); }
  refreshChips();
  const oneLine = (t) => { if(!t) return ""; t = t.replace(/^No\.\s+/, ""); const re = /[.!?](?=\s|$)/g; let m; while((m = re.exec(t))){ const i = m.index; if(/\b[A-Z]\.[A-Z]$/.test(t.slice(0, i)) || /\b(U\.S|Dr|St|vs|No)$/.test(t.slice(0, i))) continue; return t.slice(0, i+1).replace(/\s*\([^)]*\)\s*\.$/, "."); } return t; };
  function fillFromHere(el, pos){
    if(!el || !byId[pos]) return; const n = byId[pos];
    const all = Object.keys(roadGeom).filter(k => k.split("|").includes(pos)); const measured = all.filter(k => EVK[k]); const dark = all.length - measured.length;
    const ORD = { you:-1, play:0, g1:0.5, test:1, g2:1.5, learn:2, g3:2.5, choose:3, g4:3.2, bridge:4, scholar:5, recruit:5, academy:5, pro:6, draft:6 };
    const ord = (id) => ORD[id] != null ? ORD[id] : (byId[id] && byId[id].r === "cross" ? 3.5 : 7);
    const items = measured.map(k => EVK[k]).sort((a,b) => (ord(a.from) - ord(b.from)) || (ord(a.to) - ord(b.to)) || (a.lvl||"D").localeCompare(b.lvl||"D")).slice(0,3);
    // The Youth Soccer System (Jeremiah White III): five layers, four handoffs, one money flow. Text verbatim from the framework.
    const H = {
      h1:{ tag:"Handoff 1: Recreation to Competition", q:"Does the kid want more?", sub:"The answer comes from the child, not the parent." },
      h2:{ tag:"Handoff 2: Competition to Development", q:"What can the player do in May that they could not in September?", sub:"If nobody can show you, it is competition with a different logo." },
      h3:{ tag:"Handoff 3: Development to Selection", q:"Who is grading, and what are they selling?", sub:"The evidence has to leave the building, or somebody outside it has to be able to check it." },
      h4:{ tag:"Handoff 4: Selection to Pathway", q:"What was measured, and where did the player fall short?", sub:"The narrowest gate should be the most transparent. A no without a reason is not scarcity. It is laziness." },
      val:{ tag:"Layer 5: value appears here", q:"A player signs. A scholarship or a fee moves.", sub:"For most families the top is college, and the family paid to get there." },
      back:{ tag:"Where the system breaks: no way back", q:"Sideways and backward are directions.", sub:"Today the only exit is out, and a player who steps down a layer resets to zero." },
      out:{ tag:"The majority outcome", q:"Most players get selected out. That is not the system failing. That is the system working.", sub:"The system is designed for the few who climb. It has no design for the many who don't. So every exit feels like a fall." },
      cost:{ tag:"Where the system breaks: cost and value never meet", q:"The family pays at every layer. Nothing flows back.", sub:"The value shows up at the last one, and no layer learns from the one above it." },
      dev:{ tag:"Where the system breaks: development is invisible", q:"The family cannot tell what it bought.", sub:"A season that develops a player and one that doesn't cost the same. Nobody can tell them apart from outside." }
    };
    const LAYER = { play:"Recreation gives you the game.", test:"Competition tests you.", learn:"Development changes you.", choose:"Selection sorts you.", bridge:"Pathway invests in what survives." };
    const MONEY = { play:"The family pays almost nothing. It buys the game. The one layer we got right.", test:"The family pays, and the fee jumps. Travel, uniforms, tournaments, a badge. Some of it is real cost. Most of it is the feeling of being on a path.", learn:"The family pays, and the fee cannot be checked. A season that develops a player and one that doesn't cost the same.", choose:"The family pays, and the fee pays for staying. Retention pays this club. Progression pays the next one." };
    const POSH = { play:"h1", g1:"h1", test:"h2", g2:"h2", learn:"h3", g3:"h3", choose:"h4", bridge:"val", g4:"back", notpicked:"out", released:"out", money:"cost", injury:"back", burnout:"back", geo:"cost" };
    const AGES = { play:"Almost everyone enters here, usually at 4 to 7.", g1:"The first tryout usually comes at 8 to 10.", test:"Travel and tryout teams usually start at 8 to 10.", g2:"Training as its own program usually begins around 12 to 13.", learn:"Academies begin at U13, around 12 to 13. Pre-academy programs start earlier.", g3:"The high-stakes window is 13 to 16: academy ID at 13, college contact from 16.", choose:"The high-stakes window is 13 to 16: academy ID at 13, college contact opens June 15 after sophomore year.", bridge:"Academy backing from about 13, college at 18, a first pro contract most often at 16 to 19.", g4:"Most who leave do so by 14." };
    const hk = POSH[pos]; const h = hk ? H[hk] : null;
    let html = h ? `<p class="gq">${LAYER[pos] ? `<em>${LAYER[pos]}</em>` : ""}<i>${h.tag}</i><b>${h.q}</b><span class="sub">${h.sub}</span>${MONEY[pos] ? `<span class="money">${MONEY[pos]}</span>` : ""}${AGES[pos] ? `<small>${AGES[pos]}</small>` : ""}</p>` : "";
    html += `<h4>From here, of 100</h4>`;
    items.forEach(e => { const A = byId[e.from], B = byId[e.to]; const label = e.from === "you" ? "Into " + (B ? B.t : e.to) : (A ? A.t : e.from) + " → " + (B ? B.t : e.to); html += `<button class="fl" data-road="${e.k}"><span class="lvl ${e.lvl||"D"}">${e.lvl||"D"}</span><span><b>${label}.</b> ${oneLine(e.line || e.trend || "")}</span></button>`; });
    if(!items.length){
      const f = FACTS.find(x => x.keys.includes("track")) || FACTS[0]; const q = FACTS.find(x => x.keys.includes("quit"));
      html += `<button class="fl fact" data-q="${Q.track}"><span class="lvl ${f.lvl||"D"}">${f.lvl||"D"}</span><span><b>Nobody counts this road.</b> ${oneLine(f.body)}</span></button>`;
      if(q && (n.r === "field" || n.r === "cross")) html += `<button class="fl fact" data-q="${Q.quit}"><span class="lvl ${q.lvl||"B"}">${q.lvl||"B"}</span><span><b>Quitting is the biggest road on the map.</b> ${oneLine(q.body.slice(q.body.indexOf("U.S. Soccer")))}</span></button>`;
    } else if(n.r === "field" || n.r === "cross"){
      const q = FACTS.find(x => x.keys.includes("quit")); if(q && items.length < 3) html += `<button class="fl fact" data-q="${Q.quit}"><span class="lvl ${q.lvl||"B"}">${q.lvl||"B"}</span><span><b>Quitting is the biggest road on the map.</b> ${oneLine(q.body.slice(q.body.indexOf("U.S. Soccer")))}</span></button>`;
    }
    html += `<p class="roadsum"><b>${all.length}</b> road${all.length===1?"":"s"} lead${all.length===1?"s":""} from here. <b>${measured.length}</b> ${measured.length===1?"has":"have"} a number${dark ? `, <b>${dark}</b> ${dark===1?"has":"have"} never been measured` : ""}. Each number is "of 100" of a named group, not a prediction for one player.</p>`;
    html += `<div class="askh">Ask the map about this spot</div><div class="chips">${chipsFor(pos).slice(0,3).map(x => `<button type="button" data-q="${x}">${x}</button>`).join("")}</div>`;
    el.innerHTML = html;
    el.querySelectorAll("[data-road]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.road; setTraffic(true); const g = roadGeom[k]; if(g) flyTo((g.ax+g.bx)/2, (g.ay+g.by)/2, Math.max(state.zoom, 0.7)); if(typeof track==="function") track("from_here_road", { k, pos }); openRoad(k); }));
    el.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { const q = b.dataset.q; $("#askIn").value = q; lastQ = q; if(typeof track==="function") track("ask_chip", { q: q.slice(0,80), pos, where:"card" }); answer(q); refreshChips(); }));
    if(typeof track==="function") track("from_here", { pos, measured: measured.length, dark });
  }
  window.sjEvidence = { fillFromHere, chipsFor, refreshChips, setTraffic, openRoad, answer };
  window.sjKnowledge = () => ({
    nodes: NODES.map(n => ({ id:n.id, t:n.t, sub:n.sub||"", kind:n.kind||"", region:n.r, type:n.k, s:n.s||"", m:n.m||"" })),
    regions: Object.fromEntries(Object.entries(REGIONS).map(([k,v]) => [k, { name:v.name, sub:v.sub||"" }])),
    roads: ROADS.map(([a,b,f]) => ({ k: rkey(a,b), from:a, to:b, rare: f==="rare", gold: !!f && f!=="rare" })),
    evidence: Object.values(EVK).map(e => ({ k:e.k, from:e.from, to:e.to, lvl:e.lvl, pop:e.pop||"", period:e.period||"", rate:e.rate??null, men:e.men??null, women:e.women??null, range:e.range||null, trend:e.trend||"", line:e.line||"", note:e.note||"", alt:e.alt||null })),
    facts: FACTS.map((f,i) => ({ id:"f"+i, h:f.h, body:f.body, lvl:f.lvl }))
  });
  { const jf = document.getElementById("jfrom"); if(jf && state.journey && state.journey.derived) fillFromHere(jf, state.journey.derived.pos); }
  window.sjAsk = answer;
  Object.keys(EVK).forEach(k => { if(paths[k]) paths[k].classList.add("ev"); });

  // reseed when lite toggles (orientation) and restore preference
  new MutationObserver(() => { if(on) seed(); }).observe(document.body, { attributes:true, attributeFilter:["class"] });
  setMode(tmode);
  if(store.get("sj.traffic", false)) setTraffic(true);
})();
