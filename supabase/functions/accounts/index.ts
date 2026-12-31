// Accounts: everything that needs Supabase's admin key.
//   create          add students (teachers and admins) or teachers and admins (admins only), up to 50 at a time
//   update          change a person's details
//   reset_password  new first password, to be changed at the next login
//   set_active      switch an account off or on again
//   new_id          swap an old, messy ID for a clean one
//   change_password the logged-in person's own password
// A new password ends every open login of that person: the page logs them in again with the new one.
import { admin, ApiError, fail, type Me, must, serve, throwaway } from "../_shared/api.ts";

// The ID a child types is the first part of a login address nobody ever sees, e.g. S1001 -> s1001@10xschool.com.
// The old website uses the same addresses, which is why its students can log in here with the ID they know.
const DOMAIN = Deno.env.get("LOGIN_DOMAIN") || "10xschool.com";
const emailOf = (loginId: string) => `${loginId.toLowerCase()}@${DOMAIN}`;

const WORDS = ("apple banana bridge butter candle carrot castle cherry circle cloud comet cookie dolphin dragon eagle ember falcon " +
  "feather flower forest galaxy garden guitar hammer harbor honey island jungle kitten ladder lemon lion mango maple marble meadow " +
  "melon meteor mirror monkey mountain ocean orange orbit panda paper parrot peach pencil penguin pepper piano planet pocket puzzle " +
  "rabbit rainbow river robot rocket saturn shadow silver spider spring star summer sunset tiger tulip turtle violet volcano walnut window winter").split(" ");
function randomInt(n: number): number {   // even odds for every value
  const limit = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= limit);
  return a[0] % n;
}
/** Easy to read out and type, e.g. "tiger-4827". Only for the first login: it has to be changed then. */
const firstPassword = () => `${WORDS[randomInt(WORDS.length)]}-${1000 + randomInt(9000)}`;

// deno-lint-ignore no-explicit-any
type Any = any;
const text = (v: Any, max: number) => (v == null || String(v).trim() === "" ? null : String(v).trim().slice(0, max));

/** The details of a person, checked. Only the fields present in `b` are returned. */
async function details(b: Any, me: Me, role: string): Promise<Record<string, Any>> {
  const out: Record<string, Any> = {};
  if ("full_name" in b) out.full_name = text(b.full_name, 80) ?? fail(400, "Type a name.");
  if ("program" in b) {
    out.program = text(b.program, 10);
    if (out.program && !["m3", "vedic"].includes(out.program)) fail(400, "Unknown programme.");
  }
  if ("level" in b) out.level = text(b.level, 40);
  if ("dob" in b) {
    out.dob = text(b.dob, 10);
    if (out.dob) {
      const d = new Date(out.dob + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(out.dob) || isNaN(+d) || d.toISOString().slice(0, 10) !== out.dob) {
        fail(400, `"${out.dob}" is not a date (use YYYY-MM-DD).`);
      }
    }
  }
  if ("parent_name" in b) out.parent_name = text(b.parent_name, 80);
  if ("contact_email" in b) out.contact_email = text(b.contact_email, 120);
  if ("contact_phone" in b) out.contact_phone = text(b.contact_phone, 30);
  if ("notes" in b) out.notes = text(b.notes, 1000);
  if ("teacher_id" in b && role === "student" && me.role === "admin") {
    out.teacher_id = b.teacher_id || null;
    if (out.teacher_id) {
      const t = must(await admin.from("profiles").select("role").eq("id", out.teacher_id).maybeSingle()) as Any;
      if (!t || t.role === "student") fail(400, "That teacher does not exist.");
    }
  }
  return out;
}

/** The person `id`, if the caller may manage them: admins everyone, teachers their own students. */
async function managed(me: Me, id: string) {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) fail(400, "Who?");
  const p = must(await admin.from("profiles").select("id, role, login_id, full_name, teacher_id, active").eq("id", id).maybeSingle()) as Any;
  if (!p || !(me.role === "admin" || (me.role === "teacher" && p.role === "student" && p.teacher_id === me.id))) {
    fail(403, "You can only change your own students.");
  }
  return p;
}

const isTaken = (e: Any) => e?.code === "email_exists" || e?.status === 422 && /already/i.test(e?.message || "");

