-- ============================================================
-- FINANZAS JEIMY — Esquema completo (idempotente)
-- Ejecutar en Supabase → SQL Editor
-- ============================================================

create extension if not exists "uuid-ossp";

-- ---------- PERFILES ----------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  rol text not null default 'user' check (rol in ('admin','user')),
  moneda text not null default 'COP',
  created_at timestamptz default now()
);

-- ---------- CUENTAS / BILLETERAS ----------
create table if not exists cuentas (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  tipo text not null default 'billetera'
    check (tipo in ('banco','billetera','efectivo','ahorro','credito')),
  saldo_inicial numeric(14,2) not null default 0,
  color text default '#6366f1',
  icono text default 'wallet',
  activa boolean not null default true,
  orden int default 0,
  created_at timestamptz default now()
);

-- ---------- CATEGORÍAS ----------
create table if not exists categorias (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  tipo text not null check (tipo in ('ingreso','gasto')),
  color text default '#94a3b8',
  icono text default 'tag',
  created_at timestamptz default now(),
  unique (user_id, nombre, tipo)
);

-- ---------- ETIQUETAS ----------
create table if not exists etiquetas (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  color text default '#22d3ee',
  created_at timestamptz default now(),
  unique (user_id, nombre)
);

-- ---------- TRANSACCIONES ----------
create table if not exists transacciones (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cuenta_id uuid not null references cuentas(id) on delete restrict,
  cuenta_destino_id uuid references cuentas(id) on delete restrict,
  categoria_id uuid references categorias(id) on delete set null,
  tipo text not null check (tipo in ('ingreso','gasto','transferencia')),
  monto numeric(14,2) not null check (monto > 0),
  descripcion text,
  fecha date not null default current_date,
  compromiso_id uuid,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists transaccion_etiquetas (
  transaccion_id uuid references transacciones(id) on delete cascade,
  etiqueta_id uuid references etiquetas(id) on delete cascade,
  primary key (transaccion_id, etiqueta_id)
);

-- ---------- DEUDAS ----------
create table if not exists deudas (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  acreedor text,
  monto_total numeric(14,2) not null check (monto_total > 0),
  monto_pagado numeric(14,2) not null default 0,
  tasa_interes numeric(6,3) default 0,
  fecha_inicio date default current_date,
  fecha_vencimiento date,
  estado text not null default 'activa' check (estado in ('activa','pagada','vencida')),
  notas text,
  created_at timestamptz default now()
);

create table if not exists pagos_deuda (
  id uuid primary key default uuid_generate_v4(),
  deuda_id uuid not null references deudas(id) on delete cascade,
  transaccion_id uuid references transacciones(id) on delete set null,
  monto numeric(14,2) not null check (monto > 0),
  fecha date not null default current_date,
  created_at timestamptz default now()
);

-- ---------- COMPROMISOS RECURRENTES ----------
create table if not exists compromisos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  monto numeric(14,2) not null check (monto > 0),
  categoria_id uuid references categorias(id) on delete set null,
  cuenta_id uuid references cuentas(id) on delete set null,
  periodicidad text not null default 'mensual'
    check (periodicidad in ('unico','semanal','quincenal','mensual','bimestral','trimestral','semestral','anual')),
  dia_vencimiento int check (dia_vencimiento between 1 and 31),
  proxima_fecha date not null,
  aviso_dias_antes int not null default 3,
  activo boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists compromisos_pagos (
  id uuid primary key default uuid_generate_v4(),
  compromiso_id uuid not null references compromisos(id) on delete cascade,
  transaccion_id uuid references transacciones(id) on delete set null,
  periodo date not null,
  monto numeric(14,2) not null,
  pagado_en timestamptz default now(),
  unique (compromiso_id, periodo)
);

do $$ begin
  alter table transacciones
    add constraint fk_transaccion_compromiso
    foreign key (compromiso_id) references compromisos(id) on delete set null;
exception when duplicate_object then null; end $$;

-- ---------- PATRIMONIO ----------
create table if not exists activos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  tipo text not null default 'otro'
    check (tipo in ('inmueble','vehiculo','inversion','ahorro','otro')),
  valor_actual numeric(14,2) not null default 0,
  fecha_valoracion date default current_date,
  notas text,
  created_at timestamptz default now()
);

