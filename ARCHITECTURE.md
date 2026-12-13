# ARCHITECTURE.md — «Наутро»

> Структура проекта, схема Supabase, доступ, авторизация и сохранение данных.
> Обновлено 14.12.2026. Ветка `supabase`.

---

## Overview

«Наутро» — SPA на React 19 + Vite 6 + Mantine 9. Лучи при полном чек-листе рисует
`canvas-confetti` (только визуальный эффект).

Приложение работает в двух режимах:

- **облачный** — если заданы `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`;
  вход и данные идут через Supabase Auth + Postgres + RLS;
- **локальный** — если переменных нет; вход и данные остаются в `localStorage`,
  чтобы проект запускался и собирался без облака и чтобы работал Storybook.

Старые записи в браузере **не удаляются и не переносятся автоматически**. В облачном
режиме пользователь начинает с пустого аккаунта; локальный режим продолжает работать.

Параметры солнца, лучей и текстов финального экрана лежат в `src/config/sunrise.js`.

---

## Структура папок

```
src/
├── App.jsx                  # Авторизация → AppWithUser → экраны; статус сохранения
├── main.jsx                 # Точка входа: MantineProvider → AuthProvider → App
├── theme.js                 # Тема Mantine: цвета, шрифты, радиусы, отступы
├── index.css                # CSS-токены, каркас, плитки, формы, чек-лист
│
├── components/
│   ├── AuthScreen.jsx       # Вход / регистрация; Google — только если включён
│   ├── ChooseUsernameScreen.jsx # Выбор имени после первого входа через Google
│   ├── EveningView.jsx      # Экран «Вечер»: прогноз, форма, список, завершение
│   ├── MorningView.jsx      # Экран «Утро»: уровень, сводка, чек-лист
│   ├── HistoryView.jsx      # Экран «История»: фильтр, список, удаление
│   ├── DrinkForm.jsx        # Форма напитка + список своих напитков
│   ├── DrinkList.jsx        # Список напитков текущего вечера
│   ├── DrinkSummary.jsx     # Сводка напитков на экране «Утро»
│   ├── CustomDrinkModal.jsx # Окно своего напитка; закрывается после ответа сервера
│   ├── DrinkIcons.jsx       # Иконки карандаша и корзины
│   ├── ChevronIcon.jsx      # Стрелка раскрытия деталей
│   └── Checklist.jsx        # Чек-лист восстановления
│
├── config/
│   ├── drinks.js            # Типы напитков, пресеты, веса, реестр своих напитков
│   ├── levels.js            # 5 уровней тяжести: пороги, эмодзи, фразы
│   ├── checklist.js         # Пункты чек-листа по уровням
│   └── sunrise.js           # Солнце по прогрессу, confetti и тексты
│
├── lib/
│   ├── supabase.js          # Клиент Supabase, флаг облачного режима
│   ├── auth.js              # Supabase Auth + локальный fallback, технический email
│   ├── authContext.jsx      # React Context сессии, восстановление и logout
│   ├── db.js                # Единый слой данных: Supabase или localStorage
│   ├── storage.js           # localStorage-бэкенд и санитайз
│   ├── score.js             # Формула баллов и снимки
│   └── useNightTheme.js     # Тёмный вечер → кремовое утро
│
└── stories/                 # Storybook: витрина компонентов и экранов

supabase/
├── schema.sql               # Каноническая схема, RLS, триггеры
├── verify.sql               # Read-only проверки конфигурации
└── README.md                # Настройка проекта, Google OAuth, env

supabase-schema.sql          # Копия schema.sql в корне
supabase-verify.sql          # Копия verify.sql в корне
```

---

## Режимы работы

| Условие | Авторизация | Данные | Сессия |
|---|---|---|---|
| Заданы `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` | Supabase Auth | Postgres, таблицы `profiles`, `evenings`, `custom_drinks` | Supabase JS (localStorage под своим ключом) |
| Переменных нет | локальная mock-авторизация SHA-256 | `localStorage` с ключами `nautro:*` | `nautro.activeUserId` |

