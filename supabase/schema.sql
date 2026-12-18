-- =====================================================================
-- App de clientes de Diego: base de datos en Supabase (plan gratis)
-- Pegá TODO este archivo en Supabase > SQL Editor > New query > Run.
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

-- ---------- Tablas ----------

-- Cada persona que entra a la app (vos y tus clientes)
create table if not exists public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  email       text,
  name        text,
  phone       text,
  role        text not null default 'client' check (role in ('coach','client')),
  active      boolean not null default false,          -- vos lo activás desde el panel
  tier        text not null default '500' check (tier in ('500','800')),
  plan        jsonb not null default '{}'::jsonb,      -- dieta + rutina del cliente
  coach_notes text,                                     -- notas tuyas, el cliente no las ve en la app
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Lo que el cliente tacha cada día
create table if not exists public.daily_logs (
  client_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  day        date not null,
  data       jsonb not null default '{}'::jsonb,
  done       int  not null default 0,   -- cosas tachadas
  total      int  not null default 0,   -- cosas del día
  updated_at timestamptz not null default now(),
  primary key (client_id, day)
);

-- Check-in semanal
create table if not exists public.checkins (
  id           bigint generated always as identity primary key,
  client_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  weight       numeric(5,1),
  waist        numeric(5,1),
  answers      jsonb not null default '{}'::jsonb,
  photos       text[] not null default '{}',
  seen         boolean not null default false,
  coach_reply  text,
  replied_at   timestamptz
);

-- Tu biblioteca de ejercicios con tus videos de YouTube
create table if not exists public.exercises (
  id        bigint generated always as identity primary key,
  name      text not null unique,
  video_url text,
  tips      text
);

-- Tu biblioteca de alimentos (con foto)
create table if not exists public.foods (
  id        bigint generated always as identity primary key,
  name      text not null unique,
  qty       text,
  p numeric default 0, c numeric default 0, g numeric default 0, k numeric default 0,
  photo_url text
);

-- Clases de la Escuela
create table if not exists public.lessons (
  id        bigint generated always as identity primary key,
  position  int not null default 0,
  title     text not null,
  video_url text,
  body      text,
  tier      text not null default '800' check (tier in ('500','800'))
);

-- Plantillas de plan para reutilizar
create table if not exists public.templates (
  id    bigint generated always as identity primary key,
  name  text not null,
  plan  jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- Funciones de ayuda ----------

create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'coach');
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and (active or role = 'coach'));
$$;

create or replace function public.my_tier() returns text
language sql stable security definer set search_path = public as $$
  select case when role = 'coach' then '800' else tier end from public.profiles where id = auth.uid();
$$;

-- Cuando alguien se registra, se crea su perfil (inactivo hasta que lo actives)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, phone)
  values (new.id, new.email, new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch();
drop trigger if exists logs_touch on public.daily_logs;
create trigger logs_touch before update on public.daily_logs for each row execute function public.touch();

-- ---------- Permisos (cada cliente ve solo lo suyo; vos ves todo) ----------

alter table public.profiles   enable row level security;
alter table public.daily_logs enable row level security;
alter table public.checkins   enable row level security;
alter table public.exercises  enable row level security;
alter table public.foods      enable row level security;
alter table public.lessons    enable row level security;
alter table public.templates  enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

drop policy if exists "perfil propio o coach" on public.profiles;
create policy "perfil propio o coach" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_coach());
drop policy if exists "coach edita perfiles" on public.profiles;
create policy "coach edita perfiles" on public.profiles for update to authenticated
  using (public.is_coach()) with check (public.is_coach());
drop policy if exists "coach borra perfiles" on public.profiles;
create policy "coach borra perfiles" on public.profiles for delete to authenticated
  using (public.is_coach() and id <> auth.uid());

drop policy if exists "ver dias" on public.daily_logs;
create policy "ver dias" on public.daily_logs for select to authenticated
  using (client_id = auth.uid() or public.is_coach());
drop policy if exists "cargar dias" on public.daily_logs;
create policy "cargar dias" on public.daily_logs for insert to authenticated
  with check (client_id = auth.uid() and public.is_active());
drop policy if exists "editar dias" on public.daily_logs;
create policy "editar dias" on public.daily_logs for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid() and public.is_active());

drop policy if exists "ver checkins" on public.checkins;
create policy "ver checkins" on public.checkins for select to authenticated
  using (client_id = auth.uid() or public.is_coach());
drop policy if exists "enviar checkin" on public.checkins;
create policy "enviar checkin" on public.checkins for insert to authenticated
  with check (client_id = auth.uid() and public.is_active() and coach_reply is null and seen = false);
drop policy if exists "coach responde" on public.checkins;
create policy "coach responde" on public.checkins for update to authenticated
  using (public.is_coach()) with check (public.is_coach());
drop policy if exists "coach borra checkins" on public.checkins;
create policy "coach borra checkins" on public.checkins for delete to authenticated
  using (public.is_coach());

-- Bibliotecas: los clientes activos leen, vos editás
do $$
declare t text;
begin
  foreach t in array array['exercises','foods'] loop
    execute format('drop policy if exists "leer %1$s" on public.%1$s', t);
    execute format('create policy "leer %1$s" on public.%1$s for select to authenticated using (public.is_active())', t);
    execute format('drop policy if exists "coach %1$s" on public.%1$s', t);
    execute format('create policy "coach %1$s" on public.%1$s for all to authenticated using (public.is_coach()) with check (public.is_coach())', t);
  end loop;
end $$;

drop policy if exists "leer lessons" on public.lessons;
create policy "leer lessons" on public.lessons for select to authenticated
  using (public.is_active() and (tier = '500' or public.my_tier() = '800'));
drop policy if exists "coach lessons" on public.lessons;
create policy "coach lessons" on public.lessons for all to authenticated
  using (public.is_coach()) with check (public.is_coach());

drop policy if exists "coach templates" on public.templates;
create policy "coach templates" on public.templates for all to authenticated
  using (public.is_coach()) with check (public.is_coach());

-- ---------- Fotos ----------
-- "checkins": privado. Cada cliente sube a su carpeta; solo él y vos las ven.
-- "media": público. Fotos de comidas que subís vos.

insert into storage.buckets (id, name, public) values ('checkins','checkins', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('media','media', true) on conflict (id) do nothing;

drop policy if exists "subir fotos checkin" on storage.objects;
create policy "subir fotos checkin" on storage.objects for insert to authenticated
  with check (bucket_id = 'checkins' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active());
drop policy if exists "ver fotos checkin" on storage.objects;
create policy "ver fotos checkin" on storage.objects for select to authenticated
  using (bucket_id = 'checkins' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_coach()));
drop policy if exists "coach borra fotos checkin" on storage.objects;
create policy "coach borra fotos checkin" on storage.objects for delete to authenticated
  using (bucket_id = 'checkins' and public.is_coach());
drop policy if exists "coach sube media" on storage.objects;
create policy "coach sube media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_coach());
drop policy if exists "coach edita media" on storage.objects;
create policy "coach edita media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_coach());
drop policy if exists "coach borra media" on storage.objects;
create policy "coach borra media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_coach());

-- =====================================================================
-- ÚLTIMO PASO (una sola vez): después de crear TU usuario en la app,
-- cambiá el mail y corré esta línea sola para quedar como coach:
--
--   update public.profiles set role = 'coach', active = true where email = 'TU_MAIL@gmail.com';
-- =====================================================================
