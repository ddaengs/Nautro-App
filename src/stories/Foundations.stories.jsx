import { Box, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { LEVELS } from '../config/levels.js'
import { levelTones, theme } from '../theme.js'

const COLORS = [
  { name: 'Primary', token: 'ink.9', color: theme.colors.ink[9], dark: true },
  { name: 'Primary hover', token: 'ink.7', color: theme.colors.ink[7], dark: true },
  { name: 'Secondary', token: 'ink.5', color: theme.colors.ink[5], dark: true },
  { name: 'Tertiary', token: 'coral.5', color: theme.colors.coral[5], dark: false },
  { name: 'Neutral', token: 'body', color: '#FBF4E6', dark: false },
  { name: 'Surface', token: 'white', color: '#FFFFFF', dark: false },
  { name: 'Outline', token: 'outline', color: '#ECE5D8', dark: false },
  { name: 'Sage', token: 'sage.5', color: theme.colors.sage[5], dark: false },
  { name: 'Butter', token: 'butter.5', color: theme.colors.butter[5], dark: false },
  { name: 'Peach', token: 'peach.5', color: theme.colors.peach[5], dark: false },
  { name: 'Pink', token: 'pink.5', color: theme.colors.pink[5], dark: false },
  { name: 'Lavender', token: 'lavender.5', color: theme.colors.lavender[5], dark: false },
  { name: 'Sky', token: 'sky.5', color: theme.colors.sky[5], dark: false },
]

function Swatch({ name, token, color, dark }) {
  return (
    <Box
      p={16}
      style={{
        background: color,
        color: dark ? '#ffffff' : 'var(--nt-ink)',
        borderRadius: 20,
        minHeight: 108,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Text fz={13} fw={700}>
        {name}
      </Text>
      <div>
        <Text fz={11} opacity={0.7}>
          {token}
        </Text>
        <Text fz={11} opacity={0.7} ff="monospace">
          {color}
        </Text>
      </div>
    </Box>
  )
}

const meta = {
  title: 'Основа/Цвета',
  parameters: {
    layout: 'fullscreen',
    canvasWidth: 720,
    docs: {
      description: {
        component: 'Палитра из DESIGN.md: кремовый фон, чёрные акценты и шесть пастельных плиток.',
      },
    },
  },
}

export default meta

export const Palette = {
  name: 'Палитра',
  render: () => (
    <Stack gap={16}>
      <div>
        <Title order={2}>Палитра</Title>
        <Text c="ink.5" fz={14} mt={4}>
          Чёрный — только для главных действий и активных состояний. Пастель несёт смысл: холодная
          для вечера, тёплая для утра.
        </Text>
      </div>
      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing={12}>
        {COLORS.map((item) => (
          <Swatch key={item.name} {...item} />
        ))}
      </SimpleGrid>
    </Stack>
  ),
}

export const Levels = {
  name: 'Цвета уровней',
  render: () => (
    <Stack gap={16}>
      <div>
        <Title order={2}>Пять уровней</Title>
        <Text c="ink.5" fz={14} mt={4}>
          От шалфейного «Огурчика» до розового «Отмени всё на завтра».
        </Text>
      </div>
      <Stack gap={10}>
        {LEVELS.map((level) => (
          <Paper key={level.level} bg={levelTones[level.level]} p={20} radius="lg">
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Text fz={12} fw={600} opacity={0.65}>
                уровень {level.level} · {level.range}
              </Text>
              <Text fz={26} lh={1} aria-hidden="true">
                {level.emoji}
              </Text>
            </Group>
            <Title order={3} mt={8}>
              {level.title}
            </Title>
            <Text className="tile-phrase" fz={15} mt={4}>
              {level.phrase}
            </Text>
          </Paper>
        ))}
      </Stack>
    </Stack>
  ),
}
