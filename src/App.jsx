import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActionIcon,
  Button,
  Center,
  Group,
  Loader,
  Modal,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useAuth } from './lib/authContext.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import ChooseUsernameScreen from './components/ChooseUsernameScreen.jsx'
import EveningView from './components/EveningView.jsx'
import MorningView from './components/MorningView.jsx'
import HistoryView from './components/HistoryView.jsx'
import CustomDrinkModal from './components/CustomDrinkModal.jsx'
import { MAX_CUSTOM_DRINKS, registerCustomDrinks } from './config/drinks.js'
import { getLevel } from './config/levels.js'
import { totalScore } from './lib/score.js'
import { useNightTheme } from './lib/useNightTheme.js'
import {
  addDrink,
  clearHistory,
  createEvening,
  deleteCustomDrink,
  deleteEvening,
  finishEvening,
  loadWorkspace,
  makeCustomDrink,
  removeDrink,
  saveCustomDrink,
  saveEvening,
  toggleChecklistItem,
} from './lib/db.js'

export default function App() {
  const { user, authenticated, loading, login, logout } = useAuth()

  if (loading) return <AppLoading />
  if (!authenticated || !user) return <AuthScreen onSuccess={login} />

  if (user.needsUsername) {
    return (
      <ChooseUsernameScreen
        user={user}
        onDone={(username) => login({ ...user, username, needsUsername: false })}
        onLogout={logout}
      />
    )
  }

  return <AppWithUser key={user.id} userId={user.id} user={user} />
}

function AppLoading() {
  return (
    <div className="app-shell">
      <div className="app-column">
        <Center style={{ minHeight: '60vh' }}>
          <Stack align="center" gap={12}>
            <Loader color="grape" size="md" />
            <Text c="ink.5" fz={14}>
              Загружаем…
            </Text>
          </Stack>
        </Center>
      </div>
    </div>
  )
}

function AppLoadError({ onRetry }) {
  return (
    <div className="app-shell">
      <div className="app-column">
        <header className="app-header">
          <Text className="eyebrow">вечер → рассвет</Text>
          <Title order={1} className="app-title">
            Наутро
          </Title>
          <Text className="app-subtitle">Трекер вечера и план спасения утра.</Text>
        </header>

        <Paper bg="lavender.5" p={24} radius="xl" ta="center">
          <Text className="level-emoji" aria-hidden="true">
            📡
          </Text>
          <Title order={3} mt={8}>
            Не удалось загрузить данные
          </Title>
          <Text className="tile-phrase" fz={15} mt={6}>
            Проверь интернет и настройки Supabase, затем попробуй снова.
          </Text>
          <Button fullWidth mt={20} h={52} radius="xl" onClick={onRetry}>
            Попробовать снова
          </Button>
        </Paper>
      </div>
    </div>
  )
}

