import { useState } from 'react'
import { Button, Input, Paper, Stack, Text, Title } from '@mantine/core'
import { chooseUsername } from '../lib/auth.js'

/**
 * Первый вход через Google: у пользователя ещё нет имени приложения.
 * Имя задаётся один раз, потом меняется только через SQL.
 */
export default function ChooseUsernameScreen({ user, onDone, onLogout }) {
  const [username, setUsername] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result = await chooseUsername(user.id, username)
      if (result.ok) onDone(result.username)
      else setError(result.error)
    } catch {
      setError('Не получилось сохранить имя. Проверь соединение.')
    } finally {
      setLoading(false)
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
          <Text className="app-subtitle">Остался один шаг: как тебя называть?</Text>
        </header>

        <Paper className="tile tile-add" bg="lavender.5" p={24} radius="xl" component="form" onSubmit={handleSubmit}>
          <Stack gap={20}>
            <Title order={2} ta="center">
              Придумай имя
            </Title>

            <Text fz={14} c="ink" ta="center" lh={1.45}>
              Ты вошёл через Google. Для приложения нужно имя — потом его нельзя будет изменить.
            </Text>

            {error && (
              <Text c="#C83737" fz={14} fw={500} ta="center" role="alert">
                {error}
              </Text>
            )}

            <div>
              <label htmlFor="choose-username" className="input-label">
                Имя пользователя
              </label>
              <Input
                id="choose-username"
                placeholder="ПьяныйБорода"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="nickname"
                maxLength={24}
                required
                autoFocus
                radius="md"
                size="md"
                mt={6}
              />
              <Text fz={12} c="secondary" mt={4}>
                От 1 до 24 символов. Префикс «user-» зарезервирован.
              </Text>
            </div>

            <Button fullWidth type="submit" loading={loading} size="md" h={52}>
              Сохранить имя
            </Button>

            <Button
              fullWidth
              type="button"
              variant="transparent"
              className="btn-ghost"
              h="auto"
              px={0}
              onClick={onLogout}
            >
              Выйти из аккаунта
            </Button>
          </Stack>
        </Paper>

        <Text component="footer" className="disclaimer">
          Развлекательное приложение. Не медицинский совет. За рулём не шутим.
        </Text>
      </div>
    </div>
  )
}
