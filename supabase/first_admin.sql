-- Makes the first admin of a new Supabase project. After this, admins add everyone else on the Students page.
--
-- 1. Supabase → Authentication → Users → Add user → Create new user:
--      Email      admin@10xschool.com   (never used for mail: the part before the @ becomes the ID, so the ID is ADMIN)
--      Password   a strong one of your own
--      Auto Confirm User   on
-- 2. Put your name below and run this file in the SQL Editor.
do $$
declare
  admin_name  text := 'School Admin';           -- <- your name
  admin_email text := 'admin@10xschool.com';    -- the same address as in step 1
  uid uuid;
begin
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'There is an admin already. Add more admins on the Students page.';
  end if;
  select id into uid from auth.users where email = lower(admin_email);
  if uid is null then
    raise exception 'No login with the address % yet. Do step 1 first.', admin_email;
  end if;
  insert into public.profiles (id, role, login_id, full_name, must_change_password)
  values (uid, 'admin', upper(split_part(admin_email, '@', 1)), admin_name, false);
end $$;
