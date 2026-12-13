// Хранение данных: привязано к userId. Ключи с префиксом «nautro:{userId}:...».
// Старый ключ 'nautro.evening.v1' читается только при миграции и не используется.

const newId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`

// Чек-лист раньше хранился с id вида l1-water. Оставляем старые отметки,
// переводя их на стабильные slug-ключи.
const LEGACY_CHECKLIST_ID = /^l\d+-(.+)$/

function normalizeChecklist(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const checklist = {}
  for (const [key, checked] of Object.entries(value)) {
    if (!checked) continue
    const legacy = LEGACY_CHECKLIST_ID.exec(key)
    checklist[legacy ? legacy[1] : key] = true
  }
  return checklist
}

// ── Sanitization ──────────────────────────────────────────────────────────

import {
  CUSTOM_EMOJIS,
  MAX_CUSTOM_DRINKS,
  MAX_CUSTOM_LABEL_LENGTH,
  WEIGHT_OPTIONS,
  getDrinkType,
} from '../config/drinks.js'

function validPortions(drink) {
  const portions = typeof drink.portions === 'number' ? Math.round(drink.portions) : NaN
  return Number.isFinite(portions) && portions >= 1 && portions <= 20
}

function validSnapshot(snapshot) {
  if (!snapshot || snapshot.custom !== true) return false
  if (typeof snapshot.label !== 'string' || !snapshot.label.trim()) return false
  if (snapshot.label.length > MAX_CUSTOM_LABEL_LENGTH) return false
  if (!CUSTOM_EMOJIS.includes(snapshot.emoji)) return false
  if (!WEIGHT_OPTIONS.some((option) => option.value === snapshot.weight)) return false
  return Number.isInteger(snapshot.standardVolume) && snapshot.standardVolume >= 10 && snapshot.standardVolume <= 1000
}

function sanitizeDrink(drink) {
  if (!drink || typeof drink !== 'object') return false
  if (!validPortions(drink)) return false
  // Снимок своего напитка достаточно сам по себе — оригинал мог быть удалён.
  if (drink.snapshot) return validSnapshot(drink.snapshot)
  const type = getDrinkType(drink.typeId)
  if (!type) return false
  if (!drink.presetKey) return false
  return true
}

function sanitizeCustomDrink(custom) {
  if (!custom || typeof custom !== 'object') return false
  if (typeof custom.id !== 'string' || !custom.id) return false
  if (typeof custom.label !== 'string' || !custom.label.trim()) return false
  if (custom.label.length > MAX_CUSTOM_LABEL_LENGTH) return false
  if (!CUSTOM_EMOJIS.includes(custom.emoji)) return false
  if (!WEIGHT_OPTIONS.some((option) => option.value === custom.weight)) return false
  return Number.isInteger(custom.standardVolume) && custom.standardVolume >= 10 && custom.standardVolume <= 1000
}

// ── Storage keys (per-user) ──────────────────────────────────────────────

export function eveningKey(userId) {
  return `nautro:${userId}:evening`
}

export function historyKey(userId) {
  return `nautro:${userId}:history`
}

export function customDrinksKey(userId) {
  return `nautro:${userId}:customDrinks`
}

// ── Evening CRUD ─────────────────────────────────────────────────────────

export function createEvening() {
  return {
    id: newId(),
    startedAt: Date.now(),
    finishedAt: null,
    drinks: [],
    checklist: {},
  }
}

function loadRaw(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.drinks)) return null
    // Sanitize: keep only known drink types, valid presets, integer portions 1–20
    const drinks = parsed.drinks.filter(sanitizeDrink)
    return {
      ...createEvening(),
      ...parsed,
      drinks,
      checklist: normalizeChecklist(parsed.checklist),
      finishedAt: typeof parsed.finishedAt === 'number' ? parsed.finishedAt : null,
    }
  } catch {
    // битый JSON → пустой вечер, не падаем
    return null
  }
}

export function loadEvening(userId) {
  return loadRaw(eveningKey(userId))
}

export function saveEvening(userId, evening) {
  try {
    localStorage.setItem(eveningKey(userId), JSON.stringify(evening))
  } catch {
    // квота / приватный режим — молча продолжаем
  }
}

export function addDrink(evening, drink) {
  return { ...evening, drinks: [...evening.drinks, { ...drink, id: newId() }] }
}

export function removeDrink(evening, drinkId) {
  return { ...evening, drinks: evening.drinks.filter((d) => d.id !== drinkId) }
}

export function toggleChecklistItem(evening, itemId) {
  const checklist = { ...evening.checklist }
  if (checklist[itemId]) delete checklist[itemId]
  else checklist[itemId] = true
  return { ...evening, checklist }
}

// ── Свои напитки (per-user) ──────────────────────────────────────────────

export function makeCustomDrink({ label, emoji, standardVolume, weight }) {
  return {
    id: newId(),
    label: label.trim(),
    emoji,
    standardVolume,
    weight,
  }
}

export function loadCustomDrinks(userId) {
  try {
    const raw = localStorage.getItem(customDrinksKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(sanitizeCustomDrink).slice(0, MAX_CUSTOM_DRINKS)
  } catch {
    return []
  }
}

export function saveCustomDrinks(userId, customs) {
  try {
    localStorage.setItem(customDrinksKey(userId), JSON.stringify(customs))
  } catch {
    // квота / приватный режим — молча продолжаем
  }
}

// ── History CRUD ──────────────────────────────────────────────────────────

/**
 * Завершить вечер: снимок в историю.
 * @returns { { id, startedAt, finishedAt, drinks, score, level } }
 */
export function finishEvening(evening, score, level) {
  const record = {
    id: newId(),
    startedAt: evening.startedAt,
    finishedAt: Date.now(),
    drinks: evening.drinks.map((d) => ({
      ...d,
      snapshot: d.snapshot ? { ...d.snapshot } : undefined,
    })),
    score,
    level,
  }
  return record
}

export function loadHistory(userId) {
  try {
    const raw = localStorage.getItem(historyKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveHistory(userId, history) {
  try {
    localStorage.setItem(historyKey(userId), JSON.stringify(history))
  } catch {
    // квота — молча
  }
}

export function addToHistory(userId, record) {
  const history = loadHistory(userId)
  history.unshift(record) // новые сверху
  saveHistory(userId, history)
}

export function removeFromHistory(userId, recordId) {
  const history = loadHistory(userId).filter((r) => r.id !== recordId)
  saveHistory(userId, history)
}

/** Удалить все записи истории пользователя. */
export function clearHistory(userId) {
  saveHistory(userId, [])
}
