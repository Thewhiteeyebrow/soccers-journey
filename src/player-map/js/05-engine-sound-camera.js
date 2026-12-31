/* =====================================================================
   ENGINE
   ===================================================================== */
const $ = s => document.querySelector(s);
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const ATTR = Object.fromEntries(ATTRS.map(a => [a.id, a]));
const isMobile = () => matchMedia("(max-width:760px)").matches;
/* touch device (iPhone, Android, iPad incl. iPadOS desktop-mode UA): canvas renderer + tighter zoom, any screen width */
const PHONE = /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const roadGeom = {}, adj = {};
const rkey = (a,b) => a < b ? a+"|"+b : b+"|"+a;

const state = {
  tilt: isMobile() ? 44 : 52, zoom: isMobile() ? 0.49 : 0.62, px: 0, py: 0,
  visited: new Set(), attrs: new Set(), path: [], pov: "player", sound: true, hist: [], current: null, flat: false, at: "you", trail: [], trailOn: true, journey: null
};
document.addEventListener("keydown", e => { if(e.key === "Tab") window.__kbd = true; }); document.addEventListener("mousedown", () => { window.__kbd = false; });
const store = {
  get(k, d){ try{ const v = localStorage.getItem("wholemap."+k); return v==null? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("wholemap."+k, JSON.stringify(v)); }catch(e){} }
};

/* ---------- sound ---------- */
const Snd = {
  ctx: null,
  ensure(){ if(!state.sound) return null; try{ if(!this.ctx) this.ctx = new (window.AudioContext||window.webkitAudioContext)(); if(this.ctx.state==="suspended") this.ctx.resume(); return this.ctx; }catch(e){ return null; } },
  g(ctx, t, a, peak, d){ const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t+a); g.gain.exponentialRampToValueAtTime(0.0001, t+a+d); g.connect(ctx.destination); return g; },
  click(){ const c=this.ensure(); if(!c) return; const t=c.currentTime;
    const o=c.createOscillator(); o.type="sine"; o.frequency.setValueAtTime(190,t); o.frequency.exponentialRampToValueAtTime(55,t+0.09);
    o.connect(this.g(c,t,0.003,0.55,0.11)); o.start(t); o.stop(t+0.14);
    const n=c.createBufferSource(); const b=c.createBuffer(1, c.sampleRate*0.03, c.sampleRate); const d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
    n.buffer=b; const f=c.createBiquadFilter(); f.type="bandpass"; f.frequency.value=2600; f.Q.value=1.2; n.connect(f); f.connect(this.g(c,t,0.001,0.5,0.03)); n.start(t); },
  step(){ const c=this.ensure(); if(!c) return; const t=c.currentTime; const o=c.createOscillator(); o.type="sine"; o.frequency.setValueAtTime(420,t); o.frequency.exponentialRampToValueAtTime(240,t+0.08); o.connect(this.g(c,t,0.004,0.16,0.09)); o.start(t); o.stop(t+0.12); },
  tick(){ const c=this.ensure(); if(!c) return; const t=c.currentTime; const o=c.createOscillator(); o.type="triangle"; o.frequency.value=1800; o.connect(this.g(c,t,0.001,0.06,0.025)); o.start(t); o.stop(t+0.04); },
  tone(f, dur=0.45){ const c=this.ensure(); if(!c) return; const t=c.currentTime;
    const o=c.createOscillator(); o.type="square"; o.frequency.value=f; const lp=c.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=f*3.2;
    o.connect(lp); lp.connect(this.g(c,t,0.01,0.18,dur)); o.start(t); o.stop(t+dur+0.05);
    const o2=c.createOscillator(); o2.type="sine"; o2.frequency.value=f*2; o2.connect(this.g(c,t,0.01,0.08,dur*0.7)); o2.start(t); o2.stop(t+dur); },
  chime(){ const c=this.ensure(); if(!c) return; const t=c.currentTime; [523.25,659.25,783.99,1046.5].forEach((f,i)=>{ const o=c.createOscillator(); o.type="sine"; o.frequency.value=f; o.connect(this.g(c,t+i*0.07,0.01,0.22,0.5)); o.start(t+i*0.07); o.stop(t+i*0.07+0.6); }); },
  thud(){ const c=this.ensure(); if(!c) return; const t=c.currentTime; const o=c.createOscillator(); o.type="sine"; o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(40,t+0.35); o.connect(this.g(c,t,0.005,0.6,0.4)); o.start(t); o.stop(t+0.5);
    const o2=c.createOscillator(); o2.type="sawtooth"; o2.frequency.setValueAtTime(110,t); o2.frequency.exponentialRampToValueAtTime(70,t+0.3); const lp=c.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=300; o2.connect(lp); lp.connect(this.g(c,t,0.005,0.12,0.35)); o2.start(t); o2.stop(t+0.4); },
  whoosh(){ const c=this.ensure(); if(!c) return; const t=c.currentTime; const n=c.createBufferSource(); const b=c.createBuffer(1,c.sampleRate*0.5,c.sampleRate); const d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1); n.buffer=b;
    const f=c.createBiquadFilter(); f.type="bandpass"; f.Q.value=0.8; f.frequency.setValueAtTime(400,t); f.frequency.exponentialRampToValueAtTime(2400,t+0.25); f.frequency.exponentialRampToValueAtTime(500,t+0.5);
    n.connect(f); f.connect(this.g(c,t,0.05,0.08,0.45)); n.start(t); },
  gold(){ const c=this.ensure(); if(!c) return; const t=c.currentTime; [440,554.37,659.25,880].forEach((f,i)=>{ const o=c.createOscillator(); o.type="triangle"; o.frequency.value=f; o.connect(this.g(c,t+i*0.05,0.01,0.16,0.9)); o.start(t+i*0.05); o.stop(t+1.1); }); }
};

