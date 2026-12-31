// Makes an admin login in the LOCAL database, to try the site on your own computer: npm run local:admin
import { root } from "./helpers.mjs";   // refuses to run against anything but a local Supabase
const id = "ADMIN", password = "admin-1234";
const { data: old } = await root.from("profiles").select("id").eq("login_id", id).maybeSingle();
if (!old) {
  const { data, error } = await root.auth.admin.createUser({ email: `${id}@10xschool.com`, password, email_confirm: true });
  if (error) throw error;
  const { error: e2 } = await root.from("profiles").insert({ id: data.user.id, role: "admin", login_id: id, full_name: "Local Admin", must_change_password: false });
  if (e2) throw e2;
}
console.log(old ? `The admin ${id} is already there.` : `Made an admin. ID: ${id}   Password: ${password}`);
