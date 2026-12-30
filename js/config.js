/* Where the site's data lives (Supabase → Project Settings → API keys).
 *
 * key: the PUBLISHABLE key ("sb_publishable_…", or the older "anon" key). It is meant to be public: what each
 *      login may read or change is decided inside the database. Never put the secret / service_role key here.
 */
window.TENX_BACKEND = {
  url: "https://vnwacjzpzyblrvastejt.supabase.co",
  key: "",
  loginDomain: "10xschool.com"   // S1001 logs in as s1001@10xschool.com; the same as LOGIN_DOMAIN in the accounts function
};