function AppWithUser({ userId, user }) {
  const { logout: ctxLogout } = useAuth()
  const [workspace, setWorkspace] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [syncState, setSyncState] = useState('idle')
  const [syncError, setSyncError] = useState(null)
  const [retryableSave, setRetryableSave] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [customModal, setCustomModal] = useState({ opened: false, editing: null })
  const [view, setView] = useState('evening')
  const [historyReturnView, setHistoryReturnView] = useState('evening')
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const savedEveningRef = useRef(null)
  const saveTimerRef = useRef(null)
  const savedTimerRef = useRef(null)
  const eveningRef = useRef(null)

  const evening = workspace?.evening
  const history = workspace?.history ?? []
  const customDrinks = workspace?.customDrinks ?? []

  // Вечер для отложенного сохранения: колбэк срабатывает позже рендера,
  // поэтому читаем актуальное значение из ref, а не из замыкания.
  eveningRef.current = evening

  function showSaving() {
    clearTimeout(savedTimerRef.current)
    setSyncState('saving')
    setSyncError(null)
    setRetryableSave(false)
  }

  function showSaved() {
    clearTimeout(savedTimerRef.current)
    setSyncState('saved')
    setSyncError(null)
    setRetryableSave(false)
    // «Сохранено» — это подтверждение после ответа сервера, а не постоянный баннер.
    savedTimerRef.current = setTimeout(() => setSyncState('idle'), 2500)
  }

  function showSaveError(message, retryable = false) {
    clearTimeout(savedTimerRef.current)
    setSyncState('error')
    setSyncError(message)
    setRetryableSave(retryable)
  }

  // Загружаем рабочий набор один раз на пользователя (и по кнопке «повторить»).
  useEffect(() => {
    let active = true
    setWorkspace(null)
    setLoadError(false)
    setSyncState('idle')
    setSyncError(null)
    setRetryableSave(false)
    clearTimeout(saveTimerRef.current)
    clearTimeout(savedTimerRef.current)
    savedEveningRef.current = null

    loadWorkspace(userId)
      .then((next) => {
        if (active) setWorkspace(next)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })

    return () => {
      active = false
    }
  }, [userId, reloadKey])

  useEffect(() => {
    return () => {
      clearTimeout(saveTimerRef.current)
      clearTimeout(savedTimerRef.current)
    }
  }, [])

  // Сохраняем вечер с небольшой задержкой, чтобы не отправлять запрос на каждый клик.
  // «Сохранено» показываем только после успешного ответа сервера.
  useEffect(() => {
    if (!evening) return

    const serialized = JSON.stringify(evening)

    // Первое значение пришло из БД — сохранять его повторно не нужно.
    if (savedEveningRef.current === null) {
      savedEveningRef.current = serialized
      return
    }
    // Значение вернулось к уже сохранённому: запрос не нужен.
    // Если до этого показывали «Сохраняем…», снимаем статус, иначе он зависнет.
    if (savedEveningRef.current === serialized) {
      setSyncState((prev) => (prev === 'saving' ? 'idle' : prev))
      return
    }

    showSaving()
    saveTimerRef.current = setTimeout(() => {
      saveEvening(userId, evening)
        .then(() => {
          savedEveningRef.current = serialized
          // Если за время запроса добавили ещё напиток, не прячем «Сохраняем…».
          if (JSON.stringify(eveningRef.current) === serialized) showSaved()
        })
        .catch(() => {
          showSaveError('Не удалось сохранить вечер. Проверь соединение.', true)
        })
    }, 350)

    return () => clearTimeout(saveTimerRef.current)
  }, [userId, evening])

  // Ручной повтор для отложенного сохранения: значения вечера никуда не делись.
  async function retrySaveEvening() {
    if (!workspace) return
    showSaving()
    try {
      await saveEvening(userId, workspace.evening)
      savedEveningRef.current = JSON.stringify(workspace.evening)
      showSaved()
    } catch {
      showSaveError('Не удалось сохранить вечер. Проверь соединение.', true)
    }
  }

  // Свои напитки регистрируются в общем реестре типов.
  useEffect(() => {
    if (workspace) registerCustomDrinks(workspace.customDrinks)
  }, [workspace])

  const score = useMemo(() => totalScore(evening?.drinks ?? []), [evening?.drinks])
  const level = useMemo(() => getLevel(score), [score])

  useNightTheme(view)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view])

  function updateWorkspace(updater) {
    setWorkspace((prev) => (prev ? updater(prev) : prev))
  }

  async function handleFinishEvening() {
    if (!workspace) return
    // Отложенное сохранение не должно прийти после завершения и перезаписать снимок.
    clearTimeout(saveTimerRef.current)
    showSaving()
    try {
      const record = await finishEvening(userId, workspace.evening, score, level)
      updateWorkspace((prev) => {
        const finished = {
          ...prev.evening,
          finishedAt: record.finishedAt,
          score: record.score,
          level: record.level,
          levelEmoji: record.levelEmoji,
          levelTitle: record.levelTitle,
        }
        // Снимок уже записан finishEvening — отложенное сохранение этого же
        // состояния не нужно, иначе после «Сохранено» снова мелькнёт «Сохраняем…».
        savedEveningRef.current = JSON.stringify(finished)
        return {
          ...prev,
          evening: finished,
          history: [record, ...prev.history.filter((item) => item.id !== record.id)],
        }
      })
      showSaved()
      setHistoryReturnView('evening')
    } catch {
      showSaveError('Не удалось завершить вечер. Проверь соединение.')
    }
  }

  async function handleDeleteRecord(recordId) {
    showSaving()
    try {
      await deleteEvening(userId, recordId)
      updateWorkspace((prev) => ({
        ...prev,
        history: prev.history.filter((item) => item.id !== recordId),
        // Если удалили вечер, который сейчас открыт, начинаем новый.
        evening: prev.evening.id === recordId ? createEvening() : prev.evening,
      }))
      showSaved()
    } catch {
      showSaveError('Не удалось удалить запись. Проверь соединение.')
    }
  }

  async function handleClearHistory() {
    showSaving()
    try {
      const deletedIds = await clearHistory(userId)
      updateWorkspace((prev) => ({
        ...prev,
        history: [],
        evening: deletedIds.includes(prev.evening.id) ? createEvening() : prev.evening,
      }))
      showSaved()
    } catch {
      showSaveError('Не удалось очистить историю. Проверь соединение.')
    }
  }

  function handleGoToEvening() {
    setView('evening')
  }

  function handleNewEvening() {
    updateWorkspace((prev) => ({ ...prev, evening: createEvening() }))
    setHistoryReturnView('evening')
    setView('evening')
  }

  async function handleSaveCustomDrink(draft) {
    const saved = draft.id ? { ...draft } : makeCustomDrink(draft)

    // Модалка закроется только после ответа сервера. При ошибке она остаётся
    // открытой, а введённые значения — в форме, чтобы можно было повторить.
    await saveCustomDrink(userId, saved)

    updateWorkspace((prev) => {
      const exists = prev.customDrinks.some((item) => item.id === saved.id)
      return {
        ...prev,
        customDrinks: exists
          ? prev.customDrinks.map((item) => (item.id === saved.id ? saved : item))
          : [...prev.customDrinks, saved].slice(0, MAX_CUSTOM_DRINKS),
      }
    })
    setCustomModal({ opened: false, editing: null })
    showSaved()
  }

  async function handleDeleteCustomDrink(id) {
    showSaving()
    try {
      await deleteCustomDrink(userId, id)
      updateWorkspace((prev) => ({
        ...prev,
        customDrinks: prev.customDrinks.filter((item) => item.id !== id),
      }))
      showSaved()
    } catch {
      showSaveError('Не удалось удалить свой напиток. Проверь соединение.')
    }
  }

  function handleOpenHistory() {
    if (view === 'history') {
      setView(historyReturnView)
      return
    }
    setHistoryReturnView(view === 'morning' ? 'morning' : 'evening')
    setView('history')
  }

  function handleCloseHistory() {
    setView(historyReturnView)
  }

  if (loadError) {
    return <AppLoadError onRetry={() => setReloadKey((value) => value + 1)} />
  }

  if (!workspace) return <AppLoading />

  const activeView = view

  const tabs = [
    { label: 'Вечер', value: 'evening' },
    { label: 'Утро', value: 'morning' },
  ]

  return (
    <div className="app-shell">
      <div className="app-column">
        <header className="app-header">
          <div className="greeting-block">
            <div className="greeting-text">
              <Text className="greeting-line">Привет,</Text>
              <Text className="greeting-name">{user.username}</Text>
            </div>
            <div className="header-actions">
              <ActionIcon
                className="icon-btn history-btn"
                variant="transparent"
                size={44}
                onClick={handleOpenHistory}
                aria-label={activeView === 'history' ? 'На главную' : 'Открыть историю'}
                title={activeView === 'history' ? 'На главную' : 'История вечеров'}
              >
                {activeView === 'history' ? '🏠' : '📅'}
              </ActionIcon>
              <ActionIcon
                className="icon-btn logout-btn"
                variant="transparent"
                size={44}
                onClick={() => setConfirmingLogout(true)}
                aria-label="Выйти"
                title="Выйти"
              >
                🚪
              </ActionIcon>
            </div>
          </div>

          <div className="brand-block">
            <Title order={1} className="app-title" fz={28}>
              {activeView === 'history' ? 'История' : 'Наутро'}
            </Title>
            <Text className="app-subtitle">
              {activeView === 'history' ? 'Что было, то было' : 'Трекер вечера и план спасения утра.'}
            </Text>
          </div>
        </header>

        {activeView !== 'history' && (
          <SegmentedControl
            className="view-switch"
            value={activeView}
            onChange={(v) => setView(v)}
            aria-label="Экран"
            data={tabs}
          />
        )}

        {syncState !== 'idle' && (
          <Group justify="center" gap={6} mb={8} role="status" aria-live="polite">
            {syncState === 'saving' && (
              <>
                <Loader size={12} color="grape" />
                <Text fz={13} c="ink.5">
                  Сохраняем…
                </Text>
              </>
            )}
            {syncState === 'saved' && (
              <Text fz={13} fw={500} c="#1F7A4D">
                ✓ Сохранено
              </Text>
            )}
            {syncState === 'error' && (
              <>
                <Text fz={13} c="#C83737" role="alert">
                  {syncError}
                </Text>
                {retryableSave && (
                  <Button variant="subtle" size="xs" h={26} px={8} color="grape" onClick={retrySaveEvening}>
                    Повторить
                  </Button>
                )}
              </>
            )}
          </Group>
        )}

        <main>
          {activeView === 'morning' ? (
            <MorningView
              score={score}
              level={level}
              drinks={evening.drinks}
              checklistState={evening.checklist}
              onToggle={(itemId) =>
                updateWorkspace((prev) => ({
                  ...prev,
                  evening: toggleChecklistItem(prev.evening, itemId),
                }))
              }
              showChecklist={Boolean(evening.finishedAt)}
            />
          ) : activeView === 'history' ? (
            <HistoryView
              records={history}
              onGoToEvening={handleGoToEvening}
              onDeleteRecord={handleDeleteRecord}
              onClearHistory={handleClearHistory}
            />
          ) : (
            <EveningView
              evening={evening}
              score={score}
              level={level}
              onAdd={(drink) =>
                updateWorkspace((prev) => ({
                  ...prev,
                  evening: addDrink(prev.evening, drink),
                }))
              }
              onRemove={(drinkId) =>
                updateWorkspace((prev) => ({
                  ...prev,
                  evening: removeDrink(prev.evening, drinkId),
                }))
              }
              onMorning={() => setView('morning')}
              onFinish={handleFinishEvening}
              onNewEvening={handleNewEvening}
              customDrinks={customDrinks}
              onCreateCustom={() => setCustomModal({ opened: true, editing: null })}
              onEditCustom={(editing) => setCustomModal({ opened: true, editing })}
              onDeleteCustom={handleDeleteCustomDrink}
            />
          )}
        </main>

        <Text component="footer" className="disclaimer">
          Развлекательное приложение. Не медицинский совет. За рулём не шутим.
        </Text>
      </div>

      <Modal
        opened={confirmingLogout}
        onClose={() => setConfirmingLogout(false)}
        title="Выйти из приложения?"
        centered
        size="sm"
      >
        <Stack gap={20}>
          <Text fz={15}>Данные аккаунта останутся сохранены. Локальные записи в браузере не удаляются.</Text>
          <Group justify="flex-end" gap={8}>
            <Button variant="white" onClick={() => setConfirmingLogout(false)}>
              Отмена
            </Button>
            <Button
              onClick={async () => {
                setConfirmingLogout(false)
                await ctxLogout()
              }}
            >
              Выйти
            </Button>
          </Group>
        </Stack>
      </Modal>

      <CustomDrinkModal
        opened={customModal.opened}
        onClose={() => setCustomModal({ opened: false, editing: null })}
        onSave={handleSaveCustomDrink}
        customs={customDrinks}
        editing={customModal.editing}
      />
    </div>
  )
}
