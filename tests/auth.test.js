import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

import { installLocalStorageMock } from './helpers/localStorage.js'
import { loadAuthWithMock } from './helpers/loadAuth.js'

beforeEach(() => {
  installLocalStorageMock()
  // Стабильный origin для redirect URL
  globalThis.window = { location: { origin: 'https://example.com', pathname: '/Nautro-App/' } }
})

function makeAuthSupabaseMock(overrides = {}) {
  const calls = { signInWithPassword: [], signUp: [], updateUser: [], signOut: 0, from: [] }
  const supabase = {
    auth: {
      async signInWithPassword(payload) {
        calls.signInWithPassword.push(payload)
        return overrides.signInWithPassword?.(payload) ?? { data: { session: null }, error: { code: 'invalid_credentials', message: 'Invalid login credentials' } }
      },
      async signUp(payload) {
        calls.signUp.push(payload)
        return overrides.signUp?.(payload) ?? { data: { session: null }, error: null }
      },
      async getSession() {
        return overrides.getSession?.() ?? { data: { session: null }, error: null }
      },
      async signOut() {
        calls.signOut += 1
        return overrides.signOut?.() ?? { error: null }
      },
      async updateUser(payload) {
        calls.updateUser.push(payload)
        return overrides.updateUser?.(payload) ?? { data: {}, error: null }
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } }
      },
      async signInWithOAuth(payload) {
        calls.signInWithOAuth = calls.signInWithOAuth || []
        calls.signInWithOAuth.push(payload)
        return overrides.signInWithOAuth?.(payload) ?? { error: null }
      },
    },
    from(table) {
      const ctx = { table, op: null, payload: null, filters: [] }
      const q = {
        select() { return q },
        eq(...args) { ctx.filters.push(args); return q },
        maybeSingle() { ctx.op = 'maybeSingle'; calls.from.push(ctx); return Promise.resolve(overrides.maybeSingle?.(ctx) ?? { data: null, error: null }) },
        update(payload) { ctx.op = 'update'; ctx.payload = payload; return q },
        single() { calls.from.push(ctx); return Promise.resolve(overrides.single?.(ctx) ?? { data: null, error: null }) },
      }
      return q
    },
    calls,
  }
  return supabase
}

test('P1 auth: technicalEmail детерминирован и нормализует регистр/пробелы', async () => {
  const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: false })
  try {
    // Вход: одно и то же имя в разном регистре и с пробелами
    const a = await auth.technicalEmail('  ПьяныйБорода  ')
    const b = await auth.technicalEmail('пьяныйборода')
    const c = await auth.technicalEmail('Другой')

    // Ожидаемый результат: a и b одинаковы, формат технический; c отличается
    assert.equal(a, b)
    assert.match(a, /^u\.[a-f0-9]{32}@nautro\.invalid$/)
    assert.notEqual(a, c)
  } finally {
    await close()
  }
})

test('P1 auth (local): register валидирует имя/пароль и не создаёт дубликат без учёта регистра', async () => {
  const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: false })
  try {
    // Вход: невалидные данные
    const empty = await auth.register('   ', '1234')
    const short = await auth.register('User', '123')
    const long = await auth.register('a'.repeat(25), '1234')

    // Ожидаемый результат: понятные ошибки
    assert.deepEqual(empty, { ok: false, error: 'Имя пользователя должно быть не пустым.' })
    assert.equal(short.ok, false)
    assert.match(short.error, /короче 4 символов/)
    assert.equal(long.ok, false)

    // Вход: валидная регистрация + дубликат в другом регистре
    const ok = await auth.register('Борода', '1234')
    const dup = await auth.register('борода', '5678')

    // Ожидаемый результат: первый успех, второй отклонён
    assert.equal(ok.ok, true)
    assert.equal(ok.user.username, 'Борода')
    assert.equal(dup.ok, false)
    assert.match(dup.error, /уже занят/)
  } finally {
    await close()
  }
})

test('P1 auth (local): login проверяет пароль и сохраняет/читает сессию', async () => {
  const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: false })
  try {
    // Вход: зарегистрированный пользователь
    const reg = await auth.register('User1', 'pass123')
    assert.equal(reg.ok, true)

    const bad = await auth.login('User1', 'wrong')
    const ok = await auth.login('user1', 'pass123')
    const session = await auth.getSession()

    // Ожидаемый результат: неверный пароль отклонён; верный логин (без учёта регистра) восстанавливает сессию
    assert.equal(bad.ok, false)
    assert.equal(ok.ok, true)
    assert.equal(session.ok, true)
    assert.equal(session.user.id, reg.user.id)
    assert.equal(session.user.username, 'User1')
  } finally {
    await close()
  }
})

