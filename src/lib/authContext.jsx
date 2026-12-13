import { createContext, useContext, useState, useEffect } from 'react'
import { getSession } from './auth.js'

const AuthContext = createContext(null)

/** Получить текущего пользователя (для SSR-совместимого initialState). */
function getInitialState() {
  const res = getSession()
  if (res.ok) return { user: res.user, authenticated: true }
  return { user: null, authenticated: false }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(getInitialState)

  // Слушаем изменения сессии из других вкладок
  useEffect(() => {
    function onStorage(e) {
      if (e.key === 'nautro.activeUserId') {
        const res = getSession()
        if (res.ok) {
          setState({ user: res.user, authenticated: true })
        } else {
          setState({ user: null, authenticated: false })
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function login(user) {
    setState({ user, authenticated: true })
  }

  function logout() {
    setState({ user: null, authenticated: false })
  }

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
