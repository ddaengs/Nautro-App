import { useEffect, useMemo, useState } from 'react'
import EveningView from '../../components/EveningView.jsx'
import MorningView from '../../components/MorningView.jsx'
import HistoryView from '../../components/HistoryView.jsx'
import CustomDrinkModal from '../../components/CustomDrinkModal.jsx'
import { registerCustomDrinks } from '../../config/drinks.js'
import { getLevel } from '../../config/levels.js'
import { totalScore } from '../../lib/score.js'
import { addDrink, createEvening, makeCustomDrink, removeDrink, toggleChecklistItem } from '../../lib/storage.js'
import { AT, makeEvening } from '../fixtures.js'
import PageChrome from './PageChrome.jsx'

// Полноценный демо-экран приложения без localStorage: все действия работают
// внутри истории, но не трогают сохранённый вечер.
export default function AppDemo({
  initialDrinks = [],
  initialChecklist = {},
  initialFinished = false,
  initialView = 'evening',
}) {
  const [evening, setEvening] = useState(() => ({
    ...makeEvening(initialDrinks, initialChecklist),
    finishedAt: initialFinished ? AT : null,
  }))
  const [view, setView] = useState(initialView)
  const [historyReturnView, setHistoryReturnView] = useState(initialView)
  const [history, setHistory] = useState([])
  const [customDrinks, setCustomDrinks] = useState([])
  const [customModal, setCustomModal] = useState({ opened: false, editing: null })
  const [user] = useState({ id: 'demo-user', username: 'Демо' })

  useEffect(() => {
    registerCustomDrinks(customDrinks)
    return () => registerCustomDrinks([])
  }, [customDrinks])

  const score = useMemo(() => totalScore(evening.drinks), [evening.drinks])
  const level = useMemo(() => getLevel(score), [score])
  const activeView = view

  function handleFinishEvening() {
    const newRecord = {
      id: `record-${Date.now()}`,
      startedAt: evening.startedAt,
      finishedAt: Date.now(),
      drinks: [...evening.drinks],
      score,
      level,
      levelEmoji: level.emoji,
      levelTitle: level.title,
    }
    setHistory((prev) => [newRecord, ...prev])
    setEvening((prev) => ({ ...prev, finishedAt: newRecord.finishedAt }))
    setHistoryReturnView('evening')
    // Остаёмся на экране вечера: история открывается только по кнопке в шапке.
  }

  function handleDeleteRecord(recordId) {
    setHistory((prev) => prev.filter((r) => r.id !== recordId))
  }

  function handleClearHistory() {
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

  function handleSaveCustomDrink(draft) {
    const next = draft.id
      ? customDrinks.map((item) => (item.id === draft.id ? draft : item))
      : [...customDrinks, makeCustomDrink(draft)]
    registerCustomDrinks(next)
    setCustomDrinks(next)
    setCustomModal({ opened: false, editing: null })
  }

  return (
    <PageChrome
      view={activeView}
      onViewChange={setView}
      onOpenHistory={handleOpenHistory}
      username={user.username}
    >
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
          onAdd={(item) => setEvening((prev) => addDrink(prev, item))}
          onRemove={(drinkId) => setEvening((prev) => removeDrink(prev, drinkId))}
          onMorning={() => setView('morning')}
          onFinish={handleFinishEvening}
          onNewEvening={handleNewEvening}
          customDrinks={customDrinks}
          onCreateCustom={() => setCustomModal({ opened: true, editing: null })}
          onEditCustom={(editing) => setCustomModal({ opened: true, editing })}
          onDeleteCustom={(id) => {
            const next = customDrinks.filter((item) => item.id !== id)
            registerCustomDrinks(next)
            setCustomDrinks(next)
          }}
        />
      )}
      <CustomDrinkModal
        opened={customModal.opened}
        onClose={() => setCustomModal({ opened: false, editing: null })}
        onSave={handleSaveCustomDrink}
        customs={customDrinks}
        editing={customModal.editing}
      />
    </PageChrome>
  )
}
