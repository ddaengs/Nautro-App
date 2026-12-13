// Единый слой доступа к данным.
//
// Экраны и компоненты не знают, где лежат данные. Они вызывают функции отсюда.
// Внутри два бэкенда:
//   * Supabase — если заданы VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY;
//   * localStorage — иначе, чтобы приложение запускалось без облака.
//
// Чистые операции над вечером (добавить напиток, отметить чек-лист) остаются
// синхронными: это состояние React. Сохранение — асинхронное.

import { MAX_CUSTOM_DRINKS } from '../config/drinks.js'
import { isSupabaseConfigured, supabase } from './supabase.js'
import * as local from './storage.js'

// Чистые операции — без сети и без localStorage.
export const {
  addDrink,
  createEvening,
  makeCustomDrink,
  removeDrink,
  toggleChecklistItem,
} = local

// ── Преобразование строк БД ↔ объекты приложения ─────────────────────────

function toMs(value) {
  if (value == null) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const time = Date.parse(value)
  return Number.isFinite(time) ? time : null
}

function toIso(value) {
  if (value == null) return null
  const ms = typeof value === 'number' ? value : Date.parse(value)
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null
}

function rowToEvening(row) {
  const checklist =
    row.checklist && typeof row.checklist === 'object' && !Array.isArray(row.checklist)
      ? row.checklist
      : {}

  return {
    id: row.id,
    startedAt: toMs(row.started_at) ?? Date.now(),
    finishedAt: toMs(row.finished_at),
    drinks: Array.isArray(row.drinks) ? row.drinks : [],
    checklist,
    score: row.score == null ? undefined : Number(row.score),
    level: row.level == null ? undefined : Number(row.level),
    levelEmoji: row.level_emoji ?? undefined,
    levelTitle: row.level_title ?? undefined,
  }
}

function rowToHistory(row) {
  const evening = rowToEvening(row)
  return {
    id: evening.id,
    startedAt: evening.startedAt,
    finishedAt: evening.finishedAt,
    drinks: evening.drinks,
    score: evening.score ?? 0,
    level: evening.level ?? 1,
    levelEmoji: evening.levelEmoji,
    levelTitle: evening.levelTitle,
  }
}

function rowToCustomDrink(row) {
  return {
    id: row.id,
    label: row.label,
    emoji: row.emoji,
    standardVolume: row.standard_volume,
    weight: Number(row.weight),
  }
}

function eveningToRow(userId, evening) {
  return {
    id: evening.id,
    user_id: userId,
    started_at: toIso(evening.startedAt) ?? new Date().toISOString(),
    finished_at: toIso(evening.finishedAt),
    drinks: evening.drinks ?? [],
    checklist: evening.checklist ?? {},
    score: evening.score ?? null,
    level: evening.level ?? null,
    level_emoji: evening.levelEmoji ?? null,
    level_title: evening.levelTitle ?? null,
  }
}

function customDrinkToRow(userId, custom) {
  return {
    id: custom.id,
    user_id: userId,
    label: custom.label,
    emoji: custom.emoji,
    standard_volume: custom.standardVolume,
    weight: custom.weight,
  }
}

function fail(context, error) {
  console.error(`[nautro db] ${context}`, error)
  throw error
}

// Записи вечера выполняем по очереди на пользователя. Иначе отложенное
// сохранение может прийти позже завершения вечера и перезаписать снимок.
const eveningWriteQueues = new Map()

function queueEveningWrite(userId, task) {
  const previous = eveningWriteQueues.get(userId) ?? Promise.resolve()
  const next = previous.catch(() => {}).then(task)
  eveningWriteQueues.set(userId, next)

  const cleanup = () => {
    if (eveningWriteQueues.get(userId) === next) eveningWriteQueues.delete(userId)
  }
  next.then(cleanup, cleanup)

  return next
}

// ── Загрузка ──────────────────────────────────────────────────────────────

/**
 * Загрузить рабочий набор пользователя.
 * @returns {Promise<{ evening: Evening, history: HistoryRecord[], customDrinks: CustomDrink[] }>}
 */
