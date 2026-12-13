# Supabase: схема «Наутро»

Файлы:

- `schema.sql` — таблицы, индексы, ограничения, триггер профиля, RLS-политики.
- `verify.sql` — проверка конфигурации после применения (только чтение).

В корне проекта лежат копии для быстрого копирования в SQL Editor:
`supabase-schema.sql` и `supabase-verify.sql`.

## Что настроить в Supabase

1. Создать проект.
2. Authentication → Providers → Email:
   - включить Email;
   - **выключить «Confirm email»** — технические адреса `@nautro.invalid` не получают писем.
3. Authentication → Settings:
   - минимальная длина пароля — 6;
   - для тестов оставить регистрацию включённой.
4. SQL Editor → выполнить `schema.sql` целиком.
5. SQL Editor → выполнить `verify.sql`, проверить результат по комментариям в файле.
6. Project Settings → API → скопировать `Project URL` и `anon public key`.
   `service_role` в клиент и `.env` не попадает.

Повторный запуск `schema.sql` безопасен: таблицы создаются через `if not exists`,
политики и триггер пересоздаются.

## Google OAuth

1. Google Cloud Console → APIs & Services → Credentials:
   - создать OAuth client ID типа **Web application**;
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Providers → Google:
   - включить;
   - вставить `Client ID` и `Client Secret` из Google Cloud.
3. Supabase → Authentication → URL Configuration:
   - Site URL: `http://localhost:5173`;
   - Redirect URLs: `http://localhost:5173/**`, `http://localhost:5174/**`
     и будущий адрес продакшена.
4. В `.env.local` должны быть `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`.
5. Перезапустить `npm run dev`.

Кнопка «Продолжить через Google» появляется в приложении сама, как только
провайдер Google включён в Supabase (`auth/v1/settings` → `external.google`).
Пока провайдер выключен, кнопки нет — чтобы не показывать заведомо нерабочий вход.

После возврата из Google приложение увидит пользователя без имени. Триггер
создаст временное `user-XXXXXXXX`; приложение покажет экран «Придумай имя».
SQL-политика `profiles_set_initial_username` разрешает заменить это имя **один раз**.
После замены имя неизменяемо, как и у входа по паролю.

Префикс `user-` зарезервирован за временными именами и недоступен для выбора.

## Переменные окружения

Клиент читает:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Их нужно положить в `.env.local` (он в `.gitignore`). В репозиторий попадает только
`.env.example` без значений. Пока переменных нет, приложение работает в локальном
режиме на `localStorage`.

## Что важно помнить

- `anon`-ключ публичен по дизайну; доступ к данным закрывает RLS.
- Пользователь видит только свои `evenings`, `custom_drinks` и свою строку `profiles`.
- `profiles` создаётся триггером при регистрации; имя меняется только один раз
  и только если оно временное `user-XXXXXXXX`.
- `drinks` и `checklist` — `jsonb`, вечер читается и пишется целиком.
- Один незавершённый вечер на пользователя обеспечивает частичный уникальный индекс.
- Старые данные из `localStorage` не переносятся и не удаляются: новый аккаунт
  начинает с пустых данных, старые записи остаются в браузере.
- `finished_at is null` — текущий вечер, `finished_at is not null` — история.
- `score`, `level`, `level_emoji`, `level_title` фиксируются при завершении вечера.
