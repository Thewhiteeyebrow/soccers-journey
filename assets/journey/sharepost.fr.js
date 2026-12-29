/* Share posts: draws Instagram-size pictures on the visitor's own device from what is already on the page.
   Nothing is uploaded and nothing about the visitor is stored. Used by the museum (1 to 3 exhibits) and the film pages (one card per film). */
(function(){
"use strict";
var C = { paper:"#fffbf1", ink:"#112f29", green:"#0f5943", grass:"#167450", sun:"#f6b637", text:"#354640", soft:"#5d6f67", line:"#deded0", wash:"#eef5ee" };
var SERIF = '"Fraunces", Georgia, serif', SANS = '"DM Sans", system-ui, sans-serif';
var W = 1080, PH = 1350, SH = 1920;
var imgCache = {};
function loadImg(src){ if(!src) return Promise.resolve(null); if(imgCache[src]) return imgCache[src];
  return imgCache[src] = new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ res(null); }; i.src = src; }); }
function fonts(){ if(!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all(['600 60px "Fraunces"','italic 500 60px "Fraunces"','400 30px "DM Sans"','700 30px "DM Sans"'].map(function(f){ return document.fonts.load(f).catch(function(){}); })); }
function rr(x, p, y, w, h, r){ x.beginPath(); x.moveTo(p + r, y); x.arcTo(p + w, y, p + w, y + h, r); x.arcTo(p + w, y + h, p, y + h, r); x.arcTo(p, y + h, p, y, r); x.arcTo(p, y, p + w, y, r); x.closePath(); }
function spaced(x, v){ try{ x.letterSpacing = v; }catch(_){ } }
function wrap(x, text, maxW){ var words = String(text).split(/\s+/), lines = [], cur = "";
  words.forEach(function(w){ var t = cur ? cur + " " + w : w; if(x.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } });
  if(cur) lines.push(cur); return lines; }
function fitOne(x, text, maxW){ var t = String(text); if(x.measureText(t).width <= maxW) return t; while(t.length > 4 && x.measureText(t + "…").width > maxW) t = t.slice(0, -1); return t.replace(/[\s,;:.]+$/, "") + "…"; }
/* keep whole sentences where they fit; otherwise cut at a word and mark the cut */
function clampLines(x, text, maxW, maxLines){ var all = wrap(x, text, maxW); if(all.length <= maxLines) return all;
  var sentences = String(text).match(/[^.!?]+[.!?]+(\s|$)/g) || [], keep = "";
  for(var i = 0; i < sentences.length; i++){ var t = (keep + sentences[i]).trim(); if(wrap(x, t, maxW).length > maxLines) break; keep = t + " "; }
  if(keep.trim().length > 60) return wrap(x, keep.trim(), maxW);
  var cut = all.slice(0, maxLines); cut[maxLines - 1] = fitOne(x, cut[maxLines - 1] + " " + (all[maxLines] || ""), maxW - 10); if(!/…$/.test(cut[maxLines - 1])) cut[maxLines - 1] += "…"; return cut; }
function cover(x, img, px, py, pw, ph, focusY){ var s = Math.max(pw / img.width, ph / img.height), sw = pw / s, sh = ph / s;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) * (focusY == null ? .35 : focusY), sw, sh, px, py, pw, ph); }
function pill(x, text, px, py, bg, fg, font, padX, h){ x.font = font; var w = x.measureText(text).width + padX * 2; x.fillStyle = bg; rr(x, px, py, w, h, h / 2); x.fill();
  x.fillStyle = fg; x.textBaseline = "middle"; x.fillText(text, px + padX, py + h / 2 + 1); x.textBaseline = "alphabetic"; return w; }

/* every picture: cream page, logo and name at the top, address at the foot. Content is drawn in a 1080 x 1350 area; a story centres that area on a taller page. */
function page(fmt, logo, section, foot, count, draw){
  var H = fmt === "story" ? SH : PH, cv = document.createElement("canvas"); cv.width = W; cv.height = H; var x = cv.getContext("2d");
  x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
  x.save(); x.translate(0, (H - PH) / 2);
  if(logo) x.drawImage(logo, 70, 62, 60, 60);
  x.fillStyle = C.ink; x.font = "700 25px " + SANS; spaced(x, "3px"); x.fillText("SOCCER’S JOURNEY", 148, 101);
  x.fillStyle = C.grass; x.textAlign = "right"; x.fillText(section, W - 70, 101); x.textAlign = "left"; spaced(x, "0px");
  draw(x);
  x.strokeStyle = C.line; x.lineWidth = 2; x.beginPath(); x.moveTo(70, 1232); x.lineTo(W - 70, 1232); x.stroke();
  x.fillStyle = C.green; var ff = 30, fmax = W - 140 - (count ? 120 : 0); do { x.font = "700 " + ff + "px " + SANS; ff -= 1; } while(x.measureText(foot).width > fmax && ff > 20); x.fillText(foot, 70, 1288);
  if(count){ x.fillStyle = C.soft; x.font = "500 26px " + SANS; x.textAlign = "right"; x.fillText(count, W - 70, 1288); x.textAlign = "left"; }
  x.restore(); return cv; }

