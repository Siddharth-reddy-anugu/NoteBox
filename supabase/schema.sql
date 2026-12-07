-- NoteBox Supabase Database Schema & Row-Level Security Policies
-- IMPORTANT: Clear the Supabase SQL Editor (Ctrl+A then Backspace) before pasting and running this entire file.

-- 1. User profiles (tracks role & delivery partner linkage)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null,
  role text not null default 'user' check (role in ('user', 'admin', 'delivery')),
  partner_id text,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists partner_id text;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('user', 'admin', 'delivery'));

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
security definer
set search_path = public
as $fn_max_dp$
begin
  if (select count(*) from public.delivery_partners) >= 4 then
    raise exception 'Maximum of 4 delivery partners allowed.';
  end if;
  return new;
end;
$fn_max_dp$;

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
  payment_method text,
  payment_status text default 'pending',
  confirmation_email_sent_at timestamptz,
  revealed jsonb not null default '[]'::jsonb,
  note text,
  delivery_partner_id text references public.delivery_partners(id) on delete set null,
  delivery_partner_name text,
  tracking_number text,
  delivery_status text check (delivery_status in ('assigned', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'awaiting_pickup', 'in_transit', 'delayed')),
  estimated_delivery text,
  delivery_history jsonb not null default '[]'::jsonb
);

alter table public.orders add column if not exists coupon text;
alter table public.orders add column if not exists payment_method text;
alter table public.orders add column if not exists payment_status text default 'pending';
alter table public.orders add column if not exists confirmation_email_sent_at timestamptz;
alter table public.orders add column if not exists revealed jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists note text;
alter table public.orders add column if not exists delivery_partner_id text references public.delivery_partners(id) on delete set null;
alter table public.orders add column if not exists delivery_partner_name text;
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists delivery_status text;
alter table public.orders add column if not exists estimated_delivery text;
alter table public.orders add column if not exists delivery_history jsonb not null default '[]'::jsonb;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('processing', 'packed', 'shipped', 'delivered', 'cancelled'));

alter table public.orders drop constraint if exists orders_delivery_status_check;
alter table public.orders add constraint orders_delivery_status_check check (delivery_status in ('assigned', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'awaiting_pickup', 'in_transit', 'delayed'));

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
as $fn_new_user$
declare
  resolved_email text;
  resolved_name text;
  matched_partner_id text;
  resolved_role text;
begin
  resolved_email := coalesce(nullif(lower(trim(new.email)), ''), new.id::text || '@user.local');
  resolved_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Friend'
  );

  select id into matched_partner_id
  from public.delivery_partners
  where auth_user_id = new.id or lower(email) = resolved_email
  limit 1;

  matched_partner_id := coalesce(matched_partner_id, nullif(new.raw_user_meta_data ->> 'partner_id', ''));

  if resolved_email = 'admin@notebox.test' or (new.raw_app_meta_data ->> 'role') = 'admin' then
    resolved_role := 'admin';
  elsif matched_partner_id is not null or (new.raw_app_meta_data ->> 'role') = 'delivery' or (new.raw_user_meta_data ->> 'role') = 'delivery' then
    resolved_role := 'delivery';
  else
    resolved_role := 'user';
  end if;

  insert into public.profiles (id, email, name, role, partner_id)
  values (
    new.id,
    resolved_email,
    resolved_name,
    resolved_role,
    matched_partner_id
  )
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name,
        role = coalesce(excluded.role, public.profiles.role),
        partner_id = coalesce(excluded.partner_id, public.profiles.partner_id);
  return new;
end;
$fn_new_user$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- Backfill any pre-existing auth.users into public.profiles safely
insert into public.profiles (id, email, name, role, partner_id)
select
  u.id,
  coalesce(nullif(lower(trim(u.email)), ''), u.id::text || '@user.local'),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Friend'
  ),
  case
    when lower(coalesce(u.email, '')) = 'admin@notebox.test' or (u.raw_app_meta_data ->> 'role') = 'admin' then 'admin'
    when (u.raw_app_meta_data ->> 'role') = 'delivery' or (u.raw_user_meta_data ->> 'role') = 'delivery' or nullif(u.raw_user_meta_data ->> 'partner_id', '') is not null then 'delivery'
    else 'user'
  end,
  nullif(u.raw_user_meta_data ->> 'partner_id', '')
