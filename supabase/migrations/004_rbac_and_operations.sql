-- Can Trencadis — P1: RBAC (owner / marketing / sala), Booking Statuses, Audit Trail & Live Operations

-- 1. Expand reservas statuses + add updated_at
alter table public.reservas
  add column if not exists updated_at timestamptz not null default now();

alter table public.reservas
  drop constraint if exists reservas_estado_check;

alter table public.reservas
  add constraint reservas_estado_check
  check (estado in ('pendiente', 'confirmada', 'sentada', 'completada', 'cancelada', 'no_show'));

-- 2. Reusable updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_reservas_updated_at on public.reservas;
create trigger trg_reservas_updated_at
  before update on public.reservas
  for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_items_updated_at on public.menu_items;
create trigger trg_menu_items_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

-- 3. Bookings audit trail table + automatic trigger
create table if not exists public.reservas_audit (
  id uuid primary key default gen_random_uuid(),
  reserva_id uuid,
  referencia text not null,
  action text not null check (action in ('create', 'update', 'status_change', 'delete')),
  prev_estado text,
  next_estado text,
  changed_by text,
  created_at timestamptz not null default now()
);

create index if not exists idx_reservas_audit_reserva_id
  on public.reservas_audit (reserva_id, created_at desc);

alter table public.reservas_audit enable row level security;

create or replace function public.audit_reservas_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor text;
begin
  v_actor := coalesce(auth.jwt() ->> 'email', current_user);

  if tg_op = 'INSERT' then
    insert into public.reservas_audit (reserva_id, referencia, action, prev_estado, next_estado, changed_by)
    values (new.id, new.referencia, 'create', null, new.estado, v_actor);
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.reservas_audit (reserva_id, referencia, action, prev_estado, next_estado, changed_by)
    values (
      new.id,
      new.referencia,
      case when old.estado is distinct from new.estado then 'status_change' else 'update' end,
      old.estado,
      new.estado,
      v_actor
    );
    return new;
  elsif tg_op = 'DELETE' then
    insert into public.reservas_audit (reserva_id, referencia, action, prev_estado, next_estado, changed_by)
    values (old.id, old.referencia, 'delete', old.estado, null, v_actor);
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_reservas_audit on public.reservas;
create trigger trg_reservas_audit
  after insert or update or delete on public.reservas
  for each row execute function public.audit_reservas_changes();

-- 4. Update active capacity checks to count pendiente, confirmada & sentada
drop index if exists public.idx_reservas_slot_lookup;
create index if not exists idx_reservas_slot_lookup
  on public.reservas (fecha, turno, zona, hora)
  where estado in ('pendiente', 'confirmada', 'sentada');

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
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_is_monday boolean;
  v_is_closed boolean;
begin
  if p_turno not in ('comida', 'cena') then
    raise exception 'INVALID_SHIFT: turno must be comida or cena';
  end if;
  if p_zona not in ('sala', 'terrassa', 'barra') then
    raise exception 'INVALID_ZONE: zona must be sala, terrassa or barra';
  end if;

  v_is_monday := extract(isodow from p_fecha) = 1;
  select exists (
    select 1
    from public.dias_cerrados dc
    where dc.fecha = p_fecha
      and (dc.turno_afectado is null or dc.turno_afectado = p_turno)
  ) into v_is_closed;

  select coalesce(
    (select max_comensales from public.config_capacidad where zona = p_zona and turno = p_turno),
    20
  ) into v_total;

  return query
  with horas as (
    select unnest(
      case
        when p_turno = 'comida' then array['13:00','13:30','14:00','14:30','15:00']
        else array['20:00','20:30','21:00','21:30','22:00','22:30']
      end
    ) as h
  ),
  ocupacion as (
    select r.hora, coalesce(sum(r.personas), 0)::integer as ocupadas
    from public.reservas r
    where r.fecha = p_fecha
      and r.turno = p_turno
      and r.zona = p_zona
      and r.estado in ('pendiente', 'confirmada', 'sentada')
    group by r.hora
  )
  select
    horas.h as hora,
    v_total as plazas_totales,
    coalesce(ocupacion.ocupadas, 0) as plazas_ocupadas,
    case
      when v_is_monday or v_is_closed then 0
      else greatest(0, v_total - coalesce(ocupacion.ocupadas, 0))
    end as plazas_libres,
    case
      when v_is_monday or v_is_closed then false
      else (v_total - coalesce(ocupacion.ocupadas, 0)) > 0
    end as disponible
  from horas
  left join ocupacion on ocupacion.hora = horas.h
  order by horas.h;
end;
$$;