/* one slide per museum exhibit.
   it = { year, track, title, text, source, img, tag, credit, big, unit, hl } */
function exhibitSlide(it, i, n, fmt, logo, pic){
  return page(fmt, logo, "MUSÉE D’HISTOIRE", "À lire avec ses sources : soccersjourney.com/museum", n > 1 ? (i + 1) + " sur " + n : "", function(x){
    var px = 70, py = 158, pw = W - 140, ph = 500;
    x.save(); rr(x, px, py, pw, ph, 30); x.clip();
    if(pic){ x.fillStyle = "#e9e6d6"; x.fillRect(px, py, pw, ph); cover(x, pic, px, py, pw, ph); }
    else { x.fillStyle = C.green; x.fillRect(px, py, pw, ph);
      x.fillStyle = "rgba(255,255,255,.07)"; x.beginPath(); x.arc(px + pw - 90, py + 60, 250, 0, 7); x.fill();
      x.textAlign = "center";
      if(it.big){ x.fillStyle = C.sun; var fs = 230; x.font = "600 " + fs + "px " + SERIF; while(x.measureText(it.big).width > pw - 120 && fs > 90){ fs -= 10; x.font = "600 " + fs + "px " + SERIF; }
        x.fillText(it.big, W / 2, py + 265 + fs * .12); x.fillStyle = "#fffbf1"; x.font = "500 32px " + SANS; var ul = wrap(x, it.unit || "", pw - 160).slice(0, 3); ul.forEach(function(l, k){ x.fillText(l, W / 2, py + 350 + k * 42); }); }
      else { x.fillStyle = "#fffbf1"; x.font = "600 250px " + SERIF; x.fillText(it.year, W / 2, py + 330); x.fillStyle = C.sun; x.fillRect(W / 2 - 70, py + 380, 140, 8); }
      x.textAlign = "left"; }
    x.restore();
    if(pic && it.tag) pill(x, it.tag, px + 22, py + ph - 66, "rgba(17,47,41,.86)", "#fffbf1", "600 23px " + SANS, 18, 44);
    var y = py + ph + 34;
    var w1 = pill(x, it.year, px, y, C.sun, C.ink, "700 30px " + SANS, 22, 52);
    x.fillStyle = C.grass; x.font = "700 23px " + SANS; spaced(x, "2px"); x.fillText(fitOne(x, (it.track + (it.hl ? " · " + it.hl : "")).toUpperCase(), pw - w1 - 30), px + w1 + 20, y + 35); spaced(x, "0px");
    y += 52 + 62;
    var ts = 62, tl; x.fillStyle = C.ink;
    do { x.font = "600 " + ts + "px " + SERIF; tl = wrap(x, it.title, pw); ts -= 6; } while(tl.length > 2 && ts > 40);
    ts += 6; tl = tl.slice(0, 3); tl.forEach(function(l, k){ x.fillText(l, px, y + k * (ts * 1.14)); });
    y += (tl.length - 1) * (ts * 1.14) + 58;
    var creditY = 1198, bs = 44, lh, room; x.fillStyle = C.text;
    /* the largest text size at which the whole description fits */
    for(;;){ lh = Math.round(bs * 1.4); x.font = "400 " + bs + "px " + SANS; room = Math.max(2, Math.floor((creditY - 50 - (y + bs * .3)) / lh) + 1); if(bs <= 32 || wrap(x, it.text, pw).length <= room) break; bs -= 4; }
    y += Math.round(bs * .3);
    clampLines(x, it.text, pw, room).forEach(function(l, k){ x.fillText(l, px, y + k * lh); });
    x.fillStyle = C.soft; x.font = "400 22px " + SANS;
    var credit = [it.credit, it.source ? "Source : " + it.source : ""].filter(Boolean).join("  ·  ");
    x.fillText(fitOne(x, credit, pw), px, creditY);
  }); }

