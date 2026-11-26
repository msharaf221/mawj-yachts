-- Mawj booking backend. Paste this whole file in Supabase > SQL Editor > Run.
-- After running: Authentication > Users > Add user (the owner), then Authentication > Sign In / Providers > turn OFF "Allow new users to sign up".

create table if not exists public.yachts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'يخت',
  time text not null check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  hours int not null default 3 check (hours between 1 and 24),
  capacity int not null check (capacity between 1 and 500),
  price int not null check (price >= 0),
  img text not null default 'media/b3.jpg',
  pos text not null default '50% 50%',
  stops text not null default '',
  about text not null default '',
  feat text[] not null default '{}',
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  yacht_id uuid not null references public.yachts(id) on delete restrict,
  trip_date date not null,
  seats int not null check (seats between 1 and 500),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  total int not null,
  status text not null default 'pending' check (status in ('pending','paid','rejected','cancelled')),
  proof_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_trip on public.bookings (yacht_id, trip_date);

-- Seats stay held by: confirmed bookings, pending bookings with a transfer screenshot, and pending bookings younger than 2 hours.
create or replace function public.seats_taken(p_yacht uuid, p_date date)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(seats), 0)::int from bookings
  where yacht_id = p_yacht and trip_date = p_date
    and (status = 'paid'
         or (status = 'pending' and (proof_path is not null or created_at > now() - interval '2 hours')));
$$;

create or replace function public.get_trips(p_date date)
returns table (id uuid, name text, type text, time text, hours int, capacity int, price int,
               img text, pos text, stops text, about text, feat text[], seats_left int)
language sql stable security definer set search_path = public as $$
  select y.id, y.name, y.type, y.time, y.hours, y.capacity, y.price, y.img, y.pos, y.stops, y.about, y.feat,
         y.capacity - public.seats_taken(y.id, p_date)
  from yachts y where y.active order by y.sort, y.time;
$$;

create or replace function public.create_booking(p_yacht uuid, p_date date, p_seats int, p_name text, p_phone text)
returns table (id uuid, code text, total int)
language plpgsql security definer set search_path = public as $$
declare
  y yachts; v_today date := (now() at time zone 'Africa/Cairo')::date;
  v_now time := (now() at time zone 'Africa/Cairo')::time;
  v_code text; v_id uuid; v_total int;
begin
  if p_phone !~ '^01[0125][0-9]{8}$' then raise exception 'PHONE'; end if;
  if p_seats is null or p_seats < 1 then raise exception 'FULL'; end if;
  if p_date < v_today or p_date > v_today + 60 then raise exception 'PAST'; end if;
  select * into y from yachts where yachts.id = p_yacht and active for update;   -- row lock: no overselling
  if not found then raise exception 'PAST'; end if;
  if p_date = v_today and y.time::time <= v_now then raise exception 'PAST'; end if;
  if (select count(*) from bookings b where b.phone = p_phone and b.status = 'pending'
        and b.proof_path is null and b.created_at > now() - interval '2 hours') >= 5 then
    raise exception 'TOOMANY';
  end if;
  if y.capacity - public.seats_taken(y.id, p_date) < p_seats then raise exception 'FULL'; end if;
  v_total := p_seats * y.price;
  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from bookings b where b.code = v_code);
  end loop;
  insert into bookings (code, yacht_id, trip_date, seats, name, phone, total)
  values (v_code, y.id, p_date, p_seats, trim(p_name), p_phone, v_total) returning bookings.id into v_id;
  return query select v_id, v_code, v_total;
end $$;

