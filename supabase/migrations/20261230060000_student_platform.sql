-- The 10X School games site: accounts, results, exams, pause weeks, certificates.
--
-- Runs in the same Supabase project as the old website (Amethesh/10xSchool). It only ADDS tables and
-- functions: students, teachers, admins, quiz_attempts and the other old tables are not touched.
-- Everything is created without "or replace" / "if not exists", so if a name were ever taken already the
-- migration stops and changes nothing.
--
-- Who can do what is decided here, by row level security, not by the pages:
--   student  sees and saves only their own rows
--   teacher  sees the students assigned to them (profiles.teacher_id)
--   admin    sees everyone
-- A login without an active row in public.profiles sees nothing.

create schema tenx_private;
revoke all on schema tenx_private from public;
grant usage on schema tenx_private to authenticated, service_role;

-- =====================================================================
-- Accounts
-- =====================================================================
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  role                 text not null check (role in ('student', 'teacher', 'admin')),
  login_id             text not null unique check (login_id = upper(login_id) and login_id ~ '^[A-Z0-9._-]{2,40}$'),
  full_name            text not null check (length(btrim(full_name)) between 1 and 80),
  program              text check (program in ('m3', 'vedic')),
  level                text check (length(level) <= 40),
  teacher_id           uuid references public.profiles (id) on delete set null,
  dob                  date,
  parent_name          text check (length(parent_name) <= 80),
  contact_email        text check (length(contact_email) <= 120),
  contact_phone        text check (length(contact_phone) <= 30),
  notes                text check (length(notes) <= 1000),   -- staff only: see my_start() and the column grants
  active               boolean not null default true,
  must_change_password boolean not null default true,
  created_by           uuid references public.profiles (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (role = 'student' or teacher_id is null)
);
comment on table public.profiles is 'One row per login of the games site. Written only by the accounts Edge Function.';
create index profiles_teacher_idx on public.profiles (teacher_id) where role = 'student';
create index profiles_role_name_idx on public.profiles (role, full_name);
create index profiles_created_by_idx on public.profiles (created_by);

-- Clean, short IDs from a counter: S1001, S1002 … for students, T1001 … for teachers and admins.
create sequence tenx_private.student_no start 1001;
create sequence tenx_private.staff_no start 1001;

create function public.next_login_id(p_role text) returns text
language sql volatile security definer set search_path = '' as $$
  select case when p_role = 'student' then 'S' || nextval('tenx_private.student_no')
              else 'T' || nextval('tenx_private.staff_no') end;
$$;
revoke all on function public.next_login_id(text) from public, anon, authenticated;
grant execute on function public.next_login_id(text) to service_role;

create function tenx_private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles
  for each row execute function tenx_private.touch_updated_at();

-- ---- who is asking? (used by every policy; wrapped in (select …) there so each runs once per query) ----
create function tenx_private.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = (select auth.uid()) and p.active;
$$;
create function tenx_private.my_teacher() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.teacher_id from public.profiles p where p.id = (select auth.uid()) and p.active;
$$;
/* The students the signed-in teacher or admin looks after (nobody for a student). */
create function tenx_private.my_students() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select s.id from public.profiles s, public.profiles me
  where me.id = (select auth.uid()) and me.active and s.role = 'student'
    and (me.role = 'admin' or (me.role = 'teacher' and s.teacher_id = me.id));
$$;
revoke all on all functions in schema tenx_private from public, anon;
grant execute on function tenx_private.my_role(), tenx_private.my_teacher(), tenx_private.my_students()
  to authenticated, service_role;

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
-- No insert/update/delete for browsers, and no "notes" column: a child could otherwise read staff notes about them.
grant select (id, role, login_id, full_name, program, level, teacher_id, dob, parent_name, contact_email, contact_phone,
  active, must_change_password, created_at, updated_at) on public.profiles to authenticated;
