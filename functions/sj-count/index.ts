// sj-count: whole-site counters. hit = add one to today's count for an event. read = daily counts, admin passport only.
// Stores nothing about the visitor. The IP is hashed only for the rate limit and never written to the funnel table.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = new Set(["https://soccersjourney.com", "https://www.soccersjourney.com"]);
const EVENTS = new Set(["landed", "placed", "opened", "stamped", "printed", "returned", "door", "film_play", "film_done", "film2_play", "film2_done", "film3_play", "film3_done", "film4_play", "film4_done", "film5_play", "film5_done", "museum", "exhibit", "asked",
  // sharing, added Dec 26, 2026
  "post_made", "post_shared", "post_saved", "post_caption", "card_made", "card_shared", "card_saved", "card_caption", "link_fb", "link_li", "link_x", "link_email", "link_copy", "link_native", "jcard_shared", "jcard_saved", "jcard_copy"]);
// Per-item counts: ex:<exhibit id>, pl:<place id> and sh:<film>:<share kind>. The shapes are fixed so the table cannot be filled with junk.
const ITEM = /^(ex:[a-z]-(18[6-9]\d|19\d\d|20[0-2]\d)[a-z]?|pl:[a-z0-9]{1,16}|sh:film[0-9]{0,2}:(card_made|card_shared|card_saved|card_caption|link_fb|link_li|link_x|link_email|link_copy|link_native))$/;
function cors(origin: string | null) {
  const ok = origin && ORIGINS.has(origin) ? origin : "https://soccersjourney.com";
  return { "Access-Control-Allow-Origin": ok, "Vary": "Origin", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
}
async function sha(s: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join(""); }
function unb64(s: string) { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - s.length % 4) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); }
async function verify(pub: string, alg: string, sig: string, msg: string): Promise<boolean> {
  try {
    const raw = unb64(pub); const data = new TextEncoder().encode(msg); const s = unb64(sig);
    if (alg === "ed25519") { const k = await crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]); return await crypto.subtle.verify({ name: "Ed25519" }, k, s, data); }
    if (alg === "p256") { const k = await crypto.subtle.importKey("raw", raw, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]); return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, s, data); }
  } catch (e) { console.error("verify", (e as Error).message); }
  return false;
}
const bad = (H: Record<string, string>, error: string, status = 400) => new Response(JSON.stringify({ error }), { status, headers: H });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin"); const H = cors(origin);
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return bad(H, "method", 405);
  if (origin && !ORIGINS.has(origin)) return bad(H, "origin", 403);
  const raw = await req.text(); if (raw.length > 2000) return bad(H, "size", 413);
  let msg: any; try { msg = JSON.parse(raw || "{}"); } catch { return bad(H, "json"); }
  const fn = String(msg.fn || ""); const a = (msg.body && typeof msg.body === "object") ? msg.body : {};
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "0";
  const ipHash = (await sha(ip + "|sjgate")).slice(0, 24);
  const limits: Record<string, number> = { hit: 600, read: 60 }; // 600/hour per IP: a school or club behind one address is many visitors
  if (!(fn in limits)) return bad(H, "op");
  const { data: ok } = await sb.rpc("sj_gate_check", { p_ip_hash: ipHash, p_fn: "count_" + fn, p_limit: limits[fn] });
  if (!ok) return bad(H, "slow down", 429);

  if (fn === "hit") {
    const ev = String(a.event || ""); if (!EVENTS.has(ev) && !ITEM.test(ev)) return bad(H, "event");
    const { error } = await sb.rpc("sj_funnel_hit", { p_event: ev }); if (error) { console.error(error.message); return bad(H, "db"); }
    return new Response("{}", { headers: H });
  }

  // read: admin passport signs `count|read|ts`
  const number = String(a.number || ""), ts = Number(a.ts || 0), sig = String(a.sig || "");
  if (!/^SJ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(number) || Math.abs(Date.now() - ts) > 5 * 60 * 1000) return bad(H, "auth", 401);
  const { data: pk } = await sb.rpc("sj_pp_pub", { a: { number } }); if (!pk || !pk.pub) return bad(H, "no passport", 401);
  if (!(await verify(String(pk.pub), String(pk.alg), sig, `count|read|${ts}`))) return bad(H, "sig", 401);
  const days = Math.min(90, Math.max(1, Number(a.days || 30)));
  const { data, error } = await sb.rpc("sj_funnel_admin_read", { p_number: number, p_days: days });
  if (error) return bad(H, /not admin/.test(error.message || "") ? "not admin" : "db", 403);
  return new Response(JSON.stringify({ rows: data || [] }), { headers: H });
});