-- ---------- PRESUPUESTOS ----------
create table if not exists presupuestos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  categoria_id uuid references categorias(id) on delete cascade,
  monto_limite numeric(14,2) not null check (monto_limite > 0),
  periodo text not null default 'mensual' check (periodo in ('semanal','mensual','anual')),
  activo boolean default true,
  created_at timestamptz default now()
);

-- ---------- NOTIFICACIONES ----------
create table if not exists notificaciones (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('ingreso','gasto','vencimiento','presupuesto','deuda','sistema')),
  titulo text not null,
  mensaje text,
  leida boolean not null default false,
  ref_id uuid,
  created_at timestamptz default now()
);

-- ============================================================
-- ÍNDICES
-- ============================================================
create index if not exists idx_trans_user_fecha on transacciones(user_id, fecha desc);
create index if not exists idx_trans_cuenta     on transacciones(cuenta_id);
create index if not exists idx_trans_categoria  on transacciones(categoria_id);
create index if not exists idx_cuentas_user     on cuentas(user_id) where activa;
create index if not exists idx_compromisos_prox on compromisos(user_id, proxima_fecha) where activo;
create index if not exists idx_deudas_user      on deudas(user_id, estado);
create index if not exists idx_notif_user       on notificaciones(user_id, leida, created_at desc);

-- ============================================================
-- VISTAS  (security_invoker para respetar RLS)
-- ============================================================
create or replace view v_saldos_cuentas as
select
  c.id, c.user_id, c.nombre, c.tipo, c.color, c.icono, c.activa, c.orden,
  c.saldo_inicial
  + coalesce((select sum(t.monto) from transacciones t
      where t.cuenta_id = c.id and t.tipo = 'ingreso'), 0)
  - coalesce((select sum(t.monto) from transacciones t
      where t.cuenta_id = c.id and t.tipo in ('gasto','transferencia')), 0)
  + coalesce((select sum(t.monto) from transacciones t
      where t.cuenta_destino_id = c.id and t.tipo = 'transferencia'), 0)
  as saldo_actual
from cuentas c;

create or replace view v_resumen_mensual as
select
  user_id,
  date_trunc('month', fecha)::date as mes,
  sum(monto) filter (where tipo = 'ingreso') as ingresos,
  sum(monto) filter (where tipo = 'gasto')   as gastos,
  coalesce(sum(monto) filter (where tipo = 'ingreso'), 0)
    - coalesce(sum(monto) filter (where tipo = 'gasto'), 0) as balance
from transacciones
group by user_id, date_trunc('month', fecha);

create or replace view v_patrimonio as
select
  p.id as user_id,
  coalesce((select sum(saldo_actual) from v_saldos_cuentas s where s.user_id = p.id and s.activa), 0) as liquidez,
  coalesce((select sum(valor_actual) from activos a where a.user_id = p.id), 0) as activos,
  coalesce((select sum(monto_total - monto_pagado) from deudas d where d.user_id = p.id and d.estado = 'activa'), 0) as pasivos,
  coalesce((select sum(saldo_actual) from v_saldos_cuentas s where s.user_id = p.id and s.activa), 0)
  + coalesce((select sum(valor_actual) from activos a where a.user_id = p.id), 0)
  - coalesce((select sum(monto_total - monto_pagado) from deudas d where d.user_id = p.id and d.estado = 'activa'), 0)
  as patrimonio_neto
from profiles p;

alter view v_saldos_cuentas  set (security_invoker = on);
alter view v_resumen_mensual set (security_invoker = on);
alter view v_patrimonio      set (security_invoker = on);