/* one card per film. f = { title, len, text, poster, url } */
function filmSlide(f, fmt, logo, pic){
  return page(fmt, logo, "FILM", "À voir gratuitement : " + f.short, "", function(x){
    var px = 70, py = 168, pw = W - 140, ph = Math.round(pw * 9 / 16);
    x.save(); rr(x, px, py, pw, ph, 30); x.clip(); x.fillStyle = C.green; x.fillRect(px, py, pw, ph); if(pic) cover(x, pic, px, py, pw, ph, .5); x.restore();
    var cx = W / 2, cy = py + ph / 2; x.fillStyle = "rgba(255,251,241,.94)"; x.beginPath(); x.arc(cx, cy, 62, 0, 7); x.fill();
    x.fillStyle = C.green; x.beginPath(); x.moveTo(cx - 18, cy - 28); x.lineTo(cx + 30, cy); x.lineTo(cx - 18, cy + 28); x.closePath(); x.fill();
    var y = py + ph + 40;
    var w1 = pill(x, f.len.toUpperCase(), px, y, C.sun, C.ink, "700 26px " + SANS, 22, 50);
    x.fillStyle = C.grass; x.font = "700 23px " + SANS; spaced(x, "2px"); x.fillText("UN FILM DE JEREMIAH WHITE III", px + w1 + 20, y + 34); spaced(x, "0px");
    y += 50 + 84;
    var ts = 84, tl; x.fillStyle = C.ink;
    do { x.font = "600 " + ts + "px " + SERIF; tl = wrap(x, f.title, pw); ts -= 6; } while(tl.length > 2 && ts > 48);
    ts += 6; tl.slice(0, 3).forEach(function(l, k){ x.fillText(l, px, y + k * (ts * 1.1)); });
    y += (Math.min(tl.length, 3) - 1) * (ts * 1.1) + 66;
    var bs = 44, lh, room; x.fillStyle = C.text;
    for(;;){ lh = Math.round(bs * 1.4); x.font = "400 " + bs + "px " + SANS; room = Math.max(2, Math.floor((1190 - y) / lh) + 1); if(bs <= 32 || wrap(x, f.text, pw).length <= room) break; bs -= 4; }
    clampLines(x, f.text, pw, room).forEach(function(l, k){ x.fillText(l, px, y + k * lh); });
  }); }

/* ---------- the box that shows the pictures and the ways to take them ---------- */
var dlg, state;
function hit(e){ try{ if(window.sjHit) window.sjHit(e); }catch(_){ } }
function build(){
  dlg = document.createElement("dialog"); dlg.id = "sjpost"; dlg.setAttribute("aria-labelledby", "sjpost-h");
  dlg.innerHTML = '<div class="sjp-head"><h2 id="sjpost-h"></h2><button type="button" class="sjp-x" aria-label="Fermer">×</button></div>' +
    '<div class="sjp-fmt" role="group" aria-label="Format de l’image"><button type="button" data-fmt="post" aria-pressed="true">Publication 4:5</button><button type="button" data-fmt="story" aria-pressed="false">Story 9:16</button></div>' +
    '<div class="sjp-strip" tabindex="0" aria-label="Vos images"></div>' +
    '<label class="sjp-cap"><span>Légende prête à coller</span><textarea readonly rows="3"></textarea></label>' +
    '<div class="sjp-row"><button type="button" class="primary" data-act="share" hidden>Partager</button><button type="button" data-act="save"></button><button type="button" data-act="copy">Copier la légende</button><a data-act="fb" target="_blank" rel="noopener" hidden>Lien pour Facebook</a><a data-act="li" target="_blank" rel="noopener" hidden>Lien pour LinkedIn</a></div>' +
    '<p class="sjp-note" aria-live="polite"></p><p class="sjp-fine">Créé sur votre appareil. Rien n’est envoyé. Instagram n’accepte pas les légendes venant d’autres applications ; la légende est donc copiée pour que vous la colliez.</p>';
  document.body.appendChild(dlg);
  dlg.querySelector(".sjp-x").onclick = function(){ dlg.close(); };
  dlg.addEventListener("click", function(e){ if(e.target === dlg) dlg.close(); });
  dlg.querySelectorAll("[data-fmt]").forEach(function(b){ b.onclick = function(){ state.fmt = b.dataset.fmt; dlg.querySelectorAll("[data-fmt]").forEach(function(o){ o.setAttribute("aria-pressed", o === b); }); render(); }; });
  dlg.querySelectorAll('a[data-act]').forEach(function(a){ a.addEventListener("click", function(){ hit("link_" + a.dataset.act); }); });
  dlg.querySelector('[data-act="copy"]').onclick = function(){ hit(state.ev + "_caption"); copy().then(function(ok){ note(ok ? "Légende copiée." : "Sélectionnez la légende et copiez-la."); }); };
  dlg.querySelector('[data-act="save"]').onclick = save;
  dlg.querySelector('[data-act="share"]').onclick = share;
}
function note(t){ dlg.querySelector(".sjp-note").textContent = t; }
function copy(){ var t = state.caption; if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function(){ return true; }, function(){ return false; });
  var ta = dlg.querySelector("textarea"); ta.focus(); ta.select(); try{ return Promise.resolve(document.execCommand("copy")); }catch(_){ return Promise.resolve(false); } }
