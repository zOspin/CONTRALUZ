-- Bandeja de cotizaciones de CONTRA/LUZ.
-- Se pega una sola vez en Supabase: SQL Editor > New query > Run.
--
-- Permisos (Row Level Security):
--   - Cualquier visitante (anon) solo puede CREAR una cotizacion desde el
--     formulario. No puede leer, cambiar ni borrar ninguna.
--   - Solo una cuenta con sesion iniciada (authenticated) puede leerlas,
--     marcarlas como leidas y borrarlas. Por eso, en Authentication >
--     Sign In / Providers, hay que DESACTIVAR "Allow new users to sign up":
--     las unicas cuentas son las que el estudio crea a mano.

create table if not exists public.cotizaciones (
  id bigint generated always as identity primary key,
  creada timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 1 and 80),
  email text not null check (char_length(email) between 3 and 120),
  mensaje text not null check (char_length(mensaje) between 1 and 2000),
  idioma text check (idioma in ('es', 'en')),
  leida boolean not null default false
);

alter table public.cotizaciones enable row level security;

-- Permisos de tabla (por si el proyecto no expone tablas nuevas solo).
revoke all on public.cotizaciones from anon, authenticated;
grant insert on public.cotizaciones to anon;
grant select, update, delete on public.cotizaciones to authenticated;

drop policy if exists "formulario crea" on public.cotizaciones;
create policy "formulario crea" on public.cotizaciones
  for insert to anon
  with check (leida = false);

drop policy if exists "estudio lee" on public.cotizaciones;
create policy "estudio lee" on public.cotizaciones
  for select to authenticated
  using (true);

drop policy if exists "estudio marca leidas" on public.cotizaciones;
create policy "estudio marca leidas" on public.cotizaciones
  for update to authenticated
  using (true)
  with check (true);

drop policy if exists "estudio borra" on public.cotizaciones;
create policy "estudio borra" on public.cotizaciones
  for delete to authenticated
  using (true);
