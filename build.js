#!/usr/bin/env node
/*
 * Soccer's Journey museum: static page generator.
 *
 * Reads museum/data*.js (never writes them) and museum/template.html, and writes:
 *   museum/index.html                      the wall, with a crawlable index of every room and exhibit
 *   museum/<decade>s/index.html            one page per decade
 *   museum/<decade>s/<slug>/index.html     one page per exhibit
 *   museum/paths.js                        id -> [path, title], read by app.js for real links
 *   museum/slugs.json                      lock file: an exhibit keeps its address once it has one
 *   sitemap.xml, robots.txt
 *   reports/museum-thin-exhibits.csv       exhibits under 80 words (not deployed)
 *
 * Run: npm run build      (or: node build.js)
 * No dependencies. Every page has its full text in the HTML. app.js then lays the wall over it.
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), cp = require("child_process");

const ROOT = __dirname, MUS = path.join(ROOT, "museum");
const SITE = "https://soccersjourney.com";
const SITE_NAME = "Soccer's Journey";
const DEFAULT_OG = SITE + "/og.jpg";
const THIN_WORDS = 80;
// Validate the catalog before replacing any generated museum pages.
const films = require("./films.js");

/* ---------- load the data exactly as the browser does ---------- */
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const dataFiles = fs.readdirSync(MUS).filter(f => /^data\d*\.js$/.test(f)).sort((a, b) => (parseInt(a.slice(4)) || 1) - (parseInt(b.slice(4)) || 1));
for (const f of dataFiles.concat("years.js"))
  vm.runInContext(fs.readFileSync(path.join(MUS, f), "utf8").replace(/^(\s*)(const|let) /gm, "$1var "), ctx, { filename: f });