/* ---------- camera ---------- */
const world = $("#world"), scene = $("#scene");
let camRaf = 0;
function applyCam(){ if(camRaf) return; camRaf = requestAnimationFrame(() => { camRaf = 0; applyCamNow(); }); }
function applyCamNow(){
  document.body.classList.toggle("isflat", !!state.flat);
  world.style.setProperty("--tilt", (state.flat?0:state.tilt)+"deg");
  world.style.setProperty("--zoom", state.zoom);
  world.style.setProperty("--px", state.px+"px");
  world.style.setProperty("--py", state.py+"px");
  document.body.classList.toggle("far", state.zoom < (isMobile() ? 0.33 : 0.5));
}
// the board is one big layer; on a phone its texture is 3300 x zoom x devicePixelRatio wide, so the zoom ceiling follows pixel density
const ZMAX = () => !(isMobile() || PHONE) ? 1.1 : 1.0;   /* phones draw a 3300px board on canvas; 1.0 keeps pucks readable and pinch meaningful */
const ZMIN = () => (isMobile() || PHONE) ? 0.14 : 0.28;
function clampCam(){
  state.zoom = Math.min(ZMAX(), Math.max(ZMIN(), state.zoom));
  const lim = 1600; state.px = Math.max(-lim, Math.min(lim, state.px)); state.py = Math.max(-lim*0.75, Math.min(lim*0.75, state.py));
}
function flyTo(x, y, z){
  const tween = document.body.classList.contains("phone");
  if(!tween) world.classList.add("fly");
  const from = { zoom: state.zoom, px: state.px, py: state.py };
  if(z) state.zoom = z;
  const cardOpen = $("#card").classList.contains("open");
  let ox = 0, oy = 0;
  if(cardOpen){ if(isMobile()) oy = (innerHeight*0.26)/(state.zoom*Math.cos((state.flat?0:state.tilt)*Math.PI/180)); else ox = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--card-w"))/2 + 8)/state.zoom; }
  state.px = (W/2 - x) - ox; state.py = (H/2 - y) - oy;
  clampCam();
  if(tween){
    const to = { zoom: state.zoom, px: state.px, py: state.py }; const t0 = performance.now(), dur = 420;
    cancelAnimationFrame(flyTo._raf);
    const step = (now) => { const u = Math.min(1, (now - t0)/dur), e = 1 - Math.pow(1 - u, 3); state.zoom = from.zoom + (to.zoom - from.zoom)*e; state.px = from.px + (to.px - from.px)*e; state.py = from.py + (to.py - from.py)*e; applyCamNow(); if(u < 1) flyTo._raf = requestAnimationFrame(step); };
    flyTo._raf = requestAnimationFrame(step);
  } else { applyCam(); }
  clearTimeout(flyTo._t); flyTo._t = setTimeout(()=> world.classList.remove("fly"), 800);
}

