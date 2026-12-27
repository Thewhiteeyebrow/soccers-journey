/* Builds the film pages from films/films.json:
 *   films/index.html                 featured film and searchable library
 *   films/<slug>/index.html          one page per film, with its own address, share links, chapters and transcript
 * Run: node films.js   (also run by build.js, which uses the list for sitemap.xml)
 */
const fs = require("fs"), path = require("path");
const ROOT = __dirname, SITE = "https://soccersjourney.com", SITE_NAME = "Soccer's Journey";
const FILMS = JSON.parse(fs.readFileSync(path.join(ROOT, "films", "films.json"), "utf8"));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const url = f => "/films/" + f.slug + "/";
const PERSON = { "@type": "Person", "@id": SITE + "/about#jeremiah-white-iii", name: "Jeremiah White III", jobTitle: "Managing Director, White Sports Ventures", description: "Former professional soccer player who played in seven countries and earned a cap for the United States. Creator of the Five Functions model of youth soccer.", url: SITE + "/about", sameAs: ["https://www.instagram.com/jeremiahwhiteiii/", "https://jeremiahwhiteiii.com", "https://jeremiahwhitesoccer.com"] };
const ORG = { "@type": "Organization", name: "White Sports Ventures", url: "https://whitesportsventures.com" };
const WEBSITE = { "@type": "WebSite", name: SITE_NAME, url: SITE + "/" };

const layout = require('./layout');
const seen = new Set();
if(!FILMS.length) throw Error("Provide at least one film in films/films.json");
if(FILMS.filter(f=>f.featured===true).length>1) throw Error("Choose just one featured film");
for(const f of FILMS){
  if(f.featured!==undefined && typeof f.featured!=="boolean") throw Error("Use true or false for featured");
  if(!/^[a-zA-Z0-9_.-]+\.mp4$/.test(f.file) || !f.poster) throw Error("Provide an MP4 and poster for "+f.slug);
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug||'') || seen.has(f.slug)) throw Error("Invalid or duplicate film slug: "+f.slug);
  seen.add(f.slug);
  if(!f.title?.trim() || typeof f.date!=="string" || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(f.date) || !Number.isFinite(Date.parse(f.date)) || !Number.isInteger(f.secs) || f.secs<=0) throw Error("Check title, date or duration of "+f.slug);
  for(const [dir,name] of [['img',f.poster],['media',f.file]]){
    if(!/^[a-zA-Z0-9_.-]+$/.test(name) || !fs.statSync(path.join(ROOT,dir,name),{throwIfNoEntry:false})?.isFile()) throw Error("Missing file for "+f.slug+": "+dir+"/"+name);
  }
  if(f.frameTime!=null && (!Number.isFinite(f.frameTime) || f.frameTime<0 || f.frameTime>f.secs+0.5)) throw Error("Invalid frame time for "+f.slug);
  f.topic ||= "Soccer";
  f.id ||= "video-"+f.slug;
  f.ev ||= "film_"+f.slug.replace(/-/g,"_");
  f.seo ||= f.title;
  f.desc ||= f.summary || f.lede || f.title;
  f.lede ||= f.desc;
  f.keys ||= f.topic;
  f.iso ||= "PT"+f.secs+"S";
  f.by ||= "By Jeremiah White III.";
  f.chapters ||= [[0,"Start"]];
  if(!f.chapters.length || f.chapters[0][0]!==0 || f.chapters.some(([t,name],i)=>!name || !Number.isFinite(t) || t>=f.secs || (i&&t<=f.chapters[i-1][0]))) throw Error("Check chapter times for "+f.slug);
  if(!Array.isArray(f.words) || !f.words.length || f.words.some(p=>typeof p!=="string"||!p.trim())) throw Error("Missing transcript for "+f.slug);
}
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
<link rel="apple-touch-icon" href="/assets/home/touch-icon.png">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:type" content="${o.video ? "video.other" : "website"}">
<meta property="og:title" content="${esc(o.ogTitle)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${SITE + o.path}">
<meta property="og:image" content="${SITE}/img/${o.poster}">${o.pw && o.ph ? `
<meta property="og:image:width" content="${o.pw}">
<meta property="og:image:height" content="${o.ph}">` : ""}
<meta property="og:image:alt" content="${esc(o.alt)}">${o.video ? `
<meta property="video:duration" content="${o.video.secs}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.ogTitle)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${SITE}/img/${o.poster}">
${layout.head}
<link rel="stylesheet" href="/assets/journey/films.css">
<link rel="stylesheet" href="/assets/journey/sharepost.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": o.ld }).replace(/</g,"\\u003c")}</script>
</head>
<body class="sj-page">
${layout.header("Films")}
<main>
`;
const crumbs = list => ({ "@type": "BreadcrumbList", itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: SITE + c[1] })) });
const videoLd = f => ({
  "@type": "VideoObject", "@id": SITE + url(f) + "#video", name: f.title, alternateName: f.seo, description: f.desc, thumbnailUrl: [SITE + "/img/" + f.poster], uploadDate: f.date, duration: f.iso,
  contentUrl: SITE + "/media/" + f.file, embedUrl: SITE + url(f), url: SITE + url(f), inLanguage: "en", isFamilyFriendly: true, isAccessibleForFree: true, keywords: f.keys, width: f.w, height: f.h,
  transcript: f.words.join(" "), author: { "@id": PERSON["@id"] }, creator: { "@id": PERSON["@id"] }, publisher: ORG, copyrightHolder: ORG, copyrightYear: Number(f.date.slice(0,4)), isPartOf: WEBSITE,
  potentialAction: { "@type": "SeekToAction", target: SITE + url(f) + "?t={seek_to_second_number}", "startOffset-input": "required name=seek_to_second_number" },
  hasPart: f.chapters.map((c, i) => ({ "@type": "Clip", name: c[1], startOffset: c[0], endOffset: i + 1 < f.chapters.length ? f.chapters[i + 1][0] : f.secs, url: SITE + url(f) + "?t=" + c[0] }))
});
const track = f => fs.existsSync(path.join(ROOT, "media", f.file.slice(0,-4)+".en.vtt")) ? `\n    <track kind="captions" srclang="en" label="English" src="/media/${f.file.slice(0,-4)+".en.vtt"}">` : "";
const player = (f, eager) => `<video id="${esc(f.id)}" controls controlslist="nodownload noremoteplayback" disablepictureinpicture oncontextmenu="return false" playsinline preload="${eager ? "metadata" : "none"}" poster="/img/${f.poster}" data-ev="${esc(f.ev)}">
    <source src="/media/${f.file}" type="video/mp4">${track(f)}
    Your browser cannot play this film.
  </video>`;
