-- Shooz.coMalaysia storefront schema. Run this in Supabase SQL Editor.
-- Never expose a service-role key in the website. Row Level Security is enabled below.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'Lifestyle' check (category in ('Lifestyle','Running','Training','Other')),
  price numeric(10,2) not null check (price >= 0),
  sizes text[] not null default '{}',
  tag text not null default '',
  image_url text not null default '',
  description text not null default '' check (char_length(description) <= 500),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  phone text not null check (char_length(phone) between 5 and 30),
  address text not null check (char_length(address) between 5 and 500),
  payment_method text not null check (payment_method in ('Visa / card (confirm with shop)','QR payment (request QR from shop)','Discuss with the shop')),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30),
  total numeric(10,2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new','confirmed','fulfilled','cancelled')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

-- Admins can read their own allowlist record, which the app checks after login.
drop policy if exists "admin can read own admin record" on public.admin_users;
create policy "admin can read own admin record" on public.admin_users for select to authenticated using (user_id = auth.uid());

-- Anyone can see published products; only allowlisted admin accounts can manage catalogue records.
drop policy if exists "public can read active products" on public.products;
create policy "public can read active products" on public.products for select to anon, authenticated using (active or exists (select 1 from public.admin_users a where a.user_id = auth.uid()));
drop policy if exists "admins manage products" on public.products;
create policy "admins manage products" on public.products for all to authenticated using (exists (select 1 from public.admin_users a where a.user_id = auth.uid())) with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Visitors can submit order requests; only admins can view/update them.
drop policy if exists "public can submit order requests" on public.orders;
create policy "public can submit order requests" on public.orders for insert to anon, authenticated with check (status = 'new');
drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders for select to authenticated using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));
drop policy if exists "admins update orders" on public.orders;
create policy "admins update orders" on public.orders for update to authenticated using (exists (select 1 from public.admin_users a where a.user_id = auth.uid())) with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Public image delivery; writes restricted to administrator users.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,8388608,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public=true,file_size_limit=8388608,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/avif'];
drop policy if exists "public can view product images" on storage.objects;
create policy "public can view product images" on storage.objects for select to anon, authenticated using (bucket_id='product-images');
drop policy if exists "admins upload product images" on storage.objects;
create policy "admins upload product images" on storage.objects for insert to authenticated with check (bucket_id='product-images' and exists (select 1 from public.admin_users a where a.user_id=auth.uid()));
drop policy if exists "admins update product images" on storage.objects;
create policy "admins update product images" on storage.objects for update to authenticated using (bucket_id='product-images' and exists (select 1 from public.admin_users a where a.user_id=auth.uid())) with check (bucket_id='product-images' and exists (select 1 from public.admin_users a where a.user_id=auth.uid()));
drop policy if exists "admins delete product images" on storage.objects;
create policy "admins delete product images" on storage.objects for delete to authenticated using (bucket_id='product-images' and exists (select 1 from public.admin_users a where a.user_id=auth.uid()));

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at before update on public.products for each row execute function public.touch_updated_at();