export async function loadWorkspace(userId) {
  if (!isSupabaseConfigured) {
    return {
      evening: local.loadEvening(userId) ?? local.createEvening(),
      history: local.loadHistory(userId),
      customDrinks: local.loadCustomDrinks(userId),
    }
  }

  const [eveningsResult, customResult] = await Promise.all([
    supabase
      .from('evenings')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('custom_drinks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
  ])

  if (eveningsResult.error) fail('load evenings', eveningsResult.error)
  if (customResult.error) fail('load custom drinks', customResult.error)

  const rows = eveningsResult.data ?? []
  const current = rows[0] ?? null

  return {
    // Текущий экран показывает последний вечер, даже если он уже завершён:
    // так сохраняется состояние «вечер завершён» после перезагрузки.
    evening: current ? rowToEvening(current) : local.createEvening(),
    history: rows.filter((row) => row.finished_at).map(rowToHistory),
    customDrinks: (customResult.data ?? []).map(rowToCustomDrink),
  }
}

// ── Вечер ─────────────────────────────────────────────────────────────────

/** Сохранить текущее состояние вечера. */
export async function saveEvening(userId, evening) {
  if (!isSupabaseConfigured) {
    local.saveEvening(userId, evening)
    return
  }

  return queueEveningWrite(userId, async () => {
    const { error } = await supabase
      .from('evenings')
      .upsert(eveningToRow(userId, evening), { onConflict: 'id' })
    if (error) fail('save evening', error)
  })
}

/**
 * Завершить вечер и вернуть запись истории.
 * В Supabase это та же строка: finished_at + снимок score/level.
 */
export async function finishEvening(userId, evening, score, level) {
  const finishedAt = Date.now()

  if (!isSupabaseConfigured) {
    const record = local.finishEvening(evening, score, level.level)
    record.levelEmoji = level.emoji
    record.levelTitle = level.title
    local.addToHistory(userId, record)
    local.saveEvening(userId, { ...evening, finishedAt: record.finishedAt })
    return record
  }

  const row = {
    ...eveningToRow(userId, {
      ...evening,
      finishedAt,
      score,
      level: level.level,
      levelEmoji: level.emoji,
      levelTitle: level.title,
    }),
  }

  return queueEveningWrite(userId, async () => {
    const { data, error } = await supabase
      .from('evenings')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single()
    if (error) fail('finish evening', error)

    return rowToHistory(data)
  })
}

/** Удалить запись истории (в Supabase — строку вечера). */
export async function deleteEvening(userId, recordId) {
  if (!isSupabaseConfigured) {
    local.removeFromHistory(userId, recordId)
    return
  }

  return queueEveningWrite(userId, async () => {
    const { error } = await supabase
      .from('evenings')
      .delete()
      .eq('id', recordId)
      .eq('user_id', userId)
    if (error) fail('delete evening', error)
  })
}

/**
 * Очистить историю.
 * @returns {Promise<string[]>} id удалённых строк (нужно, если текущий вечер
 * тоже был в истории).
 */
export async function clearHistory(userId) {
  if (!isSupabaseConfigured) {
    local.clearHistory(userId)
    return []
  }

  const { data, error } = await supabase
    .from('evenings')
    .delete()
    .eq('user_id', userId)
    .not('finished_at', 'is', null)
    .select('id')
  if (error) fail('clear history', error)
  return (data ?? []).map((row) => row.id)
}

// ── Свои напитки ──────────────────────────────────────────────────────────

/** Создать или обновить свой напиток. */
export async function saveCustomDrink(userId, custom) {
  if (!isSupabaseConfigured) {
    const list = local.loadCustomDrinks(userId)
    const exists = list.some((item) => item.id === custom.id)
    const next = exists
      ? list.map((item) => (item.id === custom.id ? custom : item))
      : [...list, custom].slice(0, MAX_CUSTOM_DRINKS)
    local.saveCustomDrinks(userId, next)
    return
  }

  const { error } = await supabase
    .from('custom_drinks')
    .upsert(customDrinkToRow(userId, custom), { onConflict: 'id' })
  if (error) fail('save custom drink', error)
}

/** Удалить свой напиток. */
export async function deleteCustomDrink(userId, customId) {
  if (!isSupabaseConfigured) {
    const next = local.loadCustomDrinks(userId).filter((item) => item.id !== customId)
    local.saveCustomDrinks(userId, next)
    return
  }

  const { error } = await supabase
    .from('custom_drinks')
    .delete()
    .eq('id', customId)
    .eq('user_id', userId)
  if (error) fail('delete custom drink', error)
}
