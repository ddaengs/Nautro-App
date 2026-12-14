import test from 'node:test'
import assert from 'node:assert/strict'

import { renderComponentToStaticMarkup as render, FN } from './helpers/loadComponent.js'

test('P1 DrinkForm: дефолтный рендер показывает поля, кнопку и превью баллов', async () => {
  // Вход/действие: форма с дефолтным состоянием (пиво, первый пресет 0,33 л, 1 порция), кастомных нет
  const html = await render({
    modulePath: '/src/components/DrinkForm.jsx',
    props: {
      onAdd: FN,
      customDrinks: [],
      onCreateCustom: FN,
      onEditCustom: FN,
      onDeleteCustom: FN,
    },
  })

  // Ожидаемый результат: ключевые элементы формы и превью "≈ 0,66 балла к утру" (1 * 330/500 * 1); ошибок валидации нет
  assert.match(html, /Что пьём/)
  assert.match(html, /Порция/)
  assert.match(html, /Количество/)
  assert.match(html, /Добавить/)
  assert.match(html, /≈ 0,66 балла к утру/)
  assert.doesNotMatch(html, /role="alert"/)
})

test('P1 DrinkForm: показывает создание своего напитка и блок "Мои напитки"', async () => {
  // Вход/действие: передан onCreateCustom и один кастомный напиток
  const html = await render({
    modulePath: '/src/components/DrinkForm.jsx',
    props: {
      onAdd: FN,
      customDrinks: [{ id: 'c1', label: 'Морс', emoji: '🫐', standardVolume: 250, weight: 1 }],
      onCreateCustom: FN,
      onEditCustom: FN,
      onDeleteCustom: FN,
    },
  })

  // Ожидаемый результат: есть действие "Свой напиток" и раскрываемый блок "Мои напитки"
  assert.match(html, /Свой напиток/)
  assert.match(html, /Мои напитки/)
})

test('P1 DrinkForm: без onCreateCustom не показывает действие создания своего напитка', async () => {
  // Вход/действие: onCreateCustom не передан
  const html = await render({
    modulePath: '/src/components/DrinkForm.jsx',
    props: {
      onAdd: FN,
      customDrinks: [],
      onCreateCustom: null,
      onEditCustom: null,
      onDeleteCustom: null,
    },
  })

  // Ожидаемый результат: кнопки "Свой напиток" нет
  assert.doesNotMatch(html, /Свой напиток/)
})

test('P1 CustomDrinkModal: модуль рендерится в SSR без падения (smoke)', async () => {
  // Вход/действие: opened=true, editing=null (режим создания)
  const html = await render({
    modulePath: '/src/components/CustomDrinkModal.jsx',
    props: {
      opened: true,
      onClose: FN,
      onSave: FN,
      customs: [],
      editing: null,
    },
  })

  // Ожидаемый результат: рендер не падает и возвращает HTML (контент модалки портальный в DOM,
  // поэтому текстовые поля проверяем отдельными logic-тестами валидации).
  assert.equal(typeof html, 'string')
  assert.ok(html.includes('<style'))
})

test('P1 CustomDrinkModal: режим редактирования тоже рендерится без падения (smoke)', async () => {
  // Вход/действие: opened=true, editing задан
  const html = await render({
    modulePath: '/src/components/CustomDrinkModal.jsx',
    props: {
      opened: true,
      onClose: FN,
      onSave: FN,
      customs: [],
      editing: { id: 'c1', label: 'Морс', emoji: '🫐', standardVolume: 250, weight: 1 },
    },
  })

  // Ожидаемый результат: SSR render не падает для режима редактирования
  assert.equal(typeof html, 'string')
  assert.ok(html.length > 0)
})

test('P1 HistoryView: пустая история показывает пустое состояние и CTA, без очистки', async () => {
  // Вход/действие: records=[]
  const html = await render({
    modulePath: '/src/components/HistoryView.jsx',
    props: {
      records: [],
      onGoToEvening: FN,
      onDeleteRecord: FN,
      onClearHistory: FN,
    },
  })

  // Ожидаемый результат: empty state + кнопка "Открыть вечер"; кнопки "Очистить историю" нет
  assert.match(html, /История пока пуста/)
  assert.match(html, /Открыть вечер/)
  assert.doesNotMatch(html, /Очистить историю/)
})

test('P1 HistoryView: непустая история показывает фильтры, счётчик, запись и очистку', async () => {
  // Вход/действие: одна завершённая запись в пределах недели
  const now = Date.now()
  const html = await render({
    modulePath: '/src/components/HistoryView.jsx',
    props: {
      records: [
        {
          id: 'h1',
          startedAt: now - 2 * 24 * 60 * 60 * 1000,
          finishedAt: now - 2 * 24 * 60 * 60 * 1000 + 3600000,
          drinks: [{ id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 2, addedAt: now }],
          score: 2,
          level: 1,
          levelEmoji: '🥒',
          levelTitle: 'Огурчик',
        },
      ],
      onGoToEvening: FN,
      onDeleteRecord: FN,
      onClearHistory: FN,
    },
  })

  // Ожидаемый результат: фильтры периода, "Всего: 1", уровень/название записи, кнопка очистки
  assert.match(html, /Неделя/)
  assert.match(html, /Месяц/)
  assert.match(html, /Все время/)
  assert.match(html, /Всего: 1/)
  assert.match(html, /Огурчик/)
  assert.match(html, /Очистить историю/)
})

