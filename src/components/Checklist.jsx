import { Checkbox, Group, Paper, Progress, Stack, Text } from '@mantine/core'

// Короткая реплика к прогрессу: меняется по мере выполнения, а не только в конце.
function progressNote(done, total) {
  if (done === 0) return 'начни с воды.'
  if (done === total) return 'всё, ты человек.'
  if (done === total - 1) return 'остался последний пункт.'
  if (done === 1) return 'первый шаг есть.'

  const ratio = done / total
  if (ratio === 0.5) return 'ровно половина.'
  if (ratio < 1 / 3) return 'дело идёт.'
  if (ratio < 0.5) return 'почти половина.'
  if (ratio < 2 / 3) return 'больше половины.'
  return 'ты уже почти человек.'
}

export default function Checklist({ items, checked, onToggle }) {
  const done = items.filter((item) => checked[item.id]).length
  const total = items.length
  const percent = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <Stack gap={12}>
      <Paper className="tile progress-tile" bg="peach.5" p={24} radius="xl" component="section">
        <Stack gap={14}>
          <div className="progress-head">
            <div>
              <Text className="tile-label">план восстановления</Text>
              <Group align="baseline" gap={6} mt={6}>
                <Text className="stat">{done}</Text>
                <Text className="stat-sub">из {total}</Text>
              </Group>
            </div>
            <Text className="progress-note">{progressNote(done, total)}</Text>
          </div>

          <Progress
            value={percent}
            color="coral.5"
            aria-label={`Выполнено ${done} из ${total}`}
          />
        </Stack>
      </Paper>

      <Stack gap={8} className="checklist-list">
        {items.map((item) => {
          const isDone = Boolean(checked[item.id])
          return (
            <Paper
              key={item.id}
              component="label"
              className="checklist-card"
              data-done={isDone ? 'true' : 'false'}
              radius="lg"
              p={16}
              pl={20}
            >
              <Group gap={14} wrap="nowrap" align="center">
                <Checkbox
                  checked={isDone}
                  onChange={() => onToggle(item.id)}
                  aria-label={item.text}
                />
                <Text className={isDone ? 'checklist-text is-checked' : 'checklist-text'}>
                  {item.text}
                </Text>
              </Group>
            </Paper>
          )
        })}
      </Stack>
    </Stack>
  )
}
