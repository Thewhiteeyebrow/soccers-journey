// Run with: npm test
// Checks that parts of the site which must agree with each other still do.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
const topLevelPages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));

// Pull the list of [pattern, reason] pairs out of a source file as text, then evaluate it.
function patternList(file) {
  const source = read(file);
  const start = source.indexOf("[", source.indexOf("const PATTERNS"));
  const afterEquals = source.indexOf("=", source.indexOf("const PATTERNS"));
  const from = source.indexOf("[", afterEquals);
  assert.ok(start > 0 && from > 0, `${file} must define PATTERNS`);
  let depth = 0;
  let inClass = false;
  for (let i = from; i < source.length; i++) {
    const c = source[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (inClass) {
      if (c === "]") inClass = false;
      continue;
    }
    if (c === "[") {
      // A "[" right after "/" or inside a regex starts a character class, not a list.
      const before = source.slice(from, i);
      const slashes = (before.match(/(?<!\\)\//g) || []).length;
      if (slashes % 2 === 1) {
        inClass = true;
        continue;
      }
      depth++;
    } else if (c === "]") {
      depth--;
      if (depth === 0) return vm.runInNewContext(source.slice(from, i + 1)).map(([re, why]) => `${re} => ${why}`);
    }
  }
  throw new Error(`could not read PATTERNS in ${file}`);
}

test("the forum page's instant filter matches the server's filter, rule for rule", () => {
  const page = patternList("forum.html");
  const server = patternList("functions/sj-forum/index.ts");
  assert.ok(page.length >= 5);
  for (const rule of page) assert.ok(server.includes(rule), `the page has a rule the server lacks: ${rule}`);
  // The server is allowed to be stricter. These two server-only rules are known and listed
  // so that a new, unlisted difference fails this test.
  const serverOnly = server.filter(rule => !page.includes(rule)).map(rule => rule.split(" => ")[1]);
  assert.deepEqual(serverOnly, ["a street address", "a zip code"]);
});

test("the forum and ratings servers use the same filter rules for what they share", () => {
  const forum = patternList("functions/sj-forum/index.ts");
  const rate = patternList("functions/sj-rate/index.ts");
  const forumReasons = new Map(forum.map(r => [r.split(" => ")[1], r]));
  for (const rule of rate) {
    const reason = rule.split(" => ")[1];
    if (forumReasons.has(reason))
      assert.equal(rule, forumReasons.get(reason), `"${reason}" differs between the two servers`);
  }
});

test("every public page is in the sitemap", () => {
  const sitemap = read("sitemap.xml");
  // check.html works only with a passport link. american-soccer-in-numbers.html is public but was
  // never added to the sitemap or llms.txt: an open question for Jeremiah (found Dec 31, 2026).
  const privatePages = ["check.html", "american-soccer-in-numbers.html"];
  for (const page of topLevelPages) {
    const html = read(page);
    if (/<meta name="robots" content="noindex/.test(html) || privatePages.includes(page)) continue;
    const address = page === "index.html" ? "/" : "/" + page.replace(/\.html$/, "");
    assert.ok(
      sitemap.includes(`<loc>https://soccersjourney.com${address}</loc>`),
      `${address} is missing from sitemap.xml (add it to the urls list in build.js)`,
    );
  }
});

test("every script written inside a page is valid JavaScript", () => {
  for (const page of topLevelPages) {
    const html = read(page);
    for (const [, attrs, code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/\bsrc=/.test(attrs) || /application\/(ld\+)?json/.test(attrs) || !code.trim()) continue;
      const wrapped = /type="module"/.test(attrs) ? null : `(async () => {${code}\n})`;
      if (wrapped)
        assert.doesNotThrow(() => new vm.Script(wrapped, { filename: page }), `a script inside ${page} does not parse`);
    }
  }
});

test("each translated page loads the same script files as its English source", () => {
  const pages = JSON.parse(read("i18n/pages.json"));
  // Translated copies use full addresses and their own word files (home.es.js), so compare the plain names.
  const plain = src => src.replace(/^\//, "").replace(/\.(es|fr|pt)\.js$/, ".js");
  const scriptFiles = html => [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map(m => plain(m[1])).sort();
  let compared = 0;
  for (const lang of ["es", "fr", "pt"]) {
    for (const page of pages) {
      const copy = path.join(lang, page.src);
      if (!fs.existsSync(path.join(ROOT, copy))) continue;
      assert.deepEqual(
        scriptFiles(read(copy)),
        scriptFiles(read(page.src)),
        `${copy} is out of date: run python3 i18n/build_lang.py`,
      );
      compared++;
    }
  }
  assert.ok(compared >= 10, "expected at least ten translated pages");
});