test('P1 EveningView: пустой вечер показывает пустой прогноз и форму, без действий завершения', async () => {
  // Вход/действие: вечер без напитков, не завершён
  const html = await render({
    modulePath: '/src/components/EveningView.jsx',
    props: {
      evening: { id: 'e1', startedAt: Date.now(), finishedAt: null, drinks: [], checklist: {} },
      score: 0,
      level: { level: 1, emoji: '🥒', title: 'Огурчик', phrase: 'Утро будет почти обычным' },
      onAdd: FN,
      onRemove: FN,
      onMorning: FN,
      onFinish: FN,
      onNewEvening: FN,
      customDrinks: [],
      onCreateCustom: FN,
      onEditCustom: FN,
      onDeleteCustom: FN,
    },
  })

  // Ожидаемый результат: пустое состояние, форма добавления; кнопок "Что будет утром?"/"Завершить вечер" нет
  assert.match(html, /Пока трезво\. Подозрительно\./)
  assert.match(html, /Добавить напиток/)
  assert.doesNotMatch(html, /Что будет утром\?/)
  assert.doesNotMatch(html, /Завершить вечер/)
})

test('P1 EveningView: вечер с напитками показывает прогноз и действия', async () => {
  // Вход/действие: вечер с 1 напитком
  const html = await render({
    modulePath: '/src/components/EveningView.jsx',
    props: {
      evening: {
        id: 'e1',
        startedAt: Date.now(),
        finishedAt: null,
        drinks: [{ id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 2 }],
        checklist: {},
      },
      score: 2,
      level: { level: 1, emoji: '🥒', title: 'Огурчик', phrase: 'Утро будет почти обычным' },
      onAdd: FN,
      onRemove: FN,
      onMorning: FN,
      onFinish: FN,
      onNewEvening: FN,
      customDrinks: [],
      onCreateCustom: FN,
      onEditCustom: FN,
      onDeleteCustom: FN,
    },
  })

  // Ожидаемый результат: виден уровень/заголовок, действия "Что будет утром?" и "Завершить вечер", секция "За вечер"
  assert.match(html, /Огурчик/)
  assert.match(html, /Что будет утром\?/)
  assert.match(html, /Завершить вечер/)
  assert.match(html, /За вечер/)
})

test('P1 EveningView: завершённый вечер показывает финальный экран и кнопку нового вечера', async () => {
  // Вход/действие: evening.finishedAt задан
  const html = await render({
    modulePath: '/src/components/EveningView.jsx',
    props: {
      evening: { id: 'e1', startedAt: Date.now(), finishedAt: Date.now(), drinks: [], checklist: {} },
      score: 0,
      level: { level: 1, emoji: '🥒', title: 'Огурчик', phrase: 'Утро будет почти обычным' },
      onAdd: FN,
      onRemove: FN,
      onMorning: FN,
      onFinish: FN,
      onNewEvening: FN,
      customDrinks: [],
      onCreateCustom: FN,
      onEditCustom: FN,
      onDeleteCustom: FN,
    },
  })

  // Ожидаемый результат: сообщение о завершении и CTA "Начать новый вечер"; формы добавления нет
  assert.match(html, /Всё, что было — уже в истории\./)
  assert.match(html, /Начать новый вечер/)
  assert.doesNotMatch(html, /Добавить напиток/)
})

test('P1 MorningView: предпросмотр без завершения показывает прогноз и блокирует чек-лист', async () => {
  // Вход/действие: showChecklist=false
  const html = await render({
    modulePath: '/src/components/MorningView.jsx',
    props: {
      score: 4,
      level: { level: 2, emoji: '☁️', title: 'Лёгкая дымка', phrase: 'Голова включится не сразу, но включится' },
      drinks: [{ id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 1, addedAt: Date.now() - 60000 }],
      checklistState: {},
      onToggle: FN,
      showChecklist: false,
    },
  })

  // Ожидаемый результат: уровень виден, чек-лист ещё не доступен
  assert.match(html, /Лёгкая дымка/)
  assert.match(html, /Чек-лист появится после завершения вечера\./)
})

test('P1 MorningView: после завершения вечера показывает чек-лист уровня и скрывает блокировку', async () => {
  // Вход/действие: showChecklist=true, уровень 2
  const html = await render({
    modulePath: '/src/components/MorningView.jsx',
    props: {
      score: 4,
      level: { level: 2, emoji: '☁️', title: 'Лёгкая дымка', phrase: 'Голова включится не сразу, но включится' },
      drinks: [{ id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 1, addedAt: Date.now() - 60000 }],
      checklistState: { water: true },
      onToggle: FN,
      showChecklist: true,
    },
  })

  // Ожидаемый результат: пункты чек-листа уровня 2 видны; сообщения о блокировке нет
  assert.match(html, /Стакан воды перед сном/)
  assert.match(html, /Электролиты утром/)
  assert.doesNotMatch(html, /Чек-лист появится после завершения вечера\./)
})