async function createOne(me: Me, b: Any) {
  const role = b?.role || "student";
  if (!["student", "teacher", "admin"].includes(role)) fail(400, "Unknown role.");
  if (role !== "student" && me.role !== "admin") fail(403, "Only an admin can add teachers.");
  const d = await details({ full_name: "", ...b }, me, role);
  if (role === "student" && me.role === "teacher") d.teacher_id = me.id;
  const password = firstPassword();
  for (let i = 0; i < 25; i++) {   // the old website may already use an ID: take the next one
    const login_id = must(await admin.rpc("next_login_id", { p_role: role })) as string;
    const { data, error } = await admin.auth.admin.createUser({ email: emailOf(login_id), password, email_confirm: true });
    if (error) { if (isTaken(error)) continue; throw error; }
    const id = data.user!.id;
    const ins = await admin.from("profiles").insert({ ...d, id, role, login_id, created_by: me.id });
    if (ins.error) { await admin.auth.admin.deleteUser(id); throw ins.error; }
    return { ok: true, id, login_id, full_name: d.full_name, role, password };
  }
  throw new Error("no free login ID");
}

serve({
  async create(me, b) {
    if (me.role === "student") fail(403, "Only teachers can add students.");
    const people = Array.isArray(b.people) ? b.people : [];
    if (!people.length || people.length > 50) fail(400, "Send between 1 and 50 people at a time.");
    const out: Any[] = new Array(people.length);
    let next = 0;
    await Promise.all(Array.from({ length: 5 }, async () => {
      while (next < people.length) {
        const i = next++;
        try { out[i] = await createOne(me, people[i]); } catch (e) {
          const known = e instanceof ApiError;
          if (!known) console.error(e);
          out[i] = { ok: false, full_name: String(people[i]?.full_name || ""), error: known ? (e as Error).message : "Could not be added, please try again." };
        }
      }
    }));
    return { people: out };
  },

  async update(me, b) {
    const p = await managed(me, b.id);
    const d = await details(b.fields || {}, me, p.role);
    if (Object.keys(d).length) must(await admin.from("profiles").update(d).eq("id", p.id));
    return { ok: true };
  },

  async reset_password(me, b) {
    const p = await managed(me, b.id);
    const password = firstPassword();
    must(await admin.auth.admin.updateUserById(p.id, { password }) as Any);
    must(await admin.from("profiles").update({ must_change_password: true }).eq("id", p.id));
    return { ok: true, login_id: p.login_id, full_name: p.full_name, password };
  },

  async set_active(me, b) {
    const p = await managed(me, b.id);
    if (p.id === me.id) fail(400, "You can't switch off your own account.");
    const active = b.active === true;
    // The profile flag stops all data access at once; the ban also stops new logins.
    must(await admin.from("profiles").update({ active }).eq("id", p.id));
    must(await admin.auth.admin.updateUserById(p.id, { ban_duration: active ? "none" : "876000h" }) as Any);
    return { ok: true, active };
  },

  async new_id(me, b) {
    const p = await managed(me, b.id);
    for (let i = 0; i < 25; i++) {
      const login_id = must(await admin.rpc("next_login_id", { p_role: p.role })) as string;
      const { error } = await admin.auth.admin.updateUserById(p.id, { email: emailOf(login_id), email_confirm: true });
      if (error) { if (isTaken(error)) continue; throw error; }
      must(await admin.from("profiles").update({ login_id }).eq("id", p.id));
      return { ok: true, login_id, old_id: p.login_id };
    }
    throw new Error("no free login ID");
  },

  async change_password(me, b) {
    const password = String(b.password || ""), min = me.role === "student" ? 6 : 8;
    if (password.length < min) fail(400, `Use at least ${min} letters or numbers.`);
    if (password.length > 72) fail(400, "That password is too long.");
    if (password.toLowerCase().includes(me.login_id.toLowerCase())) fail(400, "Don't use your ID in your password.");
    // First login: they have just typed the first password. Later, ask for the current one, so nobody can
    // change it on a computer that was left logged in.
    if (!me.must_change_password || b.current) {
      const { error } = await throwaway().auth.signInWithPassword({ email: emailOf(me.login_id), password: String(b.current || "") });
      if (error) fail(400, "Your current password is not right.");
      if (b.current === password) fail(400, "Choose a password that is different from the old one.");
    }
    const { error } = await admin.auth.admin.updateUserById(me.id, { password });
    if (error) {
      if ((error as Any).code === "weak_password") fail(400, "That password is too easy to guess. Try a longer one.");
      throw error;
    }
    must(await admin.from("profiles").update({ must_change_password: false }).eq("id", me.id));
    return { ok: true };
  },
});
