# ARCHITECTURE.md — «Наутро»

> Структура проекта, схема данных, ключи localStorage, авторизация, история вечеров.
> Обновлено 22.11.2026.

---

## Overview

«Наутро» — SPA (Single Page Application) на React 19 + Vite 6 + Mantine 9. Лучи при полном чек-листе делает `canvas-confetti` (только визуальный эффект).
Данные хранятся в `localStorage` браузера. Авторизация — mock, пароли хешируются через Web Crypto API (SHA-256). История вечеров и свои напитки сохраняются локально, по ключу с `userId`. Параметры солнца, лучей и текстов финального экрана лежат в `src/config/sunrise.js`.

---

## Структура папок

```
src/
├── App.jsx                  # Главный компонент: авторизация → AppWithUser → экраны
├── main.jsx                 # Точка входа: MantineProvider → AuthProvider → App
├── theme.js                 # Тема Mantine: цвета, шрифты, радиусы, отступы
├── index.css                # CSS-токены, каркас, плитки, формы, чек-лист
│
├── components/
│   ├── AuthScreen.jsx       # Экран входа / регистрации
│   ├── EveningView.jsx      # Экран «Вечер»: прогноз, форма, список, сброс
│   ├── MorningView.jsx      # Экран «Утро»: уровень, сводка, чек-лист после завершения вечера
│   ├── HistoryView.jsx      # Экран «История»: фильтр, список записей, удаление
│   ├── DrinkForm.jsx        # Форма добавления напитка + список своих напитков
│   ├── DrinkList.jsx        # Список напитков текущего вечера
│   ├── DrinkSummary.jsx     # Сводка напитков на экране «Утро»
│   ├── CustomDrinkModal.jsx # Окно создания/редактирования своего напитка
│   ├── DrinkIcons.jsx       # Иконки карандаша и корзины
│   ├── ChevronIcon.jsx      # Стрелка раскрытия деталей
│   └── Checklist.jsx        # Чек-лист восстановления
│
├── config/
│   ├── drinks.js            # Типы напитков, пресеты, веса, реестр и снимки своих напитков
│   ├── levels.js            # 5 уровней тяжести: пороги, эмодзи, фразы
│   ├── checklist.js         # Пункты чек-листа по уровням
│   └── sunrise.js           # Солнце по прогрессу, confetti и тексты финального экрана
│
├── lib/
│   ├── auth.js              # Mock-аутентификация: SHA-256, регистрация, вход, сессия
│   ├── authContext.jsx      # React Context для авторизации
│   ├── storage.js           # Персистентность: evening, history, customDrinks, санитайз
│   ├── score.js             # Формула баллов: portionScore, drinkScore, totalScore, снимки
│   └── useNightTheme.js     # Хук: тёмный вечер → кремовое утро
│
└── stories/                 # Storybook: витрина компонентов и экранов
    ├── App.stories.jsx
    ├── CustomDrinkModal.stories.jsx  # Окно своего напитка (создание/редактирование)
    ├── Demo/
    │   ├── AppDemo.jsx      # Демо-экран (без localStorage)
    │   └── PageChrome.jsx   # Каркас (шапка, вкладки, футер)
    └── fixtures.js          # Фикстурные данные для историй
```

---

## Схема данных

### User

```typescript
interface User {
  id: string           // UUID
  username: string     // уникальное имя
  passwordHash: string // SHA-256 хеш пароля (mock-защита)
}
```

### CustomDrink (свой напиток)

```typescript
interface CustomDrink {
  id: string             // UUID
  label: string          // уникальное имя, ≤ 24 символов
  emoji: string          // один из CUSTOM_EMOJIS (12 штук)
  standardVolume: number // 10–1000 мл
  weight: number         // 1 | 1.5 | 2 балла за стандартную порцию
}
```

Список хранится в `nautro:{userId}:customDrinks`, максимум 20 штук на пользователя. При загрузке (`loadCustomDrinks`) проходит санитайз, при изменении вызывается `registerCustomDrinks()` — реестр типов в `config/drinks.js`.

### Evening (текущий вечер)

```typescript
interface Evening {
  id: string           // UUID
  startedAt: number    // timestamp начала вечера
  finishedAt: number | null // timestamp завершения; null — вечер ещё идёт
  drinks: Drink[]      // список добавленных напитков
  checklist: {         // отметки чек-листа по slug
    [slug: string]: true
  }
}

interface Drink {
  id: string           // UUID
  typeId: string       // 'beer' | … | 'custom:<customId>'
  presetKey: string    // ключ пресета, напр. 'beer-05' или 'custom-std'
  volume?: number      // объём порции для своего напитка
  snapshot?: {         // снимок своего напитка на момент добавления
    label: string
    emoji: string
    weight: number
    standardVolume: number
    custom: true
  }
  portions: number     // количество (1–20)
  addedAt: number      // timestamp добавления
}
```

Для своего напитка `typeId = 'custom:<id>'`, пресет один — `custom-std` с объёмом, равным `standardVolume`. `snapshot` сохраняется и в вечер, и в историю (`finishEvening` копирует его), поэтому удаление или редактирование `CustomDrink` не влияет на старые записи: `drinkInfo()` и `portionValues()` сначала читают снимок, и только потом — реестр типов.

Завершение вечера не создаёт сразу новый вечер: текущий объект получает `finishedAt`, запись уходит в историю, а экран вечера переключается в состояние «вечер завершён» без прогноза и реплики «Пока трезво». Вкладка «Утро» доступна всегда; чек-лист и солнце по прогрессу активны только при `finishedAt !== null`. Кнопка «Начать новый вечер» создаёт свежий `Evening`.

