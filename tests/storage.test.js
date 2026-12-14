import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

import { installLocalStorageMock } from './helpers/localStorage.js'
import {
  addDrink,
  addToHistory,
  clearHistory,
  createEvening,
  finishEvening,
  loadCustomDrinks,
  loadEvening,
  loadHistory,
  makeCustomDrink,
  removeDrink,
  removeFromHistory,
  saveCustomDrinks,
  saveEvening,
  toggleChecklistItem,
} from '../src/lib/storage.js'
import { CUSTOM_EMOJIS, MAX_CUSTOM_DRINKS } from '../src/config/drinks.js'

beforeEach(() => {
  installLocalStorageMock()
})

test('P0: loadEvening возвращает безопасный пустой результат при битом JSON', () => {
  // Вход: повреждённый JSON в localStorage
  localStorage.setItem('nautro:u1:evening', '{broken')

  const evening = loadEvening('u1')

  // Ожидаемый результат: null (вызывающий код создаст новый вечер), без исключения
  assert.equal(evening, null)
})

test('P0: loadEvening фильтрует битые напитки и нормализует legacy checklist', () => {
  // Вход: смесь валидных/битых напитков + старые ключи чек-листа
  localStorage.setItem(
    'nautro:u1:evening',
    JSON.stringify({
      id: 'e1',
      startedAt: 100,
      finishedAt: null,
      drinks: [
        { id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 2 }, // валидный
        { id: 'd2', typeId: 'beer', presetKey: 'beer-05', portions: 0 }, // битый portions
        { id: 'd3', typeId: 'unknown', presetKey: 'x', portions: 1 }, // неизвестный тип
        {
          id: 'd4',
          typeId: 'custom:deleted',
          presetKey: 'custom-std',
          portions: 1,
          volume: 250,
          snapshot: { custom: true, label: 'Морс', emoji: '🫐', weight: 1, standardVolume: 250 },
        }, // валидный snapshot
        {
          id: 'd5',
          typeId: 'custom:bad',
          presetKey: 'custom-std',
          portions: 1,
          snapshot: { custom: true, label: '', emoji: '🫐', weight: 1, standardVolume: 250 },
        }, // битый snapshot
      ],
      checklist: { 'l1-water': true, 'l2-coffee': true, breakfast: false, walk: true, bad: 0 },
    }),
  )

  const evening = loadEvening('u1')

  // Ожидаемый результат: остаются только d1 и d4; legacy ключи мапятся, false/0 не сохраняются
  assert.deepEqual(
    evening.drinks.map((d) => d.id),
    ['d1', 'd4'],
  )
  assert.deepEqual(evening.checklist, { water: true, coffee: true, walk: true })
  assert.equal(evening.startedAt, 100)
  assert.equal(evening.finishedAt, null)
})

test('P0: add/remove/toggle иммутабельны и меняют только нужное', () => {
  // Вход: вечер с одной записью
  const evening = {
    ...createEvening(),
    drinks: [{ id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 1 }],
    checklist: { water: true },
  }

  const added = addDrink(evening, { typeId: 'wine', presetKey: 'wine-150', portions: 1 })
  const removed = removeDrink(added, 'd1')
  const toggledOn = toggleChecklistItem(evening, 'coffee')
  const toggledOff = toggleChecklistItem(toggledOn, 'water')

  // Ожидаемый результат: исходный вечер не мутирован; операции дают новые корректные объекты
  assert.equal(evening.drinks.length, 1)
  assert.deepEqual(evening.checklist, { water: true })
  assert.equal(added.drinks.length, 2)
  assert.notEqual(added, evening)
  assert.deepEqual(
    removed.drinks.map((d) => d.typeId),
    ['wine'],
  )
  assert.deepEqual(toggledOn.checklist, { water: true, coffee: true })
  assert.deepEqual(toggledOff.checklist, { coffee: true })
})

