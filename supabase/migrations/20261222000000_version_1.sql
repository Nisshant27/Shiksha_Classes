-- Shiksha Classes, version 1.
--
-- Who can see what is decided here, in the database, not in the website code:
--   * an admin (a phone number in `admins`) can read and change everything;
--   * a parent (a phone number in `guardians`) can only read rows that belong
--     to their own children, or that are addressed to their children's batch;
--   * a visitor who is not logged in can read `settings` and send an enquiry.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon;

-- Helpers that need no tables -------------------------------------------------

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

-- Phones are kept the way Supabase Auth keeps them: digits only, with 91.
create function private.normalize_phone(raw text) returns text
language plpgsql immutable set search_path = '' as $$
declare d text := regexp_replace(coalesce(raw, ''), '\D', '', 'g');
begin
  if length(d) = 11 and d like '0%' then d := substr(d, 2); end if;
  if length(d) = 10 then d := '91' || d; end if;
  if d !~ '^91[6-9][0-9]{9}$' then
    raise exception 'Not a valid Indian mobile number: %', coalesce(raw, '(empty)')
      using errcode = '22023';
  end if;
  return d;
end $$;

-- Tables ----------------------------------------------------------------------

create table public.admins (
  phone text primary key check (phone ~ '^91[6-9][0-9]{9}$'),
  name text not null check (name <> '')
);

create table public.settings (
  id boolean primary key default true check (id),
  tagline text not null default '' check (length(tagline) <= 200),
  about text not null default '' check (length(about) <= 3000),
  phone text not null default '' check (phone = '' or phone ~ '^91[6-9][0-9]{9}$'),
  email text not null default '' check (length(email) <= 200),
  address text not null default '' check (length(address) <= 500),
  subjects text[] not null default array['English', 'Hindi', 'Maths', 'Science', 'SST'],
  fee_due_day int not null default 10 check (fee_due_day between 1 and 28)
);
insert into public.settings default values;

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name <> ''),
  class_level int not null check (class_level between 1 and 12),
  monthly_fee int not null default 0 check (monthly_fee >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.batch_sessions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches on delete cascade,
  weekday int not null check (weekday between 0 and 6), -- 0 is Sunday
  starts_at time not null,
  ends_at time not null,
  subject text not null default '',
  check (ends_at > starts_at)
);
create index on public.batch_sessions (batch_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> '' and length(name) <= 120),
  batch_id uuid not null references public.batches,
  class_level int not null check (class_level between 1 and 12),
  school text not null default '',
  subjects text[] not null default '{}',
  monthly_fee int check (monthly_fee >= 0), -- null means the batch's fee
  joined_on date not null default private.today(),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.students (batch_id);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  name text not null default '',
  phone text not null check (phone ~ '^91[6-9][0-9]{9}$'),
  position int not null default 0, -- 0 is the parent who gets WhatsApp messages
  unique (student_id, phone)
);
create index on public.guardians (phone);

create table public.attendance (
  student_id uuid not null references public.students on delete cascade,
  date date not null,
  batch_id uuid not null references public.batches,
  present boolean not null,
  primary key (student_id, date)
);
create index on public.attendance (batch_id, date);

create table public.fee_dues (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students,
  month date not null check (extract(day from month) = 1),
  amount int not null check (amount >= 0),
  due_date date not null,
  created_at timestamptz not null default now(),
  unique (student_id, month)
);
create index on public.fee_dues (month);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no bigint generated always as identity unique,
  due_id uuid not null references public.fee_dues,
  amount int not null check (amount > 0),
  paid_on date not null,
  method text not null check (method in ('cash', 'upi', 'bank', 'cheque')),
  note text not null default '',
  voided_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.payments (due_id);
create index on public.payments (paid_on);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches,
  subject text not null check (subject <> ''),
  title text not null check (title <> ''),
  held_on date not null,
  max_marks numeric(6, 2) not null check (max_marks > 0),
  created_at timestamptz not null default now()
);
create index on public.tests (batch_id, held_on);

