-- ============================================================================
-- SELLORA Multi-Tenant E-Commerce SaaS Platform
-- PostgreSQL / Supabase Migration: 0001_initial_schema.sql
-- Covers all 29 requested relational entities with store_id isolation and RLS
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. roles
create table if not exists public.roles (
  id text primary key,
  name text not null unique,
  description text,
  permissions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  global_role text not null default 'merchant' check (global_role in ('super_admin', 'merchant', 'staff', 'customer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. plans
create table if not exists public.plans (
  id text primary key,
  name text not null,
  monthly_price_cents integer not null default 0,
  annual_price_cents integer not null default 0,
  product_limit integer not null default 25,
  staff_limit integer not null default 1,
  storage_gb integer not null default 1,
  premium_themes_included boolean not null default false,
  custom_domain_included boolean not null default false,
  trial_days integer not null default 14,
  features jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. stores (tenant root)
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  subdomain text not null unique check (subdomain ~ '^[a-z0-9-]+$'),
  category text not null default 'Home & Living',
  country text not null default 'Pakistan',
  currency text not null default 'USD',
  plan_id text not null default 'free' references public.plans(id),
  status text not null default 'trial' check (status in ('trial', 'active', 'suspended')),
  logo_url text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. store_members (RBAC per tenant)
create table if not exists public.store_members (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id text not null references public.roles(id),
  status text not null default 'active' check (status in ('invited', 'active', 'suspended')),
  created_at timestamptz not null default now(),
  unique (store_id, user_id)
);

-- 6. themes (global theme catalog: 5 free, 15 premium)
create table if not exists public.themes (
  id text primary key,
  name text not null,
  category text not null,
  tags text[] not null default '{}',
  price_cents integer not null default 0,
  is_premium boolean not null default false,
  description text not null,
  preview_image_url text,
  accent_color text not null default '#6D28D9',
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

-- 7. theme_versions
create table if not exists public.theme_versions (
  id uuid primary key default gen_random_uuid(),
  theme_id text not null references public.themes(id) on delete cascade,
  version text not null,
  schema_json jsonb not null default '{}'::jsonb,
  default_sections jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 8. theme_entitlements (server-enforced premium theme access)
create table if not exists public.theme_entitlements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  theme_id text not null references public.themes(id) on delete cascade,
  source text not null check (source in ('plan', 'purchase', 'admin_grant')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (store_id, theme_id)
);

-- 9. store_themes (installed & published themes per store)
create table if not exists public.store_themes (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  theme_id text not null references public.themes(id),
  is_published boolean not null default false,
  draft_sections jsonb not null default '[]'::jsonb,
  published_sections jsonb not null default '[]'::jsonb,
  brand_tokens jsonb not null default '{}'::jsonb,
  revision_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (store_id, theme_id)
);
create unique index if not exists idx_one_published_theme_per_store
  on public.store_themes(store_id) where is_published = true;

-- 10. collections
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  title text not null,
  slug text not null,
  description text,
  image_url text,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  unique (store_id, slug)
);

-- 11. products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  collection_id uuid references public.collections(id) on delete set null,
  title text not null,
  slug text not null,
  description text,
  category text,
  sku text,
  barcode text,
  price_cents integer not null default 0,
  sale_price_cents integer,
  seo_title text,
  seo_description text,
  video_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, slug)
);

-- 12. product_variants
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  title text not null,
  size text,
  color text,
  sku text,
  price_cents integer,
  created_at timestamptz not null default now()
);

-- 13. product_images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_text text,
  sort_order integer not null default 0
);

-- 14. inventory
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  quantity integer not null default 0,
  low_stock_threshold integer not null default 12,
  warehouse text not null default 'Main Warehouse',
  updated_at timestamptz not null default now()
);

-- 15. customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  city text,
  country text,
  segment text not null default 'new' check (segment in ('new', 'returning', 'vip')),
  total_spent_cents integer not null default 0,
  orders_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (store_id, email)
);

-- 16. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  order_number text not null,
  customer_name text not null,
  customer_email text not null,
  currency text not null default 'USD',
  subtotal_cents integer not null default 0,
  discount_cents integer not null default 0,
  shipping_cents integer not null default 0,
  total_cents integer not null default 0,
  status text not null default 'new' check (status in ('new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned')),
  coupon_code text,
  channel text not null default 'online_store',
  shipping_address jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, order_number)
);

-- 17. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  variant_label text,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null default 0
);