const { EV, V, THREADS, TRACKS, FB } = ctx, DEC = ctx.DEC || {}, MORE = ctx.MORE || {}, YR = ctx.YR || {};
EV.forEach(e => { e.tags = e.tags || []; e.th = e.th || []; e.src = e.src || []; });
EV.sort((a, b) => a.y - b.y);
const byId = Object.fromEntries(EV.map(e => [e.id, e]));

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const yr = e => YR[e.id] || String(Math.floor(e.y));
const decOf = e => Math.floor(e.y / 10) * 10;
// The year shown in addresses and titles: the label's year when it falls in the exhibit's own decade, else its wall position.
const y4 = e => { const m = String(YR[e.id] || "").match(/\d{4}/), y = m ? +m[0] : NaN; return Math.floor(y / 10) * 10 === decOf(e) ? y : Math.floor(e.y); };
const DECADES = []; for (let d = 1860; d <= 2020; d += 10) DECADES.push(d);
const words = s => (String(s).match(/[A-Za-z0-9][A-Za-z0-9'’.,-]*/g) || []).length;
function clip(s, max) { s = String(s).replace(/\s+/g, " ").trim(); if (s.length <= max) return s;
  const cut = s.slice(0, max - 1), stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "));
  if (stop > max * 0.55) return cut.slice(0, stop + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…"; }
const slugify = s => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
const laneName = e => TRACKS[e.tr] + (e.hl ? " · " + (e.hl === "high" ? "High" : "Low") : "");
const allSources = e => { const m = MORE[e.id]; return e.src.concat(m ? m[1].filter(x => !e.src.some(y => y[1] === x[1])) : []); };
const fullText = e => e.d + (MORE[e.id] ? " " + MORE[e.id][0] : "");

/* ---------- stable addresses ---------- */
const lockFile = path.join(MUS, "slugs.json");
const lock = fs.existsSync(lockFile) ? JSON.parse(fs.readFileSync(lockFile, "utf8")) : {};
const taken = new Set(Object.values(lock));
for (const e of EV) {
  if (lock[e.id]) continue;
  const base = decOf(e) + "s/" + y4(e) + "-" + slugify(e.t); let s = base, n = 2;
  while (taken.has(s)) s = base + "-" + n++;
  lock[e.id] = s; taken.add(s);
}
fs.writeFileSync(lockFile, JSON.stringify(Object.fromEntries(Object.keys(lock).sort().map(k => [k, lock[k]])), null, 1) + "\n");
const pathOf = e => "/museum/" + lock[e.id] + "/";
const decPath = d => "/museum/" + d + "s/";
const decOfPath = e => +lock[e.id].slice(0, 4);   // the decade folder the exhibit lives in, fixed by the lock

/* ---------- titles and descriptions ---------- */
function exhibitTitle(e) { const y = y4(e), a = e.t + " (" + y + ") | " + SITE_NAME, b = e.t + " (" + y + ")";
  return a.length <= 60 ? a : b.length <= 60 ? b : clip(e.t, 52) + " (" + y + ")"; }
const decadeTitle = d => "American soccer in the " + d + "s | " + SITE_NAME + " Museum";
const INDEX_TITLE = "History Museum: American soccer from the 1860s to today | " + SITE_NAME;
const INDEX_DESC = "A history museum of soccer in the United States, 1860s to today: " + EV.length + " exhibits on one wall, the game's highs and lows beside immigration and U.S. history.";
const decadeDesc = d => clip((DEC[d] || "") + " " + EV.filter(e => decOf(e) === d).length + " exhibits from the " + d + "s in the history museum of American soccer.", 155);

/* ---------- pictures and plates as plain HTML ---------- */
function imageOf(e) { const v = V[e.id]; return v && v.k === "img" ? v : null; }
function visual(e) { const v = V[e.id]; if (!v) return "";
  if (v.k === "img") { const alt = (v.rec ? "Illustration: " : "") + v.alt;
    const cap = v.rec ? "<b>Illustration, not a photograph.</b> " + esc(v.cap) + " A modern recreation drawn for this museum with an AI image tool. It shows no real person."
                      : esc(v.cap) + (v.link ? ' <a href="' + esc(v.link) + '" rel="noopener">Image record</a>' : "");
    return '<figure><img src="/museum/img/' + esc(v.f) + '" alt="' + esc(alt) + '" loading="lazy"><figcaption>' + cap + "</figcaption></figure>"; }
  let t = "";
  if (v.k === "num") t = esc(v.n) + " " + esc(v.u);
  else if (v.k === "score") t = v.rows.map(r => esc(r[0]) + " " + r[1] + ", " + esc(r[2]) + " " + r[3]).join("; ");
  else if (v.k === "bar") t = esc(v.u) + ": " + v.rows.map(r => esc(r[0]) + ", " + esc(r[2])).join("; ");
  else if (v.k === "split") t = esc(v.u) + ", per 100: " + v.parts.map(p => esc(p[0]) + " " + p[1]).join("; ");
  else if (v.k === "years") t = v.list.join(", ") + ": " + esc(v.u);
  else if (v.k === "span") t = v.a + " to " + v.b + ": " + esc(v.n);
  return t ? '<p class="plate">' + t + "</p>" : ""; }
const srcList = e => { const s = allSources(e); return s.length ? "<ul>" + s.map(x => "<li>" + (x[1] ? '<a href="' + esc(x[1]) + '" rel="noopener">' + esc(x[0]) + "</a>" : esc(x[0])) + "</li>").join("") + "</ul>" : "<p>No source attached yet.</p>"; };
const link = (e, text) => '<a href="' + pathOf(e) + '">' + esc(text || e.t) + "</a>";
const liEx = a => a.length ? "<ul>" + a.map(v => "<li>" + esc(yr(v)) + ": " + link(v) + "</li>").join("") + "</ul>" : "<p>None on the wall yet.</p>";

/* ---------- head ---------- */
function jsonld(o) { return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + "</script>"; }
const WEBSITE = { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE + "/" };
const crumbs = items => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it[0], item: SITE + it[1] })) });
function head({ title, desc, url, image, imageAlt, type, ld }) {
  const img = image || DEFAULT_OG, big = !image;
  return ["<title>" + esc(title) + "</title>",
    '<meta name="description" content="' + esc(desc) + '">',
    '<link rel="canonical" href="' + SITE + url + '">',
    '<meta property="og:type" content="' + (type || "article") + '">',
    '<meta property="og:site_name" content="' + esc(SITE_NAME) + '">',
    '<meta property="og:title" content="' + esc(title) + '">',
    '<meta property="og:description" content="' + esc(desc) + '">',
    '<meta property="og:url" content="' + SITE + url + '">',
    '<meta property="og:image" content="' + esc(img) + '">',
    imageAlt ? '<meta property="og:image:alt" content="' + esc(imageAlt) + '">' : "",
    big ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">' : "",
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(title) + '">',
    '<meta name="twitter:description" content="' + esc(desc) + '">',
    '<meta name="twitter:image" content="' + esc(img) + '">',
    ld.map(jsonld).join("\n")].filter(Boolean).join("\n");
}

