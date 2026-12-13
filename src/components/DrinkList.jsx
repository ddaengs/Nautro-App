import { ActionIcon, Box, Group, Paper, Stack, Text } from '@mantine/core'
import { drinkInfo } from '../config/drinks.js'
import { drinkScore, formatScore } from '../lib/score.js'

const formatTime = (timestamp) =>
  new Date(timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

export default function DrinkList({ drinks, onRemove }) {
  return (
    <Stack gap={8}>
      {drinks.map((drink) => {
        const info = drinkInfo(drink)
        return (
          <Paper key={drink.id} className="drink-card" radius="lg" p={16}>
            <Group gap={12} wrap="nowrap" align="center">
              <span className="drink-emoji" aria-hidden="true">
                {info.emoji}
              </span>
              <Box style={{ flex: 1, minWidth: 0 }}>
                <Text className="drink-name">
                  {info.label} · {info.portionLabel}
                  {info.custom && <span className="chip-own">свой</span>}
                </Text>
                <Text className="drink-meta">
                  ×{drink.portions} · {formatTime(drink.addedAt)} ·{' '}
                  {formatScore(drinkScore(drink))} б.
                </Text>
              </Box>
              <ActionIcon
                className="icon-btn"
                variant="transparent"
                size={44}
                type="button"
                onClick={() => onRemove(drink.id)}
                aria-label={`Удалить: ${info.label}`}
                title="Удалить"
              >
                ✕
              </ActionIcon>
            </Group>
          </Paper>
        )
      })}
    </Stack>
  )
}
