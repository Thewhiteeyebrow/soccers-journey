// sj-admin: the owner's page. Email and password sign-in is handled by Supabase Auth; this function checks that the signed-in
// email is on the admin list before it returns anything or changes anything. First-time setup and password resets are signed
// by the admin passport, so a password is typed by its owner on the site and is never sent anywhere else.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const ORIGINS = new Set(["https://soccersjourney.com", "https://www.soccersjourney.com"]);
function cors(origin: string | null) {
  const ok = origin && ORIGINS.has(origin) ? origin : "https://soccersjourney.com";
  return { "Access-Control-Allow-Origin": ok, "Vary": "Origin", "Access-Control-Allow-Headers": "content-type, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json", "Cache-Control": "no-store" };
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
const okJson = (H: Record<string, string>, v: unknown) => new Response(JSON.stringify(v), { headers: H });
const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,80}\.[a-z]{2,20}$/;
const goodPw = (p: string) => typeof p === "string" && p.length >= 12 && p.length <= 72;

// Create the sign-in for an admin email, or set a new password if it already exists.
async function setPassword(email: string, password: string): Promise<boolean> {
  const made = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (!made.error) return true;
  for (let page = 1; page <= 5; page++) {
    const { data } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    const u = data?.users?.find(x => (x.email || "").toLowerCase() === email);
    if (u) { const up = await sb.auth.admin.updateUserById(u.id, { password, email_confirm: true }); if (up.error) console.error("setpw", up.error.message); return !up.error; }
    if (!data || data.users.length < 200) break;
  }
  console.error("setpw", made.error.message); return false;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin"); const H = cors(origin);
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return bad(H, "method", 405);
  if (!origin || !ORIGINS.has(origin)) return bad(H, "origin", 403);
  const raw = await req.text(); if (raw.length > 4000) return bad(H, "size", 413);
  let msg: any; try { msg = JSON.parse(raw || "{}"); } catch { return bad(H, "json"); }
  const fn = String(msg.fn || ""); const a = (msg.body && typeof msg.body === "object") ? msg.body : {};
  const limits: Record<string, number> = { setup: 10, me: 300, counts: 300, forum: 300, admins: 120, add: 20, remove: 20 };
  if (!(fn in limits)) return bad(H, "op");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "0";
  const ipHash = (await sha(ip + "|sjgate")).slice(0, 24);
  const { data: okGate } = await sb.rpc("sj_gate_check", { p_ip_hash: ipHash, p_fn: "admin_" + fn, p_limit: limits[fn] });
  if (!okGate) return bad(H, "slow down", 429);

  // First-time setup or a password reset, signed by the admin passport on the device that holds it.
  if (fn === "setup") {
    const email = String(a.email || "").trim().toLowerCase(), password = String(a.password || ""), number = String(a.number || ""), ts = Number(a.ts || 0), sig = String(a.sig || "");
    if (!EMAIL.test(email)) return bad(H, "email");
    if (!goodPw(password)) return bad(H, "password");
    if (!/^SJ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(number) || Math.abs(Date.now() - ts) > 5 * 60 * 1000) return bad(H, "auth", 401);
    const { data: pk } = await sb.rpc("sj_pp_pub", { a: { number } }); if (!pk || !pk.pub) return bad(H, "no passport", 401);
    if (!(await verify(String(pk.pub), String(pk.alg), sig, `admin|setup|${email}|${ts}`))) return bad(H, "sig", 401);
    const { data: isPp } = await sb.rpc("sj_admin_pp_is", { p_number: number }); if (!isPp) return bad(H, "not admin", 403);
    const { error } = await sb.rpc("sj_admin_add", { p_email: email, p_by: "passport" });
    if (error) return bad(H, /admin limit/.test(error.message || "") ? "admin limit" : "db", 400);
    if (!(await setPassword(email, password))) return bad(H, "could not set the password", 500);
    return okJson(H, { ok: true });
  }

  // Everything else needs a signed-in admin.
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || token.length > 4000) return bad(H, "sign in", 401);
  const { data: who, error: whoErr } = await sb.auth.getUser(token);
  const me = (who?.user?.email || "").toLowerCase();
  if (whoErr || !me || !who?.user?.email_confirmed_at) return bad(H, "sign in", 401);
  const { data: isAdmin } = await sb.rpc("sj_admin_is", { p_email: me }); if (!isAdmin) return bad(H, "not admin", 403);

  if (fn === "me") return okJson(H, { email: me });
  if (fn === "counts") {
    const { data, error } = await sb.rpc("sj_admin_funnel", { p_days: Math.min(90, Math.max(1, Number(a.days || 30))) });
    if (error) { console.error(error.message); return bad(H, "db"); }
    return okJson(H, { rows: data || [] });
  }
  if (fn === "forum") {
    const action = String(a.action || ""); if (!["held", "recent", "approve", "remove"].includes(action)) return bad(H, "action");
    const { data, error } = await sb.rpc("sj_admin_forum", { a: { action, id: a.id ? String(a.id).slice(0, 20) : "", reason: a.reason ? String(a.reason).slice(0, 120) : "" } });
    if (error) { console.error(error.message); return bad(H, "db"); }
    return okJson(H, data);
  }
  if (fn === "admins") { const { data } = await sb.rpc("sj_admin_list"); return okJson(H, { admins: data || [], me }); }
  if (fn === "add") {
    const email = String(a.email || "").trim().toLowerCase(), password = String(a.password || "");
    if (!EMAIL.test(email)) return bad(H, "email");
    if (!goodPw(password)) return bad(H, "password");
    const { data: added, error } = await sb.rpc("sj_admin_add", { p_email: email, p_by: me });
    if (error) return bad(H, /admin limit/.test(error.message || "") ? "admin limit" : "db", 400);
    if (added && added.existing) return bad(H, "already an admin", 400); // one admin can never reset another's password
    if (!(await setPassword(email, password))) return bad(H, "could not set the password", 500);
    return okJson(H, { ok: true });
  }
  if (fn === "remove") {
    const email = String(a.email || "").trim().toLowerCase(); if (!EMAIL.test(email)) return bad(H, "email");
    const { error } = await sb.rpc("sj_admin_remove", { p_email: email, p_by: me });
    if (error) return bad(H, /self/.test(error.message || "") ? "You cannot remove yourself." : "db", 400);
    return okJson(H, { ok: true });
  }
  return bad(H, "op");
});
