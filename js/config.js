/* Where the site's data lives (Supabase → Project Settings → API keys).
 *
 * key: the PUBLISHABLE key ("sb_publishable_…", or the older "anon" key). It is meant to be public: what each
 *      login may read or change is decided inside the database. Never put the secret / service_role key here.
 */
window.TENX_BACKEND = {
  url: "https://pbkrfywoemcdmovdeyaa.supabase.co",   // the Project URL, e.g. "https://abcdefgh.supabase.co"
  key: "sb_publishable_hLmAHcNOKyVx7Lm37Ykn4g_XPbi2Jl7",
  loginDomain: "10xschool.com"   // S1001 logs in as s1001@10xschool.com; the same as LOGIN_DOMAIN in the accounts function
};
