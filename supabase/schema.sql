-- Omegraduation — Supabase schema (reference copy of what is applied).
-- Applied to project zugfpbjrfseifsnjwmeu via MCP migrations:
--   init_gallery_packages_settings
--   gallery_storage_bucket
--   harden_storage_and_function_grants
--   drop_unused_photo_indexes

-- Tables
create table if not exists public.photos (
  id text primary key,
  path text not null,
  url text not null,
  category text not null,
  alt text not null default '',
  width int not null default 1200,
  height int not null default 800,
  featured boolean not null default false,
  hero boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id text primary key,
  name text not null,
  slug text not null default '',
  description text not null default '',
  people text not null default '',
  duration text not null default '',
  photos text not null default '',
  price int,
  includes text[] not null default '{}',
  sort int not null default 0
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null
);

-- Indexes matching the app's ORDER BY. The app selects every row and filters
-- category/featured/hero in JS, so no indexes exist for those columns.
create index if not exists photos_sort_created_idx
  on public.photos (sort, created_at);
create index if not exists packages_sort_idx
  on public.packages (sort);

-- RLS: public read only. All writes go through service_role, which bypasses RLS.
alter table public.photos enable row level security;
alter table public.packages enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "photos public read" on public.photos;
create policy "photos public read" on public.photos
  for select to anon, authenticated using (true);

drop policy if exists "packages public read" on public.packages;
create policy "packages public read" on public.packages
  for select to anon, authenticated using (true);

drop policy if exists "settings public read" on public.site_settings;
create policy "settings public read" on public.site_settings
  for select to anon, authenticated using (true);

-- Storage: public bucket serves objects by URL. Intentionally NO select policy
-- on storage.objects, so clients cannot list the bucket. Admin routes use
-- service_role for list/remove.
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do update set public = true;

-- Supabase's RLS auto-enable event trigger should not be callable via RPC.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
