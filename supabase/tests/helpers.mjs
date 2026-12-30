// Local Supabase only (supabase start). Keys are the fixed public ones every local stack uses.
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

let status;
try {
  status = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] })
    .split(/\r?\n/).filter((l) => l.startsWith("{") || l.startsWith(" ") || l.startsWith("}")).join("\n"));
} catch (e) {
  console.error("Supabase is not running here. Start Docker, then: npx supabase start");
  process.exit(1);
}
export const URL_ = status.API_URL, KEY = status.PUBLISHABLE_KEY || status.ANON_KEY;
if (!/127\.0\.0\.1|localhost/.test(URL_)) throw new Error("These tests only run against a local Supabase.");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const root = createClient(URL_, status.SERVICE_ROLE_KEY, opts);
export const anon = () => createClient(URL_, KEY, opts);

export async function login(id, password) {
  const c = anon();
  const { error } = await c.auth.signInWithPassword({ email: `${id}@10xschool.com`, password });
  if (error) throw error;
  c.me = (await c.auth.getUser()).data.user.id;
  /** Calls an Edge Function; returns { status, ...answer }. */
  c.call = async (fn, body) => {
    const { data: { session } } = await c.auth.getSession();
    const r = await fetch(`${URL_}/functions/v1/${fn}`, { method: "POST", body: JSON.stringify(body),
      headers: { Authorization: `Bearer ${session.access_token}`, apikey: KEY, "Content-Type": "application/json" } });
    return { status: r.status, ...(await r.json()) };
  };
  return c;
}
/** An admin to start from, as the set-up guide makes the first one. */
export async function firstAdmin(password = "admin-pass-1") {
  const id = "ADM" + Date.now().toString(36).toUpperCase();
  const { data, error } = await root.auth.admin.createUser({ email: `${id}@10xschool.com`, password, email_confirm: true });
  if (error) throw error;
  const { error: e2 } = await root.from("profiles").insert({ id: data.user.id, role: "admin", login_id: id, full_name: "Test Admin", must_change_password: false });
  if (e2) throw e2;
  return { id, password, client: await login(id, password) };
}