const share = f => `<div class="share" data-url="${SITE + url(f)}" data-title="${esc(f.title)}" data-slug="${esc(f.slug)}" data-len="${esc(f.len)}" data-desc="${esc(f.desc)}" data-poster="/img/${esc(f.poster)}">
    <button type="button" class="go" data-act="copy">Copy link</button>
    <button type="button" data-act="card">Instagram picture</button>
    <button type="button" data-act="native" hidden>Share</button>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE + url(f))}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(SITE + url(f))}&amp;text=${encodeURIComponent(f.title + ", a film by Jeremiah White III")}" target="_blank" rel="noopener">X</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE + url(f))}" target="_blank" rel="noopener">LinkedIn</a>
    <a href="mailto:?subject=${encodeURIComponent(f.title + ": a film about American soccer")}&amp;body=${encodeURIComponent(SITE + url(f))}">Email</a>
    <output aria-live="polite"></output>
  </div>`;
const SCRIPT = `<script src="/count.js"></script>
<script src="/assets/journey/sharepost.js"></script>
<script>
(function(){
  /* Shares are counted twice: once for the whole site, once for this film. */
  var one = document.querySelector("video[data-ev]"), base = window.sjHit;
  if(one && base) window.sjHit = function(e){ base(e); if(/^(card|link)_/.test(e)) base("sh:" + one.getAttribute("data-ev") + ":" + e); };
  document.querySelectorAll("video[data-ev]").forEach(function(v){ var e = v.getAttribute("data-ev");
    v.addEventListener("play", function(){ window.sjHit?.(e + "_play"); });
    v.addEventListener("timeupdate", function(){ if(v.duration && v.currentTime >= v.duration - 5) window.sjHit?.(e + "_done"); }); });
  var v = document.querySelector("video"), t = parseFloat(new URLSearchParams(location.search).get("t"));
  function seek(s){ if(!v) return; var go = function(){ v.currentTime = s; }; if(v.readyState >= 1) go(); else { v.addEventListener("loadedmetadata", go, { once:true }); v.preload = "metadata"; v.load(); } }
  if(t > 0) seek(t);
  document.querySelectorAll("ol.ch a").forEach(function(a){ a.addEventListener("click", function(ev){ ev.preventDefault(); seek(+a.getAttribute("data-t")); v.play().catch(function(){}); v.scrollIntoView({ block:"center" }); history.replaceState(null, "", a.getAttribute("href")); }); });
  document.querySelectorAll(".share").forEach(function(box){ var u = box.getAttribute("data-url"), ti = box.getAttribute("data-title"), out = box.querySelector("output"), nat = box.querySelector('[data-act="native"]');
    var card = box.querySelector('[data-act="card"]');
    if(card) card.addEventListener("click", function(){ var d = box.dataset, short = u.replace(/^https?:\\/\\//, "").replace(/\\/$/, ""); var dm = box.closest("details"); if(dm) dm.open = false;
      window.SJPost.film({ slug: d.slug, title: ti, len: d.len, text: d.desc, poster: d.poster, url: u, short: short,
        caption: ti + ". " + d.desc + "\\n\\nWatch free: " + short + "\\n\\n#youthsoccer #americansoccer #soccersjourney" }); });
    box.querySelectorAll("a[href]").forEach(function(a){ var h = a.getAttribute("href"), k = /facebook/.test(h) ? "fb" : /linkedin/.test(h) ? "li" : /twitter/.test(h) ? "x" : /^mailto/.test(h) ? "email" : ""; if(k) a.addEventListener("click", function(){ window.sjHit?.("link_" + k); }); });
    if(navigator.share){ nat.hidden = false; nat.addEventListener("click", function(){ window.sjHit?.("link_native"); navigator.share({ title: ti, url: u }).catch(function(){}); }); }
    box.querySelector('[data-act="copy"]').addEventListener("click", function(){ window.sjHit?.("link_copy"); var done = function(){ out.textContent = "Link copied"; setTimeout(function(){ out.textContent = ""; }, 2500); };
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function(){ out.textContent = u; }); else out.textContent = u; }); });
})();
</script>
</body>
</html>
`;
const clock = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>';
const play = '<svg aria-hidden="true" viewBox="0 0 20 22" fill="currentColor" width="17" height="18"><path d="M2 3Q2 0 5 2L18 10Q20 11 18 12L5 20Q2 22 2 19Z"/></svg>';
const end = '</main>'+layout.footer+'<script defer src="/assets/journey/films-ui.js"></script>'+SCRIPT;
// Use the same frame from the movie for every card, player and share image.
const still = f => '/img/'+f.poster;
const tile = f => `<li data-date="${Date.parse(f.date)}" data-secs="${f.secs}" data-topic="${esc(f.topic)}" data-keywords="${esc(f.keys)}">
  <a class="movie" href="${url(f)}"><div class="still"><img src="${still(f)}" loading="lazy" alt="">
  <span class="start">${play}</span><time>${mmss(f.secs)}</time></div>
  <span class="topic">${esc(f.topic)}</span><h3>${esc(f.title)}</h3><p>${esc(f.summary||f.desc)}</p></a></li>`;