/* ---------- page bodies ---------- */
function roomsNav() { return DECADES.map(d => { const ev = EV.filter(e => decOf(e) === d), hi = ev.filter(e => e.hl === "high").length, lo = ev.filter(e => e.hl === "low").length;
  return '<a href="' + decPath(d) + '" data-dec="' + d + '"><strong>' + d + 's</strong><span class="n">' + ev.length + ' exhibits</span><span class="n">' + hi + " highs, " + lo + " lows</span></a>"; }).join(""); }

function exhibitBody(e) {
  const d = decOfPath(e), i = EV.indexOf(e), prev = EV[i - 1], next = EV[i + 1];
  const near = EV.filter(v => v.tr !== e.tr && Math.abs(v.y - e.y) <= 4.5);
  let h = '<article id="static"><p class="crumbs"><a href="/">' + esc(SITE_NAME) + '</a> › <a href="/museum/">The Museum</a> › <a href="' + decPath(d) + '">The ' + d + "s</a></p>";
  h += '<p class="k">' + esc(laneName(e)) + "</p><h1>" + esc(e.t) + '</h1><p class="yr">' + esc(yr(e)) + "</p>" + visual(e);
  h += "<p>" + esc(e.d) + "</p>" + (MORE[e.id] ? "<p>" + esc(MORE[e.id][0]) + "</p>" : "");
  if (e.tags.length) h += '<p class="tags">' + e.tags.map(esc).join(" · ") + "</p>";
  h += "<h2>Sources</h2>" + srcList(e);
  if (e.th.length) { h += "<h2>Threads through this exhibit</h2><ul>";
    e.th.forEach(t => { const line = EV.filter(v => v.th.includes(t)), k = line.indexOf(e), p = line[k - 1], n = line[k + 1];
      h += "<li>" + esc(THREADS[t]) + " (" + (k + 1) + " of " + line.length + ")" + (p ? ". Back: " + link(p, yr(p) + ", " + p.t) : "") + (n ? ". Next: " + link(n, yr(n) + ", " + n.t) : "") + "</li>"; });
    h += "</ul>"; }
  h += "<h2>On the wall in the same years</h2>" + (near.length ? liEx(near) : "<p>Nothing else within four years.</p>");
  h += '<p class="pn">' + (prev ? "<span>Previous exhibit: " + link(prev, yr(prev) + ", " + prev.t) + "</span>" : "") + (next ? "<span>Next exhibit: " + link(next, yr(next) + ", " + next.t) + "</span>" : "") +
       '<span><a href="' + decPath(d) + '">Back to the ' + d + 's room</a></span><span><a href="/museum/">The whole museum wall</a></span></p></article>';
  return h;
}
function decadeBody(d) {
  const ev = EV.filter(e => decOf(e) === d), hi = ev.filter(e => e.hl === "high" && e.tr !== "world"), lo = ev.filter(e => e.hl === "low" && e.tr !== "world"), fb = FB.find(p => p[0] === d);
  let h = '<article id="static"><p class="crumbs"><a href="/">' + esc(SITE_NAME) + '</a> › <a href="/museum/">The Museum</a></p><p class="k">Decade room</p><h1>The ' + d + "s in American soccer</h1>";
  if (DEC[d]) h += "<p>" + esc(DEC[d]) + "</p>";
  if (fb) h += '<p class="plate">' + fb[1] + " of every 100 residents were born abroad at the " + d + " census</p>";
  h += "<h2>High points (" + hi.length + ")</h2>" + liEx(hi) + "<h2>Low points (" + lo.length + ")</h2>" + liEx(lo);
  h += "<h2>Everything in the room (" + ev.length + ")</h2>";
  ev.forEach(e => { h += '<section class="ex"><h3>' + link(e) + '</h3><p class="meta">' + esc(yr(e)) + " · " + esc(laneName(e)) + "</p>" + visual(e) + "<p>" + esc(e.d) + "</p>" + (MORE[e.id] ? "<p>" + esc(MORE[e.id][0]) + "</p>" : "") + '<p class="meta">Sources:</p>' + srcList(e) + "</section>"; });
  const k = DECADES.indexOf(d), p = DECADES[k - 1], n = DECADES[k + 1];
  h += '<p class="pn">' + (p ? '<span>Earlier: <a href="' + decPath(p) + '">American soccer in the ' + p + "s</a></span>" : "") + (n ? '<span>Later: <a href="' + decPath(n) + '">American soccer in the ' + n + "s</a></span>" : "") + '<span><a href="/museum/">The whole museum wall</a></span></p></article>';
  return h;
}
function indexBody() {
  let h = '<div id="static"><p>The museum is one wall that runs from 1860 to today. Each room below is a decade. Open a room for its high points and low points, or go straight to any of the ' + EV.length + " exhibits.</p>";
  DECADES.forEach(d => { const ev = EV.filter(e => decOf(e) === d);
    h += '<h2><a href="' + decPath(d) + '">The ' + d + "s in American soccer</a></h2>" + (DEC[d] ? "<p>" + esc(DEC[d]) + "</p>" : "") + liEx(ev); });
  return h + '<p class="pn"><span><a href="/">' + esc(SITE_NAME) + ' home: three ways in</a></span><span><a href="/player-map">The player\'s journey map</a></span><span><a href="/films/">Films: a different way of looking at American soccer</a></span></p></div>';
}

