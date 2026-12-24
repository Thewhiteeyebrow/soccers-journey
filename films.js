/* Builds the film pages from films/films.json:
 *   films/index.html                 all three films on one page
 *   films/<slug>/index.html          one page per film, with its own address, share links, chapters and transcript
 * Run: node films.js   (also run by build.js, which uses the list for sitemap.xml)
 */
const fs = require("fs"), path = require("path");
const ROOT = __dirname, SITE = "https://soccersjourney.com", SITE_NAME = "Soccer's Journey";
const FILMS = JSON.parse(fs.readFileSync(path.join(ROOT, "films", "films.json"), "utf8"));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const url = f => "/films/" + f.slug + "/";
const PERSON = { "@type": "Person", "@id": SITE + "/about.html#jeremiah-white-iii", name: "Jeremiah White III", jobTitle: "Managing Director, White Sports Ventures", description: "Former professional soccer player who played in seven countries and earned a cap for the United States. Creator of the Five Functions model of youth soccer.", url: SITE + "/about.html", sameAs: ["https://www.instagram.com/jeremiahwhiteiii/"] };
const ORG = { "@type": "Organization", name: "White Sports Ventures", url: "https://whitesportsventures.com" };
const WEBSITE = { "@type": "WebSite", name: SITE_NAME, url: SITE + "/" };

const CSS = `:root{--bg:#0b0f1d;--paper:#eef1ff;--mute:#aeb6d6;--line:rgba(238,241,255,.22);--path:#e2b94f}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--paper);font-family:"IBM Plex Sans","Fira Sans",system-ui,sans-serif}
a{color:inherit}
a:focus-visible,video:focus-visible,summary:focus-visible,button:focus-visible{outline:2px solid var(--path);outline-offset:3px}
main{max-width:1120px;margin:0 auto;padding:clamp(14px,3vw,34px) clamp(14px,4vw,40px) 48px}
#top{display:flex;gap:18px;align-items:center;flex-wrap:wrap;font-size:13px;font-weight:600;margin-bottom:clamp(14px,2.4vw,26px)}
#top a{text-decoration:none;border-bottom:1px solid currentColor;padding:6px 0}
.k{font:700 12px/1.2 "IBM Plex Sans",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--path);margin:0 0 10px}
h1{font:700 clamp(27px,4vw,46px)/1.08 "Fraunces",Georgia,serif;margin:0 0 clamp(14px,2vw,22px);max-width:22ch}
h2.ft{font:700 clamp(22px,3vw,34px)/1.12 "Fraunces",Georgia,serif;margin:0 0 clamp(12px,1.8vw,18px);max-width:26ch}
h2.ft a{text-decoration:none}h2.ft a:hover{text-decoration:underline}
h2.sec{font:700 13px/1.3 "IBM Plex Sans",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--path);margin:34px 0 10px}
video{display:block;width:100%;aspect-ratio:16/9;height:auto;background:#070a15;border:1px solid var(--line)}
.lede{font-size:17px;line-height:1.55;color:var(--mute);margin:0 0 clamp(18px,2.6vw,30px);max-width:70ch}
.by{font-size:15px;line-height:1.5;color:var(--mute);margin:14px 0 0;max-width:70ch}
.by b{color:var(--paper);font-weight:600}
.film{margin:0}.film + .film{margin-top:clamp(40px,6vw,72px);padding-top:clamp(28px,4vw,44px);border-top:1px solid var(--line)}
.note{margin:26px 0 0;padding:16px 18px;border:1px solid var(--line);max-width:76ch}
.note h2{font:700 13px/1.3 "IBM Plex Sans",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--path);margin:0 0 8px}
.note p{font-size:15px;line-height:1.55;margin:0 0 8px}.note p:last-child{margin:0}
.share{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0 0}
.share a,.share button{font:600 13px/1 "IBM Plex Sans",sans-serif;color:var(--paper);background:none;text-decoration:none;border:1px solid var(--line);padding:11px 14px;min-height:40px;display:inline-flex;align-items:center;cursor:pointer}
.share a:hover,.share button:hover{border-color:var(--paper)}
.share .go{border-color:var(--path);color:var(--path)}
.share output{font-size:13px;color:var(--path)}
ol.ch{list-style:none;margin:0;padding:0;max-width:76ch;border-top:1px solid var(--line)}
ol.ch li{border-bottom:1px solid var(--line)}
ol.ch a{display:flex;gap:16px;padding:11px 2px;text-decoration:none;font-size:16px;line-height:1.4}
ol.ch a:hover{color:var(--path)}
ol.ch time{font-variant-numeric:tabular-nums;color:var(--path);font-weight:600;min-width:3.2em}
.tr{max-width:72ch}.tr p{font-size:17px;line-height:1.65;margin:0 0 14px}
.more{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin:0;padding:0;list-style:none}
.more a{display:block;text-decoration:none;border:1px solid var(--line)}
.more a:hover{border-color:var(--paper)}
.more img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
.more span{display:block;padding:12px 14px 4px;font:700 19px/1.2 "Fraunces",Georgia,serif}
.more small{display:block;padding:0 14px 14px;font-size:13px;color:var(--mute)}
#next{display:flex;gap:12px;flex-wrap:wrap;margin:34px 0 0}
#next a{font:600 14px/1 "IBM Plex Sans",sans-serif;text-decoration:none;border:1px solid var(--line);padding:13px 16px;min-height:44px;display:inline-flex;align-items:center}
#next a:hover{border-color:var(--paper)}
#next a.go{border-color:var(--path);color:var(--path)}
footer{font-size:12px;color:var(--mute);margin-top:34px;line-height:1.5}`;

