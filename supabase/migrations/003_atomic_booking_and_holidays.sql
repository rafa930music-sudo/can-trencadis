-- Can Trencadis — P0: Atomic Bookings (No Overbooking), Holidays/Closures & Aligned Lunch Hours (15:00)

-- 1. Holidays / Special Closures table (full day or partial lunch/dinner shift)
create table if not exists public.dias_cerrados (
  fecha date primary key,
  motivo text not null default 'Tancat per festiu o esdeveniment privat',
  turno_afectado text check (turno_afectado is null or turno_afectado in ('comida', 'cena')),
  created_at timestamptz not null default now(),
  updated_by text
);

alter table public.dias_cerrados enable row level security;

drop policy if exists "public_read_dias_cerrados" on public.dias_cerrados;
create policy "public_read_dias_cerrados"
  on public.dias_cerrados
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin_write_dias_cerrados" on public.dias_cerrados;
create policy "admin_write_dias_cerrados"
  on public.dias_cerrados
  for all
  to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'owner'))
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'owner'));

-- 2. Helpful index for atomic capacity checks by slot
create index if not exists idx_reservas_slot_lookup
  on public.reservas (fecha, turno, zona, hora)
  where estado = 'confirmada';

-- 3. Update slots_disponibles: strict turno validation, max lunch 15:00, Mondays & dias_cerrados check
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

  -- Check Monday (ISO DOW 1 = Monday) and dias_cerrados (full day or matching shift)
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
      and r.estado = 'confirmada'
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

-- 4. Atomic reservation transaction with advisory lock (prevents simultaneous overbooking)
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
  -- Validate basic domain rules
  if p_turno not in ('comida', 'cena') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT');
  end if;

  if p_zona not in ('sala', 'terrassa', 'barra') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT');
  end if;

  v_valid_slots := case
    when p_turno = 'comida' then array['13:00','13:30','14:00','14:30','15:00']
    else array['20:00','20:30','21:00','21:30','22:00','22:30']
  end;

  if not (p_hora = any(v_valid_slots)) then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT');
  end if;

  if p_personas is null or p_personas < 1 or p_personas > 12 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT');
  end if;

  v_today_madrid := (now() at time zone 'Europe/Madrid')::date;
  if p_fecha < v_today_madrid then
    return jsonb_build_object('ok', false, 'code', 'CLOSED_DAY');
  end if;

  -- Check Monday closed
  if extract(isodow from p_fecha) = 1 then
    return jsonb_build_object('ok', false, 'code', 'CLOSED_DAY');
  end if;

  -- Serialize concurrent bookings for the same (fecha, turno, zona)
  perform pg_advisory_xact_lock(hashtext(p_fecha::text || '|' || p_turno || '|' || p_zona));

  -- Check special closure table inside lock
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
    and r.estado = 'confirmada';

  if (v_occupied + p_personas) > v_max_cap then
    return jsonb_build_object(
      'ok', false,
      'code', 'SLOT_FULL',
      'plazas_libres', greatest(0, v_max_cap - v_occupied)
    );
  end if;

  insert into public.reservas (
    referencia,
    fecha,
    turno,
    hora,
    zona,
    personas,
    modo,
    arroz_apartado,
    nombre,
    telefono,
    email,
    notas,
    lang,
    estado,
    ip_hash
  ) values (
    p_referencia,
    p_fecha,
    p_turno,
    p_hora,
    p_zona,
    p_personas,
    case when p_modo = 'encargo' then 'encargo' else 'mesa' end,
    coalesce(p_arroz_apartado, false),
    p_nombre,
    p_telefono,
    p_email,
    p_notas,
    case when p_lang in ('ca', 'es', 'en') then p_lang else 'ca' end,
    'confirmada',
    p_ip_hash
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

-- Restrict atomic booking RPC to service_role only (called via Edge Function)
revoke all on function public.crear_reserva_atomica(
  text, date, text, text, text, integer, text, boolean, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.crear_reserva_atomica(
  text, date, text, text, text, integer, text, boolean, text, text, text, text, text, text
) to service_role;