Переключение делает `src/lib/supabase.js`: `isSupabaseConfigured`. Компоненты не
импортируют `@supabase/supabase-js` — только `src/lib/supabase.js`, `auth.js`, `db.js`.

`.env.local` не коммитится; в репозитории лежит только `.env.example`.

---

## Схема данных Supabase

### profiles

| Колонка | Тип | Правила |
|---|---|---|
| `id` | `uuid` | PK, ссылка на `auth.users(id)`, `on delete cascade` |
| `username` | `text` | 1–24 символа, без пробелов по краям, уникален без учёта регистра |
| `created_at` | `timestamptz` | по умолчанию `now()` |

Строка создаётся триггером `on_auth_user_created` при регистрации. Имя берётся из
`raw_user_meta_data.username`; если его нет (вход через Google) — временное
`user-XXXXXXXX`, где `XXXXXXXX` — первые 8 символов `id`.

### evenings

Одна таблица и для текущего вечера, и для истории.

| Колонка | Тип | Правила |
|---|---|---|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | ссылка на `auth.users(id)`, `on delete cascade` |
| `started_at` | `timestamptz` | начало вечера |
| `finished_at` | `timestamptz` | `null` — текущий вечер, иначе история |
| `drinks` | `jsonb` | массив напитков; проверяется `jsonb_typeof = 'array'` |
| `checklist` | `jsonb` | объект отметок; проверяется `jsonb_typeof = 'object'` |
| `score` | `numeric(6, 2)` | снимок суммы баллов на момент завершения |
| `level` | `smallint` | 1–5, только у завершённого |
| `level_emoji`, `level_title` | `text` | снимок уровня |
| `created_at` | `timestamptz` | по умолчанию `now()` |

Ограничения:

- у пользователя не может быть двух незавершённых вечеров
  (`evenings_one_open_per_user_uidx` — уникальный индекс по `user_id`, где
  `finished_at is null`);
- завершённый вечер обязан иметь `score`, `level`, `level_emoji`, `level_title`;
- `finished_at >= started_at`.

### custom_drinks

| Колонка | Тип | Правила |
|---|---|---|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | ссылка на `auth.users(id)`, `on delete cascade` |
| `label` | `text` | 1–24 символа, без пробелов по краям |
| `emoji` | `text` | один из набора `CUSTOM_EMOJIS` (проверяется в клиенте) |
| `standard_volume` | `integer` | 10–1000 мл |
| `weight` | `numeric(2, 1)` | 1, 1.5 или 2 |
| `created_at` | `timestamptz` | по умолчанию `now()` |

Название уникально в рамках пользователя без учёта регистра
(`custom_drinks_user_label_uidx`). Лимит 20 напитков проверяется в клиенте.

### Соответствие объектов приложения и строк БД

`src/lib/db.js` переводит `snake_case` в объекты приложения:

| Приложение | Supabase |
|---|---|
| `evening.id`, `startedAt`, `finishedAt` | `id`, `started_at`, `finished_at` |
| `evening.drinks`, `checklist` | `drinks`, `checklist` (`jsonb`) |
| `evening.score`, `level`, `levelEmoji`, `levelTitle` | одноимённые колонки |
| `customDrink.standardVolume`, `weight` | `standard_volume`, `weight` |

`drinks` — массив записей с `typeId`, `presetKey`, `portions`, `addedAt` и, для своих
напитков, `snapshot` (название, эмодзи, вес, стандартная порция). Снимок позволяет
удалять и править свои напитки, не ломая старые вечера и историю.

---

## Доступ (RLS)

RLS включён на всех трёх таблицах. Роль `anon` не имеет прав; клиент работает от
`authenticated`, а `service_role` в браузер не попадает.