const head = o => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="author" content="Jeremiah White III">
<meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1">
<link rel="canonical" href="${SITE + o.path}">
<link rel="apple-touch-icon" href="/icon.png">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:type" content="${o.video ? "video.other" : "website"}">
<meta property="og:title" content="${esc(o.ogTitle)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${SITE + o.path}">
<meta property="og:image" content="${SITE}/img/${o.poster}">
<meta property="og:image:width" content="${o.pw}">
<meta property="og:image:height" content="${o.ph}">
<meta property="og:image:alt" content="${esc(o.alt)}">${o.video ? `
<meta property="og:video" content="${SITE}/media/${o.video.file}">
<meta property="og:video:secure_url" content="${SITE}/media/${o.video.file}">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="${o.video.w}">
<meta property="og:video:height" content="${o.video.h}">
<meta property="video:duration" content="${o.video.secs}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.ogTitle)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${SITE}/img/${o.poster}">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": o.ld })}</script>
<style>
${CSS}
</style>
</head>
<body>
<main>
  <nav id="top" aria-label="Site"><a href="/">All three doors</a><a href="/films/">The films</a><a href="/map.html">The map</a><a href="/museum/">The museum</a></nav>
`;
const crumbs = list => ({ "@type": "BreadcrumbList", itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: SITE + c[1] })) });
const videoLd = f => ({
  "@type": "VideoObject", "@id": SITE + url(f) + "#video", name: f.title, alternateName: f.seo, description: f.desc, thumbnailUrl: [SITE + "/img/" + f.poster], uploadDate: f.date, duration: f.iso,
  contentUrl: SITE + "/media/" + f.file, embedUrl: SITE + url(f), url: SITE + url(f), inLanguage: "en", isFamilyFriendly: true, isAccessibleForFree: true, keywords: f.keys, width: f.w, height: f.h,
  transcript: f.words.join(" "), author: { "@id": PERSON["@id"] }, creator: { "@id": PERSON["@id"] }, publisher: ORG, copyrightHolder: ORG, copyrightYear: 2026, isPartOf: WEBSITE,
  potentialAction: { "@type": "SeekToAction", target: SITE + url(f) + "?t={seek_to_second_number}", "startOffset-input": "required name=seek_to_second_number" },
  hasPart: f.chapters.map((c, i) => ({ "@type": "Clip", name: c[1], startOffset: c[0], endOffset: i + 1 < f.chapters.length ? f.chapters[i + 1][0] : f.secs, url: SITE + url(f) + "?t=" + c[0] }))
});
const track = f => fs.existsSync(path.join(ROOT, "media", f.file.replace(".mp4", ".en.vtt"))) ? `\n    <track kind="captions" srclang="en" label="English" src="/media/${f.file.replace(".mp4", ".en.vtt")}">` : "";
const player = (f, eager) => `<video id="${f.id}" controls playsinline preload="${eager ? "metadata" : "none"}" poster="/img/${f.poster}" data-ev="${f.ev}">
    <source src="/media/${f.file}" type="video/mp4">${track(f)}
    <a href="/media/${f.file}">Download the film (MP4)</a>
  </video>`;