create or replace function public.attach_proof(p_id uuid, p_code text, p_path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_path not like p_id::text || '/%' then raise exception 'PATH'; end if;
  update bookings set proof_path = p_path, updated_at = now()
  where id = p_id and code = p_code and status = 'pending';
  if not found then raise exception 'NOTFOUND'; end if;
end $$;

-- Lock everything down: visitors can only call the three functions above.
alter table public.yachts enable row level security;
alter table public.bookings enable row level security;
drop policy if exists owner_all_yachts on public.yachts;
drop policy if exists owner_all_bookings on public.bookings;
create policy owner_all_yachts on public.yachts for all to authenticated using (true) with check (true);
create policy owner_all_bookings on public.bookings for all to authenticated using (true) with check (true);

revoke all on function public.seats_taken(uuid, date) from public, anon, authenticated;
revoke all on function public.get_trips(date) from public;
revoke all on function public.create_booking(uuid, date, int, text, text) from public;
revoke all on function public.attach_proof(uuid, text, text) from public;
grant execute on function public.get_trips(date) to anon, authenticated;
grant execute on function public.create_booking(uuid, date, int, text, text) to anon, authenticated;
grant execute on function public.attach_proof(uuid, text, text) to anon, authenticated;

-- Private bucket for InstaPay transfer screenshots (3 MB, images only). Visitors can upload, only the owner can view.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists proofs_upload on storage.objects;
drop policy if exists proofs_owner_read on storage.objects;
create policy proofs_upload on storage.objects for insert to anon, authenticated with check (bucket_id = 'proofs');
create policy proofs_owner_read on storage.objects for select to authenticated using (bucket_id = 'proofs');

-- Company settings (one row). Visitors read it through get_settings(); only the owner can change it, from the dashboard.
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  company text not null default 'موج',
  whatsapp text not null default '201000000000',
  ip_handle text not null default '',
  ip_phone text not null default '',
  ip_name text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;
alter table public.settings enable row level security;
drop policy if exists owner_all_settings on public.settings;
create policy owner_all_settings on public.settings for all to authenticated using (true) with check (true);
create or replace function public.get_settings()
returns table (company text, whatsapp text, ip_handle text, ip_phone text, ip_name text)
language sql stable security definer set search_path = public as $$
  select s.company, s.whatsapp, s.ip_handle, s.ip_phone, s.ip_name from settings s where s.id = 1;
$$;
revoke all on function public.get_settings() from public;
grant execute on function public.get_settings() to anon, authenticated;

-- Public bucket for yacht photos (owner uploads from the dashboard, 3 MB, images only).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('yachts', 'yachts', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists yachts_owner_write on storage.objects;
create policy yachts_owner_write on storage.objects for all to authenticated using (bucket_id = 'yachts') with check (bucket_id = 'yachts');

-- Demo yachts (edit prices later from the dashboard). Remove this block if you add your own.
insert into public.yachts (name, type, time, hours, capacity, price, img, pos, stops, about, feat, sort)
select * from (values
 ('لؤلؤة مطروح','يخت كبير','10:00',3,40,60,'media/b3.jpg','50% 40%','شاطئ عجيبة وشاطئ الغرام','رحلة الصباح المشتركة على يخت كبير.',array['سباحة','موسيقى','مشروبات باردة','طاقم كامل'],1),
 ('سراب','قارب سريع','12:00',3,12,150,'media/b1.jpg','50% 50%','شاطئ كليوباترا والجزر القريبة','قارب سريع لعدد صغير من الأفراد.',array['غطس','سنوركلينج','وصول سريع'],2),
 ('ريفييرا','يخت فاخر','14:00',4,30,120,'media/b5.jpg','50% 50%','شاطئ روميل وخليج أبو ريان','رحلة بعد الظهر بعدد أقل.',array['غداء خفيف','طاقم كامل'],3),
 ('نسيم','مركب شراعي','17:00',2,20,90,'media/b6.jpg','50% 60%','خليج مطروح وقت الغروب','رحلة غروب هادية.',array['رحلة غروب','موسيقى هادية'],4),
 ('الأمواج','كتاماران','19:00',3,60,80,'media/b4.jpg','50% 70%','جولة ليلية على الكورنيش البحري','رحلة مسائية بأجواء حفلة.',array['DJ','بار','سطح علوي'],5)
) as v(name,type,time,hours,capacity,price,img,pos,stops,about,feat,sort)
where not exists (select 1 from public.yachts);
