# Наутро

Трекер вечера и план спасения утра. Развлекательное приложение, не медицинский совет.

Требования и границы проекта — в [PRD.md](PRD.md), дизайн-система — в [DESIGN.md](DESIGN.md).
Интерфейс собран на Mantine по черновику «ночь → рассвет»: тёмный вечер с пастельными плитками,
кремовое утро, крупные блоки и кнопки-таблетки, Manrope для заголовков и Inter для текста.
Плитка прогноза в вечере окрашивается в цвет уровня тяжести.

Архитектура и серверный этап — в [ARCHITECTURE.md](ARCHITECTURE.md), решения по
Supabase — в [decisions.md](decisions.md), настройка проекта — в
[supabase/README.md](supabase/README.md).

## Запуск

```bash
source .tools/env.sh   # подключает локальный Node.js/npm из .tools
npm install            # один раз
npm run dev            # http://localhost:5173
```

Для облачного режима скопируй `.env.example` в `.env.local` и укажи
`VITE_SUPABASE_URL` и публичный ключ (`anon` или `sb_publishable_...`).
Без этих переменных приложение работает локально на `localStorage`.

Сборка: `npm run build` (результат в `dist/`), предпросмотр: `npm run preview`.

## Storybook

```bash
npm run storybook        # дев-сервер на http://localhost:6006
npm run build-storybook  # статическая сборка в storybook-static/
```

Конфиг — в `.storybook/` (тема Mantine, кремовый менеджер, Viewport и Accessibility из Storybook 10.6.7),
истории — в `src/stories/`: 22 истории и 6 Docs-страниц — «Знакомство», «Основа» (цвета,
типографика, радиусы, отступы, высоты), «Компоненты» (форма, список, сводка, чек-лист) и «Экраны»
(пустой вечер, вечер, завершённый вечер, утро, всё выполнено). Демо-экран работает на состоянии React и не пишет
в `localStorage`.

## Что внутри

- `src/theme.js` — тема Mantine: палитра, шрифты, радиусы, отступы, размеры и дефолты компонентов.
- `src/index.css` — кремовый и тёмный фон, колонка до 480px, раскладка плиток, чипы, чек-лист, футер.
- `src/config/drinks.js` — напитки, пресеты объёмов, веса в баллах.
- `src/config/levels.js` — 5 уровней утра, пороги, фразы.
- `src/config/checklist.js` — пункты чек-листа по уровням.
- `src/lib/score.js` — формула баллов.
- `src/lib/supabase.js`, `src/lib/auth.js`, `src/lib/authContext.jsx` — Supabase Auth,
  технический email, восстановление сессии и выход.
- `src/lib/db.js` — единый слой данных: Supabase или `localStorage`, очередь записи вечера.
- `src/lib/storage.js` — локальный бэкенд и санитайз; используется без переменных окружения.
- `src/lib/useNightTheme.js` — тёмная тема вечера и возврат к кремовому утру.
- `src/components/` — экраны «Вечер», «Утро» и «История», вход, выбор имени, форма,
  список и сводка напитков, чек-лист. Количество порций задаётся степпером «− 1 +»
  или вводом с клавиатуры (1–20).
- `supabase/schema.sql`, `supabase/verify.sql`, `supabase/README.md` — схема, проверки
  конфигурации и настройка проекта.
- `src/stories/` — истории Storybook и демо-обёртка приложения.
- `.storybook/` — конфиг Storybook: Vite, тема Mantine, менеджер.
- `postcss.config.cjs` — PostCSS-пресет Mantine.

Шрифты Manrope и Inter лежат в проекте (`@fontsource-variable/*`), поэтому приложение не
обращается к Google Fonts.

Данные облачного режима лежат в Supabase: `profiles`, `evenings`, `custom_drinks`.
Без переменных окружения — в `localStorage` под ключами `nautro:{userId}:evening`,
`nautro:{userId}:history` и `nautro:{userId}:customDrinks`. Старые записи в браузере
не удаляются и не переносятся автоматически. Вкладка «Утро» доступна всегда,
чек-лист появляется только у завершённого вечера. Автотесты в проект не входят:
проверочные Playwright-скрипты лежат в `.tools/pw` и не являются частью репозитория.