function generate(){
  const ordered = FILMS.slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const feature = ordered.find(f=>f.featured) || ordered[0];
  for(const f of ordered){
    const others = ordered.filter(x=>x!==f).slice(0,3);
    const html = head({ title:f.seo+" | "+SITE_NAME, ogTitle:f.title, desc:f.desc, path:url(f), poster:f.poster, pw:f.pw, ph:f.ph, alt:"A still from "+f.title, video:f,
      ld:[videoLd(f),PERSON,crumbs([[SITE_NAME,"/"],["Films","/films/"],[f.title,url(f)]]),{"@type":"WebPage","@id":SITE+url(f),url:SITE+url(f),name:f.seo,description:f.desc,inLanguage:"en",isPartOf:WEBSITE,primaryImageOfPage:SITE+"/img/"+f.poster,mainEntity:{"@id":SITE+url(f)+"#video"}}] }) +
`<article class="screening sj-width">
  <a class="return" href="/films/">← &nbsp; All films</a>
  <div class="theater">
    <div class="projection">
      ${player(f,true)}
      <button class="cover-play" type="button" aria-label="Play ${esc(f.title)}" hidden><img alt="" src="${still(f)}"><span class="start">${play}</span></button>
    </div>
    <aside aria-label="Film chapters"><div class="chapter-head"><h2 id="chapters">Chapters</h2><span>${clock} ${mmss(f.secs)}</span></div>
    <ol class="ch">${f.chapters.map(c=>`<li><a href="${url(f)}?t=${c[0]}" data-t="${c[0]}"><time datetime="PT${c[0]}S">${mmss(c[0])}</time><span>${esc(c[1])}</span></a></li>`).join("")}</ol>
    </aside>
  </div>
  <div class="film-heading"><div><p class="sj-kicker">${esc(f.topic)}</p><h1>${esc(f.title)}</h1></div>
   <details class="share-menu"><summary>Share film <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M4 12v9h16v-9"/></svg></summary>${share(f)}</details></div>
  <div class="film-body"><p>${esc(f.lede)}</p><p class="by">${f.by}</p>
    <details id="transcript"><summary>Transcript</summary>${f.words.map(p=>'<p>'+esc(p)+'</p>').join('\n')}</details>
    ${f.note?`<details class="note"><summary>${esc(f.note.h)}</summary>${f.note.html}</details>`:''}
  </div>
</article>
${others.length?`<section class="sj-width library"><div class="catalog-bar"><h2>Watch next</h2><a href="/films/">All films →</a></div>
<ul class="movie-grid">${others.map(tile).join("")}</ul></section>`:''}` + end;
    fs.mkdirSync(path.join(ROOT,"films",f.slug),{recursive:true});
    fs.writeFileSync(path.join(ROOT,"films",f.slug,"index.html"),html);
  }
  const desc="Browse films about American soccer, by Jeremiah White III. Watch the films, jump to chapters, and read the transcripts.";
  const hub = head({title:"Films: "+(["one","two","three","four","five","six","seven","eight","nine","ten"][ordered.length-1]||ordered.length)+" short films about American youth soccer | "+SITE_NAME,ogTitle:"The films of Soccer’s Journey",desc,path:"/films/",poster:feature.poster,pw:feature.pw,ph:feature.ph,alt:"A still from "+feature.title,
    ld:[{"@type":"CollectionPage","@id":SITE+"/films/",url:SITE+"/films/",name:"Films about American soccer",description:desc,inLanguage:"en",isPartOf:WEBSITE,author:{"@id":PERSON["@id"]},mainEntity:{"@type":"ItemList",numberOfItems:ordered.length,itemListElement:ordered.map((f,i)=>({"@type":"ListItem",position:i+1,url:SITE+url(f),name:f.title}))}},PERSON,crumbs([[SITE_NAME,"/"],["Films","/films/"]])] })+
`<section class="feature" aria-labelledby="feature-heading">
  <img src="${still(feature)}" fetchpriority="high" alt="">
  <div class="sj-width"><p class="sj-kicker">Featured film</p>
    <h1 id="feature-heading">${esc(feature.title)}</h1>
    <p class="blurb">${esc(feature.summary||feature.desc)}</p>
    <div class="screen-actions"><a class="sj-button" href="${url(feature)}">${play} Watch film</a>
    <span>${clock} ${mmss(feature.secs)}</span></div>
  </div>
</section>
<section class="library sj-width" aria-labelledby="catalog-title">
  <div class="catalog-bar"><h2 id="catalog-title">Film library</h2>
    <div id="catalog-tools" hidden>
      <label class="sj-search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="query" placeholder="Search films" aria-label="Search films"></label>
      <select aria-label="Filter by topic" id="topic"><option value="">All topics</option>${[...new Set(ordered.map(f=>f.topic))].sort().map(t=>`<option>${esc(t)}</option>`).join('')}</select>
      <select aria-label="Sort films" id="order"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="short">Shortest first</option><option value="long">Longest first</option><option value="title">Title A–Z</option></select>
    </div>
  </div>
  <ul class="movie-grid" id="movies">${ordered.map(tile).join("")}</ul>
  <p id="no-films" role="status" hidden>No matching films. <button>Clear filters</button></p>
  <button class="sj-button" type="button" hidden id="more-films">Show more films</button>
</section>`+end;
  fs.writeFileSync(path.join(ROOT,"films","index.html"),hub);
}
const today = () => new Date().toISOString().slice(0, 10);
/* sitemap entries, with Google's video extension */
const sitemap = lastmod => ['  <url><loc>' + SITE + '/films/</loc><lastmod>' + lastmod + '</lastmod></url>'].concat(FILMS.map(f =>
  '  <url><loc>' + SITE + url(f) + '</loc><lastmod>' + f.date.slice(0, 10) + '</lastmod><video:video><video:thumbnail_loc>' + SITE + '/img/' + f.poster + '</video:thumbnail_loc><video:title>' + esc(f.title) + '</video:title><video:description>' + esc(f.desc) + '</video:description><video:content_loc>' + SITE + '/media/' + f.file + '</video:content_loc><video:duration>' + f.secs + '</video:duration><video:publication_date>' + f.date + '</video:publication_date><video:family_friendly>yes</video:family_friendly></video:video></url>')).join("\n");
module.exports = { FILMS, generate, sitemap, today };
if (require.main === module) { generate(); console.log("films: " + FILMS.length + " film pages and /films/ written"); }
