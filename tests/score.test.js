import test from 'node:test'
import assert from 'node:assert/strict'

import {
  drinkScore,
  formatScore,
  pointsLabel,
  portionScore,
  portionScoreForDrink,
  round,
  totalScore,
} from '../src/lib/score.js'
import { getLevel } from '../src/config/levels.js'

test('P0: totalScore считает типовой вечер по формуле (пиво 0.5л + вино 150мл + шот 50мл)', () => {
  // Вход: 3 записи из реестра напитков
  const drinks = [
    { typeId: 'beer', presetKey: 'beer-05', portions: 2 }, // 1 * (500/500) * 2 = 2
    { typeId: 'wine', presetKey: 'wine-150', portions: 1 }, // 1 * (150/150) * 1 = 1
    { typeId: 'shot', presetKey: 'shot-50', portions: 2 }, // 1.5 * (50/50) * 2 = 3
  ]

  const total = totalScore(drinks)

  // Ожидаемый результат: 2 + 1 + 3 = 6 баллов
  assert.equal(total, 6)
  assert.equal(getLevel(total).level, 3)
})

test('P0: дробные объёмы/вес дают стабильный итог и корректный уровень на границе', () => {
  // Вход: кастомный напиток через snapshot (вес 1.5, порция 200мл при стандарте 150мл), 2 порции
  // Балл за порцию = 1.5 * (200/150) = 2; за 2 порции = 4
  const drinks = [
    {
      typeId: 'custom:gone',
      presetKey: 'custom-std',
      portions: 2,
      volume: 200,
      snapshot: { custom: true, label: 'Домашний', emoji: '🍹', weight: 1.5, standardVolume: 150 },
    },
    { typeId: 'beer', presetKey: 'beer-033', portions: 1 }, // 1 * (330/500) = 0.66
  ]

  const total = totalScore(drinks)

  // Ожидаемый результат: 4 + 0.66 = 4.66 (округление до 2 знаков), уровень 2 (граница 3 не достигнута)
  assert.equal(total, 4.66)
  assert.equal(getLevel(total).level, 2)
})

test('P0: getLevel корректно обрабатывает границы и дробные суммы', () => {
  // Вход/ожидание: пары [баллы, ожидаемый уровень]
  const cases = [
    [0, 1],
    [2.9, 1],
    [3, 2],
    [5.67, 2],
    [6, 3],
    [8.9, 3],
    [9, 4],
    [12.99, 4],
    [13, 5],
    [99, 5],
  ]

  for (const [score, expectedLevel] of cases) {
    assert.equal(getLevel(score).level, expectedLevel, `score=${score}`)
  }
})

test('P0: portionScoreForDrink/drinkScore используют snapshot даже если кастомного типа нет в реестре', () => {
  // Вход: запись со snapshot, typeId указывает на удалённый кастомный напиток
  const drink = {
    typeId: 'custom:deleted-123',
    presetKey: 'custom-std',
    portions: 3,
    volume: 250,
    snapshot: { custom: true, label: 'Морс', emoji: '🫐', weight: 1, standardVolume: 250 },
  }

  // Ожидаемый результат: баллы считаются по snapshot (1 * 250/250 * 3 = 3), а не теряются
  assert.equal(portionScoreForDrink(drink), 1)
  assert.equal(drinkScore(drink), 3)
})

test('P0: неизвестный напиток без snapshot не даёт NaN в totalScore', () => {
  // Вход: битая запись без snapshot и с неизвестным typeId + валидная запись
  const drinks = [
    { typeId: 'unknown', presetKey: 'x', portions: 2 },
    { typeId: 'beer', presetKey: 'beer-05', portions: 1 },
  ]

  const total = totalScore(drinks)

  // Ожидаемый результат: битая запись даёт 0, валидная считается; итог 1 без NaN
  assert.equal(Number.isNaN(total), false)
  assert.equal(total, 1)
})

test('P1: формат баллов и склонения pointsLabel', () => {
  // Вход/ожидание: проверка русской запятой и склонений
  assert.equal(formatScore(0.66), '0,66')
  assert.equal(pointsLabel(0.66), '0,66 балла')
  assert.equal(pointsLabel(1), '1 балл')
  assert.equal(pointsLabel(2), '2 балла')
  assert.equal(pointsLabel(5), '5 баллов')
  assert.equal(pointsLabel(21), '21 балл')
})

test('P1: portionScore возвращает 0 для неизвестного пресета (защитный случай)', () => {
  // Вход: несуществующий preset
  assert.equal(portionScore('beer', 'nope'), 0)
  assert.equal(round(1.005, 2), 1.01)
})
