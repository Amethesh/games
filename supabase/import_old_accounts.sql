-- Copies the logins of the old website (Amethesh/10xSchool) into the games site.
--
-- Run it in Supabase → SQL Editor when you want existing children, teachers and admins to be able to log in here.
-- They keep the ID and password they already use, because both sites share the same Supabase logins.
--   * It only reads the old tables. Nothing in them changes, and the old website keeps working.
--   * It can be run again later: people already copied are left as they are, new ones are added.
-- Clean up messy IDs afterwards, one child at a time, with "Give a new ID" on the People page.
begin;

insert into public.profiles (id, role, login_id, full_name, must_change_password)
select a.id, 'admin', upper(split_part(u.email, '@', 1)), coalesce(nullif(left(btrim(a.full_name), 80), ''), 'Admin'), false
from public.admins a join auth.users u on u.id = a.id
where a.role = 'admin' and split_part(u.email, '@', 2) = '10xschool.com'
on conflict do nothing;

insert into public.profiles (id, role, login_id, full_name, contact_email, must_change_password, created_at)
select t.id, 'teacher', upper(split_part(u.email, '@', 1)), coalesce(nullif(left(btrim(t.full_name), 80), ''), t.teacher_id),
       left(t.email, 120), false, t.created_at
from public.teachers t join auth.users u on u.id = t.id
where split_part(u.email, '@', 2) = '10xschool.com'
on conflict do nothing;

insert into public.profiles (id, role, login_id, full_name, dob, contact_email, contact_phone, teacher_id, must_change_password, created_at)
select s.id, 'student', upper(split_part(u.email, '@', 1)), coalesce(nullif(left(btrim(s.full_name), 80), ''), s.student_id),
       case when s.dob::text ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])' then left(s.dob::text, 10)::date end,
       left(s.email, 120), s.mobile::text,
       (select p.id from public.profiles p where p.id = s.teacher_id and p.role = 'teacher'),
       coalesce(s.password_change_required, false), coalesce(s.created_at, now())
from public.students s join auth.users u on u.id = s.id
where split_part(u.email, '@', 2) = '10xschool.com'
on conflict do nothing;

commit;

-- What came across, and who did not (no login, or a login outside @10xschool.com):
select role, count(*) from public.profiles group by role order by role;
select s.student_id, s.full_name from public.students s where not exists (select 1 from public.profiles p where p.id = s.id);
