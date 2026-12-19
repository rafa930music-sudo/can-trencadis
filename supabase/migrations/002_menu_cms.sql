-- Can Trencadis — Menu CMS, Scheduled Promotions, and Audit Trail

create table if not exists public.menu_items (
  id text primary key,
  nombre text not null,
  nombre_es text,
  nombre_en text,
  precio numeric(8, 2) not null check (precio >= 0),
  precio_anterior numeric(8, 2) check (precio_anterior is null or precio_anterior >= 0),
  rebaja_activa boolean not null default false,
  rebaja_inicio timestamptz,
  rebaja_fin timestamptz,
  descripcion text not null default '',
  descripcion_es text,
  descripcion_en text,
  ingredientes jsonb not null default '[]'::jsonb,
  alergenos jsonb not null default '[]'::jsonb,
  dietas jsonb not null default '[]'::jsonb,
  glb text,
  zona text not null default 'cocina',
  categoria text not null default 'pica',
  image text,
  personalizable boolean not null default true,
  agotado boolean not null default false,
  destacado boolean not null default false,
  extras jsonb not null default '[]'::jsonb,
  quitar jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);

create index if not exists idx_menu_items_categoria on public.menu_items (categoria);

create table if not exists public.menu_audit (
  id uuid primary key default gen_random_uuid(),
  item_id text not null,
  action text not null check (action in ('create', 'update', 'bulk_price', 'delete', 'import')),
  prev_data jsonb,
  next_data jsonb,
  user_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_menu_audit_item_id on public.menu_audit (item_id, created_at desc);

alter table public.menu_items enable row level security;
alter table public.menu_audit enable row level security;

-- Public read access for published menu items
drop policy if exists "public_read_menu_items" on public.menu_items;
create policy "public_read_menu_items"
  on public.menu_items
  for select
  to anon, authenticated
  using (true);

-- Strict admin-only mutations via JWT app_metadata.role = 'admin'
drop policy if exists "admin_write_menu_items" on public.menu_items;
create policy "admin_write_menu_items"
  on public.menu_items
  for all
  to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists "admin_read_audit" on public.menu_audit;
create policy "admin_read_audit"
  on public.menu_audit
  for select
  to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists "admin_insert_audit" on public.menu_audit;
create policy "admin_insert_audit"
  on public.menu_audit
  for insert
  to authenticated
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');