test('P1 auth (supabase mock): register/login маппят ошибки Supabase в русские сообщения', async () => {
  const supabase = makeAuthSupabaseMock({
    signUp: async () => ({ data: { session: null }, error: { message: 'User already registered' } }),
    signInWithPassword: async () => ({ data: { session: null }, error: { code: 'invalid_credentials', message: 'Invalid login credentials' } }),
  })
  const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход: регистрация занятым именем и вход с неверными данными
    const reg = await auth.register('User1', '123456')
    const login = await auth.login('User1', '123456')

    // Ожидаемый результат: понятные русские ошибки
    assert.deepEqual(reg, { ok: false, error: 'Это имя уже занято. Попробуй другое.' })
    assert.deepEqual(login, { ok: false, error: 'Неверное имя или пароль.' })
  } finally {
    await close()
  }
})

test('P1 auth (supabase mock): register требует подтверждённую сессию (confirm email выключен)', async () => {
  const supabase = makeAuthSupabaseMock({
    signUp: async () => ({ data: { session: null, user: { id: 'u1' } }, error: null }),
  })
  const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход: Supabase создал пользователя, но не вернул session
    const res = await auth.register('User1', '123456')

    // Ожидаемый результат: явная ошибка с подсказкой про Confirm email
    assert.equal(res.ok, false)
    assert.match(res.error, /Confirm email/)
  } finally {
    await close()
  }
})

test('P1 auth (supabase mock): getSession берёт имя из profiles, иначе fallback; needsUsername для временного имени', async () => {
  const supabase = makeAuthSupabaseMock({
    getSession: async () => ({ data: { session: { user: { id: 'abc12345-xxxx', user_metadata: {} } } }, error: null }),
    maybeSingle: async () => ({ data: { username: 'RealName' }, error: null }),
  })
  const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase })
  try {
    // Вход: сессия есть, профиль содержит выбранное имя
    const res = await auth.getSession()

    // Ожидаемый результат: используется имя из profiles, needsUsername=false
    assert.deepEqual(res, { ok: true, user: { id: 'abc12345-xxxx', username: 'RealName', needsUsername: false } })
  } finally {
    await close()
  }

  // Второй случай: профиля нет, имя временное
  const supabase2 = makeAuthSupabaseMock({
    getSession: async () => ({ data: { session: { user: { id: 'abc12345-xxxx', user_metadata: { username: 'user-abc12345' } } } }, error: null }),
    maybeSingle: async () => ({ data: null, error: null }),
  })
  const { auth: auth2, close: close2 } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase: supabase2 })
  try {
    const res = await auth2.getSession()

    // Ожидаемый результат: fallback имя + needsUsername=true
    assert.equal(res.ok, true)
    assert.equal(res.user.username, 'user-abc12345')
    assert.equal(res.user.needsUsername, true)
  } finally {
    await close2()
  }
})

test('P1 auth (supabase mock): chooseUsername валидирует и маппит конфликт/ошибку RLS', async () => {
  // Вход: зарезервированный префикс
  {
    const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase: makeAuthSupabaseMock() })
    try {
      const res = await auth.chooseUsername('u1', 'user-test')
      assert.deepEqual(res, { ok: false, error: 'Имена, начинающиеся с «user-», зарезервированы. Придумай другое.' })
    } finally {
      await close()
    }
  }

  // Вход: конфликт уникальности
  {
    const supabase = makeAuthSupabaseMock({
      single: async () => ({ data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } }),
    })
    const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase })
    try {
      const res = await auth.chooseUsername('u1', 'okname')
      assert.deepEqual(res, { ok: false, error: 'Это имя уже занято. Попробуй другое.' })
    } finally {
      await close()
    }
  }

  // Вход: RLS/нет права (обычно имя уже выбрано или схема не обновлена)
  {
    const supabase = makeAuthSupabaseMock({
      single: async () => ({ data: null, error: { code: '42501', message: 'new row violates row-level security policy' } }),
    })
    const { auth, close } = await loadAuthWithMock({ isSupabaseConfigured: true, supabase })
    try {
      const res = await auth.chooseUsername('u1', 'okname')
      assert.equal(res.ok, false)
      assert.match(res.error, /Имя уже задано/)
    } finally {
      await close()
    }
  }
})