| Таблица | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | своя строка | только триггер (`security definer`) | своя строка; ровно одна замена временного `user-XXXXXXXX` | запрещено |
| `evenings` | свои строки | свой `user_id` | свои строки | свои строки |
| `custom_drinks` | свои строки | свой `user_id` | свои строки | свои строки |

Дополнительно:

- у `profiles` выдан `UPDATE`, но триггер `profiles_guard_update` запрещает менять
  `id` и `created_at`, повторную смену имени и зарезервированный префикс `user-`;
- политики `evenings` и `custom_drinks` проверяют `user_id = auth.uid()` и на
  `using`, и на `with check`;
- `revoke all ... from anon, authenticated` закрывает таблицы по умолчанию, затем
  выдаются только нужные права.

Проверка конфигурации — `supabase/verify.sql`; полный тест доступа двумя аккаунтами —
вручную в приложении (см. `supabase/README.md`).

---

## Авторизация

### Вход по имени и паролю

Пользователь вводит имя и пароль. Supabase Auth работает с email, поэтому имя
превращается в технический адрес:

```
email = "u." + sha256(username.trim().toLowerCase())[0..32] + "@nautro.invalid"
```

Такой email не требует настоящей почты; домен `.invalid` зарезервирован стандартом.
`Confirm email` в проекте выключен, поэтому после `signUp` сразу приходит сессия.
Минимальная длина пароля — 6 символов.

### Профиль и имя

При регистрации клиент передаёт `options.data.username`; триггер создаёт строку в
`profiles`. Имя уникально без учёта регистра и после выбора неизменяемо.

### Google (опционально)

Код входа через Google готов, но кнопка показывается только если провайдер включён
в Supabase. Приложение спрашивает `/auth/v1/settings` и смотрит `external.google`.
Пока провайдер выключен, кнопки нет — чтобы не показывать заведомо нерабочий вход.

После первого входа через Google у пользователя временное имя `user-XXXXXXXX`.
`ChooseUsernameScreen` просит придумать имя один раз; SQL-политика и триггер
разрешают ровно одну замену временного имени. Префикс `user-` зарезервирован.

### Сессия

`AuthProvider` при старте вызывает `getSession()`; Supabase JS восстанавливает сессию
из localStorage. `onAuthStateChange` обновляет пользователя при входе, выходе и
обновлении токена. Пока сессия восстанавливается, показывается экран «Загружаем…».
`logout()` вызывает `supabase.auth.signOut()` и не удаляет данные пользователя.

### Старые локальные аккаунты

Не удаляются и не переносятся. Локальный режим продолжает работать, если переменные
окружения не заданы. Автоматической миграции `localStorage` в Supabase нет.

---

## Слой данных и сохранение

Экраны вызывают только функции `src/lib/db.js`:

- `loadWorkspace(userId)` — вечер, история, свои напитки;
- `saveEvening(userId, evening)` — upsert текущего вечера;
- `finishEvening(...)` — `finished_at` + снимок `score/level`;
- `deleteEvening`, `clearHistory`;
- `saveCustomDrink`, `deleteCustomDrink`.

### Загрузка

`evenings` читаются по `user_id`, сортировка `started_at desc, created_at desc`.
Последняя строка становится текущим экраном (даже если вечер завершён — так
сохраняется состояние «вечер завершён» после перезагрузки). История — только строки
с `finished_at`.

### Запись

- Изменения вечера сохраняются с задержкой 350 мс, чтобы не отправлять запрос на
  каждый клик.
- Записи вечера выполняются очередью на пользователя: более позднее сохранение не
  может обогнать завершение вечера и перезаписать снимок.
- Перед завершением вечера отложенный таймер отменяется.
- Удаление записи, очистка истории и удаление своего напитка сначала ждут ответ
  сервера и только потом меняют состояние UI. Если сервер ответил ошибкой, запись
  остаётся на месте.

### Статус сохранения

Под шапкой показывается состояние синхронизации:

- «Сохраняем…» — запрос отправлен;
- «✓ Сохранено» — сервер подтвердил запись (держится ~2,5 с);
- ошибка — текст и, для отложенного сохранения вечера, кнопка «Повторить».

