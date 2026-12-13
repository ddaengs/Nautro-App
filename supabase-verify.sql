-- ============================================================
-- «Наутро» — проверка схемы после применения schema.sql
--
-- Выполнить в Supabase → SQL Editor. Запросы только читают.
-- Функциональную проверку изоляции двух пользователей делаем
-- в приложении (два аккаунта), здесь проверяется конфигурация.
-- ============================================================

-- 1. Таблицы и RLS. Ожидаем rowsecurity = true у всех трёх.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'evenings', 'custom_drinks')
order by tablename;

-- 2. Политики. Ожидаем только роли authenticated, без anon.
--    У profiles две политики: select своей строки и однократная замена
--    временного имени user-XXXXXXXX после входа через Google.
select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'evenings', 'custom_drinks')
order by tablename, policyname;

-- 2b. Права на profiles. Ожидаем SELECT и UPDATE только колонки username
--     у authenticated; у anon — пусто.
select grantee, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type, column_name;

-- 3. Индексы. Ожидаем уникальные индексы по имени и открытому вечеру.
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles', 'evenings', 'custom_drinks')
order by tablename, indexname;

-- 4. Ограничения (длины, диапазоны, снимок завершённого вечера).
select
  conrelid::regclass as table_name,
  conname,
  pg_get_constraintdef(oid) as definition
from pg_constraint
where connamespace = 'public'::regnamespace
  and conrelid in (
    'public.profiles'::regclass,
    'public.evenings'::regclass,
    'public.custom_drinks'::regclass
  )
order by table_name, conname;

-- 5. Триггер на auth.users.
select tgname, tgrelid::regclass as table_name, tgenabled
from pg_trigger
where tgrelid = 'auth.users'::regclass
  and not tgisinternal;

-- 6. Данные. Сразу после создания все три счётчика должны быть 0.
select
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.evenings) as evenings,
  (select count(*) from public.custom_drinks) as custom_drinks;

-- 7. Анонимный доступ. Раскомментировать и выполнить:
--    ожидается ошибка «permission denied», а не пустой результат.
--
-- begin;
-- set local role anon;
-- select count(*) from public.evenings;
-- rollback;
