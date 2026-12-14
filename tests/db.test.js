import test from 'node:test'
import assert from 'node:assert/strict'

import { installLocalStorageMock } from './helpers/localStorage.js'
import { loadDbWithMock } from './helpers/loadDb.js'

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function makeSupabaseMock(handler) {
  const calls = []
  function makeQuery(table) {
    const ctx = { table, op: null, args: [], filters: [], orders: [], selectArgs: null, single: false }
    const q = {
      select(...args) {
        if (!ctx.op) ctx.op = 'select'
        ctx.selectArgs = args
        return q
      },
      eq(...args) {
        ctx.filters.push(['eq', ...args])
        return q
      },
      not(...args) {
        ctx.filters.push(['not', ...args])
        return q
      },
      order(...args) {
        ctx.orders.push(args)
        return q
      },
      upsert(...args) {
        ctx.op = 'upsert'
        ctx.args = args
        return q
      },
      delete(...args) {
        ctx.op = 'delete'
        ctx.args = args
        return q
      },
      single() {
        ctx.single = true
        return q
      },
      then(resolve, reject) {
        calls.push(ctx)
        return Promise.resolve(handler(ctx)).then(resolve, reject)
      },
    }
    return q
  }
  return { from: (table) => makeQuery(table), calls }
}

test('P0 db (local): loadWorkspace возвращает новый вечер и пустые history/customDrinks при отсутствии данных', async () => {
  installLocalStorageMock()
  const { db, close } = await loadDbWithMock({ isSupabaseConfigured: false })
  try {
    // Вход/действие: пустой localStorage, пользователь без сохранённых данных
    const workspace = await db.loadWorkspace('u1')

    // Ожидаемый результат: валидный новый вечер + пустые коллекции
    assert.equal(typeof workspace.evening.id, 'string')
    assert.equal(workspace.evening.finishedAt, null)
    assert.deepEqual(workspace.evening.drinks, [])
    assert.deepEqual(workspace.evening.checklist, {})
    assert.deepEqual(workspace.history, [])
    assert.deepEqual(workspace.customDrinks, [])
    assert.ok(Number.isFinite(workspace.evening.startedAt))
  } finally {
    await close()
  }
})

test('P0 db (supabase mock): loadWorkspace маппит строки, берёт последний вечер и фильтрует историю', async () => {
  installLocalStorageMock()
  const supabase = makeSupabaseMock((ctx) => {
    if (ctx.table === 'evenings' && ctx.op === 'select') {
      return {
        data: [
          {
            id: 'e-current',
            user_id: 'u1',
            started_at: '2026-05-10T20:00:00.000Z',
            finished_at: null,
            drinks: [{ id: 'd1', typeId: 'beer', presetKey: 'beer-05', portions: 1 }],
            checklist: { water: true },
            score: null,
            level: null,
            level_emoji: null,
            level_title: null,
          },
          {
            id: 'e-old',
            user_id: 'u1',
            started_at: '2026-05-09T20:00:00.000Z',
            finished_at: '2026-05-09T23:00:00.000Z',
            drinks: [{ id: 'd2', typeId: 'wine', presetKey: 'wine-150', portions: 2 }],
            checklist: {},
            score: 2,
            level: 1,
            level_emoji: '🥒',
            level_title: 'Огурчик',
          },
        ],
        error: null,
      }
    }
    if (ctx.table === 'custom_drinks' && ctx.op === 'select') {
      return {
        data: [
          { id: 'c1', user_id: 'u1', label: 'Морс', emoji: '🫐', standard_volume: 250, weight: 1 },
        ],
        error: null,
      }
    }
    throw new Error(`Unexpected query: ${ctx.table} ${ctx.op}`)
  })

  const { db, close } = await loadDbWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход/действие: Supabase возвращает 2 вечера (текущий + завершённый) и 1 кастомный напиток
    const workspace = await db.loadWorkspace('u1')

    // Ожидаемый результат: evening = первая (последняя по времени) строка; history только завершённые; customDrinks замаплены
    assert.equal(workspace.evening.id, 'e-current')
    assert.equal(workspace.evening.finishedAt, null)
    assert.equal(workspace.evening.drinks[0].typeId, 'beer')
    assert.deepEqual(workspace.evening.checklist, { water: true })

    assert.equal(workspace.history.length, 1)
    assert.equal(workspace.history[0].id, 'e-old')
    assert.equal(workspace.history[0].score, 2)
    assert.equal(workspace.history[0].level, 1)
    assert.equal(workspace.history[0].levelEmoji, '🥒')
    assert.equal(workspace.history[0].levelTitle, 'Огурчик')
    assert.equal(workspace.history[0].finishedAt, Date.parse('2026-05-09T23:00:00.000Z'))

    assert.deepEqual(workspace.customDrinks, [
      { id: 'c1', label: 'Морс', emoji: '🫐', standardVolume: 250, weight: 1 },
    ])
  } finally {
    await close()
  }
})

