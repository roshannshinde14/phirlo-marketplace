-- PHIRLO marketplace setup for Supabase
-- Run this entire file in Supabase Dashboard > SQL Editor > New query.
-- Then follow the README to create the Storage bucket and assign your admin role.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  city text not null default '',
  role text not null default 'buyer' check (role in ('buyer','seller','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null,
  condition text not null check (condition in ('Like New','Good','Fair')),
  price numeric(12,2) not null check (price > 0),
  city text not null,
  image_urls text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected','sold')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_status_created_idx on public.products(status, created_at desc);
create index if not exists products_seller_idx on public.products(seller_id);

-- Create a profile automatically for every newly registered user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, city, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name',''),
    coalesce(new.raw_user_meta_data ->> 'phone',''),
    coalesce(new.raw_user_meta_data ->> 'city',''),
    case when new.raw_user_meta_data ->> 'account_type' = 'seller' then 'seller' else 'buyer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.products enable row level security;

-- Profiles: signed-in users can read basic profile records; users can edit only their own profile.
drop policy if exists "Profiles readable by authenticated" on public.profiles;
create policy "Profiles readable by authenticated"
on public.profiles for select to authenticated using (true);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
on public.profiles for update to authenticated
using (auth.uid() = id) with check (auth.uid() = id and role <> 'admin');

-- Products: public can see approved listings only.
drop policy if exists "Public read approved products" on public.products;
create policy "Public read approved products"
on public.products for select to anon, authenticated
using (status = 'approved');

-- Seller can read all their own listings (including pending/rejected).
drop policy if exists "Seller reads own products" on public.products;
create policy "Seller reads own products"
on public.products for select to authenticated
using (seller_id = auth.uid());

-- Admin can read all listings. Admin status is controlled by profile role set manually by project owner.
drop policy if exists "Admin reads all products" on public.products;
create policy "Admin reads all products"
on public.products for select to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "Seller creates pending product" on public.products;
create policy "Seller creates pending product"
on public.products for insert to authenticated
with check (seller_id = auth.uid() and status = 'pending');

drop policy if exists "Seller updates own pending or rejected product" on public.products;
create policy "Seller updates own pending or rejected product"
on public.products for update to authenticated
using (seller_id = auth.uid() and status in ('pending','rejected'))
with check (seller_id = auth.uid() and status in ('pending','rejected'));

drop policy if exists "Seller deletes own pending or rejected product" on public.products;
create policy "Seller deletes own pending or rejected product"
on public.products for delete to authenticated
using (seller_id = auth.uid() and status in ('pending','rejected'));

drop policy if exists "Admin updates products" on public.products;
create policy "Admin updates products"
on public.products for update to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Storage bucket for listing photos. Create bucket "product-images" as PUBLIC in Storage UI.
-- These policies restrict uploads/changes to each user's own folder: <auth.uid()>/filename.
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Users upload own product images" on storage.objects;
create policy "Users upload own product images"
on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users update own product images" on storage.objects;
create policy "Users update own product images"
on storage.objects for update to authenticated
using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete own product images" on storage.objects;
create policy "Users delete own product images"
on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- IMPORTANT: After registering your own account, promote it to admin using:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR_EMAIL');
-- Run that statement separately after replacing YOUR_EMAIL with your login email.

-- JOB BOARD: employers can post vacancies; only approved jobs are public.
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  company text not null check (char_length(company) between 2 and 120),
  location text not null,
  type text not null check (type in ('Full-time','Part-time','Work from home','Contract','Internship')),
  salary text not null default '',
  description text not null check (char_length(description) between 10 and 3000),
  contact text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','closed')),
  created_at timestamptz not null default now()
);
create index if not exists jobs_status_created_idx on public.jobs(status, created_at desc);
create index if not exists jobs_poster_idx on public.jobs(poster_id);
alter table public.jobs enable row level security;
drop policy if exists "Public read approved jobs" on public.jobs;
create policy "Public read approved jobs" on public.jobs for select to anon, authenticated using (status = 'approved');
drop policy if exists "Employer reads own jobs" on public.jobs;
create policy "Employer reads own jobs" on public.jobs for select to authenticated using (poster_id = auth.uid());
drop policy if exists "Admin reads all jobs" on public.jobs;
create policy "Admin reads all jobs" on public.jobs for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
drop policy if exists "Authenticated users create pending jobs" on public.jobs;
create policy "Authenticated users create pending jobs" on public.jobs for insert to authenticated with check (poster_id = auth.uid() and status = 'pending');
drop policy if exists "Admin updates jobs" on public.jobs;
create policy "Admin updates jobs" on public.jobs for update to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