function blobs(){ return Promise.all(state.canvases.map(function(cv, i){ return new Promise(function(res){ cv.toBlob(function(b){ res(new File([b], state.name + (state.canvases.length > 1 ? "-" + (i + 1) : "") + ".jpg", { type:"image/jpeg" })); }, "image/jpeg", .92); }); })); }
function save(){ hit(state.ev + "_saved"); blobs().then(function(files){ files.forEach(function(f, i){ setTimeout(function(){ var a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 4000); }, i * 350); });
  copy().then(function(ok){ note((files.length > 1 ? files.length + " images enregistrées" : "Image enregistrée") + (ok ? " et la légende est copiée." : ".")); }); if(state.onDone) state.onDone("save"); }); }
function share(){ hit(state.ev + "_shared"); blobs().then(function(files){ copy().then(function(){ navigator.share({ files: files }).then(function(){ note("Partagé. La légende est copiée ; collez-la dans votre publication."); if(state.onDone) state.onDone("share"); }, function(){ note("La légende est copiée. Touchez Partager de nouveau ou enregistrez les images."); }); }); }); }
function render(){ var strip = dlg.querySelector(".sjp-strip"); strip.textContent = ""; strip.setAttribute("aria-busy", "true");
  return state.draw(state.fmt).then(function(list){ state.canvases = list; list.forEach(function(cv, i){ cv.setAttribute("role", "img"); cv.setAttribute("aria-label", state.alts[i] || "Image " + (i + 1)); strip.appendChild(cv); });
    strip.dataset.n = list.length; strip.dataset.fmt = state.fmt; strip.removeAttribute("aria-busy");
    var probe = new File([""], "a.jpg", { type:"image/jpeg" }), can = false; try{ can = !!(navigator.canShare && navigator.canShare({ files:[probe] })); }catch(_){ }
    dlg.querySelector('[data-act="share"]').hidden = !can; }); }
function open(o){ if(!dlg) build(); state = { fmt:"post", draw:o.draw, caption:o.caption, name:o.name, alts:o.alts || [], onDone:o.onDone, ev:o.ev }; hit(o.ev + "_made");
  dlg.querySelector("#sjpost-h").textContent = o.heading; dlg.querySelector("textarea").value = o.caption; note("");
  dlg.querySelector('[data-act="save"]').textContent = o.count > 1 ? "Enregistrer " + o.count + " images" : "Enregistrer l’image";
  dlg.querySelectorAll("[data-fmt]").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.fmt === "post"); });
  [["fb", "https://www.facebook.com/sharer/sharer.php?u="], ["li", "https://www.linkedin.com/sharing/share-offsite/?url="]].forEach(function(p){ var a = dlg.querySelector('[data-act="' + p[0] + '"]'); a.hidden = !o.link; if(o.link) a.href = p[1] + encodeURIComponent(o.link); });
  if(!dlg.open) dlg.showModal(); return render(); }

var LOGO = "/assets/home/ball.svg";
window.SJPost = {
  exhibits: function(items, opt){ opt = opt || {};
    return open({ heading: items.length > 1 ? "Votre publication : " + items.length + " pièces" : "Votre publication", count: items.length, name: "soccers-journey-museum", ev: "post", caption: opt.caption, link: opt.link, onDone: opt.onDone,
      alts: items.map(function(it){ return it.year + ": " + it.title; }),
      draw: function(fmt){ return Promise.all([fonts(), loadImg(LOGO)].concat(items.map(function(it){ return loadImg(it.img); }))).then(function(r){ return items.map(function(it, i){ return exhibitSlide(it, i, items.length, fmt, r[1], r[2 + i]); }); }); } }); },
  film: function(f, opt){ opt = opt || {};
    return open({ heading: "Image pour Instagram", count: 1, name: "soccers-journey-" + f.slug, ev: "card", caption: f.caption, link: f.url, onDone: opt.onDone, alts: ["Carte du film : " + f.title],
      draw: function(fmt){ return Promise.all([fonts(), loadImg(LOGO), loadImg(f.poster)]).then(function(r){ return [filmSlide(f, fmt, r[1], r[2])]; }); } }); }
};
})();
