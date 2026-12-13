import { useId, useState } from 'react'
import { ActionIcon, Collapse, Group, Paper, Stack, Text } from '@mantine/core'
import ChevronIcon from './ChevronIcon.jsx'
import { drinkInfo } from '../config/drinks.js'
import { drinkScore, formatScore } from '../lib/score.js'

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

// Компактная сводка вечера для экрана «Утро»: только эмодзи и количество порций.
// Полный список с порциями, временем и баллами раскрывается по кнопке.
export default function DrinkSummary({ drinks }) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()

  const byLabel = new Map()
  for (const drink of drinks) {
    const info = drinkInfo(drink)
    const count = Number(drink.portions)
    if (!Number.isFinite(count) || count <= 0) continue
    const current = byLabel.get(info.label) ?? { ...info, portions: 0 }
    current.portions += count
    byLabel.set(info.label, current)
  }
  const groups = [...byLabel.values()]

  if (!groups.length) return null

  const summaryLabel = groups.map(({ label, portions }) => `${label}: ${portions}`).join(', ')

  return (
    <Paper className="summary-card" radius="xl" p={20} component="section">
      <Stack gap={8}>
        <Text className="tile-label">напитки за вечер</Text>

        <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
          <Group
            gap={12}
            wrap="wrap"
            role="img"
            aria-label={`Напитки за вечер — ${summaryLabel}`}
          >
            {groups.map(({ label, emoji, portions }) => (
              <Group key={label} gap={3} wrap="nowrap" align="baseline">
                <Text component="span" fz={28} lh={1} aria-hidden="true">
                  {emoji}
                </Text>
                <Text component="span" fz={13} fw={600} c="ink.5" aria-hidden="true">
                  ×{portions}
                </Text>
              </Group>
            ))}
          </Group>

          <ActionIcon
            className="icon-btn details-toggle"
            variant="transparent"
            size={28}
            type="button"
            aria-label={open ? 'Скрыть' : 'Подробнее'}
            title={open ? 'Скрыть' : 'Подробнее'}
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronIcon expanded={open} />
          </ActionIcon>
        </Group>

        <Collapse expanded={open}>
          <div id={detailsId}>
            <Stack gap={0} mt={6}>
              {drinks.map((drink, index) => {
                const info = drinkInfo(drink)
                return (
                  <Group
                    key={drink.id ?? `${drink.typeId}-${index}`}
                    className="summary-row"
                    justify="space-between"
                    align="baseline"
                    gap="sm"
                    wrap="wrap"
                  >
                    <Text component="span" className="summary-name">
                      {info.emoji} {info.label} · {info.portionLabel} × {drink.portions}
                      {info.custom && <span className="chip-own">свой</span>}
                    </Text>
                    <Text component="span" className="summary-meta">
                      {formatTime(drink.addedAt)} · {formatScore(drinkScore(drink))} б.
                    </Text>
                  </Group>
                )
              })}
            </Stack>
          </div>
        </Collapse>
      </Stack>
    </Paper>
  )
}