test('P0: finishEvening создаёт независимый снимок истории', () => {
  // Вход: вечер с кастомным snapshot
  const evening = {
    id: 'e1',
    startedAt: 100,
    finishedAt: null,
    drinks: [
      {
        id: 'd1',
        typeId: 'custom:1',
        presetKey: 'custom-std',
        portions: 2,
        volume: 250,
        snapshot: { custom: true, label: 'Морс', emoji: '🫐', weight: 1, standardVolume: 250 },
      },
    ],
    checklist: { water: true },
  }

  const record = finishEvening(evening, 2, 1)
  record.drinks[0].snapshot.label = 'ИЗМЕНЕНО'
  record.drinks.push({ id: 'x' })

  // Ожидаемый результат: исходный вечер не изменился; запись содержит снимок и метаданные
  assert.equal(evening.drinks.length, 1)
  assert.equal(evening.drinks[0].snapshot.label, 'Морс')
  assert.equal(record.startedAt, 100)
  assert.equal(typeof record.finishedAt, 'number')
  assert.equal(record.score, 2)
  assert.equal(record.level, 1)
  assert.notEqual(record.id, evening.id)
})

test('P0: save/load history и clearHistory работают изолированно по пользователю', () => {
  // Вход: две записи для u1 и одна для u2
  addToHistory('u1', { id: 'h1', startedAt: 1 })
  addToHistory('u1', { id: 'h2', startedAt: 2 })
  addToHistory('u2', { id: 'h3', startedAt: 3 })

  const before = loadHistory('u1')
  removeFromHistory('u1', 'h2')
  const afterRemove = loadHistory('u1')
  clearHistory('u1')

  // Ожидаемый результат: новые сверху, удаление точечное, clear не трогает другого пользователя
  assert.deepEqual(before.map((r) => r.id), ['h2', 'h1'])
  assert.deepEqual(afterRemove.map((r) => r.id), ['h1'])
  assert.deepEqual(loadHistory('u1'), [])
  assert.deepEqual(loadHistory('u2').map((r) => r.id), ['h3'])
})

test('P1: saveEvening/loadEvening сохраняют валидный вечер (local roundtrip)', () => {
  // Вход: валидный вечер
  const evening = {
    ...createEvening(),
    id: 'e1',
    startedAt: 123,
    drinks: [{ id: 'd1', typeId: 'wine', presetKey: 'wine-150', portions: 1 }],
    checklist: { water: true },
  }

  saveEvening('u1', evening)
  const loaded = loadEvening('u1')

  // Ожидаемый результат: данные читаются обратно без потерь
  assert.equal(loaded.id, 'e1')
  assert.equal(loaded.startedAt, 123)
  assert.equal(loaded.drinks[0].typeId, 'wine')
  assert.deepEqual(loaded.checklist, { water: true })
})

test('P1: loadCustomDrinks отбрасывает битые записи и ограничивает лимит', () => {
  // Вход: валидный, битый и лишние кастомные напитки в localStorage
  const valid = {
    id: 'c1',
    label: 'Морс',
    emoji: CUSTOM_EMOJIS[0],
    standardVolume: 250,
    weight: 1,
  }
  const broken = { id: 'c2', label: '', emoji: CUSTOM_EMOJIS[0], standardVolume: 250, weight: 1 }
  const many = Array.from({ length: MAX_CUSTOM_DRINKS + 5 }, (_, i) => ({
    ...valid,
    id: `c-${i}`,
    label: `Напиток ${i}`,
  }))
  localStorage.setItem('nautro:u1:customDrinks', JSON.stringify([valid, broken, ...many]))

  const loaded = loadCustomDrinks('u1')

  // Ожидаемый результат: битый отброшен, итог не больше MAX_CUSTOM_DRINKS
  assert.equal(loaded.some((d) => d.id === 'c2'), false)
  assert.equal(loaded.some((d) => d.id === 'c1'), true)
  assert.equal(loaded.length, MAX_CUSTOM_DRINKS)
})

test('P1: saveCustomDrinks/loadCustomDrinks roundtrip для валидного напитка', () => {
  // Вход: валидный кастомный напиток
  const drink = makeCustomDrink({ label: 'Квас', emoji: CUSTOM_EMOJIS[1], standardVolume: 500, weight: 1 })
  saveCustomDrinks('u1', [drink])

  const loaded = loadCustomDrinks('u1')

  // Ожидаемый результат: напиток сохранился и читается
  assert.equal(loaded.length, 1)
  assert.equal(loaded[0].label, 'Квас')
  assert.equal(loaded[0].standardVolume, 500)
})
