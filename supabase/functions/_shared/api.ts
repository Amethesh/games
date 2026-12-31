// Shared by the Edge Functions: who is calling, JSON answers, CORS.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export const cors = {
  "Access-Control-Allow-Origin": "*",   // every call needs the user's own login token, so any page may ask
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const fail = (status: number, message: string): never => { throw new ApiError(status, message); };

/** Supabase sets these for every function. Newer projects have named secret keys instead of the service role key. */
function secretKey(): string {
  const old = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (old) return old;
  const named = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  return named.default || Object.values(named)[0] as string;
}
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin: SupabaseClient = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), noSession);

/** A separate client for checking a password, so the admin client never picks up someone's session. */
export const throwaway = () => createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), noSession);

export interface Me {
  id: string; role: "student" | "teacher" | "admin"; login_id: string; full_name: string;
  must_change_password: boolean; active: boolean;
}

async function whoIsCalling(req: Request): Promise<Me> {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) fail(401, "Please log in again.");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) fail(401, "Please log in again.");
  const { data: me, error: e2 } = await admin.from("profiles")
    .select("id, role, login_id, full_name, must_change_password, active").eq("id", data.user!.id).maybeSingle();
  if (e2) throw e2;
  if (!me || !me.active) fail(403, "This account is not active.");
  return me as Me;
}

/** Runs one of `actions` ({ action: "name", … } in the POST body) for the logged-in user. */
// deno-lint-ignore no-explicit-any
export function serve(actions: Record<string, (me: Me, body: any) => Promise<unknown>>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    const json = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
    try {
      if (req.method !== "POST") fail(405, "Use POST.");
      const me = await whoIsCalling(req);
      const body = await req.json().catch(() => fail(400, "Bad request."));
      const run = body && Object.hasOwn(actions, body.action) ? actions[body.action] : fail(400, "Unknown action.");
      return json(200, await run(me, body));
    } catch (e) {
      if (e instanceof ApiError) return json(e.status, { error: e.message });
      console.error(e);
      return json(500, { error: "Something went wrong on the server. Please try again." });
    }
  });
}

/** Database errors become exceptions. */
export function must<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}
