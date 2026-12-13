// Аутентификация.
//
// Если заданы VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY — работает Supabase Auth.
// Если переменных нет — приложение остаётся в локальном режиме на localStorage:
// это прежняя mock-авторизация, нужная для разработки и Storybook.
//
// В облачном режиме пользователь по-прежнему вводит имя и пароль. Под капотом
// имя превращается в технический email u.<sha256(username)[0..32]>@nautro.invalid,
// потому что Supabase Auth работает с email. Настоящая почта не нужна.

import { isSupabaseConfigured, supabase, supabaseAnonKey, supabaseUrl } from './supabase.js'

const USERS_KEY = 'nautro.users'
const ACTIVE_KEY = 'nautro.activeUserId'
const TECHNICAL_EMAIL_DOMAIN = 'nautro.invalid'

// ── Helpers ───────────────────────────────────────────────────────────────

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
  } catch {
    // если localStorage недоступен — молчим, авторизация не сработает.
  }
}

function loadActiveId() {
  try {
    return localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

function saveActiveId(userId) {
  try {
    if (userId) localStorage.setItem(ACTIVE_KEY, userId)
    else localStorage.removeItem(ACTIVE_KEY)
  } catch {
    // silently fail
  }
}

// ── Supabase helpers ──────────────────────────────────────────────────────

/** Технический email для имени пользователя. Одинаков для регистрации и входа. */
export async function technicalEmail(username) {
  const digest = await sha256(username.trim().toLowerCase())
  return `u.${digest.slice(0, 32)}@${TECHNICAL_EMAIL_DOMAIN}`
}

/**
 * Превратить сессию Supabase в пользователя приложения.
 * Имя берём из profiles (источник правды), при недоступности — из метаданных.
 */
async function userFromSession(session) {
  const authUser = session?.user
  if (!authUser) return null

  const fallback = `user-${authUser.id.slice(0, 8)}`
  const metadataUsername = authUser.user_metadata?.username
  let profileUsername = null

  try {
    const { data } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', authUser.id)
      .maybeSingle()
    if (data?.username) profileUsername = data.username
  } catch {
    // profiles ещё нет или RLS не пускает — остаётся имя из метаданных.
  }

  const chosenProfile = profileUsername && profileUsername !== fallback
  const chosenMetadata = metadataUsername && metadataUsername !== fallback
  const username = chosenProfile ? profileUsername : chosenMetadata ? metadataUsername : fallback

  return {
    id: authUser.id,
    username,
    // Google и другие OAuth-провайдеры приходят без имени. Показываем экран
    // выбора имени, пока пользователь не заменил временное user-XXXXXXXX.
    needsUsername: !chosenProfile && !chosenMetadata,
  }
}

function authErrorText(error, fallback) {
  if (error) console.error('[nautro auth]', error)
  const message = error?.message ?? ''
  const code = error?.code ?? ''

  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message))
    return 'Неверное имя или пароль.'
  if (/already registered|already been registered|user already exists/i.test(message))
    return 'Это имя уже занято. Попробуй другое.'
  if (/password should be at least|password.*at least.*6/i.test(message))
    return 'Пароль — минимум 6 символов.'
  if (/database error saving new user/i.test(message))
    return 'Имя уже занято или не подходит. Попробуй другое.'
  if (/rate limit|too many requests|for security purposes/i.test(message))
    return 'Слишком много попыток. Подожди немного и попробуй снова.'
  if (/email.*invalid/i.test(message))
    return 'Не удалось создать технический адрес для этого имени. Попробуй другое имя.'
  if (/fetch|network|load failed/i.test(message))
    return 'Нет связи с Supabase. Проверь интернет и настройки проекта.'
  return fallback
}

// ── Registration ──────────────────────────────────────────────────────────

/**
 * Зарегистрировать пользователя.
 * @returns {Promise<{ ok: true, user: User } | { ok: false, error: string }>}
 */