create table public.marks (
  test_id uuid not null references public.tests on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  score numeric(6, 2) check (score >= 0),
  absent boolean not null default false,
  remark text not null default '' check (length(remark) <= 500),
  primary key (test_id, student_id),
  check (not (absent and score is not null))
);
create index on public.marks (student_id);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('homework', 'notes', 'library')),
  title text not null check (title <> ''),
  description text not null default '',
  batch_id uuid references public.batches,
  class_level int check (class_level between 1 and 12), -- library; null is every class
  subject text not null default '',
  due_on date,
  file_path text unique,
  file_name text,
  file_size bigint,
  link_url text check (link_url ~* '^https?://'),
  created_at timestamptz not null default now(),
  check ((kind = 'library') = (batch_id is null))
);
create index on public.materials (batch_id);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('general', 'holiday', 'test', 'timing')),
  title text not null check (title <> ''),
  body text not null default '',
  batch_id uuid references public.batches, -- null means every batch
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  check (ends_on is null or (starts_on is not null and ends_on >= starts_on))
);
create index on public.notices (batch_id);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  phone text not null check (phone ~ '^91[6-9][0-9]{9}$'),
  class_level int check (class_level between 1 and 12),
  message text not null default '' check (length(message) <= 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

-- When mom last opened a ready-written WhatsApp message for a student.
create table public.message_log (
  topic text not null,
  student_id uuid not null references public.students on delete cascade,
  opened_at timestamptz not null default now(),
  primary key (topic, student_id)
);

-- Who is asking? ---------------------------------------------------------------
-- These read the phone from auth.users, not from the login token, so removing a
-- number from `guardians` or `admins` takes effect immediately.

create function private.my_phone() returns text
language sql stable security definer set search_path = '' as $$
  select phone from auth.users
  where id = (select auth.uid()) and phone_confirmed_at is not null
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where phone = private.my_phone())
$$;

create function private.my_students() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select student_id from public.guardians where phone = private.my_phone()
$$;

create function private.my_batches() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select batch_id from public.students
  where active and id in (select private.my_students())
$$;

create function private.require_admin() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only the admin can do this' using errcode = '42501';
  end if;
end $$;

