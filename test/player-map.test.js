// Run with: npm test
// Checks the Player Map's built files against their sources.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { outputs } = require("../scripts/build-map.js");

const ROOT = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

for (const [file, expected] of Object.entries(outputs)) {
  test(`${file} is up to date with src/player-map/`, () => {
    assert.ok(read(file) === expected, `${file} is stale or was edited by hand: run npm run build:map`);
  });
}

test("the built Player Map script is valid JavaScript", () => {
  assert.doesNotThrow(() => new vm.Script(read("assets/journey/player-map.js"), { filename: "player-map.js" }));
});

test("the Player Map page loads the built files and holds no large script or style of its own", () => {
  const html = read("player-map.html");
  assert.equal(html.split('<link rel="stylesheet" href="/assets/journey/player-map.css">').length - 1, 1);
  assert.equal(html.split('<script src="/assets/journey/player-map.js"></script>').length - 1, 1);
  assert.doesNotMatch(html, /<style[\s>]/, "styles belong in src/player-map/css/");
  for (const [, attrs, code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=/.test(attrs)) continue;
    assert.ok(code.split("\n").length <= 3, "page logic belongs in src/player-map/js/");
  }
});

test("the page's own styles load before the shared site styles, as they did when written in the page", () => {
  const html = read("player-map.html");
  const own = html.indexOf("/assets/journey/player-map.css");
  assert.ok(own < html.indexOf("/assets/journey/site.css") && own < html.indexOf("/assets/journey/map.css"));
});