from auth.users u
on conflict do nothing;

-- Helper functions for RLS
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $fn_role$
  select case
    when lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@notebox.test' then 'admin'
    else coalesce(
      (select role from public.profiles where id = auth.uid()),
      case when exists (select 1 from public.delivery_partners where auth_user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))) then 'delivery' end,
      auth.jwt() -> 'app_metadata' ->> 'role',
      'user'
    )
  end;
$fn_role$;

create or replace function public.current_partner_id()
returns text
language sql
stable
security definer
set search_path = public
as $fn_partner$
  select coalesce(
    (select id from public.delivery_partners where auth_user_id = auth.uid() or lower(email) = lower(auth.jwt() ->> 'email') limit 1),
    (select partner_id from public.profiles where id = auth.uid()),
    auth.jwt() -> 'user_metadata' ->> 'partner_id'
  );
$fn_partner$;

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

-- 6. Products catalogue
create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  price numeric not null,
  old_price numeric,
  rating numeric not null default 4.5,
  reviews integer not null default 0,
  is_new boolean default false,
  featured boolean default false,
  image text not null default '',
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  stock integer not null default 0,
  colors jsonb
);

alter table public.products enable row level security;

drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products"
on public.products for select using (true);

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
on public.products for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- 7. Product reviews
create table if not exists public.reviews (
  id text primary key,
  product_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  rating integer not null check (rating between 1 and 5),
  "text" text not null,
  created_at timestamptz not null default now(),
  hidden boolean not null default false,
  admin_reply text
);

alter table public.reviews enable row level security;

drop policy if exists "Public reads visible reviews, admins read all" on public.reviews;
create policy "Public reads visible reviews, admins read all"
on public.reviews for select
using (not hidden or public.current_user_role() = 'admin');

drop policy if exists "Authenticated users create reviews" on public.reviews;
create policy "Authenticated users create reviews"
on public.reviews for insert
with check (auth.uid() is not null);

drop policy if exists "Admins moderate reviews" on public.reviews;
create policy "Admins moderate reviews"
on public.reviews for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- 8. Coupons & offers
create table if not exists public.coupons (
  code text primary key,
  percent numeric not null,
  label text not null,
  active boolean not null default true,
  min_order numeric
);

alter table public.coupons enable row level security;

drop policy if exists "Anyone reads active coupons, admins read all" on public.coupons;
create policy "Anyone reads active coupons, admins read all"
on public.coupons for select
using (active or public.current_user_role() = 'admin');

drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons"
on public.coupons for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- 9. Subscriptions
create table if not exists public.subscriptions (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  plan_id text not null,
  plan_name text not null,
  "interval" text not null check ("interval" in ('monthly', 'quarterly')),
  price numeric not null,
  status text not null check (status in ('active', 'paused', 'cancelled')),
  started_at timestamptz not null default now(),
  next_delivery timestamptz not null
);

alter table public.subscriptions enable row level security;

drop policy if exists "Users read own subscriptions, admins read all" on public.subscriptions;
create policy "Users read own subscriptions, admins read all"
on public.subscriptions for select
using (user_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "Users create own subscriptions" on public.subscriptions;
create policy "Users create own subscriptions"
on public.subscriptions for insert
with check (user_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "Users update own subscriptions or admin manages" on public.subscriptions;
create policy "Users update own subscriptions or admin manages"
on public.subscriptions for update
using (user_id = auth.uid() or public.current_user_role() = 'admin');

-- 10. Support messages
create table if not exists public.support_messages (
  id text primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'resolved')),
  admin_note text
);