### HistoryRecord (завершённый вечер)

```typescript
interface HistoryRecord {
  id: string           // UUID
  startedAt: number    // timestamp начала
  finishedAt: number   // timestamp завершения
  drinks: Drink[]      // снимок напитков (чек-лист в историю не сохраняется)
  score: number        // сумма баллов на момент завершения
  level: number        // номер уровня (1–5)
  levelEmoji: string   // эмодзи (напр. '🥒')
  levelTitle: string   // название (напр. 'Огурчик')
}
```

---

## Ключи localStorage

| Ключ | Тип | Описание |
|------|-----|----------|
| `nautro.users` | `User[]` | Список зарегистрированных пользователей |
| `nautro.activeUserId` | `string \| null` | ID текущего пользователя (пусто → неавторизован) |
| `nautro:{userId}:evening` | `Evening` | Текущий вечер пользователя |
| `nautro:{userId}:history` | `HistoryRecord[]` | История завершённых вечеров (новые сверху) |
| `nautro:{userId}:customDrinks` | `CustomDrink[]` | Свои напитки пользователя (до 20, только этот браузер) |
| `nautro.migrated` | `"v1" \| undefined` | Флаг: старые данные учтены |
| `nautro.evening.v1` *(старый)* | `Evening` | Старый ключ без авторизации (удаляется после миграции) |

---

## Авторизация и сессия

### Как работает

1. **Регистрация:** пользователь вводит имя и пароль → пароль хешируется `SHA-256` → запись в `nautro.users`.
2. **Вход:** пользователь вводит имя и пароль → хеш сравнивается с сохранённым → при совпадении `activeUserId` записывается.
3. **Сессия:** после входа `activeUserId` сохраняется в localStorage. При перезагрузке страницы `AuthProvider` читает его и восстанавливает пользователя.
4. **Выход:** `logout()` → `activeUserId = null` → показывается экран входа. Данные пользователя не удаляются.
5. **Мульти-таб:** если пользователь выходит в одной вкладке, все остальные вкладки обновляются через `storage`-событие.

### Хранение пароля

```
password → crypto.subtle.digest('SHA-256', text) → hex string
```

> ⚠️ **Важно:** SHA-256 в localStorage — это заглушка. Нет соли, нет защиты от rainbow-table. Это UX-имитация, не настоящая криптография. Не используйте настоящие пароли.

### Миграция данных

Если при регистрации найден старый ключ `nautro.evening.v1` с напитками:
1. В экране входа показывается сообщение: «У тебя остался вечер без аккаунта: N напиток(ов). Перенести в новый профиль?»
2. После регистрации вечер переносится в `nautro:{userId}:evening`
3. Старый ключ `nautro.evening.v1` удаляется
4. Флаг `nautro.migrated = "v1"` ставится

---

## Контекст авторизации

`AuthProvider` (в `main.jsx`) оборачивает `App` и предоставляет:

```typescript
interface AuthContext {
  user: User | null        // { id, username } или null
  authenticated: boolean   // true если user не null
  login(user: User): void  // войти
  logout(): void           // выйти
}
```

### Компоненты

- **`App`** — проверяет `authenticated`. Если false → `AuthScreen`, если true → `AppWithUser`.
- **`AppWithUser`** — получает `userId` из контекста, загружает evening/history/customDrinks из localStorage с префиксом. Держит `view` (`evening` | `morning` | `history`) и `historyReturnView`, показывает `CustomDrinkModal` и модалку подтверждения выхода.
- **`AuthScreen`** — форма входа/регистрации, вызывает `login()` из контекста при успехе.

---

## Конфиги

Вынесены в `src/config/`:

- **`drinks.js`** — типы напитков (`beer`, `wine`, `champagne`, `cocktail`, `shot`), пресеты объёмов, стандартные объёмы, веса в баллах; константы `MAX_CUSTOM_DRINKS`, `MAX_CUSTOM_LABEL_LENGTH`, `CUSTOM_EMOJIS`, `WEIGHT_OPTIONS`; реестр своих напитков (`registerCustomDrinks`, `getAllDrinkTypes`), преобразование `customType()` и хелперы `makeCustomSnapshot()`, `drinkInfo()`.
- **`levels.js`** — 5 уровней тяжести (`LEVELS` массив), функция `getLevel(score) → { level, emoji, title, phrase, range }`.
- **`checklist.js`** — пункты чек-листа по уровням. `getChecklist(level) → [ { id, text } ]`.
- **`score.js`** — формулы: `portionScore`, `portionValues`, `drinkScore`, `totalScore`, форматирование. `portionValues()` умеет читать снимок своего напитка, поэтому баллы старых записей не зависят от текущего реестра.

---

## Сборка

```bash
source .tools/env.sh          # локальный Node.js
npm run build                 # → dist/
npm run preview               # предпросмотр dist/
npm run dev                   # dev-сервер (5173)
npm run storybook             # storybook (6006)
```

---

## Ограничения

- Данные хранятся **только в этом браузере** на этом устройстве.
- Очистка браузера (cookies, localStorage) удаляет все данные.
- На другом порту / адресе — пустое хранилище.
- Нет бэкенда, нет синхронизации между устройствами.
- Свои напитки — до 20 на пользователя, только в этом браузере; удаление своего напитка не трогает снимки в вечерах и истории.
- Пароли — mock: SHA-256 без соли в localStorage.
