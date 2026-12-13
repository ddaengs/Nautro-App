import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getSession, logout as authLogout, onAuthChange } from './auth.js'

const AuthContext = createContext(null)

const SIGNED_OUT = { user: null, authenticated: false, loading: false }

/**
 * Сессия приложения.
 * loading = true, пока восстанавливаем сессию (Supabase или localStorage).
 * Компоненты не должны решать, где хранится сессия: это дело auth.js.
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    authenticated: false,
    loading: true,
  })

  useEffect(() => {
    let active = true

    getSession()
      .then((res) => {
        if (!active) return
        setState(
          res.ok
            ? { user: res.user, authenticated: true, loading: false }
            : SIGNED_OUT
        )
      })
      .catch((error) => {
        console.error('[nautro auth]', error)
        if (active) setState(SIGNED_OUT)
      })

    const unsubscribe = onAuthChange((user) => {
      if (!active) return
      setState((prev) => {
        if (!user) return SIGNED_OUT

        // Обновление токена приходит из метаданных, где у Google-пользователя
        // имени ещё нет. Не откатываем уже выбранное имя обратно на заглушку.
        if (prev.user?.id === user.id && prev.user.needsUsername === false && user.needsUsername) {
          return { ...prev, loading: false }
        }

        return { user, authenticated: true, loading: false }
      })
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const login = useCallback((user) => {
    setState({ user, authenticated: true, loading: false })
  }, [])

  const logout = useCallback(async () => {
    await authLogout()
    setState(SIGNED_OUT)
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
