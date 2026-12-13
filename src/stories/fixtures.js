import { drinkInfo } from '../config/drinks.js'
import { createEvening } from '../lib/storage.js'

// Фиксированное время, чтобы истории выглядели одинаково при каждом открытии.
export const AT = new Date('2026-11-11T21:40:00+03:00').getTime()

export const drink = (id, typeId, presetKey, portions, minutesAgo = 0) => ({
  id,
  typeId,
  presetKey,
  portions,
  addedAt: AT - minutesAgo * 60 * 1000,
})

export const DRINKS = {
  empty: [],
  level1: [drink('beer-1', 'beer', 'beer-05', 2, 26)],
  level2: [drink('beer-2', 'beer', 'beer-05', 4, 40)],
  level3: [
    drink('beer-3', 'beer', 'beer-05', 4, 55),
    drink('wine-3', 'wine', 'wine-250', 2, 30),
  ],
  level4: [drink('shot-4', 'shot', 'shot-50', 6, 50)],
  level5: [
    drink('beer-5', 'beer', 'beer-05', 4, 60),
    drink('wine-5', 'wine', 'wine-250', 2, 35),
    drink('shot-5', 'shot', 'shot-50', 6, 20),
  ],
}

export const makeEvening = (drinks = [], checklist = {}) => ({
  ...createEvening(),
  id: 'story-evening',
  startedAt: AT - 90 * 60 * 1000,
  drinks,
  checklist,
})

export const drinkLabel = (item) => {
  const info = drinkInfo(item)
  return `${info.label} · ${info.portionLabel} × ${item.portions}`
}

export const entriesLabel = (count) => {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} записей`
  if (last === 1) return `${count} запись`
  if (last >= 2 && last <= 4) return `${count} записи`
  return `${count} записей`
}