/* ---------- write ---------- */
const layout = require("./layout");
const tpl = fs.readFileSync(path.join(MUS, "template.html"), "utf8")
  .replace("{{SHELL}}",layout.head).replace("{{NAV}}",layout.header("History Museum")).replace("{{FOOT}}",layout.footer);
const ROOMS = roomsNav();
function page(file, o) {
  const html = tpl.replace("{{HEAD}}", () => head(o)).replace("{{WALLTITLE}}", () => o.wallTitle).replace("{{STATIC}}", () => o.body).replace("{{ROOMS}}", () => ROOMS);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, html);
}
// remove decade folders from an earlier build, so a deleted exhibit leaves no orphan page
for (const d of DECADES) fs.rmSync(path.join(MUS, d + "s"), { recursive: true, force: true });

const WALL_H1 = '<h1 class="sj-title">History <em>Museum</em></h1>';
const WALL_P = '<p class="sj-title">History <em>Museum</em></p>';
page(path.join(MUS, "index.html"), { title: INDEX_TITLE, desc: INDEX_DESC, url: "/museum/", type: "website", wallTitle: WALL_H1, body: indexBody(),
  ld: [WEBSITE, crumbs([[SITE_NAME, "/"], ["The Museum", "/museum/"]])] });

const PD = {}, PT = {}, urls = ["/", "/player-map", "/about", "/forum", "/passport", "/ratings", "/privacy", "/museum/"];
films.generate();
for (const d of DECADES) {
  const title = decadeTitle(d), desc = decadeDesc(d), url = decPath(d), first = EV.filter(e => decOf(e) === d).map(imageOf).find(Boolean);
  PD[d] = [url, title]; urls.push(url);
  page(path.join(MUS, d + "s", "index.html"), { title, desc, url, wallTitle: WALL_P, body: decadeBody(d),
    image: first ? SITE + "/museum/img/" + first.f : null, imageAlt: first ? (first.rec ? "Illustration: " : "") + first.alt : null,
    ld: [WEBSITE, crumbs([[SITE_NAME, "/"], ["The Museum", "/museum/"], ["The " + d + "s", url]]),
      Object.assign({ "@context": "https://schema.org", "@type": "Article", headline: "The " + d + "s in American soccer", description: desc, url: SITE + url, inLanguage: "en", isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE + "/" } }, first ? { image: SITE + "/museum/img/" + first.f } : {})] });
}
const thin = [];
for (const e of EV) {
  const title = exhibitTitle(e), desc = clip(e.d, 155), url = pathOf(e), im = imageOf(e), d = decOfPath(e), src = allSources(e).map(x => x[1]).filter(Boolean);
  PT[e.id] = [url, title]; urls.push(url);
  const n = words(fullText(e)); if (n < THIN_WORDS) thin.push([e.id, y4(e), e.t, n, !!MORE[e.id], !!im, SITE + url]);
  page(path.join(MUS, lock[e.id], "index.html"), { title, desc, url, wallTitle: WALL_P, body: exhibitBody(e),
    image: im ? SITE + "/museum/img/" + im.f : null, imageAlt: im ? (im.rec ? "Illustration: " : "") + im.alt : null,
    ld: [WEBSITE, crumbs([[SITE_NAME, "/"], ["The Museum", "/museum/"], ["The " + d + "s", decPath(d)], [e.t, url]]),
      Object.assign({ "@context": "https://schema.org", "@type": "Article", headline: e.t, description: desc, url: SITE + url, inLanguage: "en", articleSection: TRACKS[e.tr], isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE + "/" } },
        e.tags.length ? { keywords: e.tags.join(", ") } : {}, im ? { image: SITE + "/museum/img/" + im.f } : {}, src.length ? { citation: src } : {})] });
}
fs.writeFileSync(path.join(MUS, "paths.js"), "/* Generated by build.js. Exhibit and decade addresses and titles. */\nwindow.PT = " + JSON.stringify(PT) + ";\nwindow.PD = " + JSON.stringify(PD) + ";\n");