-- Row level security -------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['admins', 'settings', 'batches', 'batch_sessions', 'students',
    'guardians', 'attendance', 'fee_dues', 'payments', 'tests', 'marks', 'materials',
    'notices', 'enquiries', 'message_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;

  -- The admin can change these directly. `admins` is only changed from the
  -- Supabase dashboard, and `payments` and `attendance` through functions below.
  foreach t in array array['settings', 'batches', 'batch_sessions', 'students', 'guardians',
    'fee_dues', 'tests', 'marks', 'materials', 'notices', 'enquiries', 'message_log']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admin does everything" on public.%I for all to authenticated
      using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;

  foreach t in array array['admins', 'payments', 'attendance']
  loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "admin reads" on public.%I for select to authenticated
      using ((select private.is_admin()))', t);
  end loop;
end $$;

grant select on public.settings to anon;
create policy "anyone reads" on public.settings for select to anon, authenticated using (true);

create policy "parent reads own batches" on public.batches for select to authenticated
  using (id in (select batch_id from public.students where id in (select private.my_students())));
create policy "parent reads own batch timings" on public.batch_sessions for select to authenticated
  using (batch_id in (select private.my_batches()));
create policy "parent reads own children" on public.students for select to authenticated
  using (id in (select private.my_students()));
create policy "parent reads own contact" on public.guardians for select to authenticated
  using (phone = (select private.my_phone()));
create policy "parent reads own children" on public.attendance for select to authenticated
  using (student_id in (select private.my_students()));
create policy "parent reads own children" on public.fee_dues for select to authenticated
  using (student_id in (select private.my_students()));
create policy "parent reads own children" on public.payments for select to authenticated
  using (due_id in (select id from public.fee_dues where student_id in (select private.my_students())));
create policy "parent reads own children" on public.marks for select to authenticated
  using (student_id in (select private.my_students()));
create policy "parent reads own tests" on public.tests for select to authenticated
  using (batch_id in (select private.my_batches())
    or id in (select test_id from public.marks where student_id in (select private.my_students())));
create policy "parent reads own batch and library" on public.materials for select to authenticated
  using (batch_id in (select private.my_batches())
    or (kind = 'library' and exists (select private.my_batches())));
create policy "parent reads own batch and general" on public.notices for select to authenticated
  using (batch_id in (select private.my_batches())
    or (batch_id is null and exists (select private.my_batches())));

-- Files ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materials', 'materials', false, 50 * 1024 * 1024, array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]);

create policy "admin manages material files" on storage.objects for all to authenticated
  using (bucket_id = 'materials' and (select private.is_admin()))
  with check (bucket_id = 'materials' and (select private.is_admin()));
-- The inner query runs under the rules on `materials`, so a parent can open a
-- file only if they can see the material it belongs to.
create policy "parent opens visible material files" on storage.objects for select to authenticated
  using (bucket_id = 'materials' and name in (select file_path from public.materials));

-- Fees ------------------------------------------------------------------------------

create view public.fee_status with (security_invoker = true) as
select d.id, d.student_id, d.month, d.amount, d.due_date,
  coalesce(p.paid, 0)::int as paid,
  (d.amount - coalesce(p.paid, 0))::int as balance,
  case
    when coalesce(p.paid, 0) >= d.amount then 'paid'
    when d.due_date < private.today() then 'overdue'
    when p.paid > 0 then 'partial'
    else 'pending'
  end as status
from public.fee_dues d
left join lateral (
  select sum(amount) as paid from public.payments where due_id = d.id and voided_at is null
) p on true;
revoke all on public.fee_status from anon, authenticated;
grant select on public.fee_status to authenticated, service_role;

create function public.create_dues(p_month date, p_due_date date) returns int
language plpgsql security definer set search_path = '' as $$
declare
  m date := date_trunc('month', p_month)::date;
  n int;
begin
  perform private.require_admin();
  insert into public.fee_dues (student_id, month, amount, due_date)
  select s.id, m, coalesce(s.monthly_fee, b.monthly_fee), p_due_date
  from public.students s join public.batches b on b.id = s.batch_id
  where s.active and s.joined_on < (m + interval '1 month')
    and coalesce(s.monthly_fee, b.monthly_fee) > 0
  on conflict (student_id, month) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

create function public.record_payment(
  p_due_id uuid, p_amount int, p_paid_on date, p_method text, p_note text default ''
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  owed int;
  receipt bigint;
begin
  perform private.require_admin();
  -- The lock stops two quick taps from recording the same money twice.
  select amount into owed from public.fee_dues where id = p_due_id for update;
  if not found then raise exception 'That fee no longer exists'; end if;
  owed := owed - coalesce(
    (select sum(amount) from public.payments where due_id = p_due_id and voided_at is null), 0);
  if p_amount > owed then
    raise exception 'Only ₹% is still due for this month', owed using errcode = '22023';
  end if;
  if p_paid_on > private.today() then
    raise exception 'The payment date is in the future' using errcode = '22023';
  end if;
  insert into public.payments (due_id, amount, paid_on, method, note)
  values (p_due_id, p_amount, p_paid_on, p_method, coalesce(p_note, ''))
  returning receipt_no into receipt;
  return receipt;
end $$;

-- A wrong payment is cancelled, never deleted, so receipt numbers stay traceable.
create function public.cancel_payment(p_payment_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  update public.payments set voided_at = now() where id = p_payment_id and voided_at is null;
end $$;

create function private.check_due_amount() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.amount < coalesce((select sum(amount) from public.payments
      where due_id = new.id and voided_at is null), 0) then
    raise exception 'More than this has already been paid' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger check_due_amount before update of amount on public.fee_dues
  for each row execute function private.check_due_amount();

-- Attendance --------------------------------------------------------------------------

-- Mom picks only the absentees. Everyone else in the batch is stored as present.
create function public.save_attendance(p_batch_id uuid, p_date date, p_absent uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.require_admin();
  if p_date > private.today() then
    raise exception 'Attendance cannot be marked for a future date' using errcode = '22023';
  end if;
  insert into public.attendance (student_id, date, batch_id, present)
  select s.id, p_date, p_batch_id, not (s.id = any (p_absent))
  from public.students s
  where (s.batch_id = p_batch_id and s.active and s.joined_on <= p_date)
    or exists (select 1 from public.attendance a
      where a.student_id = s.id and a.date = p_date and a.batch_id = p_batch_id)
  on conflict (student_id, date) do update
    set present = excluded.present, batch_id = excluded.batch_id;
  get diagnostics n = row_count;
  return n;
end $$;

create function public.clear_attendance(p_batch_id uuid, p_date date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  delete from public.attendance where batch_id = p_batch_id and date = p_date;
end $$;

-- Marks ----------------------------------------------------------------------------------

create function private.check_score() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.score > (select max_marks from public.tests where id = new.test_id) then
    raise exception 'A score is higher than the maximum marks' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger check_score before insert or update on public.marks
  for each row execute function private.check_score();

create function private.check_max_marks() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.marks where test_id = new.id and score > new.max_marks) then
    raise exception 'A saved score is higher than this maximum' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger check_max_marks before update of max_marks on public.tests
  for each row execute function private.check_max_marks();

-- Students --------------------------------------------------------------------------------

-- Saves a student and their parents together, so a student is never left without one.
create function public.save_student(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid := (p ->> 'id')::uuid;
begin
  perform private.require_admin();
  if jsonb_array_length(coalesce(p -> 'guardians', '[]')) = 0 then
    raise exception 'Add at least one parent phone number' using errcode = '22023';
  end if;
  if sid is null then
    sid := gen_random_uuid();
  end if;
  insert into public.students
    (id, name, batch_id, class_level, school, subjects, monthly_fee, joined_on, active)
  select sid, trim(p ->> 'name'), b.id,
    coalesce((p ->> 'class_level')::int, b.class_level),
    coalesce(p ->> 'school', ''),
    coalesce(array(select jsonb_array_elements_text(p -> 'subjects')), '{}'),
    (p ->> 'monthly_fee')::int,
    coalesce((p ->> 'joined_on')::date, private.today()),
    coalesce((p ->> 'active')::boolean, true)
  from public.batches b where b.id = (p ->> 'batch_id')::uuid
  on conflict (id) do update set
    name = excluded.name, batch_id = excluded.batch_id, class_level = excluded.class_level,
    school = excluded.school, subjects = excluded.subjects, monthly_fee = excluded.monthly_fee,
    joined_on = excluded.joined_on, active = excluded.active;
  if not found then raise exception 'Choose a batch' using errcode = '22023'; end if;

  delete from public.guardians where student_id = sid;
  insert into public.guardians (student_id, name, phone, position)
  select sid, coalesce(trim(g.value ->> 'name'), ''),
    private.normalize_phone(g.value ->> 'phone'), g.ordinality - 1
  from jsonb_array_elements(p -> 'guardians') with ordinality g;
  return sid;
end $$;

-- All rows go in, or none do. A student already there (same name, batch and
-- parent phone) is skipped, so importing the same sheet twice is harmless.
create function public.import_students(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
  added int := 0;
  skipped int := 0;
begin
  perform private.require_admin();
  for r in select value from jsonb_array_elements(p_rows) loop
    if exists (
      select 1 from public.students s join public.guardians g on g.student_id = s.id
      where lower(s.name) = lower(trim(r ->> 'name')) and s.batch_id = (r ->> 'batch_id')::uuid
        and g.phone = private.normalize_phone(r -> 'guardians' -> 0 ->> 'phone')
    ) then
      skipped := skipped + 1;
    else
      perform public.save_student(r);
      added := added + 1;
    end if;
  end loop;
  return jsonb_build_object('added', added, 'skipped', skipped);
end $$;

-- Enquiries from the public page ------------------------------------------------------------

create function public.submit_enquiry(
  p_name text, p_phone text, p_class_level int, p_message text
) returns void
language plpgsql security definer set search_path = '' as $$
declare ph text := private.normalize_phone(p_phone);
begin
  -- Anyone can call this, so keep a flood of junk from filling the database.
  if (select count(*) from public.enquiries
        where phone = ph and created_at > now() - interval '1 day') >= 3
    or (select count(*) from public.enquiries
        where created_at > now() - interval '1 day') >= 100 then
    raise exception 'Too many enquiries today. Please call instead.' using errcode = '22023';
  end if;
  insert into public.enquiries (name, phone, class_level, message)
  values (trim(p_name), ph, p_class_level, coalesce(trim(p_message), ''));
end $$;

-- Mom's dashboard ------------------------------------------------------------------------------

create function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := private.today();
  this_month date := date_trunc('month', private.today())::date;
begin
  perform private.require_admin();
  return jsonb_build_object(
    'collected_this_month', (select coalesce(sum(amount), 0) from public.payments
      where voided_at is null and paid_on >= this_month),
    'pending', (select coalesce(sum(balance), 0) from public.fee_status),
    'overdue', (select coalesce(sum(balance), 0) from public.fee_status where status = 'overdue'),
    'overdue_students', (select count(distinct student_id) from public.fee_status where status = 'overdue'),
    'students', (select count(*) from public.students where active),
    'dues_created', exists (select 1 from public.fee_dues where month = this_month),
    'new_enquiries', (select count(*) from public.enquiries where status = 'new'),
    'storage_bytes', (select coalesce(sum(file_size), 0) from public.materials),
    'months', (select jsonb_agg(jsonb_build_object('month', m::date,
        'billed', (select coalesce(sum(amount), 0) from public.fee_status where month = m::date),
        'paid', (select coalesce(sum(paid), 0) from public.fee_status where month = m::date)) order by m)
      from generate_series(this_month - interval '5 months', this_month, interval '1 month') m),
    'batches', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', b.id, 'name', b.name,
        'students', (select count(*) from public.students s where s.batch_id = b.id and s.active),
        'attendance', (select round(100.0 * count(*) filter (where a.present) / nullif(count(*), 0))
          from public.attendance a where a.batch_id = b.id and a.date > today - 30),
        'average_marks', (select round(avg(100 * k.score / t.max_marks))
          from public.marks k join public.tests t on t.id = k.test_id
          where t.batch_id = b.id and t.held_on > today - 90),
        'has_class_today', exists (select 1 from public.batch_sessions x
          where x.batch_id = b.id and x.weekday = extract(dow from today))
          and not exists (select 1 from public.notices n where n.kind = 'holiday'
            and (n.batch_id is null or n.batch_id = b.id)
            and today between n.starts_on and coalesce(n.ends_on, n.starts_on)),
        'marked_today', exists (select 1 from public.attendance a
          where a.batch_id = b.id and a.date = today)
      ) order by b.class_level, b.name), '[]') from public.batches b where b.active)
  );
end $$;

-- Login ------------------------------------------------------------------------------------------

-- Supabase Auth calls this before it creates an account. Unknown numbers are
-- refused here, before any SMS is paid for.
create function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare ph text := event -> 'user' ->> 'phone';
begin
  if exists (select 1 from public.admins where phone = ph)
    or exists (select 1 from public.guardians where phone = ph) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403,
    'message', 'This number is not registered with Shiksha Classes.'));
end $$;

create function public.am_i_admin() returns boolean
language sql stable set search_path = '' as $$ select private.is_admin() $$;

-- Functions are open to everyone by default in Postgres, so close them and open
-- only what each kind of visitor needs.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.today(), private.my_phone(), private.is_admin(),
  private.my_students(), private.my_batches() to authenticated;
grant execute on function public.am_i_admin(), public.create_dues(date, date),
  public.record_payment(uuid, int, date, text, text), public.cancel_payment(uuid),
  public.save_attendance(uuid, date, uuid[]), public.clear_attendance(uuid, date),
  public.save_student(jsonb), public.import_students(jsonb), public.admin_dashboard()
  to authenticated;
grant execute on function public.submit_enquiry(text, text, int, text) to anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