-- ============================================================
-- FUNCIONES Y TRIGGERS
-- ============================================================
create or replace function set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists trg_trans_updated on transacciones;
create trigger trg_trans_updated
before update on transacciones
for each row execute function set_updated_at();

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nombre, rol)
  values (new.id, coalesce(new.raw_user_meta_data->>'nombre', 'Usuario'), 'user')
  on conflict (id) do nothing;

  insert into cuentas (user_id, nombre, tipo, color, icono, orden) values
    (new.id, 'Efectivo',     'efectivo',  '#10b981', 'banknote',   1),
    (new.id, 'Nequi',        'billetera', '#8b5cf6', 'smartphone', 2),
    (new.id, 'Cuenta banco', 'banco',     '#3b82f6', 'landmark',   3);

  insert into categorias (user_id, nombre, tipo, color) values
    (new.id, 'Salario',        'ingreso', '#22c55e'),
    (new.id, 'Propinas',       'ingreso', '#84cc16'),
    (new.id, 'Bonos',          'ingreso', '#14b8a6'),
    (new.id, 'Otros ingresos', 'ingreso', '#06b6d4'),
    (new.id, 'Alimentación',   'gasto',   '#f97316'),
    (new.id, 'Transporte',     'gasto',   '#eab308'),
    (new.id, 'Servicios',      'gasto',   '#ef4444'),
    (new.id, 'Salud',          'gasto',   '#ec4899'),
    (new.id, 'Educación',      'gasto',   '#8b5cf6'),
    (new.id, 'Hogar',          'gasto',   '#6366f1'),
    (new.id, 'Ocio',           'gasto',   '#f43f5e'),
    (new.id, 'Otros gastos',   'gasto',   '#94a3b8')
  on conflict do nothing;

  insert into etiquetas (user_id, nombre, color) values
    (new.id, 'trabajo',         '#3b82f6'),
    (new.id, 'internet',        '#8b5cf6'),
    (new.id, 'unidad victimas', '#14b8a6'),
    (new.id, 'propina',         '#84cc16')
  on conflict do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

create or replace function notificar_transaccion()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_cuenta text;
begin
  select nombre into v_cuenta from cuentas where id = new.cuenta_id;
  insert into notificaciones (user_id, tipo, titulo, mensaje, ref_id)
  values (
    new.user_id,
    case when new.tipo = 'ingreso' then 'ingreso' else 'gasto' end,
    case when new.tipo = 'ingreso' then 'Ingreso registrado' else 'Gasto registrado' end,
    to_char(new.monto, 'FM$999,999,999') || ' · '
      || coalesce(new.descripcion, 'Sin descripción') || ' · ' || coalesce(v_cuenta, ''),
    new.id
  );
  return new;
end; $$;

drop trigger if exists trg_notif_transaccion on transacciones;
create trigger trg_notif_transaccion
after insert on transacciones
for each row when (new.tipo in ('ingreso','gasto'))
execute function notificar_transaccion();

create or replace function sync_deuda_pago()
returns trigger language plpgsql set search_path = public as $$
begin
  update deudas set
    monto_pagado = monto_pagado + new.monto,
    estado = case when monto_pagado + new.monto >= monto_total then 'pagada' else estado end
  where id = new.deuda_id;
  return new;
end; $$;

drop trigger if exists trg_sync_deuda on pagos_deuda;
create trigger trg_sync_deuda
after insert on pagos_deuda
for each row execute function sync_deuda_pago();

