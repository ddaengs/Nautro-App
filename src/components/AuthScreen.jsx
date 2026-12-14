import { useEffect, useState } from 'react'
import { Button, Divider, Input, Paper, Stack, Text, Title } from '@mantine/core'
import { isGoogleProviderEnabled, login, register, signInWithGoogle } from '../lib/auth.js'
import { isSupabaseConfigured } from '../lib/supabase.js'

const MIN_PASSWORD = isSupabaseConfigured ? 6 : 4

export default function AuthScreen({ onSuccess }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  // Кнопка Google показывается только если провайдер включён в Supabase.
  const [googleEnabled, setGoogleEnabled] = useState(false)

  useEffect(() => {
    let active = true
    isGoogleProviderEnabled().then((enabled) => {
      if (active) setGoogleEnabled(enabled)
    })
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = mode === 'register'
        ? await register(username, password)
        : await login(username, password)

      if (res.ok) {
        onSuccess(res.user)
      } else {
        setError(res.error)
      }
    } catch {
      setError('Не получилось. Проверь соединение и попробуй ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogle() {
    setError(null)
    setGoogleLoading(true)

    try {
      const res = await signInWithGoogle()
      if (!res.ok) setError(res.error)
    } catch {
      setError('Не удалось открыть вход через Google.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="app-shell">
      <div className="app-column">
        <header className="app-header">
          <Text className="eyebrow">вечер → рассвет</Text>
          <Title order={1} className="app-title">
            Наутро
          </Title>
          <Text className="app-subtitle">Войди, чтобы данные не потерялись.</Text>
        </header>

        <Paper className="tile tile-add" bg="lavender.5" p={24} radius="xl" component="form" onSubmit={handleSubmit}>
          <Stack gap={20}>
            <Title order={2} ta="center">
              {mode === 'register' ? 'Регистрация' : 'Вход'}
            </Title>

            {error && (
              <Text c="#C83737" fz={14} fw={500} ta="center" role="alert">
                {error}
              </Text>
            )}

            <div>
              <label htmlFor="auth-username" className="input-label">
                Имя пользователя
              </label>
              <Input
                id="auth-username"
                placeholder="ПьяныйБорода"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                maxLength={24}
                required
                radius="md"
                size="md"
                mt={6}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="input-label">
                Пароль
              </label>
              <Input
                id="auth-password"
                type="password"
                placeholder={MIN_PASSWORD === 6 ? 'Минимум 6 символов.' : 'Не «1234», пожалуйста.'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                radius="md"
                size="md"
                mt={6}
              />
              <Text fz={12} c="secondary" mt={4}>
                {mode === 'register'
                  ? `Минимум ${MIN_PASSWORD} символов. Имя потом не изменить.`
                  : 'Введи пароль, под которым регистрировался.'}
              </Text>
              {mode === 'login' && (
                <Text fz={12} c="secondary" mt={6} lh={1.4}>
                  Забыли пароль? Это учебное приложение — восстановление не настроено. Если не получается войти, зарегистрируйте новый аккаунт.
                </Text>
              )}
            </div>

            <Button
              fullWidth
              type="submit"
              loading={loading}
              size="md"
              h={52}
            >
              {mode === 'register' ? 'Зарегистрироваться' : 'Войти'}
            </Button>

            {googleEnabled && (
              <>
                <Divider label="или" labelPosition="center" />
                <Button
                  fullWidth
                  type="button"
                  variant="default"
                  size="md"
                  h={52}
                  loading={googleLoading}
                  onClick={handleGoogle}
                >
                  Продолжить через Google
                </Button>
              </>
            )}

            <Text ta="center" fz={14} c="secondary" lh={1.4}>
              {mode === 'register'
                ? 'Уже есть аккаунт? '
                : 'Нет аккаунта? '}
              <a
                href="#"
                className="link"
                onClick={(e) => {
                  e.preventDefault()
                  setMode(mode === 'register' ? 'login' : 'register')
                  setError(null)
                }}
              >
                {mode === 'register' ? 'Войти' : 'Зарегистрироваться'}
              </a>
            </Text>

            <Text fz={12} c="secondary" ta="center" lh={1.4}>
              {isSupabaseConfigured
                ? 'Данные аккаунта хранятся в Supabase. Не используй настоящие пароли.'
                : 'Локальный режим: данные лежат в этом браузере. Не используй настоящие пароли.'}
            </Text>
          </Stack>
        </Paper>

        <Text component="footer" className="disclaimer">
          Развлекательное приложение. Не медицинский совет. За рулём не шутим.
        </Text>
      </div>
    </div>
  )
}
