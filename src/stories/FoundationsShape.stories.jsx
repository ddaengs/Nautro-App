import { Box, Group, Paper, Stack, Text, Title } from '@mantine/core'

const RADII = [
  { token: 'xl', value: 36, label: '36px · плитки' },
  { token: 'lg', value: 28, label: '28px · карточки' },
  { token: 'md', value: 20, label: '20px · поля' },
  { token: 'sm', value: 10, label: '10px · чекбоксы' },
  { token: 'full', value: 9999, label: '9999px · кнопки' },
]

const SPACING = [
  { token: 'xs', value: 4 },
  { token: 'sm', value: 8 },
  { token: 'md', value: 16 },
  { token: 'lg', value: 24 },
  { token: 'xl', value: 32 },
]

const SIZES = [
  { label: 'Кнопка / поле', value: 52, color: 'lavender.5' },
  { label: 'Чип / вкладка', value: 40, color: 'sky.5' },
  { label: 'Чекбокс', value: 28, color: 'sage.5' },
  { label: 'Прогресс', value: 12, color: 'coral.5' },
]

const meta = {
  title: 'Основа/Формы и отступы',
  parameters: {
    layout: 'fullscreen',
    canvasWidth: 640,
    docs: {
      description: {
        component:
          'Всё круглое: плитки 28–36px, кнопки и чипы — таблетки. Шаг сетки 4px, основные величины кратны 8.',
      },
    },
  },
}

export default meta

export const Shapes = {
  name: 'Радиусы',
  render: () => (
    <Stack gap={20}>
      <div>
        <Title order={2}>Радиусы</Title>
        <Text c="ink.5" fz={14} mt={4}>
          Крупные плитки одного ряда — с одним радиусом. Острых углов нет.
        </Text>
      </div>
      <Paper radius="xl" p={24} bg="var(--nt-surface)">
        <Group gap={20} align="flex-end" wrap="wrap">
          {RADII.map((item) => (
            <div key={item.token}>
              <Box
                w={88}
                h={88}
                bg="lavender.5"
                style={{ borderRadius: Math.min(item.value, 44) }}
              />
              <Text fz={12} fw={600} mt={8}>
                {item.token}
              </Text>
              <Text fz={11} c="ink.5">
                {item.label}
              </Text>
            </div>
          ))}
        </Group>
      </Paper>
    </Stack>
  ),
}

export const Spacing = {
  name: 'Отступы',
  render: () => (
    <Stack gap={20}>
      <div>
        <Title order={2}>Отступы</Title>
        <Text c="ink.5" fz={14} mt={4}>
          Между блоками 12px, внутри плиток 24px, поля экрана 20px.
        </Text>
      </div>
      <Paper radius="xl" p={24} bg="var(--nt-surface)">
        <Stack gap={14}>
          {SPACING.map((item) => (
            <Group key={item.token} gap={12} wrap="nowrap" align="center">
              <Text fz={12} fw={600} w={52}>
                {item.token}
              </Text>
              <Box
                h={16}
                w={item.value * 8}
                bg="sky.5"
                style={{ borderRadius: 9999 }}
              />
              <Text fz={12} c="ink.5">
                {item.value}px
              </Text>
            </Group>
          ))}
          <Group gap={12} wrap="nowrap" align="center">
            <Text fz={12} fw={600} w={52}>
              gutter
            </Text>
            <Box h={16} w={12 * 8} bg="peach.5" style={{ borderRadius: 9999 }} />
            <Text fz={12} c="ink.5">
              12px
            </Text>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  ),
}

export const Sizes = {
  name: 'Высоты',
  render: () => (
    <Stack gap={20}>
      <div>
        <Title order={2}>Высоты</Title>
        <Text c="ink.5" fz={14} mt={4}>
          Кнопки и поля — 52px, чтобы удобно попадать пальцем. Чипы и вкладки — 40px.
        </Text>
      </div>
      <Paper radius="xl" p={24} bg="var(--nt-surface)">
        <Group gap={16} align="flex-end" wrap="wrap">
          {SIZES.map((item) => (
            <div key={item.label}>
              <Box
                w={72}
                h={item.value}
                bg={item.color}
                style={{ borderRadius: Math.min(item.value / 2, 26) }}
              />
              <Text fz={12} fw={600} mt={8}>
                {item.value}px
              </Text>
              <Text fz={11} c="ink.5">
                {item.label}
              </Text>
            </div>
          ))}
        </Group>
      </Paper>
    </Stack>
  ),
}
