-- =====================================================================
-- ACTUALIZACIÓN 2: formulario del cliente, calculadora, base de alimentos,
-- recetario, generador de dietas y plantillas por objetivo.
-- Pegá TODO este archivo en Supabase > SQL Editor > New query > Run.
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

-- Datos que carga el cliente en el formulario
alter table public.profiles add column if not exists intake jsonb;
alter table public.profiles add column if not exists onboarded boolean not null default false;

-- Los clientes que ya tienen un plan armado no tienen que llenar el formulario
update public.profiles set onboarded = true
 where role = 'client' and not onboarded and jsonb_array_length(coalesce(plan->'meals','[]'::jsonb)) > 0;

-- Activación automática: el que se registra entra directo
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, phone, active)
  values (new.id, new.email, new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'phone', true)
  on conflict (id) do nothing;
  return new;
end $$;
update public.profiles set active = true where role = 'client' and not active and not onboarded;

-- Base de alimentos (macros cada 100 g)
create table if not exists public.food_db (
  id      bigint generated always as identity primary key,
  name    text not null unique,
  cat     text,
  kcal numeric not null default 0, p numeric not null default 0, c numeric not null default 0, g numeric not null default 0,
  unit    text,           -- ej: "1 huevo"
  unit_g  numeric,        -- gramos de esa unidad
  tags    text[] not null default '{}',   -- pollo, carne, lacteo, gluten, etc.
  barcode text,
  source  text not null default 'base'
);

-- Recetario
create table if not exists public.recipes (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  slots       text[] not null default '{}',   -- desayuno, almuerzo, merienda, cena, snack
  time_min    int not null default 15,
  emoji       text,
  photo_url   text,
  ingredients jsonb not null default '[]'::jsonb,  -- [{food, g, role}]
  method      jsonb not null default '[]'::jsonb,  -- ["paso 1", "paso 2"]
  active      boolean not null default true
);

alter table public.food_db enable row level security;
alter table public.recipes enable row level security;
grant select, insert, update, delete on public.food_db, public.recipes to authenticated;
revoke all on public.food_db, public.recipes from anon;

drop policy if exists "leer food_db" on public.food_db;
create policy "leer food_db" on public.food_db for select to authenticated using (public.is_active());
drop policy if exists "coach food_db" on public.food_db;
create policy "coach food_db" on public.food_db for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists "leer recipes" on public.recipes;
create policy "leer recipes" on public.recipes for select to authenticated using (public.is_active());
drop policy if exists "coach recipes" on public.recipes;
create policy "coach recipes" on public.recipes for all to authenticated using (public.is_coach()) with check (public.is_coach());

-- El cliente guarda su formulario y su plan generado (solo esos campos, solo el suyo)
create or replace function public.save_onboarding(p_intake jsonb, p_plan jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set intake = p_intake, plan = p_plan, onboarded = true
   where id = auth.uid() and role = 'client' and active and not onboarded;
  if not found then raise exception 'No se pudo guardar el formulario'; end if;
end $$;
revoke all on function public.save_onboarding(jsonb, jsonb) from public, anon;
grant execute on function public.save_onboarding(jsonb, jsonb) to authenticated;
