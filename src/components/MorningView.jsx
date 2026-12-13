import { useEffect, useId, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  Collapse,
  Group,
  Paper,
  Stack,
  Table,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core'
import Checklist from './Checklist.jsx'
import DrinkSummary from './DrinkSummary.jsx'
import { DRINK_TYPES } from '../config/drinks.js'
import { getChecklist } from '../config/checklist.js'
import { LEVELS } from '../config/levels.js'
import { SUNRISE, sunOffsetForProgress, sunOriginForViewport } from '../config/sunrise.js'
import { formatScore } from '../lib/score.js'
import { levelTones } from '../theme.js'

const formatPortion = (type) =>
  type.unit === 'шт.'
    ? '1 шт.'
    : type.standardVolume >= 1000
      ? `${type.standardVolume / 1000} л`
      : `${type.standardVolume} ${type.unit}`

function pluralize(count, forms) {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) return forms[2]
  if (mod10 === 1) return forms[0]
  if (mod10 >= 2 && mod10 <= 4) return forms[1]
  return forms[2]
}

function timeSince(timestamp, now) {
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60000))
  if (minutes < 1) return 'только что'
  if (minutes < 60) return `${minutes} ${pluralize(minutes, ['минуту', 'минуты', 'минут'])} назад`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ${pluralize(hours, ['час', 'часа', 'часов'])} назад`
  const days = Math.floor(hours / 24)
  return `${days} ${pluralize(days, ['день', 'дня', 'дней'])} назад`
}

export default function MorningView({
  score,
  level,
  drinks,
  checklistState,
  onToggle,
  showChecklist = false,
}) {
  // Чек-лист — только у завершённого вечера. До этого утро доступно как
  // предпросмотр, но отметки и Лучи неактивны.
  const checklistVisible = Boolean(showChecklist)
  const items = getChecklist(level.level)
  const done = checklistVisible ? items.filter((item) => checklistState[item.id]).length : 0
  const total = items.length
  const progress = checklistVisible && total > 0 ? done / total : 0
  const allDone = checklistVisible && total > 0 && done === total

  const [formulaOpen, setFormulaOpen] = useState(false)
  const formulaId = useId()

  // Время с последнего напитка обновляем раз в минуту, пока экран открыт.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const lastDrinkAt = drinks.reduce((latest, drink) => {
    const timestamp = Number(drink.addedAt)
    return Number.isFinite(timestamp) && timestamp > latest ? timestamp : latest
  }, 0)

  const wasAllDone = useRef(allDone)
  const userToggled = useRef(false)

  useEffect(() => {
    const shouldCelebrate = allDone && !wasAllDone.current && userToggled.current
    wasAllDone.current = allDone
    userToggled.current = false
    if (!shouldCelebrate) return

    // Лучи — только при реальном completes и только без reduced motion.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const origin = sunOriginForViewport(window.innerWidth, window.innerHeight)
    confetti({ ...SUNRISE.confetti, origin })
  }, [allDone])

  function handleToggle(itemId) {
    userToggled.current = true
    onToggle(itemId)
  }

  const sunStyle = {
    '--sun-size': `${SUNRISE.size}px`,
    '--sun-y': `${sunOffsetForProgress(progress)}px`,
    '--sun-duration': `${SUNRISE.durationMs}ms`,
  }

  if (allDone) {
    return (
      <>
        <div className="morning-sun" style={sunStyle} aria-hidden="true" />
        <Stack gap={16} align="center" ta="center" className="morning-finish">
          <Text component="p" className="morning-finish-title">
            {SUNRISE.message}
          </Text>
          <Text className="morning-finish-note" c="ink.5">
            {SUNRISE.historyPrompt}
          </Text>
        </Stack>
      </>
    )
  }

  return (
    <>
      <div className="morning-sun" style={sunStyle} aria-hidden="true" />
      <Stack gap={12}>
        <Paper
          className="tile tile-level dawn-rise"
          data-level={level.level}
          bg={levelTones[level.level]}
          p={24}
          radius="xl"
          component="section"
        >
          <Stack gap={14}>
            <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
              <Text className="tile-label">уровень {level.level} из 5</Text>
              <Text className="level-emoji" aria-hidden="true">
                {level.emoji}
              </Text>
            </Group>

            <div>
              <Title order={2}>{level.title}</Title>
              <Text className="tile-phrase" mt={8}>
                {level.phrase}
              </Text>
            </div>

            <Group align="baseline" gap={8} mt={2}>
              <Text className="stat">{formatScore(score)}</Text>
              <Text className="stat-caption">по вайбам</Text>
            </Group>

            {lastDrinkAt > 0 && (
              <Text className="morning-last-drink" c="ink.5" fz={13}>
                последний напиток — {timeSince(lastDrinkAt, now)}
              </Text>
            )}
          </Stack>
        </Paper>

        <DrinkSummary drinks={drinks} />

        {checklistVisible ? (
          <Checklist items={items} checked={checklistState} onToggle={handleToggle} />
        ) : (
          <Text className="checklist-locked" c="ink.5" fz={14} ta="center">
            Чек-лист появится после завершения вечера.
          </Text>
        )}

        <Paper radius="xl" p={24} bg="var(--nt-surface)" component="section">
          <UnstyledButton
            className="formula-toggle"
            type="button"
            aria-expanded={formulaOpen}
            aria-controls={formulaId}
            onClick={() => setFormulaOpen((value) => !value)}
          >
            <span>Как считаем</span>
            <span className="formula-mark" aria-hidden="true">
              {formulaOpen ? '−' : '+'}
            </span>
          </UnstyledButton>

          <Collapse expanded={formulaOpen}>
            <div id={formulaId}>
              <Text c="ink.5" fz={13} lh={1.5} mt={12}>
                Баллы = вес напитка × (объём порции / стандартная порция) × количество. Это игра, а
                не измерение.
              </Text>

              <Table className="formula-table" withRowBorders={false}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Напиток</Table.Th>
                    <Table.Th>Стандартная порция</Table.Th>
                    <Table.Th>Баллы</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {DRINK_TYPES.map((type) => (
                    <Table.Tr key={type.id}>
                      <Table.Td>
                        {type.emoji} {type.label}
                      </Table.Td>
                      <Table.Td>{formatPortion(type)}</Table.Td>
                      <Table.Td>{formatScore(type.scorePerStandard)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>

              <Text c="ink.5" fz={12} lh={1.45} mt={8}>
                Уровни:{' '}
                {LEVELS.map((item) => `${item.range} — ${item.title.toLowerCase()}`).join(', ')}.
              </Text>
            </div>
          </Collapse>
        </Paper>
      </Stack>
    </>
  )
}
