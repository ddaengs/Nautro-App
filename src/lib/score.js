import { getDrinkType, getPreset } from '../config/drinks.js'

export const round = (value, digits = 2) => {
  const factor = 10 ** digits
  // epsilon компенсирует двоичное представление (например 1.005 * 100).
  return Math.round((value + Number.EPSILON) * factor) / factor
}

// Баллы за одну порцию выбранного пресета.
export function portionScore(typeId, presetKey) {
  const type = getDrinkType(typeId)
  const preset = getPreset(typeId, presetKey)
  if (!type || !preset) return 0
  return type.scorePerStandard * (preset.volume / type.standardVolume)
}

// Параметры порции: для своих напитков берём снимок, для остальных — реестр.
// Снимок работает и после удаления своего напитка из списка.
export function portionValues(drink) {
  const snapshot = drink?.snapshot
  if (snapshot?.custom) {
    const weight = Number(snapshot.weight)
    const standardVolume = Number(snapshot.standardVolume)
    const volume = Number(drink.volume ?? standardVolume)
    if (![weight, standardVolume, volume].every(Number.isFinite) || standardVolume <= 0) return null
    return { weight, volume, standardVolume }
  }
  const type = getDrinkType(drink?.typeId)
  const preset = type && getPreset(drink.typeId, drink.presetKey)
  if (!type || !preset || !preset.volume) return null
  return {
    weight: type.scorePerStandard,
    volume: preset.volume,
    standardVolume: type.standardVolume,
  }
}

// Баллы за одну порцию с учётом снимка своего напитка.
export function portionScoreForDrink(drink) {
  const values = portionValues(drink)
  if (!values) return 0
  return values.weight * (values.volume / values.standardVolume)
}

// Баллы за запись целиком: порция * количество.
export function drinkScore(drink) {
  return round(portionScoreForDrink(drink) * drink.portions, 2)
}

// Сумма баллов за вечер.
export function totalScore(drinks = []) {
  return round(drinks.reduce((sum, drink) => sum + drinkScore(drink), 0), 2)
}

// Числа показываем по-русски: с запятой вместо точки.
export const formatScore = (score) => {
  const text = Number.isInteger(score) ? String(score) : round(score, 2).toFixed(2).replace(/0$/, '')
  return text.replace('.', ',')
}

// «1 балл», «2 балла», «5 баллов», «0,66 балла».
export const pointsLabel = (score) => {
  const formatted = formatScore(score)
  if (!Number.isInteger(score)) return `${formatted} балла`

  const lastTwo = score % 100
  const last = score % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${formatted} баллов`
  if (last === 1) return `${formatted} балл`
  if (last >= 2 && last <= 4) return `${formatted} балла`
  return `${formatted} баллов`
}