alter table public.support_messages enable row level security;

drop policy if exists "Anyone can submit support messages" on public.support_messages;
create policy "Anyone can submit support messages"
on public.support_messages for insert
with check (true);

drop policy if exists "Admins manage support messages" on public.support_messages;
create policy "Admins manage support messages"
on public.support_messages for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- 11. Customer CRM metadata
create table if not exists public.customer_meta (
  email text primary key,
  tag text not null default 'Standard' check (tag in ('VIP', 'Standard', 'Blocked')),
  note text
);

alter table public.customer_meta enable row level security;

drop policy if exists "Admins manage customer meta" on public.customer_meta;
create policy "Admins manage customer meta"
on public.customer_meta for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- 12. Store config (kit_config, plans, site_content, admin_settings)
create table if not exists public.store_config (
  key text primary key,
  value jsonb not null
);

alter table public.store_config enable row level security;

drop policy if exists "Anyone reads store config" on public.store_config;
create policy "Anyone reads store config"
on public.store_config for select using (true);

drop policy if exists "Admins manage store config" on public.store_config;
create policy "Admins manage store config"
on public.store_config for all
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- 13. Per-user preferences (wishlist, collections, default address, cart, coupon)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  wishlist jsonb not null default '[]'::jsonb,
  collections jsonb not null default '[]'::jsonb,
  address jsonb,
  cart jsonb not null default '[]'::jsonb,
  coupon text not null default ''
);

alter table public.user_preferences add column if not exists cart jsonb not null default '[]'::jsonb;
alter table public.user_preferences add column if not exists coupon text not null default '';

alter table public.user_preferences enable row level security;

drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences"
on public.user_preferences for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- 14. Safe RPCs for checkout stock decrement, mystery box reveal & confirmation email deduplication
create or replace function public.decrement_stock(items jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $fn_stock$
declare
  item jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  for item in select * from jsonb_array_elements(items) loop
    update public.products
    set stock = greatest(0, stock - greatest(0, (item ->> 'qty')::int))
    where id = item ->> 'id';
  end loop;
end;
$fn_stock$;

create or replace function public.reveal_order_line(p_order_id text, p_line_id text)
returns void
language plpgsql
security definer
set search_path = public
as $fn_reveal$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  update public.orders
  set revealed = case
    when revealed @> jsonb_build_array(p_line_id) then revealed
    else revealed || jsonb_build_array(p_line_id)
  end
  where id = p_order_id
    and (user_id = auth.uid() or public.current_user_role() = 'admin');
end;
$fn_reveal$;

create or replace function public.mark_order_confirmation_sent(p_order_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $fn_confirm$
declare
  updated_count integer;
begin
  update public.orders
  set confirmation_email_sent_at = now()
  where id = p_order_id
    and confirmation_email_sent_at is null
    and (auth.uid() is null or user_id = auth.uid() or public.current_user_role() = 'admin');
  get diagnostics updated_count = row_count;
  return updated_count > 0;
end;
$fn_confirm$;

drop function if exists public.ensure_my_profile(text);
create or replace function public.ensure_my_profile(p_name text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn_profile$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_name text;
  v_partner_id text;
  v_role text;
begin
  if v_uid is null then
    return null;
  end if;

  if v_email = '' then
    select lower(trim(coalesce(u.email, ''))) into v_email from auth.users u where u.id = v_uid;
  end if;
  v_email := coalesce(nullif(v_email, ''), v_uid::text || '@user.local');

  v_name := coalesce(
    nullif(trim(p_name), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'name'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    'Friend'
  );

  select dp.id into v_partner_id
  from public.delivery_partners dp
  where dp.auth_user_id = v_uid or lower(dp.email) = v_email
  limit 1;

  v_partner_id := coalesce(v_partner_id, nullif(auth.jwt() -> 'user_metadata' ->> 'partner_id', ''));

  if v_email = 'admin@notebox.test' or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' then
    v_role := 'admin';
  elsif v_partner_id is not null or (auth.jwt() -> 'app_metadata' ->> 'role') = 'delivery' then
    v_role := 'delivery';
  else
    select p.role into v_role from public.profiles p where p.id = v_uid;
    v_role := coalesce(v_role, 'user');
  end if;

  insert into public.profiles (id, email, name, role, partner_id)
  values (v_uid, v_email, v_name, v_role, v_partner_id)
  on conflict (id) do update
    set email = excluded.email,
        name = coalesce(nullif(trim(p_name), ''), public.profiles.name),
        role = case
          when public.profiles.role = 'admin' or excluded.role = 'admin' then 'admin'
          else excluded.role
        end,
        partner_id = coalesce(excluded.partner_id, public.profiles.partner_id);

  select p.role, p.partner_id into v_role, v_partner_id from public.profiles p where p.id = v_uid;
  return jsonb_build_object('role', v_role, 'partner_id', v_partner_id);
end;
$fn_profile$;

grant usage on schema public to anon, authenticated, service_role;
grant execute on function public.ensure_my_profile(text) to authenticated, service_role;
grant execute on function public.decrement_stock(jsonb) to authenticated, service_role;
grant execute on function public.reveal_order_line(text, text) to authenticated, service_role;
grant execute on function public.mark_order_confirmation_sent(text) to anon, authenticated, service_role;

-- 15. Idempotent default store seed (ensures tables are immediately populated)
insert into public.delivery_partners (id, name, email, phone, region, active, created_at)
select v.id, v.name, v.email, v.phone, v.region, v.active, v.created_at
from (values
  ('dp_swift', 'SwiftPost Express', 'swift@notebox.delivery', '+1 (800) 555-0142', 'North & Central Zone', true, '2026-01-10T09:00:00.000Z'::timestamptz),
  ('dp_green', 'GreenCycle Couriers', 'green@notebox.delivery', '+1 (800) 555-0188', 'Metro Eco Zone', true, '2026-01-12T09:00:00.000Z'::timestamptz)
) as v(id, name, email, phone, region, active, created_at)
where (select count(*) from public.delivery_partners) < 4
  and not exists (select 1 from public.delivery_partners dp where dp.id = v.id or lower(dp.email) = lower(v.email))
on conflict (id) do nothing;

insert into public.coupons (code, percent, label, active, min_order)
values
  ('NOTE10', 10, '10% off your order', true, null),
  ('WELCOME15', 15, '15% welcome discount', true, null),
  ('STUDY20', 20, '20% student discount', true, 20)
on conflict (code) do nothing;

insert into public.products (id, name, category, price, old_price, rating, reviews, is_new, featured, image, description, features, tags, stock, colors)
values
  ('dotted-hardcover-journal', 'Dotted Hardcover Journal A5', 'Notebooks', 18, null, 4.5, 128, false, true, 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&h=800&q=80', 'A lay-flat A5 journal with 160 gsm ivory pages that handle fountain pens and markers without ghosting. The dotted grid keeps lists, sketches and notes tidy.', '["192 numbered pages","160 gsm ivory paper","Elastic closure and ribbon marker","Inner pocket for loose notes"]'::jsonb, '["writing","college","pro","planning","visual"]'::jsonb, 60, '["Black","Olive","Sand"]'::jsonb),
  ('spiral-lab-notebook', 'Spiral Lab Notebook', 'Notebooks', 14, null, 4, 54, false, false, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&h=800&q=80', 'Wire-bound notebook with numbered pages and a margin for dates, built for lab write-ups and field notes.', '["120 sheets","Numbered pages with index","Perforated corners","Water-resistant cover"]'::jsonb, '["science","school","college","writing"]'::jsonb, 80, null),
  ('grid-graph-notebook', 'Grid Graph Notebook', 'Notebooks', 12, 15, 4.5, 73, false, false, 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&h=800&q=80', '5 mm grid paper for graphs, diagrams, wireframes and neat maths working. Soft-touch cover, stitched binding.', '["96 pages","5 mm light-grey grid","Sewn binding","Soft-touch cover"]'::jsonb, '["math","coding","school","college","science"]'::jsonb, 90, '["Charcoal","Forest"]'::jsonb),
  ('lay-flat-sketchbook', 'Lay-Flat Sketchbook A4', 'Notebooks', 22, null, 4.5, 41, true, false, 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&h=800&q=80', 'Heavyweight 140 gsm sketch paper that takes pencil, ink and light watercolour washes.', '["80 sheets, 140 gsm","Lay-flat thread binding","Acid-free paper","Perforated pages"]'::jsonb, '["art","visual"]'::jsonb, 45, null),
  ('leather-bound-notebook', 'Leather Bound Notebook', 'Notebooks', 34, null, 5, 36, false, true, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&h=800&q=80', 'Vegan leather cover, gilded page edges and a refillable cover so it lasts for years.', '["Refillable A5 inserts","Gilded page edges","Pen loop","Gift box included"]'::jsonb, '["pro","gift","writing"]'::jsonb, 25, '["Tan","Black"]'::jsonb),
  ('pastel-gel-pen-set', 'Gel Pen Set (12 Pastel)', 'Pens & Pencils', 16, 19, 4.5, 212, false, true, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&h=800&q=80', 'Smooth 0.5 mm gel pens in twelve soft pastel shades. Quick-drying ink that will not bleed through.', '["0.5 mm tip","12 pastel colours","Quick-dry ink","Comfort grip"]'::jsonb, '["writing","school","visual","study","college"]'::jsonb, 120, null),
  ('fineliner-set-10', 'Fineliner Set 0.4 mm (10)', 'Pens & Pencils', 19, null, 4.5, 98, false, false, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&h=800&q=80', 'Precise water-based fineliners for planning, note-taking and illustration.', '["0.4 mm fibre tip","Pigmented, fade-resistant ink","10 colours","Cap-off safe for 12 hours"]'::jsonb, '["visual","writing","planning","study"]'::jsonb, 75, null),
  ('mechanical-pencil-05', 'Mechanical Pencil 0.5 + Leads', 'Pens & Pencils', 9, null, 4, 140, false, false, 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=800&h=800&q=80', 'Metal-grip mechanical pencil with a retractable tip and three tubes of HB leads.', '["0.5 mm","Metal grip","Retractable tip","3 tubes of HB leads"]'::jsonb, '["math","science","school","college","coding"]'::jsonb, 200, null),
  ('matte-black-fountain-pen', 'Fountain Pen, Matte Black', 'Pens & Pencils', 39, null, 5, 64, true, false, 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&h=800&q=80', 'A balanced fountain pen with a stainless fine nib, converter and five ink cartridges.', '["Fine stainless nib","Converter + 5 cartridges","Brass body","Gift tin"]'::jsonb, '["pro","gift","writing","languages"]'::jsonb, 30, null),
  ('pastel-highlighter-duo', 'Highlighter Duo Pastel (6)', 'Pens & Pencils', 11, null, 4.5, 187, false, false, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&h=800&q=80', 'Dual-tip highlighters with a chisel end for text and a fine end for underlining.', '["Dual tip","6 pastel colours","No bleed on thin paper","Low-odour ink"]'::jsonb, '["study","visual","school","college","languages"]'::jsonb, 150, null),
  ('watercolor-pan-set-24', 'Watercolor Pan Set (24)', 'Art Supplies', 32, 38, 4.5, 58, false, true, 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=800&h=800&q=80', 'Twenty-four vibrant half pans in a tin palette with a mixing lid and a water brush.', '["24 half pans","Includes water brush","Mixing palette lid","Lightfast pigments"]'::jsonb, '["art","visual","gift"]'::jsonb, 35, null),
  ('brush-pen-calligraphy', 'Brush Pen Set (Calligraphy)', 'Art Supplies', 21, null, 4.5, 77, false, false, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&h=800&q=80', 'Flexible nylon-tipped brush pens in four sizes for lettering and journaling.', '["4 nib sizes","Waterproof black ink","Practice sheet included","Refillable"]'::jsonb, '["art","writing","languages","visual"]'::jsonb, 55, null),
  ('colored-pencils-48', 'Colored Pencils (48)', 'Art Supplies', 27, null, 4.5, 91, false, false, 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=800&h=800&q=80', 'Soft-core coloured pencils with rich pigment and smooth blending, in a sturdy tin.', '["48 colours","Soft wax core","Pre-sharpened","Reusable tin"]'::jsonb, '["art","visual","school"]'::jsonb, 50, null),
  ('alcohol-markers-36', 'Alcohol Markers (36)', 'Art Supplies', 44, 52, 4.5, 33, false, false, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&h=800&q=80', 'Dual-tip alcohol markers with streak-free blending and a zip carry case.', '["36 colours","Brush + chisel tips","Streak-free blending","Zip carry case"]'::jsonb, '["art","visual"]'::jsonb, 28, null),
  ('weekly-desk-planner', 'Weekly Desk Planner', 'Planners', 15, null, 4.5, 82, false, false, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&h=800&q=80', 'Undated tear-off weekly planner with a priorities column and habit boxes. Sits flat on any desk.', '["52 tear-off weeks","Priority + habit tracker","Non-slip base","Recycled paper"]'::jsonb, '["planning","pro","college","focus"]'::jsonb, 70, null),
  ('daily-planner-2027', '2027 Daily Planner', 'Planners', 24, null, 4.5, 47, true, false, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&h=800&q=80', 'A full-year daily planner with monthly overviews, goal pages and a time-block layout.', '["Jan to Dec 2027","Time-block layout","Monthly overview","Sewn binding"]'::jsonb, '["planning","pro","college"]'::jsonb, 65, null),
  ('habit-study-tracker', 'Habit & Study Tracker', 'Planners', 13, null, 4, 39, false, false, 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=800&q=80', 'Track study sessions, exam countdowns and daily habits in one slim pad.', '["Exam countdown page","Daily habit grid","Subject colour-coding","90 sheets"]'::jsonb, '["study","focus","school","college","planning"]'::jsonb, 85, null),
  ('bamboo-desk-organizer', 'Bamboo Desk Organizer', 'Desk & Tools', 29, null, 4.5, 44, false, true, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&h=800&q=80', 'A five-compartment organiser for pens, notes, cards and a phone, made from sustainable bamboo.', '["5 compartments","Phone slot","FSC bamboo","Felt-lined base"]'::jsonb, '["desk","pro"]'::jsonb, 40, null),
  ('acrylic-pen-cup', 'Acrylic Pen Cup', 'Desk & Tools', 12, null, 4, 28, false, false, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&h=800&q=80', 'A clear, weighted pen cup that stays put when you grab a pen.', '["Weighted base","Scratch-resistant acrylic","Fits 30+ pens"]'::jsonb, '["desk"]'::jsonb, 60, null),
  ('pomodoro-focus-timer', 'Pomodoro Focus Timer', 'Desk & Tools', 17, 20, 4.5, 61, false, false, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&h=800&q=80', 'A silent flip-style timer with 15, 25 and 45 minute presets to keep study sessions on track.', '["3 presets","Silent LED alert","USB rechargeable","Magnetic back"]'::jsonb, '["focus","study","digital","coding","college"]'::jsonb, 55, null),
  ('scientific-calculator', 'Scientific Calculator', 'Desk & Tools', 22, null, 4.5, 105, false, false, 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=800&q=80', 'Two-line display scientific calculator with 240 functions, approved for most school exams.', '["240 functions","Two-line display","Solar + battery","Hard slide cover"]'::jsonb, '["math","science","school","college","coding"]'::jsonb, 70, null),
  ('geometry-set-pro', 'Geometry Set Pro', 'Desk & Tools', 14, null, 4, 52, false, false, 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=800&q=80', 'Steel ruler, protractor, set squares and a precision compass in a hard case.', '["Steel ruler","Precision compass","Shatterproof set squares","Hard case"]'::jsonb, '["math","school","art"]'::jsonb, 65, null),
  ('pastel-sticky-notes', 'Pastel Sticky Note Set', 'Paper & Notes', 8, null, 4.5, 230, false, false, 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&h=800&q=80', 'Six pastel pads in assorted sizes with a strong, repositionable adhesive.', '["6 pads, 480 sheets","Assorted sizes","Repositionable","Pastel colours"]'::jsonb, '["study","visual","school","college","planning","pro"]'::jsonb, 220, null),
  ('index-flag-tabs', 'Index Flag Tabs (200)', 'Paper & Notes', 7, null, 4.5, 119, false, false, 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&h=800&q=80', 'Slim translucent flags for marking pages, citations and checklist items.', '["200 flags","5 colours","Writable surface","Pocket dispenser"]'::jsonb, '["study","college","pro","languages"]'::jsonb, 180, null),
  ('ruled-flashcards-500', 'Ruled Flashcards (500)', 'Paper & Notes', 10, null, 4, 69, false, false, 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=800&q=80', 'Ruled index cards with a clean white finish, ideal for vocabulary, formulas and revision.', '["500 cards","3x5 in","Ruled both sides","Storage box"]'::jsonb, '["study","languages","science","school","college","math"]'::jsonb, 140, null),
  ('canvas-pencil-case', 'Canvas Pencil Case', 'Bags & Cases', 15, null, 4.5, 84, false, false, 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=800&q=80', 'A roomy canvas case with a strong zip and a mesh pocket for small tools.', '["Holds 40+ pens","Mesh pocket","Washable canvas"]'::jsonb, '["school","college","art"]'::jsonb, 90, '["Olive","Black","Cream"]'::jsonb),
  ('zip-pouch-trio', 'Zip Pouch Trio', 'Bags & Cases', 19, null, 4.5, 37, false, false, 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&h=800&q=80', 'Three nested pouches in small, medium and large for cables, cards and cosmetics.', '["3 sizes","YKK zips","Water-resistant lining"]'::jsonb, '["pro","school","college","digital"]'::jsonb, 50, null),
  ('journaling-gift-box', 'Journaling Gift Box', 'Gift Sets', 49, 58, 5, 29, false, true, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&h=800&q=80', 'A hardcover journal, gel pens, washi tape and stickers wrapped in a keepsake box.', '["Dotted journal","6 gel pens","Washi tape + stickers","Keepsake box"]'::jsonb, '["gift","writing"]'::jsonb, 20, null),
  ('artist-starter-set', 'Artist Starter Set', 'Gift Sets', 59, null, 4.5, 22, true, false, 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=800&h=800&q=80', 'Sketchbook, pencils, charcoal, brush pens and a watercolour mini palette in a wooden box.', '["Sketchbook A5","12 pencils + charcoal","Mini watercolour palette","Wooden box"]'::jsonb, '["art","gift"]'::jsonb, 18, null),
  ('back-to-campus-bundle', 'Back-to-Campus Bundle', 'Gift Sets', 64, 79, 4.5, 45, false, true, 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=800&q=80', 'Notebooks, pens, highlighters, sticky notes and a pencil case for the whole semester.', '["2 notebooks","Pens + highlighters","Sticky notes + flags","Canvas pencil case"]'::jsonb, '["college","school","gift","study"]'::jsonb, 24, null)
on conflict (id) do nothing;

insert into public.reviews (id, product_id, user_id, name, rating, "text", created_at, hidden, admin_reply)
values
  ('r1', 'dotted-hardcover-journal', null, 'Aanya P.', 5, 'Paper quality is unreal. My fountain pen does not bleed and it lies perfectly flat.', '2026-10-04T10:00:00.000Z'::timestamptz, false, null),
  ('r2', 'pastel-gel-pen-set', null, 'Rohan K.', 4, 'Colours are lovely and the ink dries fast. I wish there were a couple more dark shades.', '2026-11-12T10:00:00.000Z'::timestamptz, false, null),
  ('r3', 'scientific-calculator', null, 'Meera S.', 5, 'Got through my entire first year with this one. Buttons feel great.', '2026-09-21T10:00:00.000Z'::timestamptz, false, null)
on conflict (id) do nothing;

insert into public.store_config (key, value)
values
  ('kit_config', '{"boxes":[{"id":"mini","name":"Mini box","slots":4,"price":5,"cols":2,"enabled":true},{"id":"classic","name":"Classic box","slots":6,"price":7,"cols":3,"enabled":true},{"id":"deluxe","name":"Deluxe box","slots":8,"price":9,"cols":4,"enabled":true}],"fullBoxDiscount":10,"labelPrice":2,"enabledColors":["ink","olive","cream","sage"]}'::jsonb),
  ('plans', '[{"id":"starter","name":"Starter Stack","monthly":12,"blurb":"A small monthly refill of everyday essentials.","perks":["3 curated stationery items","Free shipping","Skip or pause any month","Member-only colourways"]},{"id":"creator","name":"Creator Crate","monthly":24,"blurb":"Our most popular box for makers and note-takers.","perks":["5 curated items, 1 premium pick","Free shipping","10% off the full shop","Early access to new drops"],"highlight":true},{"id":"studio","name":"Studio Pro","monthly":39,"blurb":"A generous box for artists, planners and power users.","perks":["8 curated items, 2 premium picks","Free express shipping","15% off the full shop","Free gift wrapping"]}]'::jsonb),
  ('site_content', '{"heroBadge":"New season drop","heroHeadline":"Stationery, built around the way you work.","heroSubtitle":"Beautiful notebooks, pens and desk tools. Build your own kit, let us generate a study kit for you, or get a surprise in the post every month.","heroPrimaryCta":"Shop the collection","heroSecondaryCta":"Build a custom kit","aboutHeadline":"Modern stationery designed around the way you work","aboutDescription":"NoteBox started with a simple idea: finding reliable notebooks, pens and desk tools shouldn''t require digging through hundreds of mismatched listings. We curate cohesive essentials and give you smart tools to bundle them your way.","supportEmail":"hello@notebox.shop"}'::jsonb),
  ('admin_settings', '{"storeName":"NoteBox","supportEmail":"hello@notebox.shop","freeShippingOver":50,"flatShipping":5,"lowStockThreshold":10,"maintenanceBanner":"","roles":[{"id":"role_admin","name":"Store Admin","description":"Full access to store operations, team roles, and configuration.","permissions":{"overview":true,"products":true,"orders":true,"inventory":true,"customers":true,"kits":true,"subscriptions":true,"coupons":true,"reviews":true,"content":true,"delivery":true,"settings":true}},{"id":"role_ops","name":"Operations Manager","description":"Manages catalogue, stock levels, orders, kits, and delivery partners.","permissions":{"overview":true,"products":true,"orders":true,"inventory":true,"customers":true,"kits":true,"subscriptions":true,"coupons":true,"reviews":true,"content":false,"delivery":true,"settings":false}},{"id":"role_support","name":"Support & Content Editor","description":"Handles reviews, customer support, offers, and website content.","permissions":{"overview":true,"products":false,"orders":true,"inventory":false,"customers":true,"kits":false,"subscriptions":true,"coupons":true,"reviews":true,"content":true,"delivery":false,"settings":false}},{"id":"role_delivery","name":"Delivery Coordinator","description":"Assigns couriers, updates tracking numbers, and manages dispatch status.","permissions":{"overview":true,"products":false,"orders":true,"inventory":false,"customers":false,"kits":false,"subscriptions":false,"coupons":false,"reviews":false,"content":false,"delivery":true,"settings":false}}]}'::jsonb)
on conflict (key) do nothing;
