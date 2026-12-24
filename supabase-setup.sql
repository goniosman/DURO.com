-- ============================================================
-- DURO Footwear — Supabase backend setup
-- Run this whole file once in: Supabase Dashboard -> SQL Editor
-- ============================================================

-- Customer/admin profiles (one row per auth user)
create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    name text,
    phone text,
    email text,
    is_admin boolean not null default false,
    created_at timestamptz not null default now()
);

-- Orders (guest checkout allowed: user_id may be null)
create table if not exists public.orders (
    id uuid primary key default gen_random_uuid(),
    order_code text not null unique,
    user_id uuid references auth.users (id) on delete set null,
    customer_name text not null,
    customer_phone text not null,
    customer_email text,
    address text not null,
    delivery_zone text,
    delivery_fee numeric not null default 0,
    items jsonb not null default '[]'::jsonb,
    total_amount numeric not null,
    advance_paid numeric not null default 0,
    due_on_delivery numeric not null default 0,
    payment_method text,
    sender_number text,
    trx_id text,
    status text not null default 'Waiting for Approval',
    created_at timestamptz not null default now()
);

-- One advance payment TrxID can only be used for one order
create unique index if not exists orders_trx_id_unique
    on public.orders (trx_id) where trx_id is not null and trx_id <> '';

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
    select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Auto-create a profile when someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, name, phone, email)
    values (new.id, new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'phone', new.email)
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- API access grants (row-level security below still controls
-- exactly which rows each role can touch)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.orders to anon, authenticated;

-- Row-level security
alter table public.profiles enable row level security;
alter table public.orders enable row level security;

-- Profiles: users see/edit only their own; admins see all.
-- (is_admin can never be set from the website: update policy below
--  only allows changing name/phone via column check in app, and the
--  with-check keeps is_admin unchanged for non-admins.)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
    for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
    for insert with check (auth.uid() = id and is_admin = false);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
    for update using (auth.uid() = id or public.is_admin())
    with check (public.is_admin() or (auth.uid() = id and is_admin = false));

-- Orders: anyone may place an order (guest checkout), but only as
-- themselves or as a guest. Customers see only their own orders.
-- Only admins can see all orders, change status, or delete.
drop policy if exists "orders_insert_any" on public.orders;
create policy "orders_insert_any" on public.orders
    for insert with check (user_id is null or user_id = auth.uid());

drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders
    for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin" on public.orders
    for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders_delete_admin" on public.orders;
create policy "orders_delete_admin" on public.orders
    for delete using (public.is_admin());

-- Published store content: products, banners, flash-sale config.
-- Everyone can read; only admins can publish changes.
create table if not exists public.store_content (
    key text primary key,
    data jsonb not null,
    updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.store_content to anon, authenticated;
alter table public.store_content enable row level security;

drop policy if exists "store_content_select_all" on public.store_content;
create policy "store_content_select_all" on public.store_content
    for select using (true);

drop policy if exists "store_content_insert_admin" on public.store_content;
create policy "store_content_insert_admin" on public.store_content
    for insert with check (public.is_admin());

drop policy if exists "store_content_update_admin" on public.store_content;
create policy "store_content_update_admin" on public.store_content
    for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "store_content_delete_admin" on public.store_content;
create policy "store_content_delete_admin" on public.store_content
    for delete using (public.is_admin());

-- ============================================================
-- MAKE YOURSELF ADMIN (do this AFTER signing up on the website
-- with your own email): replace the email below and run only
-- this line in the SQL Editor.
--
-- update public.profiles set is_admin = true where email = 'YOUR-EMAIL@example.com';
-- ============================================================
