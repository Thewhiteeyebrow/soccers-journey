// Run with: npm test
// Checks the shared passport code in assets/journey/shared.js.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const { execSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const SHARED = fs.readFileSync(path.join(ROOT, "assets/journey/shared.js"), "utf8");
const PAGES = ["forum.html", "mod.html", "ratings.html", "admin.html"];
const EXPORTS = "\n;({ SJ, $, esc, sha, pp, keys, sign });";

// A pretend browser holding one saved passport.
function browser(passport) {
  const store = { "sj.pp": passport ? JSON.stringify(passport) : null };
  return vm.createContext({
    crypto: webcrypto,
    TextEncoder,
    Uint8Array,
    btoa,
    JSON,
    String,
    parseInt,
    localStorage: { getItem: k => store[k] ?? null },
    document: { querySelector: s => "found " + s },
  });
}
const load = (code, passport) => vm.runInContext(code + EXPORTS, browser(passport));
const fromB64Url = s => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

const SEED = "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f";
const ED_PASSPORT = { num: "SJ-TEST-0001", alg: "ed25519", seed: SEED };

test("an Ed25519 passport signs, and the signature verifies", async () => {
  const api = load(SHARED, ED_PASSPORT);
  const out = await api.sign("forum|post|notpicked||1|abc");
  assert.equal(out.number, "SJ-TEST-0001");
  const pkcs8 = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), Buffer.from(SEED, "hex")]);
  const priv = await webcrypto.subtle.importKey("pkcs8", pkcs8, { name: "Ed25519" }, true, ["sign"]);
  const jwk = await webcrypto.subtle.exportKey("jwk", priv);
  const pub = await webcrypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, crv: jwk.crv, x: jwk.x },
    { name: "Ed25519" },
    false,
    ["verify"],
  );
  const ok = await webcrypto.subtle.verify(
    { name: "Ed25519" },
    pub,
    fromB64Url(out.sig),
    new TextEncoder().encode("forum|post|notpicked||1|abc"),
  );
  assert.equal(ok, true);
  assert.doesNotMatch(out.sig, /[+/=]/);
});

test("a P-256 passport signs, and the signature verifies", async () => {
  const pair = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await webcrypto.subtle.exportKey("jwk", pair.privateKey);
  const api = load(SHARED, { num: "SJ-TEST-0002", alg: "p256", jwk });
  const out = await api.sign("count|read|1");
  const ok = await webcrypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    pair.publicKey,
    fromB64Url(out.sig),
    new TextEncoder().encode("count|read|1"),
  );
  assert.equal(ok, true);
});

test("no passport, or a broken one, gives null and does not throw", async () => {
  assert.equal(await load(SHARED, null).sign("x"), null);
  assert.equal(await load(SHARED, { num: "SJ-X", alg: "ed25519", seed: "z" }).sign("x"), null);
  assert.equal(await load(SHARED, { alg: "ed25519", seed: SEED }).sign("x"), null);
});

test("esc and sha behave as the pages expect", async () => {
  const api = load(SHARED, null);
  assert.equal(api.esc(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.equal(api.esc(null), "");
  assert.equal(await api.sha("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(api.SJ.url, "https://jacakuicfwclkvjzxdgh.supabase.co");
});

test("the shared code signs exactly as the code it replaced (Ed25519 is deterministic)", async t => {
  let old;
  try {
    old = execSync("git show 3f44635:forum.html", { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch (e) {
    return t.skip("commit 3f44635 is not in this checkout");
  }
  const lines = old
    .split("\n")
    .filter(l =>
      /^(const enc = |const b64 = |const unhex = |function pp\(|async function keys\(|async function sign\()/.test(l),
    );
  assert.equal(lines.length, 6);
  const before = await vm.runInContext(lines.join("\n") + "\n;sign", browser(ED_PASSPORT))("forum|mod|held||42");
  const after = await load(SHARED, ED_PASSPORT).sign("forum|mod|held||42");
  assert.deepEqual(after, before);
});

for (const page of PAGES) {
  test(`${page} loads shared.js before its own script and redefines nothing`, () => {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    const tag = '<script src="/assets/journey/shared.js"></script>';
    assert.equal(html.split(tag).length - 1, 1, "shared.js must be loaded exactly once");
    const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    const main = inline[inline.length - 1];
    assert.ok(html.indexOf(tag) < html.indexOf(main), "shared.js must come first");
    assert.doesNotMatch(main, /0x30,0x2e,0x02,0x01/, "signing code must not be pasted into the page");
    // Compiling both together fails if the page declares a name shared.js already owns.
    new vm.Script(SHARED + "\n" + main.replace('"use strict";', ""), { filename: page });
  });
}
