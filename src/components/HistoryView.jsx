import { useState } from 'react'
import {
  ActionIcon,
  Button,
  Collapse,
  Group,
  Modal,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import ChevronIcon from './ChevronIcon.jsx'
import { TrashIcon } from './DrinkIcons.jsx'
import { drinkInfo } from '../config/drinks.js'
import { formatScore } from '../lib/score.js'
import { levelTones } from '../theme.js'

const PERIODS = [
  { label: 'Неделя', value: 'week' },
  { label: 'Месяц', value: 'month' },
  { label: 'Все время', value: 'all' },
]

const PERIOD_DAYS = { week: 7, month: 30 }

function inPeriod(timestamp, period) {
  if (period === 'all') return true
  const cutoff = Date.now() - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000
  return timestamp >= cutoff
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function entriesLabel(count) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} записей`
  if (last === 1) return `${count} запись`
  if (last >= 2 && last <= 4) return `${count} записи`
  return `${count} записей`
}

function drinkSummary(drinks) {
  const groups = {}
  for (const d of drinks) {
    const info = drinkInfo(d)
    const label = `${info.emoji} ${info.label}`
    if (!groups[label]) groups[label] = 0
    groups[label] += d.portions
  }
  return Object.entries(groups).map(([name, portions]) => `${name} ×${portions}`).join(', ')
}

export default function HistoryView({ records, onGoToEvening, onDeleteRecord, onClearHistory }) {
  const [expandedId, setExpandedId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmingClear, setConfirmingClear] = useState(false)
  const [period, setPeriod] = useState('all')

  const hasRecords = records.length > 0
  const visibleRecords = records.filter((record) => inPeriod(record.startedAt, period))
  const hasVisibleRecords = visibleRecords.length > 0

  function toggleExpand(id) {
    setExpandedId(expandedId === id ? null : id)
  }

  return (
    <Stack gap={12}>
      {hasRecords && (
        <SegmentedControl
          className="view-switch"
          value={period}
          onChange={setPeriod}
          aria-label="Период истории"
          data={PERIODS}
        />
      )}

      {hasRecords && (
        <Text className="history-count" c="ink.5" fz={14} ta="left">
          Всего: {visibleRecords.length}
        </Text>
      )}

      {!hasRecords ? (
        <Paper bg="lavender.5" p={24} radius="xl" ta="center">
          <Text className="level-emoji" aria-hidden="true">
            📅
          </Text>
          <Title order={3} mt={8}>
            История пока пуста
          </Title>
          <Text className="tile-phrase" fz={15} mt={6}>
            Открой вечер, добавь напитки и заверши его — запись появится здесь. Без графики и
            аналитики, просто факты.
          </Text>
          <Button fullWidth mt={20} h={52} radius="xl" onClick={onGoToEvening}>
            Открыть вечер
          </Button>
        </Paper>
      ) : !hasVisibleRecords ? (
        <Paper bg="lavender.5" p={24} radius="xl" ta="center">
          <Text className="level-emoji" aria-hidden="true">
            📅
          </Text>
          <Title order={3} mt={8}>
            За этот период записей нет
          </Title>
          <Text className="tile-phrase" fz={15} mt={6}>
            Выбери «неделя», «месяц» или «все время», чтобы увидеть нужные вечера.
          </Text>
        </Paper>
      ) : (
        <Stack gap={8}>
          {visibleRecords.map((record) => {
            const isExpanded = expandedId === record.id

            const deleteButton = (
              <ActionIcon
                className="icon-btn"
                variant="transparent"
                size={28}
                onClick={() => setDeletingId(record.id)}
                aria-label="Удалить запись"
                title="Удалить запись"
              >
                <TrashIcon />
              </ActionIcon>
            )

            const details = (record.drinks ?? []).map((d) => {
              const info = drinkInfo(d)
              return {
                key: d.id,
                text: `${info.emoji} ${info.label} · ${info.portionLabel} ×${d.portions} · ${formatTime(d.addedAt)}${info.custom ? ' · свой' : ''}`,
              }
            })

            return (
              <Paper
                key={record.id}
                className="tile tile-level tile-forecast"
                data-level={record.level}
                bg={levelTones[record.level] ?? 'lavender.5'}
                p={24}
                radius="xl"
                component="section"
              >
                <Stack gap={12}>
                  {/* Header: date + emoji + score */}
                  <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
                    <div>
                      <Text className="tile-label">{formatDate(record.startedAt)}</Text>
                      <Group align="baseline" gap={8} mt={2}>
                        <Text className="level-emoji" aria-hidden="true" style={{ fontSize: 28 }}>
                          {record.levelEmoji ?? '📋'}
                        </Text>
                        <Title order={3}>{record.levelTitle}</Title>
                      </Group>
                    </div>
                    <Group align="baseline" gap={4}>
                      <Text className="stat" style={{ fontSize: 36 }}>
                        {formatScore(record.score)}
                      </Text>
                      <Text className="stat-caption" style={{ fontSize: 13 }}>
                        балла
                      </Text>
                    </Group>
                  </Group>

                  {/* Краткая сводка напитков */}
                  {record.drinks && record.drinks.length > 0 && (
                    <div>
                      <Text fz={13} c="ink" fw={600} lh={1.4}>
                        {drinkSummary(record.drinks)}
                      </Text>
                      {record.drinks.length > 1 && (
                        <Text fz={12} c="secondary" lh={1.4}>
                          {entriesLabel(record.drinks.length)}
                        </Text>
                      )}
                    </div>
                  )}

                  {/* Действия с записью: удаление и подробности рядом */}
                  <Group gap={4}>
                    {deleteButton}
                    <ActionIcon
                      className="icon-btn details-toggle"
                      variant="transparent"
                      size={28}
                      onClick={() => toggleExpand(record.id)}
                      aria-label={isExpanded ? 'Скрыть' : 'Подробнее'}
                      title={isExpanded ? 'Скрыть' : 'Подробнее'}
                    >
                      <ChevronIcon expanded={isExpanded} />
                    </ActionIcon>
                  </Group>

                  <Collapse expanded={isExpanded}>
                    <Stack gap={12} mt={8}>
                      {/* Нумерованный список напитков вечера */}
                      {details.length > 0 && (
                        <Stack gap={8}>
                          {details.map((item, index) => (
                            <Group key={item.key} gap={8} wrap="nowrap" align="flex-start">
                              <Text className="detail-index">{index + 1}</Text>
                              <Text fz={13} lh={1.4}>
                                {item.text}
                              </Text>
                            </Group>
                          ))}
                        </Stack>
                      )}
                    </Stack>
                  </Collapse>
                </Stack>
              </Paper>
            )
          })}
        </Stack>
      )}

      {hasRecords &&
        (confirmingClear ? (
          <Paper className="clear-confirm" p={20} radius="xl" component="section">
            <Stack gap={12}>
              <Text fw={700}>Очистить всю историю?</Text>
              <Text className="tile-phrase" fz={14}>
                Все записи будут удалены безвозвратно.
              </Text>
              <Group gap={8} wrap="nowrap">
                <Button
                  onClick={() => {
                    onClearHistory()
                    setConfirmingClear(false)
                    setExpandedId(null)
                    setDeletingId(null)
                  }}
                >
                  Да, очистить
                </Button>
                <Button variant="white" onClick={() => setConfirmingClear(false)}>
                  Отмена
                </Button>
              </Group>
            </Stack>
          </Paper>
        ) : (
          <Button
            variant="transparent"
            className="btn-ghost"
            type="button"
            h="auto"
            px={0}
            onClick={() => setConfirmingClear(true)}
          >
            Очистить историю
          </Button>
        ))}

      <Modal
        opened={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Удалить вечер?"
        centered
        size="sm"
      >
        <Stack gap={20}>
          <Text fz={15}>Запись об этом вечере будет удалена безвозвратно.</Text>
          <Group justify="flex-end" gap={8}>
            <Button variant="white" onClick={() => setDeletingId(null)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                onDeleteRecord(deletingId)
                setDeletingId(null)
                if (expandedId === deletingId) setExpandedId(null)
              }}
            >
              Удалить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}
