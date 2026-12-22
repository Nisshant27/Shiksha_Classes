-- LOCAL DEMO DATA ONLY. Every name and number here is made up.
-- `supabase start` and `supabase db reset` load it; `supabase db push` does not.
--
--   9800000099  mom's master login      (OTP 123456)
--   9800000001  parent with two children (OTP 123456)
--   9800000002  parent with one child    (OTP 123456)
--   9800000003  parent with one child in another batch (OTP 123456)

select setseed(0.42);

insert into public.admins (phone, name) values ('919800000099', 'Demo Admin');
update public.settings set
  tagline = 'Demo line: small batches and regular tests',
  about = 'Demo text. Write a few lines here about the teacher, the way the classes run and what parents can expect.',
  phone = '919800000099', address = 'Demo address, Demo Nagar';

insert into public.batches (name, class_level, monthly_fee)
select 'Class ' || c, c, 800 + (c - 6) * 200 from generate_series(6, 11) c;

insert into public.batch_sessions (batch_id, weekday, starts_at, ends_at, subject)
select b.id, d, make_time(15 + (b.class_level % 3), 0, 0), make_time(16 + (b.class_level % 3), 30, 0),
  (array['English', 'Hindi', 'Maths', 'Science', 'SST', 'Maths'])[d]
from public.batches b, generate_series(1, 6) d;

insert into public.students (name, batch_id, class_level, school, subjects, joined_on)
select (array['Aarav','Diya','Kabir','Meera','Rohan','Sana','Vivaan','Ishita','Arjun','Naina',
    'Yash','Tara','Dev','Riya','Aman','Pooja','Karan','Zoya','Nikhil','Anika'])[1 + (n * 7 + b.class_level) % 20]
  || ' ' || (array['Sharma','Verma','Khan','Gupta','Singh','Joshi','Das','Mehta','Yadav','Nair'])[1 + (n * 3) % 10],
  b.id, b.class_level, 'Demo Public School',
  array['English', 'Hindi', 'Maths', 'Science', 'SST'], private.today() - 200
from public.batches b, generate_series(1, 10) n;

insert into public.guardians (student_id, name, phone)
select id, 'Parent of ' || split_part(name, ' ', 1), '9197000' || lpad((row_number() over (order by class_level, id))::text, 5, '0')
from public.students;

-- The three parents who can log in.
insert into public.students (id, name, batch_id, class_level, school, subjects, joined_on)
select v.id::uuid, v.name, b.id, b.class_level, 'Demo Public School', array['English','Hindi','Maths','Science','SST'], private.today() - 200
from (values
  ('00000000-0000-4000-8000-000000000001', 'Ananya Rao', 8),
  ('00000000-0000-4000-8000-000000000002', 'Aditya Rao', 6),
  ('00000000-0000-4000-8000-000000000003', 'Farhan Ali', 8),
  ('00000000-0000-4000-8000-000000000004', 'Kavya Iyer', 10)) v(id, name, class)
join public.batches b on b.class_level = v.class;
insert into public.guardians (student_id, name, phone) values
  ('00000000-0000-4000-8000-000000000001', 'Suresh Rao', '919800000001'),
  ('00000000-0000-4000-8000-000000000002', 'Suresh Rao', '919800000001'),
  ('00000000-0000-4000-8000-000000000003', 'Nadia Ali', '919800000002'),
  ('00000000-0000-4000-8000-000000000004', 'Lakshmi Iyer', '919800000003');

insert into public.attendance (student_id, date, batch_id, present)
select s.id, d::date, s.batch_id, random() > 0.09
from public.students s,
  generate_series(private.today() - 60, private.today() - 1, interval '1 day') d
where extract(dow from d) <> 0;

insert into public.fee_dues (student_id, month, amount, due_date)
select s.id, m::date, b.monthly_fee, m::date + 9
from public.students s join public.batches b on b.id = s.batch_id,
  generate_series(date_trunc('month', private.today()) - interval '5 months',
    date_trunc('month', private.today()), interval '1 month') m;
insert into public.payments (due_id, amount, paid_on, method)
select id, amount, least(private.today(), month + (random() * 14)::int),
  (array['cash', 'upi', 'upi', 'bank'])[1 + (random() * 3)::int]
from public.fee_dues
where student_id <> '00000000-0000-4000-8000-000000000001'
  and random() < case when month < date_trunc('month', private.today()) then 0.95 else 0.6 end
order by month;
insert into public.payments (due_id, amount, paid_on, method)
select id, amount, month + 6, 'upi' from public.fee_dues
where student_id = '00000000-0000-4000-8000-000000000001' and month < date_trunc('month', private.today())
order by month;

insert into public.tests (batch_id, subject, title, held_on, max_marks)
select b.id, s.subject, t.title, private.today() - t.ago - s.n, 50
from public.batches b,
  (values ('Maths', 0), ('Science', 2), ('English', 4)) s(subject, n),
  (values ('Unit test 1', 75), ('Unit test 2', 45), ('Unit test 3', 12)) t(title, ago);
insert into public.tests (batch_id, subject, title, held_on, max_marks)
select id, 'Maths', 'Unit test 4', private.today() + 6, 50 from public.batches;
insert into public.marks (test_id, student_id, score, remark)
select t.id, s.id, 22 + floor(random() * 28),
  case when random() < 0.3 then 'Good effort. Revise the last chapter.' else '' end
from public.tests t join public.students s on s.batch_id = t.batch_id
where t.held_on < private.today();

insert into public.materials (kind, title, description, batch_id, subject, due_on, link_url)
select 'homework', 'Exercise 5.2, questions 1 to 10', 'Show the working for each step.', id, 'Maths',
  private.today() + 2, null from public.batches;
insert into public.materials (kind, title, batch_id, subject, link_url)
select 'notes', 'Chapter summary: Light', id, 'Science', 'https://example.com/notes' from public.batches;
insert into public.materials (kind, title, class_level, subject, link_url) values
  ('library', 'NCERT textbooks (official site)', null, '', 'https://ncert.nic.in/textbook.php'),
  ('library', 'Grammar practice sheets', 8, 'English', 'https://example.com/grammar'),
  ('library', 'Algebra worksheet set', 8, 'Maths', 'https://example.com/algebra');

insert into public.notices (kind, title, body, batch_id, starts_on, ends_on)
values ('holiday', 'Winter break', 'No classes during the break.', null, private.today() + 9, private.today() + 12);
insert into public.notices (kind, title, body, batch_id, starts_on)
select 'timing', 'Class 8 starts at 5:30 on Saturday', 'Only this Saturday. Normal timing from Monday.', id, private.today() + 3
from public.batches where class_level = 8;

insert into public.enquiries (name, phone, class_level, message)
values ('Demo Enquiry', '919700099999', 7, 'Do you have space in the class 7 batch?');