test('P0 db (supabase mock): finishEvening сохраняет snapshot той же строкой и возвращает history record', async () => {
  installLocalStorageMock()
  const supabase = makeSupabaseMock((ctx) => {
    if (ctx.table === 'evenings' && ctx.op === 'upsert') {
      const row = ctx.args[0]
      return {
        data: {
          ...row,
          created_at: '2026-05-10T20:00:00.000Z',
        },
        error: null,
      }
    }
    throw new Error(`Unexpected query: ${ctx.table} ${ctx.op}`)
  })

  const { db, close } = await loadDbWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход/действие: завершить вечер с баллом 4.66 и уровнем 2
    const evening = {
      id: 'e1',
      startedAt: 1000,
      finishedAt: null,
      drinks: [{ id: 'd1', typeId: 'wine', presetKey: 'wine-150', portions: 1 }],
      checklist: { water: true },
    }
    const level = { level: 2, emoji: '☁️', title: 'Лёгкая дымка' }
    const record = await db.finishEvening('u1', evening, 4.66, level)

    // Ожидаемый результат: upsert по той же строке (id тот же), finished_at/score/level сохранены, вернулась history record
    const upsert = supabase.calls.find((c) => c.op === 'upsert')
    assert.ok(upsert)
    assert.equal(upsert.args[0].id, 'e1')
    assert.equal(upsert.args[0].user_id, 'u1')
    assert.equal(upsert.args[0].score, 4.66)
    assert.equal(upsert.args[0].level, 2)
    assert.equal(upsert.args[0].level_emoji, '☁️')
    assert.equal(upsert.args[0].level_title, 'Лёгкая дымка')
    assert.ok(typeof upsert.args[0].finished_at === 'string')
    assert.equal(upsert.single, true)

    assert.equal(record.id, 'e1')
    assert.equal(record.score, 4.66)
    assert.equal(record.level, 2)
    assert.equal(record.levelEmoji, '☁️')
    assert.equal(record.levelTitle, 'Лёгкая дымка')
    assert.ok(Number.isFinite(record.finishedAt))
  } finally {
    await close()
  }
})

test('P0 db (supabase mock): clearHistory удаляет только завершённые вечера и возвращает их id', async () => {
  installLocalStorageMock()
  const supabase = makeSupabaseMock((ctx) => {
    if (ctx.table === 'evenings' && ctx.op === 'delete') {
      return { data: [{ id: 'e-old-1' }, { id: 'e-old-2' }], error: null }
    }
    throw new Error(`Unexpected query: ${ctx.table} ${ctx.op}`)
  })

  const { db, close } = await loadDbWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход/действие: очистить историю пользователя
    const deletedIds = await db.clearHistory('u1')

    // Ожидаемый результат: delete по user_id + not finished_at is null + select id; возвращены id удалённых строк
    const del = supabase.calls.find((c) => c.op === 'delete')
    assert.ok(del)
    assert.deepEqual(del.filters, [
      ['eq', 'user_id', 'u1'],
      ['not', 'finished_at', 'is', null],
    ])
    assert.deepEqual(del.selectArgs, ['id'])
    assert.deepEqual(deletedIds, ['e-old-1', 'e-old-2'])
  } finally {
    await close()
  }
})

test('P0 db (supabase mock): очередь записи сериализует save и finish (поздний save не перезаписывает finish)', async () => {
  installLocalStorageMock()
  const firstSave = deferred()
  const callOrder = []
  let upsertCount = 0

  const supabase = makeSupabaseMock((ctx) => {
    if (ctx.table === 'evenings' && ctx.op === 'upsert') {
      upsertCount += 1
      const n = upsertCount
      const row = ctx.args[0]
      callOrder.push(`start:${n}:${row.finished_at ? 'finish' : 'save'}`)

      const result = {
        data: { ...row, created_at: '2026-05-10T20:00:00.000Z' },
        error: null,
      }

      if (n === 1) {
        return firstSave.promise.then(() => {
          callOrder.push(`end:${n}:save`)
          return result
        })
      }

      callOrder.push(`end:${n}:finish`)
      return result
    }
    throw new Error(`Unexpected query: ${ctx.table} ${ctx.op}`)
  })

  const { db, close } = await loadDbWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход/действие: запустить saveEvening (зависнет) и сразу finishEvening
    const evening = { id: 'e1', startedAt: 1000, finishedAt: null, drinks: [], checklist: {} }
    const savePromise = db.saveEvening('u1', evening)
    const finishPromise = db.finishEvening('u1', evening, 1, { level: 1, emoji: '🥒', title: 'Огурчик' })

    // Ожидаемый результат: пока первый save не завершён, finish не стартовал
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.deepEqual(callOrder, ['start:1:save'])

    firstSave.resolve()
    const record = await finishPromise
    await savePromise

    // Ожидаемый результат: finish выполнился после save и сохранил finished snapshot
    assert.deepEqual(callOrder, ['start:1:save', 'end:1:save', 'start:2:finish', 'end:2:finish'])
    assert.equal(record.id, 'e1')
    assert.equal(record.level, 1)
    assert.equal(supabase.calls.length, 2)
    assert.equal(supabase.calls[1].args[0].finished_at !== null, true)
  } finally {
    await close()
  }
})

test('P1 db (local): лимит кастомных напитков не превышается при сохранении', async () => {
  installLocalStorageMock()
  const { db, close } = await loadDbWithMock({ isSupabaseConfigured: false })
  try {
    // Вход/действие: сохранить 21 кастомный напиток в local mode
    for (let i = 0; i < 21; i += 1) {
      await db.saveCustomDrink('u1', {
        id: `c-${i}`,
        label: `Напиток ${i}`,
        emoji: '🍺',
        standardVolume: 250,
        weight: 1,
      })
    }
    const workspace = await db.loadWorkspace('u1')

    // Ожидаемый результат: сохранено не больше 20 напитков
    assert.equal(workspace.customDrinks.length, 20)
  } finally {
    await close()
  }
})
