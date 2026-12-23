-- Can Trencadis — Schema de reservas directas y control de aforo por zona/turno

create extension if not exists pgcrypto;

create table if not exists public.config_capacidad (
  zona text not null check (zona in ('sala', 'terrassa', 'barra')),
  turno text not null check (turno in ('comida', 'cena')),
  max_comensales integer not null check (max_comensales > 0),
  primary key (zona, turno)
);

insert into public.config_capacidad (zona, turno, max_comensales) values
  ('sala', 'comida', 42),
  ('sala', 'cena', 42),
  ('terrassa', 'comida', 28),
  ('terrassa', 'cena', 28),
  ('barra', 'comida', 12),
  ('barra', 'cena', 12)
on conflict (zona, turno) do nothing;

create table if not exists public.reservas (
  id uuid primary key default gen_random_uuid(),
  referencia text unique not null,
  created_at timestamptz not null default now(),
  fecha date not null,
  turno text not null check (turno in ('comida', 'cena')),
  hora text not null,
  zona text not null check (zona in ('sala', 'terrassa', 'barra')),
  personas integer not null check (personas between 1 and 12),
  modo text not null default 'mesa' check (modo in ('mesa', 'encargo')),
  arroz_apartado boolean not null default false,
  nombre text not null,
  telefono text not null,
  email text,
  notas text,
  lang text not null default 'ca' check (lang in ('ca', 'es', 'en')),
  estado text not null default 'confirmada' check (estado in ('confirmada', 'cancelada', 'no_show')),
  ip_hash text
);

create index if not exists idx_reservas_fecha_turno_zona
  on public.reservas (fecha, turno, zona, estado);

alter table public.config_capacidad enable row level security;
alter table public.reservas enable row level security;

-- Bloquear lectura pública de datos personales; solo service_role o RPC autorizada
drop policy if exists "deny_anon_all_reservas" on public.reservas;
create policy "deny_anon_all_reservas"
  on public.reservas
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "read_capacidad_anon" on public.config_capacidad;
create policy "read_capacidad_anon"
  on public.config_capacidad
  for select
  to anon, authenticated
  using (true);

create or replace function public.slots_disponibles(
  p_fecha date,
  p_turno text,
  p_zona text
)
returns table (
  hora text,
  plazas_totales integer,
  plazas_ocupadas integer,
  plazas_libres integer,
  disponible boolean
)
language sql
security definer
set search_path = public
as $$
  with cap as (
    select coalesce(
      (select max_comensales from public.config_capacidad where zona = p_zona and turno = p_turno),
      20
    ) as total
  ),
  horas as (
    select unnest(
      case
        when p_turno = 'comida' then array['13:00','13:30','14:00','14:30','15:00','15:30']
        else array['20:00','20:30','21:00','21:30','22:00','22:30']
      end
    ) as h
  ),
  ocupacion as (
    select hora, coalesce(sum(personas), 0)::integer as ocupadas
    from public.reservas
    where fecha = p_fecha
      and turno = p_turno
      and zona = p_zona
      and estado = 'confirmada'
    group by hora
  )
  select
    horas.h as hora,
    cap.total as plazas_totales,
    coalesce(ocupacion.ocupadas, 0) as plazas_ocupadas,
    greatest(0, cap.total - coalesce(ocupacion.ocupadas, 0)) as plazas_libres,
    (cap.total - coalesce(ocupacion.ocupadas, 0)) > 0 as disponible
  from horas
  cross join cap
  left join ocupacion on ocupacion.hora = horas.h
  order by horas.h;
$$;