grant all on public.profiles to service_role;
create policy "own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "teacher sees own students" on public.profiles for select to authenticated
  using (teacher_id = (select auth.uid()) and (select tenx_private.my_role()) = 'teacher');
create policy "admin sees everyone" on public.profiles for select to authenticated
  using ((select tenx_private.my_role()) = 'admin');

/* Staff notes, for the people the caller may see. */
create function public.student_notes(p_student uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p.notes from public.profiles p
  where p.id = p_student and (p.id in (select tenx_private.my_students()) or (select tenx_private.my_role()) = 'admin');
$$;
revoke all on function public.student_notes(uuid) from public, anon;
grant execute on function public.student_notes(uuid) to authenticated;

-- =====================================================================
-- Game results
-- =====================================================================
create table public.game_results (
  id               uuid primary key,   -- made in the browser, so sending the same game twice saves it once
  student_id       uuid not null references public.profiles (id) on delete cascade,
  game_id          text not null check (length(game_id) between 1 and 40),
  game_title       text not null check (length(game_title) <= 80),
  category         text check (length(category) <= 40),
  score_pct        smallint not null check (score_pct between 0 and 100),
  target           smallint check (target between 0 and 100),
  target_met       boolean,
  turbo            smallint check (turbo between 0 and 100),
  settings         jsonb check (length(settings::text) <= 4000),
  enrolled_program text,               -- the child's own programme that day (set below, not by the browser)
  duration_sec     integer not null default 0 check (duration_sec between 0 and 86400),
  code             text check (length(code) <= 20),
  config_version   integer,
  started_at       timestamptz,
  finished_at      timestamptz not null,
  saved_at         timestamptz not null default now(),
  detail           jsonb not null default '{}' check (length(detail::text) <= 200000)  -- every round and answer
);
create index game_results_student_time_idx on public.game_results (student_id, finished_at desc);
create index game_results_time_idx on public.game_results (finished_at);

create function tenx_private.stamp_result() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.saved_at := now();
  -- a device clock that runs ahead must not put games into next week
  if new.finished_at > now() + interval '5 minutes' then new.finished_at := now(); end if;
  select p.program into new.enrolled_program from public.profiles p where p.id = new.student_id;
  new.target_met := case when new.target is null then null else new.score_pct >= new.target end;
  return new;
end $$;
revoke all on function tenx_private.stamp_result() from public, anon, authenticated;
create trigger game_results_stamp before insert on public.game_results
  for each row execute function tenx_private.stamp_result();

alter table public.game_results enable row level security;
revoke all on public.game_results from public, anon, authenticated;
grant select, insert on public.game_results to authenticated;   -- saved games are never changed or deleted
grant all on public.game_results to service_role;
create policy "read own or my students' results" on public.game_results for select to authenticated
  using ((student_id = (select auth.uid()) and (select tenx_private.my_role()) = 'student')
      or student_id in (select tenx_private.my_students()));
create policy "students save their own games" on public.game_results for insert to authenticated
  with check (student_id = (select auth.uid()) and (select tenx_private.my_role()) = 'student');

/* Results without the round details, as compact rows in one answer (a class can have thousands of games,
   more than the API's 1000-row limit). Row security applies: callers only get rows they may read. */
create function public.results_feed(p_from timestamptz, p_to timestamptz, p_student uuid default null) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(r.id, r.student_id, r.game_id, r.game_title, r.category, r.score_pct, r.target,
    r.target_met, r.turbo, r.settings, r.enrolled_program, r.duration_sec, r.finished_at, r.code) order by r.finished_at), '[]'::jsonb)
  from public.game_results r
  where r.finished_at >= p_from and r.finished_at < p_to and (p_student is null or r.student_id = p_student);
$$;
revoke all on function public.results_feed(timestamptz, timestamptz, uuid) from public, anon;
grant execute on function public.results_feed(timestamptz, timestamptz, uuid) to authenticated;