create or replace function marcar_compromiso_pagado(p_compromiso_id uuid, p_cuenta_id uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare c compromisos%rowtype; v_trans uuid; v_next date;
begin
  select * into c from compromisos where id = p_compromiso_id and user_id = auth.uid();
  if not found then raise exception 'Compromiso no encontrado'; end if;

  insert into transacciones (user_id, cuenta_id, categoria_id, tipo, monto, descripcion, fecha, compromiso_id)
  values (c.user_id, coalesce(p_cuenta_id, c.cuenta_id), c.categoria_id, 'gasto', c.monto,
          'Pago: ' || c.nombre, current_date, c.id)
  returning id into v_trans;

  insert into compromisos_pagos (compromiso_id, transaccion_id, periodo, monto)
  values (c.id, v_trans, c.proxima_fecha, c.monto)
  on conflict (compromiso_id, periodo) do nothing;

  v_next := case c.periodicidad
    when 'semanal'    then c.proxima_fecha + interval '1 week'
    when 'quincenal'  then c.proxima_fecha + interval '15 days'
    when 'mensual'    then c.proxima_fecha + interval '1 month'
    when 'bimestral'  then c.proxima_fecha + interval '2 months'
    when 'trimestral' then c.proxima_fecha + interval '3 months'
    when 'semestral'  then c.proxima_fecha + interval '6 months'
    when 'anual'      then c.proxima_fecha + interval '1 year'
    else null end;

  if v_next is null then
    update compromisos set activo = false where id = c.id;
  else
    update compromisos set proxima_fecha = v_next where id = c.id;
  end if;

  return v_trans;
end; $$;

-- Permisos de ejecución
revoke execute on function public.handle_new_user()       from public, anon, authenticated;
revoke execute on function public.notificar_transaccion() from public, anon, authenticated;
revoke execute on function public.marcar_compromiso_pagado(uuid, uuid) from public, anon;
grant  execute on function public.marcar_compromiso_pagado(uuid, uuid) to authenticated;

-- ============================================================
-- RLS
-- ============================================================
alter table profiles              enable row level security;
alter table cuentas               enable row level security;
alter table categorias            enable row level security;
alter table etiquetas             enable row level security;
alter table transacciones         enable row level security;
alter table transaccion_etiquetas enable row level security;
alter table deudas                enable row level security;
alter table pagos_deuda           enable row level security;
alter table compromisos           enable row level security;
alter table compromisos_pagos     enable row level security;
alter table activos               enable row level security;
alter table presupuestos          enable row level security;
alter table notificaciones        enable row level security;

drop policy if exists "own profile" on profiles;
create policy "own profile" on profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['cuentas','categorias','etiquetas','transacciones',
                           'deudas','compromisos','activos','presupuestos','notificaciones']
  loop
    execute format('drop policy if exists "own rows" on %I', t);
    execute format(
      'create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

drop policy if exists "own trans tags" on transaccion_etiquetas;
create policy "own trans tags" on transaccion_etiquetas for all
  using (exists (select 1 from transacciones t where t.id = transaccion_id and t.user_id = auth.uid()))
  with check (exists (select 1 from transacciones t where t.id = transaccion_id and t.user_id = auth.uid()));

drop policy if exists "own pagos deuda" on pagos_deuda;
create policy "own pagos deuda" on pagos_deuda for all
  using (exists (select 1 from deudas d where d.id = deuda_id and d.user_id = auth.uid()))
  with check (exists (select 1 from deudas d where d.id = deuda_id and d.user_id = auth.uid()));

drop policy if exists "own comp pagos" on compromisos_pagos;
create policy "own comp pagos" on compromisos_pagos for all
  using (exists (select 1 from compromisos c where c.id = compromiso_id and c.user_id = auth.uid()))
  with check (exists (select 1 from compromisos c where c.id = compromiso_id and c.user_id = auth.uid()));

-- ============================================================
-- REALTIME
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array['transacciones','cuentas','notificaciones','compromisos','deudas','activos']
  loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null; end;
  end loop;
end $$;

alter table transacciones  replica identity full;
alter table cuentas        replica identity full;
alter table notificaciones replica identity full;
alter table compromisos    replica identity full;
alter table deudas         replica identity full;
alter table activos        replica identity full;
