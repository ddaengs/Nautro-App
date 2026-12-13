import { useState } from 'react'
import { Box, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import DrinkForm from './DrinkForm.jsx'
import DrinkList from './DrinkList.jsx'
import { formatScore } from '../lib/score.js'
import { levelTones } from '../theme.js'

function entriesLabel(count) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} записей`
  if (last === 1) return `${count} запись`
  if (last >= 2 && last <= 4) return `${count} записи`
  return `${count} записей`
}

export default function EveningView({
  evening,
  score,
  level,
  onAdd,
  onRemove,
  onMorning,
  onFinish,
  onNewEvening,
  customDrinks,
  onCreateCustom,
  onEditCustom,
  onDeleteCustom,
}) {
  const hasDrinks = evening.drinks.length > 0
  const [confirmingFinish, setConfirmingFinish] = useState(false)

  // Завершённый вечер остаётся на экране: никаких прогнозов и «пока трезво».
  if (evening.finishedAt) {
    return (
      <Stack gap={12}>
        <Paper className="tile tile-finished" bg="var(--nt-surface)" p={24} radius="xl" component="section">
          <Stack gap={14}>
            <Text className="tile-label">вечер завершён</Text>
            <div>
              <Title order={2}>Всё, что было — уже в истории.</Title>
              <Text className="tile-phrase" mt={8}>
                Посмотри утро на вкладке выше или начни новый вечер.
              </Text>
            </div>
          </Stack>
        </Paper>
        <div className="actions">
          <Button fullWidth type="button" onClick={onNewEvening}>
            Начать новый вечер
          </Button>
        </div>
      </Stack>
    )
  }

  return (
    <Stack gap={12}>
      <Paper
        className="tile tile-level tile-forecast"
        data-level={hasDrinks ? level.level : undefined}
        bg={hasDrinks ? levelTones[level.level] : 'lavender.5'}
        p={24}
        radius="xl"
        component="section"
      >
        <Stack gap={16}>
          <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
            <Text className="tile-label">прогноз на утро</Text>
            {hasDrinks && (
              <Text className="tile-label">уровень {level.level} из 5</Text>
            )}
          </Group>

          {hasDrinks ? (
            <>
              <Group align="flex-start" gap={14} wrap="nowrap">
                <Text className="level-emoji" aria-hidden="true">
                  {level.emoji}
                </Text>
                <Box style={{ minWidth: 0 }}>
                  <Title order={2}>{level.title}</Title>
                  <Text className="tile-phrase" mt={6}>
                    {level.phrase}
                  </Text>
                </Box>
              </Group>

              <Group align="baseline" gap={8} mt={2}>
                <Text className="stat">{formatScore(score)}</Text>
                <Text className="stat-caption">по вайбам</Text>
              </Group>
            </>
          ) : (
            <>
              <Text className="level-emoji" aria-hidden="true">
                🌙
              </Text>
              <div>
                <Title order={2}>Пока трезво. Подозрительно.</Title>
                <Text className="tile-phrase" mt={6}>
                  Добавь первый напиток — и посмотрим, каким будет утро.
                </Text>
              </div>
            </>
          )}
        </Stack>
      </Paper>

      <Paper className="tile tile-add" bg="sky.5" p={24} radius="xl" component="section">
        <Stack gap={16}>
          <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
            <Box style={{ minWidth: 0 }}>
              <Title order={3}>Добавить напиток</Title>
              <Text className="tile-phrase" fz={15} mt={4}>
                Что ещё было? Считаем по-честному, по вайбам.
              </Text>
            </Box>
            <Text className="level-emoji" aria-hidden="true">
              🍸
            </Text>
          </Group>

          <DrinkForm
            onAdd={onAdd}
            customDrinks={customDrinks}
            onCreateCustom={onCreateCustom}
            onEditCustom={onEditCustom}
            onDeleteCustom={onDeleteCustom}
          />
        </Stack>
      </Paper>

      {hasDrinks && (
        <section className="section-block" aria-labelledby="drinks-heading">
          <Group justify="space-between" align="center" className="section-head" wrap="nowrap">
            <Text id="drinks-heading" className="section-label">
              За вечер
            </Text>
            <Text className="section-meta">{entriesLabel(evening.drinks.length)}</Text>
          </Group>
          <DrinkList drinks={evening.drinks} onRemove={onRemove} />
        </section>
      )}

      {hasDrinks && (
        <div className="actions">
          <Button fullWidth type="button" variant="white" onClick={onMorning}>
            Что будет утром?
          </Button>
          {confirmingFinish ? (
            <Paper className="finish-confirm" p={20} radius="xl" component="section">
              <Stack gap={12}>
                <Text fw={700}>Завершить вечер?</Text>
                <Text className="tile-phrase" fz={14}>
                  Вечер сохранится в истории: дата, напитки и уровень утра. После этого начнётся
                  новый вечер.
                </Text>
                <Group gap={8} wrap="nowrap">
                  <Button
                    onClick={() => {
                      setConfirmingFinish(false)
                      onFinish()
                    }}
                  >
                    Да, завершить
                  </Button>
                  <Button variant="white" onClick={() => setConfirmingFinish(false)}>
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
              onClick={() => setConfirmingFinish(true)}
            >
              Завершить вечер
            </Button>
          )}
        </div>
      )}
    </Stack>
  )
}
