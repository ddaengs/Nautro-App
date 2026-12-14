import test from 'node:test'
import assert from 'node:assert/strict'

import { getDrinkType, makeCustomSnapshot } from '../src/config/drinks.js'
import { pointsLabel, portionScoreForDrink, round } from '../src/lib/score.js'

// Локальная логика, зеркалящая валидацию DrinkForm (без DOM/React).
function validatePortions(raw) {
  const count = Number(raw)
  if (!Number.isInteger(count) || count < 1) return 'Количество — целое число, минимум 1.'
  if (count > 20) return 'Максимум 20 порций за одну запись.'
  return null
}

test('P1 DrinkForm logic: валидация количества отклоняет пустое/0/дробь/отрицательное/>20', () => {
  // Вход: невалидные значения количества
  const invalid = ['', 0, -1, 1.5, 21, 999]

  for (const value of invalid) {
    // Ожидаемый результат: есть сообщение об ошибке, submit должен быть заблокирован
    assert.equal(typeof validatePortions(value), 'string', `value=${String(value)}`)
  }
})

test('P1 DrinkForm logic: валидное количество принимается (границы 1 и 20)', () => {
  // Вход: граничные валидные значения
  // Ожидаемый результат: ошибок нет
  assert.equal(validatePortions(1), null)
  assert.equal(validatePortions(20), null)
})

test('P1 DrinkForm logic: payload обычного напитка содержит typeId/presetKey/portions/addedAt', () => {
  // Вход: выбран пиво 0.5л, 2 порции
  const type = getDrinkType('beer')
  const preset = type.presets.find((p) => p.key === 'beer-05')
  const portions = 2
  const addedAt = 123456789
  const drink = { typeId: type.id, presetKey: preset.key, portions, addedAt }

  // Ожидаемый результат: payload корректен и даёт ожидаемый preview/score
  assert.deepEqual(drink, { typeId: 'beer', presetKey: 'beer-05', portions: 2, addedAt: 123456789 })
  assert.equal(pointsLabel(round(portionScoreForDrink({ typeId: drink.typeId, presetKey: drink.presetKey }) * portions, 2)), '2 балла')
})

test('P1 DrinkForm logic: payload кастомного напитка включает snapshot и volume', () => {
  // Вход: кастомный напиток "Морс" 250мл, вес 1, 3 порции
  const custom = { id: 'c1', label: 'Морс', emoji: '🫐', standardVolume: 250, weight: 1 }
  const drink = {
    typeId: `custom:${custom.id}`,
    presetKey: 'custom-std',
    portions: 3,
    addedAt: 100,
    volume: custom.standardVolume,
    snapshot: makeCustomSnapshot(custom),
  }

  // Ожидаемый результат: snapshot фиксирует параметры; score считается даже без реестра
  assert.equal(drink.volume, 250)
  assert.deepEqual(drink.snapshot, { label: 'Морс', emoji: '🫐', weight: 1, standardVolume: 250, custom: true })
  assert.equal(round(portionScoreForDrink(drink) * drink.portions, 2), 3)
})
