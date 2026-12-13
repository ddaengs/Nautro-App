-- ============================================================
-- «Наутро» — схема Supabase для текущей версии приложения
-- Ветка: supabase
--
-- Как применять: Supabase → SQL Editor → вставить файл целиком → Run.
-- Файл рассчитан на первый запуск. Повторный запуск безопасен для
-- индексов, политик и триггера, но не меняет уже созданные таблицы.
--
-- Решения:
--   * вход: имя + пароль, под капотом Supabase Auth с техническим email;
--   * дополнительно Google OAuth: после первого входа пользователь один раз
--     выбирает имя вместо временного user-XXXXXXXX;
--   * drinks и checklist хранятся как jsonb внутри evenings;
--   * старые данные из localStorage не переносим;
--   * после выбора имя пользователя неизменяемое.
-- ============================================================

-- ── 1. Профиль ───────────────────────────────────────────────
-- Публичное имя для интерфейса. Создаётся триггером при регистрации.
-- Клиент может только читать свою строку; update/delete-политик нет.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  constraint profiles_username_trimmed check (username = btrim(username)),
  constraint profiles_username_len check (char_length(username) between 1 and 24)
);

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username));

comment on table public.profiles is
  'Имя пользователя. Создаётся триггером при регистрации, клиенту менять нельзя.';

-- ── 2. Вечера ────────────────────────────────────────────────
-- Одна таблица и для текущего вечера, и для истории:
-- finished_at is null — текущий, иначе — завершённый.
-- score/level/level_emoji/level_title — снимок на момент завершения.

create table if not exists public.evenings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  drinks jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '{}'::jsonb,
  score numeric(6, 2),
  level smallint,
  level_emoji text,
  level_title text,
  created_at timestamptz not null default now(),
  constraint evenings_drinks_array check (jsonb_typeof(drinks) = 'array'),
  constraint evenings_checklist_object check (jsonb_typeof(checklist) = 'object'),
  constraint evenings_level_range check (level is null or level between 1 and 5),
  constraint evenings_finished_snapshot check (
    finished_at is null
    or (
      score is not null
      and level is not null
      and level_emoji is not null
      and level_title is not null
    )
  ),
  constraint evenings_finished_after_started check (
    finished_at is null or finished_at >= started_at
  )
);

create index if not exists evenings_user_started_idx
  on public.evenings (user_id, started_at desc);

-- У пользователя не может быть двух незавершённых вечеров.
create unique index if not exists evenings_one_open_per_user_uidx
  on public.evenings (user_id)
  where finished_at is null;

comment on table public.evenings is
  'Вечер: drinks и checklist — jsonb; finished_at is null — текущий, иначе история.';

-- ── 3. Свои напитки ──────────────────────────────────────────
create table if not exists public.custom_drinks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  emoji text not null,
  standard_volume integer not null,
  weight numeric(2, 1) not null,
  created_at timestamptz not null default now(),
  constraint custom_drinks_label_trimmed check (label = btrim(label)),
  constraint custom_drinks_label_len check (char_length(label) between 1 and 24),
  constraint custom_drinks_volume_range check (standard_volume between 10 and 1000),
  constraint custom_drinks_weight_allowed check (weight in (1, 1.5, 2))
);

create unique index if not exists custom_drinks_user_label_uidx
  on public.custom_drinks (user_id, lower(label));

comment on table public.custom_drinks is
  'Свои напитки пользователя. Лимит 20 штук проверяется в клиенте.';

-- ── 4. Профиль при регистрации ───────────────────────────────
-- Username передаётся клиентом в options.data.username при signUp.
-- SECURITY DEFINER нужен, чтобы триггер мог вставить строку в profiles
-- при закрытом RLS.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'username'), ''),
      'user-' || left(new.id::text, 8)
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── 5. RLS ───────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.evenings enable row level security;
alter table public.custom_drinks enable row level security;

-- Анонимный ключ не должен читать и писать ни в одну таблицу.
revoke all on public.profiles from anon, authenticated;
revoke all on public.evenings from anon, authenticated;
revoke all on public.custom_drinks from anon, authenticated;

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
-- OAuth-пользователь может один раз заменить временное имя. PostgREST
-- не всегда принимает колоночный grant, поэтому даём UPDATE на таблицу,
-- а что именно можно менять — решает триггер profiles_guard_update ниже.
grant update on public.profiles to authenticated;
grant select, insert, update, delete on public.evenings to authenticated;
grant select, insert, update, delete on public.custom_drinks to authenticated;

-- Неизменяемость профиля на уровне БД. Клиент может ровно один раз
-- заменить временное user-XXXXXXXX на своё имя; id, created_at и повторная
-- смена имени запрещены, даже если политика когда-нибудь станет шире.
create or replace function public.profiles_guard_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id <> old.id or new.created_at <> old.created_at then
    raise exception 'profiles: менять можно только username'
      using errcode = '42501';
  end if;
  if old.username <> 'user-' || left(old.id::text, 8) then
    raise exception 'profiles: имя можно задать только один раз'
      using errcode = '42501';
  end if;
  if new.username <> btrim(new.username)
     or char_length(new.username) not between 1 and 24
     or new.username ilike 'user-%' then
    raise exception 'profiles: недопустимое имя'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.profiles_guard_update();

-- Профиль: только чтение своей строки. Insert делает триггер,
-- update/delete клиенту запрещены — имя неизменяемое.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Google и другие OAuth-провайдеры приходят без имени: триггер ставит
-- временное user-XXXXXXXX. Разрешаем ровно один раз заменить его на своё.
-- После замены условие using перестаёт совпадать, и имя становится
-- неизменяемым. Префикс user- зарезервирован за заглушкой.
drop policy if exists profiles_set_initial_username on public.profiles;
create policy profiles_set_initial_username
  on public.profiles
  for update
  to authenticated
  using (
    (select auth.uid()) = id
    and username = 'user-' || left(id::text, 8)
  )
  with check (
    (select auth.uid()) = id
    and username = btrim(username)
    and char_length(username) between 1 and 24
    and username not ilike 'user-%'
  );

-- Вечера: полный CRUD только по своим строкам.
drop policy if exists evenings_select_own on public.evenings;
create policy evenings_select_own
  on public.evenings
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists evenings_insert_own on public.evenings;
create policy evenings_insert_own
  on public.evenings
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists evenings_update_own on public.evenings;
create policy evenings_update_own
  on public.evenings
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists evenings_delete_own on public.evenings;
create policy evenings_delete_own
  on public.evenings
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Свои напитки: полный CRUD только по своим строкам.
drop policy if exists custom_drinks_select_own on public.custom_drinks;
create policy custom_drinks_select_own
  on public.custom_drinks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists custom_drinks_insert_own on public.custom_drinks;
create policy custom_drinks_insert_own
  on public.custom_drinks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists custom_drinks_update_own on public.custom_drinks;
create policy custom_drinks_update_own
  on public.custom_drinks
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists custom_drinks_delete_own on public.custom_drinks;
create policy custom_drinks_delete_own
  on public.custom_drinks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