/* ---------- sitemap, robots, report ---------- */
let lastmod; try { lastmod = cp.execSync("git log -1 --format=%cs -- museum", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (_) { }
lastmod = process.env.LASTMOD || lastmod || new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n' + urls.slice(0, 2).map(u => "  <url><loc>" + SITE + u + "</loc><lastmod>" + lastmod + "</lastmod></url>").join("\n") + "\n" + films.sitemap(films.today()) + "\n" + urls.slice(2).map(u => "  <url><loc>" + SITE + u + "</loc><lastmod>" + lastmod + "</lastmod></url>").join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(ROOT, "robots.txt"), "# Everyone is welcome to crawl and index this site, search engines and AI assistants included.\nUser-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /mod\nDisallow: /check\n\n" + ["Googlebot", "Googlebot-Video", "Bingbot", "Google-Extended", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Applebot", "Applebot-Extended", "CCBot", "Amazonbot", "DuckAssistBot", "Meta-ExternalAgent"].map(b => "User-agent: " + b + "\nAllow: /\nDisallow: /admin\nDisallow: /mod\nDisallow: /check\n").join("\n") + "\nSitemap: " + SITE + "/sitemap.xml\n");
fs.mkdirSync(path.join(ROOT, "reports"), { recursive: true });
const csv = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
fs.writeFileSync(path.join(ROOT, "reports", "museum-thin-exhibits.csv"), "id,year,title,words,has_longer_label,has_picture,url\n" + thin.sort((a, b) => a[3] - b[3]).map(r => r.map(csv).join(",")).join("\n") + "\n");

/* ---------- self-check ---------- */
const problems = [];
const missingAlt = EV.filter(e => imageOf(e) && !imageOf(e).alt).map(e => e.id); if (missingAlt.length) problems.push("pictures with no alt text: " + missingAlt.join(", "));
const missingImg = EV.filter(e => imageOf(e) && !fs.existsSync(path.join(MUS, "img", imageOf(e).f))).map(e => e.id); if (missingImg.length) problems.push("picture files missing: " + missingImg.join(", "));
const longT = Object.values(PT).concat(Object.values(PD)).filter(x => x[1].length > 60).length; if (longT) problems.push(longT + " titles over 60 characters");
console.log("museum build: " + EV.length + " exhibits, " + DECADES.length + " decades, " + urls.length + " addresses in sitemap.xml (lastmod " + lastmod + ")");
console.log("thin exhibits (under " + THIN_WORDS + " words): " + thin.length + " -> reports/museum-thin-exhibits.csv");
console.log(problems.length ? "PROBLEMS:\n - " + problems.join("\n - ") : "no missing alt text, picture files or over-long titles");