const share = f => `<div class="share" data-url="${SITE + url(f)}" data-title="${esc(f.title)}">
    <button type="button" class="go" data-act="copy">Copy link</button>
    <button type="button" data-act="native" hidden>Share</button>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE + url(f))}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(SITE + url(f))}&amp;text=${encodeURIComponent(f.title + ", a film by Jeremiah White III")}" target="_blank" rel="noopener">X</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE + url(f))}" target="_blank" rel="noopener">LinkedIn</a>
    <a href="mailto:?subject=${encodeURIComponent(f.title + ": a film about American soccer")}&amp;body=${encodeURIComponent(SITE + url(f))}">Email</a>
    <output aria-live="polite"></output>
  </div>`;
const SCRIPT = `<script src="/count.js"></script>
<script>
(function(){
  document.querySelectorAll("video[data-ev]").forEach(function(v){ var e = v.getAttribute("data-ev");
    v.addEventListener("play", function(){ sjHit(e + "_play"); });
    v.addEventListener("timeupdate", function(){ if(v.duration && v.currentTime >= v.duration - 5) sjHit(e + "_done"); }); });
  var v = document.querySelector("video"), t = parseFloat(new URLSearchParams(location.search).get("t"));
  function seek(s){ if(!v) return; var go = function(){ v.currentTime = s; }; if(v.readyState >= 1) go(); else { v.addEventListener("loadedmetadata", go, { once:true }); v.preload = "metadata"; v.load(); } }
  if(t > 0) seek(t);
  document.querySelectorAll("ol.ch a").forEach(function(a){ a.addEventListener("click", function(ev){ ev.preventDefault(); seek(+a.getAttribute("data-t")); v.play().catch(function(){}); v.scrollIntoView({ block:"center" }); history.replaceState(null, "", a.getAttribute("href")); }); });
  document.querySelectorAll(".share").forEach(function(box){ var u = box.getAttribute("data-url"), ti = box.getAttribute("data-title"), out = box.querySelector("output"), nat = box.querySelector('[data-act="native"]');
    if(navigator.share){ nat.hidden = false; nat.addEventListener("click", function(){ navigator.share({ title: ti, url: u }).catch(function(){}); }); }
    box.querySelector('[data-act="copy"]').addEventListener("click", function(){ var done = function(){ out.textContent = "Link copied"; setTimeout(function(){ out.textContent = ""; }, 2500); };
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function(){ out.textContent = u; }); else out.textContent = u; }); });
})();
</script>
</body>
</html>
`;
const FOOT = `  <div id="next"><a class="go" href="/map.html">Find your place on the map</a><a href="/museum/">Walk the history museum</a></div>
  <footer>Films written and narrated by Jeremiah White III. © 2026 White Sports Ventures</footer>
</main>
`;

