import { useEffect, useMemo, useRef, useState } from 'react'
import { ActionIcon, Button, Group, Modal, SegmentedControl, Stack, Text, Title } from '@mantine/core'
import { useAuth } from './lib/authContext.jsx'
import { hasLegacyData, logout, markMigrated, removeLegacyData } from './lib/auth.js'
import AuthScreen from './components/AuthScreen.jsx'
import EveningView from './components/EveningView.jsx'
import MorningView from './components/MorningView.jsx'
import HistoryView from './components/HistoryView.jsx'
import CustomDrinkModal from './components/CustomDrinkModal.jsx'
import { registerCustomDrinks } from './config/drinks.js'
import { getLevel } from './config/levels.js'
import { totalScore } from './lib/score.js'
import { useNightTheme } from './lib/useNightTheme.js'
import {
  addDrink,
  addToHistory,
  clearHistory,
  createEvening,
  finishEvening,
  loadCustomDrinks,
  loadEvening,
  loadHistory,
  makeCustomDrink,
  removeDrink,
  removeFromHistory,
  saveCustomDrinks,
  saveEvening,
  toggleChecklistItem,
} from './lib/storage.js'

export default function App() {
  const { user, authenticated, login } = useAuth()

  // После входа — мигрируем старые данные, если они есть
  const handledRef = useRef(false)
  useEffect(() => {
    if (authenticated && !handledRef.current) {
      handledRef.current = true
      if (hasLegacyData()) {
        migrateLegacyData(user.id)
      }
    }
  }, [authenticated, user])

  if (!authenticated || !user) {
    return <AuthScreen onSuccess={(u) => login(u)} />
  }

  return <AppWithUser userId={user.id} user={user} />
}

function migrateLegacyData(userId) {
  try {
    const raw = localStorage.getItem('nautro.evening.v1')
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.drinks)) return
    const clean = {
      id: createEvening().id,
      startedAt: parsed.startedAt || Date.now(),
      drinks: parsed.drinks || [],
      checklist: parsed.checklist || {},
    }
    localStorage.setItem(`nautro:${userId}:evening`, JSON.stringify(clean))
    localStorage.removeItem('nautro.evening.v1')
    markMigrated()
  } catch {
    // migration fail — non-fatal
  }
}

function AppWithUser({ userId, user }) {
  const { logout: ctxLogout } = useAuth()
  const [evening, setEvening] = useState(() => loadEvening(userId) ?? createEvening())
  const [history, setHistory] = useState(() => loadHistory(userId))
  const [customDrinks, setCustomDrinks] = useState(() => loadCustomDrinks(userId))
  const [customModal, setCustomModal] = useState({ opened: false, editing: null })
  const [view, setView] = useState('evening')
  const [historyReturnView, setHistoryReturnView] = useState('evening')
  const [confirmingLogout, setConfirmingLogout] = useState(false)

  useEffect(() => {
    saveEvening(userId, evening)
  }, [userId, evening])

  useEffect(() => {
    setHistory(loadHistory(userId))
  }, [userId])

  useEffect(() => {
    const list = loadCustomDrinks(userId)
    setCustomDrinks(list)
    registerCustomDrinks(list)
  }, [userId])

  useEffect(() => {
    saveCustomDrinks(userId, customDrinks)
  }, [userId, customDrinks])

  const score = useMemo(() => totalScore(evening.drinks), [evening.drinks])
  const level = useMemo(() => getLevel(score), [score])

  const activeView = view

  useNightTheme(activeView)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [activeView])

  function handleFinishEvening() {
    const newRecord = {
      ...finishEvening(evening, score, level.level),
      levelEmoji: level.emoji,
      levelTitle: level.title,
    }
    addToHistory(userId, newRecord)
    setHistory((prev) => [newRecord, ...prev])
    markMigrated()
    removeLegacyData()
    // Вечер остаётся доступным: по finishedAt чек-лист открывается на утре,
    // а экран вечера больше не показывает «пока трезво».
    setEvening((prev) => ({ ...prev, finishedAt: newRecord.finishedAt }))
    setHistoryReturnView('evening')
    // Остаёмся на экране вечера: история открывается только по кнопке в шапке.
  }

  function handleDeleteRecord(recordId) {
    removeFromHistory(userId, recordId)
    setHistory((prev) => prev.filter((record) => record.id !== recordId))
  }

  function handleClearHistory() {
    clearHistory(userId)
    setHistory([])
  }

  function handleGoToEvening() {
    setView('evening')
  }

  function handleNewEvening() {
    setEvening(createEvening())
    setHistoryReturnView('evening')
    setView('evening')
  }

  function handleSaveCustomDrink(draft) {
    const next = draft.id
      ? customDrinks.map((item) => (item.id === draft.id ? draft : item))
      : [...customDrinks, makeCustomDrink(draft)]
    registerCustomDrinks(next)
    setCustomDrinks(next)
    setCustomModal({ opened: false, editing: null })
  }

  function handleDeleteCustomDrink(id) {
    const next = customDrinks.filter((item) => item.id !== id)
    registerCustomDrinks(next)
    setCustomDrinks(next)
  }

  function handleOpenHistory() {
    if (view === 'history') {
      setView(historyReturnView)
      return
    }
    setHistoryReturnView(activeView === 'morning' ? 'morning' : 'evening')
    setView('history')
  }

  function handleCloseHistory() {
    setView(historyReturnView)
  }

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

        <main>
          {activeView === 'morning' ? (
            <MorningView
              score={score}
              level={level}
              drinks={evening.drinks}
              checklistState={evening.checklist}
              onToggle={(itemId) => setEvening((prev) => toggleChecklistItem(prev, itemId))}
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
              onAdd={(drink) => setEvening((prev) => addDrink(prev, drink))}
              onRemove={(drinkId) => setEvening((prev) => removeDrink(prev, drinkId))}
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
          <Text fz={15}>Текущий вечер и история останутся сохранены на этом устройстве.</Text>
          <Group justify="flex-end" gap={8}>
            <Button variant="white" onClick={() => setConfirmingLogout(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                setConfirmingLogout(false)
                logout()
                ctxLogout()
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