export async function register(username, password) {
  const name = username.trim()
  const minPassword = isSupabaseConfigured ? 6 : 4

  if (!name) return { ok: false, error: 'Имя пользователя должно быть не пустым.' }
  if (name.length > 24)
    return { ok: false, error: 'Имя пользователя — не длиннее 24 символов.' }
  if (password.length < minPassword)
    return {
      ok: false,
      error:
        minPassword === 6
          ? 'Пароль — минимум 6 символов.'
          : 'Пароль короче 4 символов — это не пароль, а чипмейл.',
    }

  if (!isSupabaseConfigured) {
    const users = loadUsers()
    const exists = users.find((u) => u.username.toLowerCase() === name.toLowerCase())
    if (exists)
      return {
        ok: false,
        error: `「${name}」уже занят. Попробуй «ПьяныйБорода» или «ТрезвыйВечер».`,
      }

    const user = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      username: name,
      passwordHash: await sha256(password),
    }
    users.push(user)
    saveUsers(users)
    saveActiveId(user.id) // после регистрации — сразу в сессию
    return { ok: true, user: { id: user.id, username: user.username } }
  }

  const email = await technicalEmail(name)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username: name } },
  })

  if (error) return { ok: false, error: authErrorText(error, 'Не удалось зарегистрироваться. Попробуй ещё раз.') }

  if (!data.session) {
    return {
      ok: false,
      error:
        'Аккаунт создан, но вход не выполнен. Проверь, что в Supabase выключено «Confirm email», и попробуй войти.',
    }
  }

  const user = await userFromSession(data.session)
  if (!user) return { ok: false, error: 'Не удалось прочитать профиль после регистрации.' }
  return { ok: true, user }
}

// ── Login ─────────────────────────────────────────────────────────────────

/**
 * Войти.
 * @returns {Promise<{ ok: true, user: User } | { ok: false, error: string }>}
 */
export async function login(username, password) {
  const name = username.trim()
  if (!name) return { ok: false, error: 'Введи имя пользователя.' }
  if (password.length < 1)
    return { ok: false, error: 'Пароль нужен, чтобы войти, а не чтобы убежать.' }

  if (!isSupabaseConfigured) {
    const users = loadUsers()
    const hash = await sha256(password)
    const user = users.find(
      (u) => u.username.toLowerCase() === name.toLowerCase() && u.passwordHash === hash
    )
    if (!user)
      return {
        ok: false,
        error: 'Такого пользователя нет. Может, сначала зарегистрироваться?',
      }

    saveActiveId(user.id)
    return { ok: true, user: { id: user.id, username: user.username } }
  }

  const email = await technicalEmail(name)
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !data.session) {
    return {
      ok: false,
      error: authErrorText(error, 'Неверное имя или пароль.'),
    }
  }

  const user = await userFromSession(data.session)
  if (!user) return { ok: false, error: 'Не удалось прочитать профиль.' }
  return { ok: true, user }
}

// ── Google OAuth ──────────────────────────────────────────────────────────

/**
 * Включён ли провайдер Google в проекте Supabase. Пока провайдер выключен,
 * кнопку входа не показываем: иначе она гарантированно вернёт ошибку.
 * Как только Google включат в Supabase, кнопка появится сама.
 */
export async function isGoogleProviderEnabled() {
  if (!isSupabaseConfigured) return false

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
    })
    if (!res.ok) return false
    const data = await res.json()
    return Boolean(data?.external?.google)
  } catch {
    return false
  }
}

/**
 * Открыть вход через Google. Страница уйдёт на Google и вернётся обратно;
 * сессию разберёт Supabase (detectSessionInUrl).
 */
export async function signInWithGoogle() {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Google-вход доступен только при подключённом Supabase.' }
  }

  try {
    const redirectTo = `${window.location.origin}${window.location.pathname}`
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })
    if (error) {
      return { ok: false, error: authErrorText(error, 'Не удалось открыть вход через Google.') }
    }
    return { ok: true }
  } catch (error) {
    return { ok: false, error: authErrorText(error, 'Не удалось открыть вход через Google.') }
  }
}

/**
 * Задать имя OAuth-пользователю. Разрешено один раз: SQL-политика пускает
 * update только пока в profiles стоит временное user-XXXXXXXX.
 */
export async function chooseUsername(userId, username) {
  const name = username.trim()

  if (!name) return { ok: false, error: 'Имя не должно быть пустым.' }
  if (name.length > 24) return { ok: false, error: 'Имя — не длиннее 24 символов.' }
  if (/^user-/i.test(name))
    return {
      ok: false,
      error: 'Имена, начинающиеся с «user-», зарезервированы. Придумай другое.',
    }
  if (!isSupabaseConfigured)
    return { ok: false, error: 'Смена имени доступна только в облачном режиме.' }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ username: name })
      .eq('id', userId)
      .select('username')
      .single()

    if (error) {
      console.error('[nautro username]', error)
      if (error.code === '23505' || /duplicate key/i.test(error.message))
        return { ok: false, error: 'Это имя уже занято. Попробуй другое.' }
      if (
        error.code === 'PGRST116' ||
        error.code === '42501' ||
        /row-level security|permission denied/i.test(error.message)
      )
        return {
          ok: false,
          error: 'Имя уже задано или SQL-схема не обновлена. Запусти schema.sql заново.',
        }
      return { ok: false, error: 'Не удалось сохранить имя. Попробуй ещё раз.' }
    }

    // Дублируем в метаданные: onAuthStateChange читает имя оттуда и не
    // должен снова показывать экран выбора после обновления токена.
    try {
      await supabase.auth.updateUser({ data: { username: data.username } })
    } catch (error) {
      console.error('[nautro username metadata]', error)
    }

    return { ok: true, username: data.username }
  } catch (error) {
    console.error('[nautro username]', error)
    return { ok: false, error: 'Не удалось сохранить имя. Проверь соединение.' }
  }
}