function generate() {
  // one page per film
  for (const f of FILMS) {
    const others = FILMS.filter(x => x !== f);
    const html = head({ title: f.seo + " | " + SITE_NAME, ogTitle: f.title + ": a film by Jeremiah White III", desc: f.desc, path: url(f), poster: f.poster, pw: f.pw, ph: f.ph, alt: "A still from the film " + f.title, video: f,
      ld: [videoLd(f), PERSON, crumbs([[SITE_NAME, "/"], ["Films", "/films/"], [f.title, url(f)]]), { "@type": "WebPage", "@id": SITE + url(f), url: SITE + url(f), name: f.seo, description: f.desc, inLanguage: "en", isPartOf: WEBSITE, primaryImageOfPage: SITE + "/img/" + f.poster, mainEntity: { "@id": SITE + url(f) + "#video" } }] }) +
`  <article>
  <p class="k">Film ${f.n} of three · ${f.len}</p>
  <h1>${esc(f.title)}</h1>
  <p class="lede">${esc(f.lede)}</p>
  ${player(f, true)}
  ${share(f)}
  <p class="by">${f.by}</p>
  <h2 class="sec" id="chapters">In this film</h2>
  <ol class="ch">
${f.chapters.map(c => `    <li><a href="${url(f)}?t=${c[0]}" data-t="${c[0]}"><time datetime="PT${c[0]}S">${mmss(c[0])}</time><span>${esc(c[1])}</span></a></li>`).join("\n")}
  </ol>
  <section class="note" aria-labelledby="nh">
    <h2 id="nh">${f.note.h}</h2>
    ${f.note.html}
  </section>
  <h2 class="sec" id="transcript">Transcript</h2>
  <div class="tr">
${f.words.map(p => "    <p>" + esc(p) + "</p>").join("\n")}
  </div>
  </article>
  <h2 class="sec">The other two films</h2>
  <ul class="more">
${others.map(o => `    <li><a href="${url(o)}"><img src="/img/${o.poster}" alt="" loading="lazy" width="640" height="360"><span>${esc(o.title)}</span><small>${o.len} · ${esc(o.desc)}</small></a></li>`).join("\n")}
  </ul>
` + FOOT + SCRIPT;
    fs.mkdirSync(path.join(ROOT, "films", f.slug), { recursive: true });
    fs.writeFileSync(path.join(ROOT, "films", f.slug, "index.html"), html);
  }
  // all three on one page
  const desc = "Three short films about American youth soccer, written and narrated by former professional player Jeremiah White III: the pyramid, the circle, and a sport you grow old in.";
  const hub = head({ title: "Films About American Youth Soccer | " + SITE_NAME, ogTitle: "Three films about American soccer, by Jeremiah White III", desc, path: "/films/", poster: FILMS[0].poster, pw: FILMS[0].pw, ph: FILMS[0].ph, alt: "A still from the film " + FILMS[0].title,
    ld: [{ "@type": "CollectionPage", "@id": SITE + "/films/", url: SITE + "/films/", name: "Films about American youth soccer", description: desc, inLanguage: "en", isPartOf: WEBSITE, author: { "@id": PERSON["@id"] },
      mainEntity: { "@type": "ItemList", numberOfItems: FILMS.length, itemListElement: FILMS.map((f, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + url(f), name: f.title })) } }, PERSON, crumbs([[SITE_NAME, "/"], ["Films", "/films/"]])] }) +
`  <p class="k">The films</p>
  <h1>A different way of looking at American soccer</h1>
  <p class="lede">Three short films about American youth soccer, written and narrated by Jeremiah White III. Start with the one-minute film. Each film has its own page with a transcript and a link you can share.</p>
${FILMS.map(f => `  <section class="film" aria-labelledby="${f.id}t">
  <p class="k">Film ${f.n} · ${f.len}</p>
  <h2 class="ft" id="${f.id}t"><a href="${url(f)}">${esc(f.title)}</a></h2>
  <p class="lede">${esc(f.lede)}</p>
  ${player(f, f === FILMS[0])}
  ${share(f)}
  <p class="by"><a href="${url(f)}">Open this film on its own page</a> for the chapters, the sources and the full transcript.</p>
  </section>`).join("\n")}
` + FOOT + SCRIPT;
  fs.writeFileSync(path.join(ROOT, "films", "index.html"), hub);
}
const today = () => new Date().toISOString().slice(0, 10);
/* sitemap entries, with Google's video extension */
const sitemap = lastmod => ['  <url><loc>' + SITE + '/films/</loc><lastmod>' + lastmod + '</lastmod></url>'].concat(FILMS.map(f =>
  '  <url><loc>' + SITE + url(f) + '</loc><lastmod>' + f.date.slice(0, 10) + '</lastmod><video:video><video:thumbnail_loc>' + SITE + '/img/' + f.poster + '</video:thumbnail_loc><video:title>' + esc(f.title) + '</video:title><video:description>' + esc(f.desc) + '</video:description><video:content_loc>' + SITE + '/media/' + f.file + '</video:content_loc><video:duration>' + f.secs + '</video:duration><video:publication_date>' + f.date + '</video:publication_date><video:family_friendly>yes</video:family_friendly></video:video></url>')).join("\n");
module.exports = { FILMS, generate, sitemap, today };
if (require.main === module) { generate(); console.log("films: " + FILMS.length + " film pages and /films/ written"); }
