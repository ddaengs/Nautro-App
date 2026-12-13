import { useState } from 'react'
import { Button, Input, Paper, Stack, Text, Title } from '@mantine/core'
import { hasLegacyData, login, register } from '../lib/auth.js'

/** Показать текст о старых данных, если есть. */
function legacyMessage() {
  if (!hasLegacyData()) return null
  try {
    const raw = localStorage.getItem('nautro.evening.v1')
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || !Array.isArray(data.drinks) || data.drinks.length === 0) return null
    return `У тебя остался вечер без аккаунта: ${data.drinks.length} напиток(ов). Перенести в новый профиль?`
  } catch {
    return null
  }
}

export default function AuthScreen({ onSuccess }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const legacyMsg = legacyMessage()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (mode === 'register') {
      const res = await register(username, password)
      if (res.ok) {
        onSuccess(res.user)
      } else {
        setError(res.error)
      }
    } else {
      const res = await login(username, password)
      if (res.ok) {
        onSuccess(res.user)
      } else {
        setError(res.error)
      }
    }

    setLoading(false)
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

            {legacyMsg && (
              <Text fz={14} c="ink" ta="center" lh={1.4}>
                {legacyMsg}
              </Text>
            )}

            {error && (
              <Text c="#C83737" fz={14} fw={500} ta="center">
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
                placeholder="Не «1234», пожалуйста."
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
                  ? 'Минимум 4 символа. Это не защита, а приличие.'
                  : 'Введи пароль, под которым регистрировался.'}
              </Text>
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
              Пароли не защищены: это mock, данные лежат в браузере. Не используй настоящие пароли.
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
