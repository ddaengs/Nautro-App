// Напитки, их стандартные порции и «вес» в баллах.
// Баллы за порцию = scorePerStandard * (объём пресета / standardVolume) * количество.
// Правьте этот файл, чтобы менять ассортимент и веса.

export const MAX_PORTIONS = 20
export const MAX_CUSTOM_DRINKS = 20
export const MAX_CUSTOM_LABEL_LENGTH = 24

// Готовый набор значков для своих напитков: ручной ввод эмодзи не поддерживается.
export const CUSTOM_EMOJIS = [
  '🍺',
  '🍷',
  '🥂',
  '🍸',
  '🥃',
  '🍹',
  '🥤',
  '🧃',
  '☕',
  '🍵',
  '🫗',
  '🫐',
]

export const WEIGHT_OPTIONS = [
  { value: 1, label: 'Лёгкий', hint: '1 балл. Почти вода, просто с настроением.' },
  { value: 1.5, label: 'Средний', hint: '1,5 балла. Уже чувствуется характер.' },
  { value: 2, label: 'Жёсткий', hint: '2 балла. Утром поговорим.' },
]

export const weightHint = (weight) =>
  WEIGHT_OPTIONS.find((option) => option.value === weight)?.hint ?? ''

export const DRINK_TYPES = [
  {
    id: 'beer',
    label: 'Пиво',
    emoji: '🍺',
    unit: 'мл',
    standardVolume: 500,
    scorePerStandard: 1,
    presets: [
      { key: 'beer-033', label: '0,33 л', volume: 330 },
      { key: 'beer-05', label: '0,5 л', volume: 500 },
      { key: 'beer-07', label: '0,7 л', volume: 700 },
    ],
  },
  {
    id: 'wine',
    label: 'Вино',
    emoji: '🍷',
    unit: 'мл',
    standardVolume: 150,
    scorePerStandard: 1,
    presets: [
      { key: 'wine-150', label: '150 мл', volume: 150 },
      { key: 'wine-250', label: '250 мл', volume: 250 },
    ],
  },
  {
    id: 'champagne',
    label: 'Шампанское',
    emoji: '🥂',
    unit: 'мл',
    standardVolume: 150,
    scorePerStandard: 1,
    presets: [
      { key: 'champagne-150', label: '150 мл', volume: 150 },
      { key: 'champagne-200', label: '200 мл', volume: 200 },
    ],
  },
  {
    id: 'cocktail',
    label: 'Коктейль',
    emoji: '🍹',
    unit: 'шт.',
    standardVolume: 1,
    scorePerStandard: 1.5,
    presets: [{ key: 'cocktail-1', label: '1 шт.', volume: 1 }],
  },
  {
    id: 'shot',
    label: 'Шот / крепкое',
    emoji: '🥃',
    unit: 'мл',
    standardVolume: 50,
    scorePerStandard: 1.5,
    presets: [
      { key: 'shot-50', label: '50 мл', volume: 50 },
      { key: 'shot-100', label: '100 мл', volume: 100 },
    ],
  },
]

// Свои напитки живут в localStorage и регистрируются при загрузке профиля.
// Реестр нужен, чтобы существующие экраны искали их так же, как стандартные.
let registeredCustoms = []

export const customTypeId = (customId) => `custom:${customId}`

export function customType(custom) {
  return {
    id: customTypeId(custom.id),
    customId: custom.id,
    label: custom.label,
    emoji: custom.emoji,
    unit: 'мл',
    standardVolume: custom.standardVolume,
    scorePerStandard: custom.weight,
    custom: true,
    presets: [
      { key: 'custom-std', label: `${custom.standardVolume} мл`, volume: custom.standardVolume },
    ],
  }
}

export function registerCustomDrinks(list = []) {
  registeredCustoms = list.map(customType)
}

export function getAllDrinkTypes() {
  return [...DRINK_TYPES, ...registeredCustoms]
}

export const getDrinkType = (typeId) => getAllDrinkTypes().find((t) => t.id === typeId)

export const getPreset = (typeId, presetKey) =>
  getDrinkType(typeId)?.presets.find((p) => p.key === presetKey)

// Снимок в записи напитка: удаление своего напитка не ломает вечер и историю.
export const makeCustomSnapshot = (custom) => ({
  label: custom.label,
  emoji: custom.emoji,
  weight: custom.weight,
  standardVolume: custom.standardVolume,
  custom: true,
})

// Единая точка отображения напитка: снимок важнее реестра, если напиток удалён.
export function drinkInfo(drink) {
  const snapshot = drink?.snapshot
  if (snapshot?.custom) {
    return {
      emoji: snapshot.emoji ?? '🥤',
      label: snapshot.label ?? 'Напиток',
      portionLabel: `${snapshot.standardVolume} мл`,
      custom: true,
    }
  }
  const type = getDrinkType(drink?.typeId)
  const preset = type && getPreset(drink.typeId, drink.presetKey)
  return {
    emoji: type?.emoji ?? '🥤',
    label: type?.label ?? 'Напиток',
    portionLabel: preset?.label ?? 'порция',
    custom: Boolean(type?.custom),
  }
}
