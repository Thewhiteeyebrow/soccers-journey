/* Shared by every page that talks to the server or signs with the passport.
   One copy on purpose: a fix here reaches the forum, moderation, ratings and admin pages together.
   Loaded as a plain script before each page's own script, so these names are available to it:
   SJ, $, esc, sha, pp, keys, sign. */
"use strict";

/* The server this site talks to. */
const SJ = { url: "https://jacakuicfwclkvjzxdgh.supabase.co" };

/* Find one element on the page. */
const $ = selector => document.querySelector(selector);

/* Make text safe to place inside HTML. */
const esc = text =>
  String(text == null ? "" : text).replace(
    /[&<>"]/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

/* ----- the passport on this device, used only to sign ----- */
const SJ_ENCODER = new TextEncoder();

/* The fixed 16-byte header that turns a 32-byte Ed25519 seed into a PKCS#8 private key. */
const SJ_PKCS8_ED25519_HEADER = Uint8Array.from([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
]);

/* Bytes to URL-safe base64 with no padding. */
function sjBase64Url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/* Hex text to bytes. */
function sjUnhex(hex) {
  return Uint8Array.from(hex.match(/.{2}/g).map(pair => parseInt(pair, 16)));
}

/* SHA-256 of a string, as hex. */
async function sha(text) {
  const digest = await crypto.subtle.digest("SHA-256", SJ_ENCODER.encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* The passport saved on this device, or null. */
function pp() {
  try {
    return JSON.parse(localStorage.getItem("sj.pp")) || null;
  } catch (e) {
    return null;
  }
}

/* The passport's private key, ready to sign, or null if there is no passport
   or this browser cannot use it. Two kinds of passport exist: Ed25519 and P-256. */
async function keys() {
  const passport = pp();
  if (!passport || !passport.num) return null;
  try {
    if (passport.alg === "ed25519" && passport.seed) {
      const pkcs8 = new Uint8Array(48);
      pkcs8.set(SJ_PKCS8_ED25519_HEADER);
      pkcs8.set(sjUnhex(passport.seed), 16);
      const priv = await crypto.subtle.importKey("pkcs8", pkcs8, { name: "Ed25519" }, false, ["sign"]);
      return { priv, alg: "ed25519", num: passport.num };
    }
    if (passport.alg === "p256" && passport.jwk) {
      const priv = await crypto.subtle.importKey("jwk", passport.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, [
        "sign",
      ]);
      return { priv, alg: "p256", num: passport.num };
    }
  } catch (e) {}
  return null;
}

/* Sign a message with the passport. Returns { number, sig } or null. */
async function sign(message) {
  const key = await keys();
  if (!key) return null;
  const algorithm = key.alg === "ed25519" ? { name: "Ed25519" } : { name: "ECDSA", hash: "SHA-256" };
  const signature = await crypto.subtle.sign(algorithm, key.priv, SJ_ENCODER.encode(message));
  return { number: key.num, sig: sjBase64Url(signature) };
}
