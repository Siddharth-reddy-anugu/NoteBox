-- NoteBox Supabase Database Schema & Row-Level Security Policies
-- Run this in your Supabase SQL Editor when enabling Supabase mode.

-- 1. User profiles (tracks role & delivery partner linkage)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null,
  role text not null default 'user' check (role in ('user', 'admin', 'delivery')),
  partner_id text,
  created_at timestamptz not null default now()
);

-- 2. Delivery partners (capped at 4 partners)
create table if not exists public.delivery_partners (
  id text primary key,
  auth_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text unique not null,
  phone text not null default '',
  region text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.enforce_max_delivery_partners()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.delivery_partners) >= 4 then
    raise exception 'Maximum of 4 delivery partners allowed.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_max_delivery_partners on public.delivery_partners;
create trigger trg_max_delivery_partners
before insert on public.delivery_partners
for each row
execute function public.enforce_max_delivery_partners();

-- 3. Orders table (stores order details, shipping address, and delivery assignment)
create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  created_at timestamptz not null default now(),
  lines jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  shipping numeric not null default 0,
  discount numeric not null default 0,
  total numeric not null default 0,
  coupon text,
  status text not null default 'processing' check (status in ('processing', 'packed', 'shipped', 'delivered', 'cancelled')),
  address jsonb not null,
  payment text not null,
  revealed jsonb not null default '[]'::jsonb,
  note text,
  delivery_partner_id text references public.delivery_partners(id) on delete set null,
  delivery_partner_name text,
  tracking_number text,
  delivery_status text check (delivery_status in ('assigned', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'awaiting_pickup', 'in_transit', 'delayed')),
  estimated_delivery text,
  delivery_history jsonb not null default '[]'::jsonb
);

-- 4. Delivery status history events
create table if not exists public.order_delivery_events (
  id text primary key,
  order_id text not null references public.orders(id) on delete cascade,
  partner_id text,
  partner_name text,
  status text not null,
  note text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 5. Sync new auth.users automatically into public.profiles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role, partner_id)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_app_meta_data ->> 'role', new.raw_user_meta_data ->> 'role', 'user'),
    new.raw_user_meta_data ->> 'partner_id'
  )
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name,
        role = coalesce(excluded.role, public.profiles.role),
        partner_id = coalesce(excluded.partner_id, public.profiles.partner_id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- Helper functions for RLS
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    auth.jwt() -> 'app_metadata' ->> 'role',
    auth.jwt() -> 'user_metadata' ->> 'role',
    'user'
  );
$$;

create or replace function public.current_partner_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select id from public.delivery_partners where auth_user_id = auth.uid() or lower(email) = lower(auth.jwt() ->> 'email') limit 1),
    (select partner_id from public.profiles where id = auth.uid()),
    auth.jwt() -> 'user_metadata' ->> 'partner_id'
  );
$$;

-- Enable Row-Level Security
alter table public.profiles enable row level security;
alter table public.delivery_partners enable row level security;
alter table public.orders enable row level security;
alter table public.order_delivery_events enable row level security;

-- Profiles policies
drop policy if exists "Users read own profile or admin reads all" on public.profiles;
create policy "Users read own profile or admin reads all"
on public.profiles for select
using (id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "Users update own name or admin manages" on public.profiles;
create policy "Users update own name or admin manages"
on public.profiles for update
using (id = auth.uid() or public.current_user_role() = 'admin');

-- Delivery partners policies
drop policy if exists "Admins and self read delivery partners" on public.delivery_partners;
create policy "Admins and self read delivery partners"
on public.delivery_partners for select
using (
  public.current_user_role() = 'admin'
  or auth_user_id = auth.uid()
  or lower(email) = lower(auth.jwt() ->> 'email')
);

drop policy if exists "Admins manage delivery partners" on public.delivery_partners;
create policy "Admins manage delivery partners"
on public.delivery_partners for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- Orders policies
drop policy if exists "Role-scoped order visibility" on public.orders;
create policy "Role-scoped order visibility"
on public.orders for select
using (
  public.current_user_role() = 'admin'
  or user_id = auth.uid()
  or (public.current_user_role() = 'delivery' and delivery_partner_id = public.current_partner_id())
);

drop policy if exists "Customers create their own orders" on public.orders;
create policy "Customers create their own orders"
on public.orders for insert
with check (auth.uid() = user_id or public.current_user_role() = 'admin');

drop policy if exists "Admins and assigned delivery partners update orders" on public.orders;
create policy "Admins and assigned delivery partners update orders"
on public.orders for update
using (
  public.current_user_role() = 'admin'
  or (public.current_user_role() = 'delivery' and delivery_partner_id = public.current_partner_id())
)
with check (
  public.current_user_role() = 'admin'
  or (public.current_user_role() = 'delivery' and delivery_partner_id = public.current_partner_id())
);

-- Delivery events policies
drop policy if exists "Read delivery events for visible orders" on public.order_delivery_events;
create policy "Read delivery events for visible orders"
on public.order_delivery_events for select
using (
  public.current_user_role() = 'admin'
  or exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.user_id = auth.uid() or (public.current_user_role() = 'delivery' and o.delivery_partner_id = public.current_partner_id()))
  )
);

drop policy if exists "Insert delivery events by admin or assigned partner" on public.order_delivery_events;
create policy "Insert delivery events by admin or assigned partner"
on public.order_delivery_events for insert
with check (
  public.current_user_role() = 'admin'
  or exists (
    select 1 from public.orders o
    where o.id = order_id
      and public.current_user_role() = 'delivery'
      and o.delivery_partner_id = public.current_partner_id()
  )
);