create or replace function public.crear_reserva_atomica(
  p_referencia text,
  p_fecha date,
  p_turno text,
  p_hora text,
  p_zona text,
  p_personas integer,
  p_modo text default 'mesa',
  p_arroz_apartado boolean default false,
  p_nombre text default '',
  p_telefono text default '',
  p_email text default null,
  p_notas text default null,
  p_lang text default 'ca',
  p_ip_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_valid_slots text[];
  v_max_cap integer;
  v_occupied integer;
  v_is_closed boolean;
  v_today_madrid date;
  v_reserva_id uuid;
begin
  if p_turno not in ('comida', 'cena') or p_zona not in ('sala', 'terrassa', 'barra') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT');
  end if;

  v_valid_slots := case
    when p_turno = 'comida' then array['13:00','13:30','14:00','14:30','15:00']
    else array['20:00','20:30','21:00','21:30','22:00','22:30']
  end;

  if not (p_hora = any(v_valid_slots)) or p_personas is null or p_personas < 1 or p_personas > 12 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT');
  end if;

  v_today_madrid := (now() at time zone 'Europe/Madrid')::date;
  if p_fecha < v_today_madrid or extract(isodow from p_fecha) = 1 then
    return jsonb_build_object('ok', false, 'code', 'CLOSED_DAY');
  end if;

  perform pg_advisory_xact_lock(hashtext(p_fecha::text || '|' || p_turno || '|' || p_zona));

  select exists (
    select 1
    from public.dias_cerrados dc
    where dc.fecha = p_fecha
      and (dc.turno_afectado is null or dc.turno_afectado = p_turno)
  ) into v_is_closed;

  if v_is_closed then
    return jsonb_build_object('ok', false, 'code', 'CLOSED_DAY');
  end if;

  select coalesce(
    (select max_comensales from public.config_capacidad where zona = p_zona and turno = p_turno),
    20
  ) into v_max_cap;

  select coalesce(sum(r.personas), 0)::integer
  into v_occupied
  from public.reservas r
  where r.fecha = p_fecha
    and r.turno = p_turno
    and r.zona = p_zona
    and r.hora = p_hora
    and r.estado in ('pendiente', 'confirmada', 'sentada');

  if (v_occupied + p_personas) > v_max_cap then
    return jsonb_build_object(
      'ok', false,
      'code', 'SLOT_FULL',
      'plazas_libres', greatest(0, v_max_cap - v_occupied)
    );
  end if;

  insert into public.reservas (
    referencia, fecha, turno, hora, zona, personas, modo, arroz_apartado,
    nombre, telefono, email, notas, lang, estado, ip_hash
  ) values (
    p_referencia, p_fecha, p_turno, p_hora, p_zona, p_personas,
    case when p_modo = 'encargo' then 'encargo' else 'mesa' end,
    coalesce(p_arroz_apartado, false),
    p_nombre, p_telefono, p_email, p_notas,
    case when p_lang in ('ca', 'es', 'en') then p_lang else 'ca' end,
    'confirmada', p_ip_hash
  )
  returning id into v_reserva_id;

  return jsonb_build_object(
    'ok', true,
    'id', v_reserva_id,
    'referencia', p_referencia,
    'plazas_libres', greatest(0, v_max_cap - v_occupied - p_personas)
  );
end;
$$;

-- 5. RBAC helper reading JWT app_metadata.role ('owner', 'marketing', 'sala'; legacy 'admin' treated as 'owner')
create or replace function public.ct_jwt_role()
returns text
language sql
stable
as $$
  select case coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
    when 'admin' then 'owner'
    else coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
  end;
$$;

-- 6. RLS Policies: reservas (anon denied; owner & sala operational access)
drop policy if exists "deny_anon_all_reservas" on public.reservas;
drop policy if exists "staff_read_reservas" on public.reservas;
drop policy if exists "staff_update_reservas" on public.reservas;
drop policy if exists "owner_delete_reservas" on public.reservas;

create policy "staff_read_reservas"
  on public.reservas
  for select
  to authenticated
  using (public.ct_jwt_role() in ('owner', 'sala'));

create policy "staff_update_reservas"
  on public.reservas
  for update
  to authenticated
  using (public.ct_jwt_role() in ('owner', 'sala'))
  with check (public.ct_jwt_role() in ('owner', 'sala'));

create policy "owner_delete_reservas"
  on public.reservas
  for delete
  to authenticated
  using (public.ct_jwt_role() = 'owner');

-- 7. RLS Policies: reservas_audit
drop policy if exists "staff_read_reservas_audit" on public.reservas_audit;
create policy "staff_read_reservas_audit"
  on public.reservas_audit
  for select
  to authenticated
  using (public.ct_jwt_role() in ('owner', 'sala'));

-- 8. RLS Policies: config_capacidad (public read; owner write)
drop policy if exists "owner_write_capacidad" on public.config_capacidad;
create policy "owner_write_capacidad"
  on public.config_capacidad
  for all
  to authenticated
  using (public.ct_jwt_role() = 'owner')
  with check (public.ct_jwt_role() = 'owner');

-- 9. RLS Policies: dias_cerrados (public read; owner & sala write)
drop policy if exists "admin_write_dias_cerrados" on public.dias_cerrados;
create policy "admin_write_dias_cerrados"
  on public.dias_cerrados
  for all
  to authenticated
  using (public.ct_jwt_role() in ('owner', 'sala'))
  with check (public.ct_jwt_role() in ('owner', 'sala'));

-- 10. RLS Policies: menu_items & menu_audit (owner/marketing full; sala quick updates via Edge Function)
drop policy if exists "admin_write_menu_items" on public.menu_items;
create policy "admin_write_menu_items"
  on public.menu_items
  for all
  to authenticated
  using (public.ct_jwt_role() in ('owner', 'marketing'))
  with check (public.ct_jwt_role() in ('owner', 'marketing'));

drop policy if exists "sala_toggle_menu_items" on public.menu_items;

drop policy if exists "admin_read_audit" on public.menu_audit;
create policy "admin_read_audit"
  on public.menu_audit
  for select
  to authenticated
  using (public.ct_jwt_role() in ('owner', 'marketing', 'sala'));

drop policy if exists "admin_insert_audit" on public.menu_audit;
create policy "admin_insert_audit"
  on public.menu_audit
  for insert
  to authenticated
  with check (public.ct_jwt_role() in ('owner', 'marketing', 'sala'));
