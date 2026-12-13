import { ActionIcon, SegmentedControl, Text, Title } from '@mantine/core'
import { useNightTheme } from '../../lib/useNightTheme.js'

// Каркас экрана «Наутро» для историй: шапка, вкладки и футер как в App.
export default function PageChrome({
  view,
  onViewChange,
  onOpenHistory,
  username = 'Демо',
  children,
}) {
  useNightTheme(view)

  return (
    <>
      <header className="app-header">
        <div className="greeting-block">
          <div className="greeting-text">
            <Text className="greeting-line">Привет,</Text>
            <Text className="greeting-name">{username}</Text>
          </div>
          <div className="header-actions">
            <ActionIcon
              className="icon-btn history-btn"
              variant="transparent"
              size={44}
              onClick={onOpenHistory}
              aria-label={view === 'history' ? 'На главную' : 'Открыть историю'}
              title={view === 'history' ? 'На главную' : 'История вечеров'}
            >
              {view === 'history' ? '🏠' : '📅'}
            </ActionIcon>
          </div>
        </div>

        <div className="brand-block">
          <Title order={1} className="app-title">
            {view === 'history' ? 'История' : 'Наутро'}
          </Title>
          <Text className="app-subtitle">
            {view === 'history' ? 'Что было, то было' : 'Трекер вечера и план спасения утра.'}
          </Text>
        </div>
      </header>

      {view !== 'history' && (
        <SegmentedControl
          className="view-switch"
          value={view}
          onChange={onViewChange}
          aria-label="Экран"
          data={[
            { label: 'Вечер', value: 'evening' },
            { label: 'Утро', value: 'morning' },
          ]}
        />
      )}

      <main>{children}</main>

      <Text component="footer" className="disclaimer">
        Развлекательное приложение. Не медицинский совет. За рулём не шутим.
      </Text>
    </>
  )
}
