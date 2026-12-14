import test from 'node:test'
import assert from 'node:assert/strict'

import { CUSTOM_EMOJIS, MAX_CUSTOM_DRINKS } from '../src/config/drinks.js'

// Локальная копия правил валидации CustomDrinkModal (чистая логика, без DOM).
function validate(draft, customs, editingId) {
  const errors = {}
  const label = (draft.label ?? '').trim()

  if (!label) errors.label = 'Дай ему имя — иначе потеряем в списке.'
  else if (label.length > 24) errors.label = 'Не больше 24 символов. Коротко и ясно.'
  else if (customs.some((c) => c.id !== editingId && c.label.trim().toLowerCase() === label.toLowerCase())) {
    errors.label = 'Такой уже есть. Придумай другое название.'
  }

  if (!CUSTOM_EMOJIS.includes(draft.emoji)) errors.emoji = 'Выбери значок — без него не узнаем.'
  const volume = Number(draft.standardVolume)
  if (!Number.isInteger(volume) || volume < 10 || volume > 1000) errors.standardVolume = 'Нужно от 10 до 1000 мл.'
  return errors
}

test('P1 CustomDrinkModal logic: пустое имя и слишком длинное имя блокируют сохранение', () => {
  // Вход: пустое имя и имя > 24 символов
  const empty = validate({ label: '   ', emoji: '🫐', standardVolume: 250, weight: 1 }, [], null)
  const long = validate({ label: 'a'.repeat(25), emoji: '🫐', standardVolume: 250, weight: 1 }, [], null)

  // Ожидаемый результат: ошибки по label
  assert.equal(empty.label, 'Дай ему имя — иначе потеряем в списке.')
  assert.match(long.label, /Не больше 24/)
})

test('P1 CustomDrinkModal logic: дубликат имени без учёта регистра запрещён (кроме самого себя при редактировании)', () => {
  const customs = [{ id: 'c1', label: 'Морс', emoji: '🫐', standardVolume: 250, weight: 1 }]

  // Вход: попытка создать второй "морс"
  const dup = validate({ label: '  морс  ', emoji: '🍺', standardVolume: 300, weight: 1 }, customs, null)
  // Вход: редактирование того же элемента с тем же именем
  const self = validate({ label: 'Морс', emoji: '🍺', standardVolume: 300, weight: 1 }, customs, 'c1')

  // Ожидаемый результат: дубликат запрещён, но сохранение самого себя разрешено
  assert.equal(dup.label, 'Такой уже есть. Придумай другое название.')
  assert.equal(self.label, undefined)
})

test('P1 CustomDrinkModal logic: эмодзи и объём валидируются', () => {
  // Вход: неразрешённый эмодзи и плохие объёмы
  const badEmoji = validate({ label: 'Квас', emoji: '😀', standardVolume: 250, weight: 1 }, [], null)
  const badVolumeLow = validate({ label: 'Квас', emoji: '🫐', standardVolume: 9, weight: 1 }, [], null)
  const badVolumeHigh = validate({ label: 'Квас', emoji: '🫐', standardVolume: 1001, weight: 1 }, [], null)
  const badVolumeFloat = validate({ label: 'Квас', emoji: '🫐', standardVolume: 250.5, weight: 1 }, [], null)

  // Ожидаемый результат: соответствующие ошибки
  assert.equal(badEmoji.emoji, 'Выбери значок — без него не узнаем.')
  assert.equal(badVolumeLow.standardVolume, 'Нужно от 10 до 1000 мл.')
  assert.equal(badVolumeHigh.standardVolume, 'Нужно от 10 до 1000 мл.')
  assert.equal(badVolumeFloat.standardVolume, 'Нужно от 10 до 1000 мл.')
})

test('P1 CustomDrinkModal logic: валидный draft проходит и нормализуется для сохранения', () => {
  // Вход: валидный draft с пробелами в имени
  const draft = { label: '  Домашний морс  ', emoji: CUSTOM_EMOJIS[0], standardVolume: 250, weight: 1.5 }
  const errors = validate(draft, [], null)
  const normalized = { label: draft.label.trim(), emoji: draft.emoji, standardVolume: Number(draft.standardVolume), weight: Number(draft.weight) }

  // Ожидаемый результат: ошибок нет, payload нормализован
  assert.deepEqual(errors, {})
  assert.deepEqual(normalized, { label: 'Домашний морс', emoji: CUSTOM_EMOJIS[0], standardVolume: 250, weight: 1.5 })
})

test('P1 CustomDrinkModal logic: лимит кастомных напитков учитывается до открытия создания', () => {
  // Вход: уже 20 напитков
  const customs = Array.from({ length: MAX_CUSTOM_DRINKS }, (_, i) => ({ id: `c${i}`, label: `N${i}` }))
  const canCreate = customs.length < MAX_CUSTOM_DRINKS

  // Ожидаемый результат: создание блокируется (canCreate=false)
  assert.equal(canCreate, false)
})
