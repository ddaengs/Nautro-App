// Mock-аутентификация. Пароли не передаются по сети и хранятся как SHA-256 хеш.
// Это заглушка, а не настоящая защита: хеш лежит в localStorage любого браузера.
// Используется для UX без бэкенда; пароль можно восстановить перебором хешей.

const USERS_KEY = 'nautro.users'
const ACTIVE_KEY = 'nautro.activeUserId'

// ── Helpers ───────────────────────────────────────────────────────────────

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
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
    localStorage.setItem(ACTIVE_KEY, userId)
  } catch {
    // silently fail
  }
}

// ── Registration ──────────────────────────────────────────────────────────

/**
 * Зарегистрировать пользователя.
 * @returns { { ok: true, user: User } | { ok: false, error: string } }
 */
export async function register(username, password) {
  if (!username.trim()) return { ok: false, error: 'Имя пользователя должно быть не пустым.' }
  if (username.trim().length > 24)
    return { ok: false, error: 'Имя пользователя — не длиннее 24 символов.' }
  if (password.length < 4)
    return { ok: false, error: 'Пароль короче 4 символов — это не пароль, а чипмейл.' }

  const users = loadUsers()
  const exists = users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  )
  if (exists)
    return {
      ok: false,
      error: `「${username.trim()}」уже занят. Попробуй «ПьяныйБорода» или «ТрезвыйВечер».`,
    }

  const user = {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    username: username.trim(),
    passwordHash: await sha256(password),
  }
  users.push(user)
  saveUsers(users)
  saveActiveId(user.id) // после регистрации — сразу в сессию
  return { ok: true, user }
}

// ── Login ─────────────────────────────────────────────────────────────────

/**
 * Войти.
 * @returns { { ok: true, user: User } | { ok: false, error: string } }
 */
export async function login(username, password) {
  if (!username.trim())
    return { ok: false, error: 'Введи имя пользователя.' }
  if (password.length < 1)
    return { ok: false, error: 'Пароль нужен, чтобы войти, а не чтобы убежать.' }

  const users = loadUsers()
  const hash = await sha256(password)
  const user = users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.passwordHash === hash)
  if (!user)
    return {
      ok: false,
      error: 'Такого пользователя нет. Может, сначала зарегистрироваться?',
    }

  saveActiveId(user.id)
  return { ok: true, user }
}

// ── Session ───────────────────────────────────────────────────────────────

/** Получить текущего пользователя из списка. */
function getUserById(userId) {
  const users = loadUsers()
  return users.find((u) => u.id === userId) ?? null
}

/**
 * Текущий активный пользователь (без пароля).
 * @returns { { ok: true, user: User } | { ok: false, error: string } }
 */
export function getSession() {
  const activeId = loadActiveId()
  if (!activeId) return { ok: false }
  const user = getUserById(activeId)
  if (!user) return { ok: false, error: 'Сессия потеряна.' }
  return { ok: true, user: { id: user.id, username: user.username } }
}

/** Выйти из аккаунта. */
export function logout() {
  saveActiveId(null)
}

/** Получить имя текущего пользователя (строка или null). */
export function currentUsername() {
  const res = getSession()
  return res.ok ? res.user.username : null
}

/** Проверить: есть ли пользователи в системе. */
export function hasUsers() {
  return loadUsers().length > 0
}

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

/** Удалить старые общие данные вечера. */
export function removeLegacyData() {
  try {
    localStorage.removeItem('nautro.evening.v1')
  } catch {
    // ignore
  }
}

/** Пометить: старые данные учтены (миграция). */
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