Введённые значения при ошибке не теряются: вечер остаётся в состоянии React, а
`CustomDrinkModal` не закрывается, пока сервер не подтвердит сохранение. Повторная
кнопка «Сохранить» отправляет те же значения ещё раз.

---

## Ключи localStorage

В облачном режиме данные приложения в `localStorage` не используются (кроме
сессии Supabase JS). Ключи ниже относятся к локальному режиму и старым версиям.

| Ключ | Тип | Описание |
|---|---|---|
| `nautro.users` | `User[]` | Локальные аккаунты (mock) |
| `nautro.activeUserId` | `string \| null` | Активный локальный пользователь |
| `nautro:{userId}:evening` | `Evening` | Текущий вечер в локальном режиме |
| `nautro:{userId}:history` | `HistoryRecord[]` | История в локальном режиме |
| `nautro:{userId}:customDrinks` | `CustomDrink[]` | Свои напитки в локальном режиме |
| `nautro.migrated` | `"v1" \| undefined` | Флаг ручной миграции старых данных |
| `nautro.evening.v1` *(старый)* | `Evening` | Старый ключ без авторизации; не трогаем |

Старые локальные данные остаются как есть: приложение их не удаляет и не переносит.

---

## Компоненты и поток

`App`:

1. ждёт восстановления сессии (`loading`);
2. без пользователя показывает `AuthScreen`;
3. если у пользователя нет имени (`needsUsername`) — `ChooseUsernameScreen`;
4. иначе `AppWithUser` с ключом `user.id`.

`AppWithUser`:

- загружает `loadWorkspace(userId)`;
- держит `view`: `evening` | `morning` | `history`;
- показывает `CustomDrinkModal` и подтверждение выхода;
- управляет статусом сохранения и повторными попытками.

`AuthScreen` показывает кнопку Google только при `external.google = true`.
`ChooseUsernameScreen` доступен только OAuth-пользователю с временным именем.

---

## Конфиги

- **`drinks.js`** — типы напитков, пресеты объёмов, веса, реестр своих напитков,
  `MAX_CUSTOM_DRINKS`, `MAX_CUSTOM_LABEL_LENGTH`, `CUSTOM_EMOJIS`, `WEIGHT_OPTIONS`.
- **`levels.js`** — 5 уровней (`LEVELS`), `getLevel(score)`.
- **`checklist.js`** — пункты чек-листа по уровням, `getChecklist(level)`.
- **`score.js`** — `portionScore`, `portionValues`, `drinkScore`, `totalScore`.
- **`sunrise.js`** — визуал солнца и confetti.

---

## Запуск и сборка

```bash
export PATH="/Users/dayanashovgurova/Desktop/ИДЗ1/.tools/node-v24.21.0-darwin-arm64/bin:$PATH"
npm run dev            # Vite, обычно http://localhost:5173
npm run build          # production build в dist/
npm run preview        # предпросмотр dist/
npm run storybook      # Storybook, порт 6006
npm run build-storybook
```

Для облачного режима скопировать `.env.example` в `.env.local` и указать
`VITE_SUPABASE_URL` и публичный ключ (`anon` или `sb_publishable_...`).

Настройка Supabase и Google OAuth — в `supabase/README.md`; принятые решения — в
`decisions.md`.

---

## Ограничения

- Нет очереди офлайн-запросов: при ошибке изменения остаются в UI, но после
  перезагрузки без повторной попытки могут потеряться.
- Realtime-подписки не используются; данные обновляются при загрузке и действиях.
- Старые записи `localStorage` не мигрируют в Supabase автоматически.
- Свои напитки — до 20 на пользователя, лимит проверяется в клиенте.
- Google-вход требует настройки провайдера в Supabase и Google Cloud; до этого
  кнопка скрыта.
- Приложение развлекательное: баллы и уровни условные, это не медицинский совет.