/* Everything a page needs when it opens: who am I, and (for a student) my recent games.
   "recent" also holds the latest try of every game, however long ago, for the "not played for 5 weeks" badges. */
create function public.my_start(p_limit integer default 200) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with me as (
    select p.id, p.role, p.login_id, p.full_name, p.program, p.level, p.active, p.must_change_password
    from public.profiles p where p.id = (select auth.uid())
  ), mine as (
    select r.*, row_number() over (order by r.finished_at desc) as n,
           row_number() over (partition by r.game_id order by r.finished_at desc) as g
    from public.game_results r where r.student_id = (select auth.uid())
  )
  select jsonb_build_object(
    'me', (select to_jsonb(me) from me),
    'recent', (select coalesce(jsonb_agg(jsonb_build_array(r.id, r.student_id, r.game_id, r.game_title, r.category, r.score_pct,
        r.target, r.target_met, r.turbo, r.settings, r.enrolled_program, r.duration_sec, r.finished_at, r.code) order by r.finished_at), '[]'::jsonb)
      from mine r where r.n <= least(greatest(p_limit, 1), 500) or r.g = 1));
$$;
revoke all on function public.my_start(integer) from public, anon;
grant execute on function public.my_start(integer) to authenticated;

-- =====================================================================
-- Pause weeks (school exams, holidays): one child, one teacher's class, or the whole school
-- =====================================================================
create table public.pause_weeks (
  id         uuid primary key default gen_random_uuid(),
  week_start date not null check (extract(isodow from week_start) = 1),
  teacher_id uuid references public.profiles (id) on delete cascade,
  student_id uuid references public.profiles (id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (teacher_id is null or student_id is null),
  unique nulls not distinct (week_start, teacher_id, student_id)
);
create index pause_weeks_teacher_idx on public.pause_weeks (teacher_id);
create index pause_weeks_student_idx on public.pause_weeks (student_id);
create index pause_weeks_created_by_idx on public.pause_weeks (created_by);
alter table public.pause_weeks enable row level security;
revoke all on public.pause_weeks from public, anon, authenticated;
grant select, delete on public.pause_weeks to authenticated;
grant insert (week_start, teacher_id, student_id) on public.pause_weeks to authenticated;
grant all on public.pause_weeks to service_role;
create policy "see pauses that apply" on public.pause_weeks for select to authenticated using (
  case (select tenx_private.my_role())
    when 'admin' then true
    when 'teacher' then (teacher_id is null and student_id is null) or teacher_id = (select auth.uid())
                        or student_id in (select tenx_private.my_students())
    when 'student' then (teacher_id is null and student_id is null) or teacher_id = (select tenx_private.my_teacher())
                        or student_id = (select auth.uid())
    else false end);
create policy "staff add pauses" on public.pause_weeks for insert to authenticated with check (
  (select tenx_private.my_role()) = 'admin'
  or ((select tenx_private.my_role()) = 'teacher'
      and (teacher_id = (select auth.uid()) or student_id in (select tenx_private.my_students()))));
create policy "staff remove pauses" on public.pause_weeks for delete to authenticated using (
  (select tenx_private.my_role()) = 'admin'
  or ((select tenx_private.my_role()) = 'teacher'
      and (teacher_id = (select auth.uid()) or student_id in (select tenx_private.my_students()))));

-- =====================================================================
-- Exams. The questions and the answer key live inside the exams Edge Function, which also marks the papers.
-- =====================================================================
create table public.exam_access (      -- a final exam is open for a child only while a row here says so
  student_id uuid not null references public.profiles (id) on delete cascade,
  program    text not null default 'm3' check (length(program) <= 20),
  level      text not null check (length(level) <= 40),
  note       text check (length(note) <= 300),
  opened_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  opened_at  timestamptz not null default now(),
  primary key (student_id, program, level)
);
create index exam_access_opened_by_idx on public.exam_access (opened_by);
alter table public.exam_access enable row level security;
revoke all on public.exam_access from public, anon, authenticated;
grant select, delete on public.exam_access to authenticated;
grant insert (student_id, program, level, note) on public.exam_access to authenticated;
grant all on public.exam_access to service_role;
create policy "see own or my students' exam access" on public.exam_access for select to authenticated
  using ((student_id = (select auth.uid()) and (select tenx_private.my_role()) = 'student')
      or student_id in (select tenx_private.my_students()));
create policy "staff open exams" on public.exam_access for insert to authenticated
  with check (student_id in (select tenx_private.my_students()));
create policy "staff close exams" on public.exam_access for delete to authenticated
  using (student_id in (select tenx_private.my_students()));

create table public.exam_attempts (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles (id) on delete cascade,
  player        text not null,          -- the child's name when they sat the paper
  program       text not null default 'm3',
  level         text not null,
  paper         text not null default '',   -- '' = final exam; 'Revision 1', 'Revision 2', 'Model' = practice
  exam_version  text not null,
  status        text not null default 'in_progress' check (status in ('in_progress', 'handed_in')),
  official      boolean not null default false,
  attempt       integer not null default 1,
  started_at    timestamptz not null default now(),
  finished_at   timestamptz,
  active_sec    integer not null default 0 check (active_sec between 0 and 604800),
  draft         jsonb not null default '{}' check (length(draft::text) <= 200000),  -- answers so far, saved while working
  answers       jsonb,
  flags         jsonb,
  leaves        jsonb,                  -- times the child left the exam page (final exams)
  teacher_marks jsonb not null default '{}',
  overrides     jsonb not null default '{}',
  marks         numeric(6,2),
  max_marks     numeric(6,2),
  score_pct     numeric(4,1),
  waiting_marks numeric(6,2),
  grade         text,
  sections      jsonb,
  code          text,
  marked_by     uuid references public.profiles (id) on delete set null,
  check (not official or paper = ''),
  check (status = 'in_progress' or finished_at is not null)
);
create unique index exam_one_open_paper on public.exam_attempts (student_id, program, level, paper) where status = 'in_progress';
create unique index exam_one_official on public.exam_attempts (student_id, program, level) where official;
create index exam_attempts_student_idx on public.exam_attempts (student_id, finished_at desc);
create index exam_attempts_finished_idx on public.exam_attempts (finished_at desc);
create index exam_attempts_marked_by_idx on public.exam_attempts (marked_by);
alter table public.exam_attempts enable row level security;
revoke all on public.exam_attempts from public, anon, authenticated;
grant select on public.exam_attempts to authenticated;
grant update (draft, active_sec) on public.exam_attempts to authenticated;   -- autosave; nothing else is writable
grant all on public.exam_attempts to service_role;
create policy "read own or my students' exams" on public.exam_attempts for select to authenticated
  using ((student_id = (select auth.uid()) and (select tenx_private.my_role()) = 'student')
      or student_id in (select tenx_private.my_students()));
create policy "students save their open paper" on public.exam_attempts for update to authenticated
  using (student_id = (select auth.uid()) and status = 'in_progress' and (select tenx_private.my_role()) = 'student')
  with check (student_id = (select auth.uid()) and status = 'in_progress');

-- =====================================================================
-- Certificates
-- =====================================================================
create table public.certificates (
  no         text primary key check (no ~ '^[A-Z0-9]{1,8}-[A-Z0-9]{1,4}-[0-9]{4}-[A-Z0-9]{4}$'),
  student_id uuid references public.profiles (id) on delete set null,
  name       text not null check (length(btrim(name)) between 1 and 80),
  program    text not null check (length(program) <= 20),
  level      text not null check (length(level) <= 40),
  score_pct  numeric(4,1) check (score_pct between 0 and 100),
  grade      text not null check (length(grade) <= 4),
  issued_on  date not null,
  brand      text not null default '10x' check (length(brand) <= 40),
  signer     text not null default '' check (length(signer) <= 40),
  issued_by  uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index certificates_student_idx on public.certificates (student_id);
create index certificates_issued_by_idx on public.certificates (issued_by);
alter table public.certificates enable row level security;
revoke all on public.certificates from public, anon, authenticated;
grant select on public.certificates to authenticated;
grant update (revoked_at) on public.certificates to authenticated;
grant all on public.certificates to service_role;
create policy "read own, my students' or issued certificates" on public.certificates for select to authenticated
  using ((select tenx_private.my_role()) = 'admin'
      or (student_id = (select auth.uid()) and revoked_at is null and (select tenx_private.my_role()) = 'student')
      or student_id in (select tenx_private.my_students())
      or (issued_by = (select auth.uid()) and (select tenx_private.my_role()) = 'teacher'));
create policy "staff withdraw certificates" on public.certificates for update to authenticated
  using ((select tenx_private.my_role()) = 'admin'
      or (issued_by = (select auth.uid()) and (select tenx_private.my_role()) = 'teacher'));

/* Gives a certificate its number and stores it. p_prefix is programme-level, e.g. "M3-BEG".
   Asking again with the same details returns the certificate already given. */
create function public.issue_certificate(p_student uuid, p_name text, p_program text, p_level text, p_pct numeric,
  p_grade text, p_date date, p_prefix text, p_brand text, p_signer text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  a constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   -- no 0/O, 1/I/L: easy to read out
  v_no text; v_code text; b bytea;
begin
  if coalesce((select tenx_private.my_role()), '') not in ('teacher', 'admin') then
    raise exception 'Only teachers can give certificates' using errcode = '42501';
  end if;
  if p_student is not null and p_student not in (select tenx_private.my_students()) then
    raise exception 'This student is not in your class' using errcode = '42501';
  end if;
  if p_prefix !~ '^[A-Z0-9]{1,8}-[A-Z0-9]{1,4}$' then
    raise exception 'Bad certificate prefix' using errcode = '22023';
  end if;
  select c.no into v_no from public.certificates c
   where c.revoked_at is null and c.student_id is not distinct from p_student and c.name = btrim(p_name)
     and c.program = p_program and c.level = p_level and c.grade = p_grade and c.issued_on = p_date
     and c.score_pct is not distinct from round(p_pct, 1) and c.brand = p_brand and c.signer = p_signer
     and (p_student is not null or c.issued_by = (select auth.uid()))
   limit 1;
  if v_no is not null then return v_no; end if;
  for i in 1..20 loop
    b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for k in 0..3 loop
      v_code := v_code || substr(a, 1 + get_byte(b, k) % length(a), 1);
    end loop;
    v_no := p_prefix || '-' || to_char(p_date, 'YYMM') || '-' || v_code;
    insert into public.certificates (no, student_id, name, program, level, score_pct, grade, issued_on, brand, signer, issued_by)
    values (v_no, p_student, btrim(p_name), p_program, p_level, p_pct, p_grade, p_date, p_brand, p_signer, (select auth.uid()))
    on conflict (no) do nothing;
    if found then return v_no; end if;
  end loop;
  raise exception 'Could not make a certificate number, please try again';
end $$;
revoke all on function public.issue_certificate(uuid, text, text, text, numeric, text, date, text, text, text) from public, anon;
grant execute on function public.issue_certificate(uuid, text, text, text, numeric, text, date, text, text, text) to authenticated;

/* Anyone with the number (from the QR code) can check a certificate. Nothing else about the child is shown. */
create function public.verify_certificate(p_no text) returns table
  (no text, name text, program text, level text, grade text, issued_on date, brand text, withdrawn boolean)
language sql stable security definer set search_path = '' as $$
  select c.no, c.name, c.program, c.level, c.grade, c.issued_on, c.brand, c.revoked_at is not null
  from public.certificates c where c.no = upper(btrim(p_no));
$$;
revoke all on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;