-- 18. payments (integration-ready abstraction, sandbox status tracking)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('cod', 'bank_transfer', 'jazzcash', 'easypaisa', 'stripe')),
  mode text not null default 'sandbox' check (mode in ('sandbox', 'manual', 'live')),
  status text not null default 'pending' check (status in ('pending', 'authorized', 'paid', 'failed', 'refunded', 'sandbox_pending')),
  amount_cents integer not null,
  provider_reference text,
  created_at timestamptz not null default now()
);

-- 19. refunds
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  amount_cents integer not null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'processed', 'rejected')),
  created_at timestamptz not null default now()
);

-- 20. shipments
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  courier text,
  tracking_number text,
  shipping_zone text,
  rate_cents integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'label_created', 'in_transit', 'delivered', 'returned')),
  shipped_at timestamptz,
  created_at timestamptz not null default now()
);

-- 21. discounts
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references public.stores(id) on delete cascade, -- NULL = platform coupon
  code text not null,
  discount_type text not null check (discount_type in ('percentage', 'fixed', 'free_shipping')),
  value integer not null default 0,
  min_order_cents integer not null default 0,
  usage_limit integer,
  used_count integer not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- 22. pages
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  title text not null,
  slug text not null,
  body text not null default '',
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (store_id, slug)
);

-- 23. navigation
create table if not exists public.navigation (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  location text not null check (location in ('header', 'footer')),
  label text not null,
  url text not null,
  sort_order integer not null default 0
);

-- 24. domains
create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  hostname text not null unique,
  is_primary boolean not null default false,
  is_custom boolean not null default true,
  verification_token text not null,
  status text not null default 'pending_dns' check (status in ('pending_dns', 'verified', 'failed')),
  ssl_status text not null default 'pending' check (ssl_status in ('pending', 'provisioning', 'active', 'failed')),
  created_at timestamptz not null default now()
);

-- 25. subscriptions
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade unique,
  plan_id text not null references public.plans(id),
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'cancelled')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- 26. invoices
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  invoice_number text not null unique,
  amount_cents integer not null,
  currency text not null default 'USD',
  status text not null default 'open' check (status in ('open', 'paid', 'void')),
  issued_at timestamptz not null default now()
);

-- 27. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  detail text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 28. support_tickets
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  subject text not null,
  message text not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default now()
);

-- 29. audit_logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references public.stores(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Helper functions for Row-Level Security (RLS)
-- ============================================================================
create or replace function public.is_super_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and global_role = 'super_admin'
  );
$$;

create or replace function public.is_store_member(target_store_id uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.stores s
    where s.id = target_store_id and s.owner_id = auth.uid()
  ) or exists (
    select 1 from public.store_members m
    where m.store_id = target_store_id and m.user_id = auth.uid() and m.status = 'active'
  );
$$;

-- Enable RLS across all tenant-owned tables
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'profiles','stores','store_members','store_themes','theme_entitlements',
    'collections','products','product_variants','product_images','inventory',
    'customers','orders','order_items','payments','refunds','shipments',
    'discounts','pages','navigation','domains','subscriptions','invoices',
    'notifications','support_tickets','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security;', tbl);
  end loop;
end $$;

-- Profiles RLS
create policy "profiles_self_or_admin_select" on public.profiles
  for select using (id = auth.uid() or public.is_super_admin());
create policy "profiles_self_update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and global_role = 'merchant');

-- Stores RLS
create policy "stores_member_or_admin_select" on public.stores
  for select using (public.is_store_member(id) or public.is_super_admin());
create policy "stores_owner_insert" on public.stores
  for insert with check (owner_id = auth.uid());
create policy "stores_owner_or_admin_update" on public.stores
  for update using (owner_id = auth.uid() or public.is_super_admin());

-- Generic tenant isolation policies for store_id tables
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'store_members','store_themes','theme_entitlements','collections','products',
    'product_variants','product_images','inventory','customers','orders',
    'order_items','payments','refunds','shipments','pages','navigation',
    'domains','subscriptions','invoices','notifications','support_tickets'
  ] loop
    execute format(
      'create policy %I on public.%I for all using (public.is_store_member(store_id) or public.is_super_admin()) with check (public.is_store_member(store_id) or public.is_super_admin());',
      tbl || '_tenant_isolation',
      tbl
    );
  end loop;
end $$;

-- Public storefront read policies for published catalog & store theme
create policy "public_read_published_products" on public.products
  for select using (status = 'published');
create policy "public_read_collections" on public.collections
  for select using (true);
create policy "public_read_published_pages" on public.pages
  for select using (published = true);
create policy "public_read_navigation" on public.navigation
  for select using (true);