// ── Session ───────────────────────────────────────────────────────────────

/** Получить текущего пользователя из локального списка. */
function getUserById(userId) {
  const users = loadUsers()
  return users.find((u) => u.id === userId) ?? null
}

/**
 * Текущий активный пользователь.
 * @returns {Promise<{ ok: true, user: User } | { ok: false, error?: string }>}
 */
export async function getSession() {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.auth.getSession()
      if (error) return { ok: false, error: error.message }
      if (!data.session?.user) return { ok: false }
      const user = await userFromSession(data.session)
      return user ? { ok: true, user } : { ok: false }
    } catch (error) {
      console.error('[nautro session]', error)
      return { ok: false, error: error?.message ?? 'Не удалось восстановить сессию.' }
    }
  }

  const activeId = loadActiveId()
  if (!activeId) return { ok: false }
  const user = getUserById(activeId)
  if (!user) return { ok: false, error: 'Сессия потеряна.' }
  return { ok: true, user: { id: user.id, username: user.username } }
}

/**
 * Подписаться на смену пользователя.
 * В облачном режиме — Supabase onAuthStateChange, локально — storage-событие.
 * @returns {() => void} отписка
 */
export function onAuthChange(callback) {
  if (isSupabaseConfigured) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        callback(null)
        return
      }
      // Не делаем запросов к БД внутри callback: Supabase не рекомендует
      // вызывать другие методы клиента из onAuthStateChange.
      const fallback = `user-${session.user.id.slice(0, 8)}`
      const metadataUsername = session.user.user_metadata?.username
      callback({
        id: session.user.id,
        username: metadataUsername || fallback,
        needsUsername: !metadataUsername || metadataUsername === fallback,
      })
    })
    return () => data.subscription.unsubscribe()
  }

  if (typeof window === 'undefined') return () => {}

  function onStorage(event) {
    if (event.key !== ACTIVE_KEY) return
    getSession().then((res) => callback(res.ok ? res.user : null))
  }

  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

/** Выйти из аккаунта. Локальные данные при этом не удаляются. */
export async function logout() {
  if (isSupabaseConfigured) {
    try {
      await supabase.auth.signOut()
    } catch (error) {
      console.error('[nautro logout]', error)
    }
    return
  }
  saveActiveId(null)
}

/** Получить имя текущего пользователя (строка или null). */
export async function currentUsername() {
  const res = await getSession()
  return res.ok ? res.user.username : null
}

/** Проверить: есть ли локальные пользователи (только локальный режим). */
export function hasUsers() {
  return loadUsers().length > 0
}

// ── Старые локальные данные ───────────────────────────────────────────────
// Ничего не удаляем и не переносим автоматически. Функции оставлены, чтобы
// старые записи можно было прочитать вручную или в будущем миграционном шаге.

/**
 * Есть ли старые общие данные вечера (до авторизации)?
 * Проверка: ключ 'nautro.evening.v1' существует.
 */
export function hasLegacyData() {
  try {
    return localStorage.getItem('nautro.evening.v1') !== null
  } catch {
    return false
  }
}

/** Прочитать старые общие данные вечера. */
export function loadLegacyData() {
  try {
    const raw = localStorage.getItem('nautro.evening.v1')
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/** Удалить старые общие данные вечера. Вызывать только вручную. */
export function removeLegacyData() {
  try {
    localStorage.removeItem('nautro.evening.v1')
  } catch {
    // ignore
  }
}

/** Пометить: старые данные учтены (ручная миграция). */
export function markMigrated() {
  try {
    localStorage.setItem('nautro.migrated', 'v1')
  } catch {
    // ignore
  }
}

/** Флаг: старые данные уже учтены? */
export function isMigrated() {
  try {
    return localStorage.getItem('nautro.migrated') === 'v1'
  } catch {
    return true
  }
}
