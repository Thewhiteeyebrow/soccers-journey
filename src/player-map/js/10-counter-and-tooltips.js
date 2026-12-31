/* =====================================================================
   COUNTER (Supabase, anonymous). Three functions exposed: sj_hit, sj_totals, sj_journey.
   If the network is blocked (preview sandbox, offline) the pill stays hidden.
   ===================================================================== */
const SJ = { url: "https://jacakuicfwclkvjzxdgh.supabase.co" };
sjCount.start(SJ.url);
let totals = null;
/* every read or write of the map's own tables goes through one gated function: allowlisted ops, per-visitor limits */
async function sjCall(fn, body){
  const r = await fetch(`${SJ.url}/functions/v1/sj-gate`, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ fn, body: body||{} }) });
  if(!r.ok){ let w = ""; try{ w = (await r.json()).error || ""; }catch(e){} throw new Error((w || fn) + " " + r.status); }
  return r.json();
}
function fmt(n){ return Number(n||0).toLocaleString("en-US"); }
function countUp(el, to, ms=900){ const from = Number((el.textContent||"0").replace(/,/g,""))||0; if(from===to){ el.textContent = fmt(to); return; } const t0 = performance.now(); const step = now => { const t = Math.min(1,(now-t0)/ms); const e = 1-Math.pow(1-t,3); el.textContent = fmt(Math.round(from+(to-from)*e)); if(t<1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function renderTotals(t){
  if(!t) return; totals = t;
  document.querySelectorAll('[data-n="journeys"]').forEach(el => countUp(el, t.journeys));
  const today = $("#counterToday"); if(today) today.textContent = t.journeys_today > 0 ? `· ${fmt(t.journeys_today)} today` : "";
  /* The public count is held back until it is large enough to show. The owner's page has it. */
}
/* Source attribution. First touch wins and sticks to this device: ?ref=ig (link in bio), ?ref=share (a shared card), ?utm_source=... */
const SRC = (() => {
  try{
    const q = new URLSearchParams(location.search); const raw = q.get("ref") || q.get("src") || q.get("utm_source") || "";
    const clean = raw.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 32);
    let src = store.get("sj.src", null);
    if(clean && !src){ src = clean; store.set("sj.src", src); }
    if(q.has("ref") || q.has("src") || q.has("utm_source")){ ["ref","src","utm_source","utm_medium","utm_campaign"].forEach(k => q.delete(k)); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); }
    return { first: src || "direct", visit: clean || src || "direct" };
  }catch(e){ return { first:"direct", visit:"direct" }; }
})();
(async () => { try{ const key = "sj.hit." + new Date().toISOString().slice(0,10); const already = store.get(key, false); let t; if(already) t = await sjCall("sj_totals"); else { try{ t = await sjCall("sj_hit", { src: SRC.visit }); }catch(e){ t = await sjCall("sj_hit"); } } if(!already) store.set(key, true); renderTotals(t); }catch(e){ /* stay hidden */ } })();
async function recordJourney(a, pos){ try{ const t = await sjCall("sj_journey", { a: Object.assign({}, a, { pos, src: SRC.first }) }); renderTotals(t); if(state.journey) { state.journey.n = t.journeys; persist(); } }catch(e){} }

/* ---------- tooltips (hover and keyboard focus; hidden on touch devices) ---------- */
(function(){
  const tip = $("#tip"); let timer = null;
  function labelOf(el){ if(el.title){ el.dataset.tip = el.title; el.removeAttribute("title"); } return el.dataset.tip || ""; }
  function show(el){
    const text = labelOf(el); if(!text) return;
    tip.textContent = text; tip.className = "";
    const r = el.getBoundingClientRect(); tip.style.left = "0px"; tip.style.top = "0px"; tip.classList.add("on");
    const w = tip.offsetWidth, h = tip.offsetHeight; let x, y, cls;
    if(r.right > innerWidth - 160){ cls = "left"; x = r.left - w - 10; y = r.top + r.height/2 - h/2; }
    else if(r.top < 120){ cls = "below"; x = r.left + r.width/2 - w/2; y = r.bottom + 10; }
    else { cls = "above"; x = r.left + r.width/2 - w/2; y = r.top - h - 10; }
    x = Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(8, Math.min(innerHeight - h - 8, y));
    tip.style.left = x + "px"; tip.style.top = y + "px"; tip.classList.add(cls);
  }
  function hide(){ clearTimeout(timer); tip.classList.remove("on"); }
  document.querySelectorAll("#hud .btn.icon, #viewtools .btn.icon, #carry, #lens .seg button").forEach(el => {
    if(el.matches("#lens .seg button")) el.dataset.tip = "See every card as the " + el.textContent.toLowerCase();
    if(el.id === "carry") el.dataset.tip = "Your passport. Tap to open it";
    el.addEventListener("mouseenter", () => { clearTimeout(timer); timer = setTimeout(() => show(el), 140); });
    el.addEventListener("mouseleave", hide); el.addEventListener("mousedown", hide);
    el.addEventListener("focus", () => show(el)); el.addEventListener("blur", hide);
  });
  addEventListener("scroll", hide, true);
})();

