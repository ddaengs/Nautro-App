import { Group, Paper, Stack, Text, Title } from '@mantine/core'

const meta = {
  title: 'Основа/Типографика',
  parameters: {
    layout: 'fullscreen',
    canvasWidth: 560,
    docs: {
      description: {
        component:
          'Manrope для заголовков, цифр и названий уровней, Inter для текста и подписей. Рядом с жирным заголовком — лёгкая подпись.',
      },
    },
  },
}

export default meta

function Spec({ label, children }) {
  return (
    <div>
      <Text fz={11} fw={600} c="ink.5" mb={6}>
        {label}
      </Text>
      {children}
    </div>
  )
}

export const TypeScale = {
  name: 'Шкала',
  render: () => (
    <Stack gap={24}>
      <div>
        <Title order={2}>Типографика</Title>
        <Text c="ink.5" fz={14} mt={4}>
          Manrope 800 — заголовки и цифры. Inter 400–600 — всё остальное.
        </Text>
      </div>

      <Paper radius="xl" p={24} bg="var(--nt-surface)">
        <Stack gap={22}>
          <Spec label="headline-display · Manrope 800 · 36px">
            <Text className="app-title" style={{ fontSize: 36 }}>
              Наутро
            </Text>
          </Spec>

          <Spec label="headline-lg · Manrope 800 · 28px">
            <Title order={2}>Отмени всё на завтра</Title>
          </Spec>

          <Spec label="headline-md · Manrope 700 · 20px">
            <Title order={3}>Добавить напиток</Title>
          </Spec>

          <Spec label="headline-light · Manrope 300 · 20px">
            <Text fz={20} fw={300} lh={1.3}>
              «Сегодня ты работаешь только над выживанием.»
            </Text>
          </Spec>

          <Spec label="stat-xl · Manrope 800 · 56px">
            <Text className="stat">21,67</Text>
          </Spec>

          <Spec label="body-lg · Inter 500 · 17px">
            <Text fz={17} fw={500}>
              Два пива — и утро ещё почти обычное.
            </Text>
          </Spec>

          <Spec label="body-md · Inter 400 · 15px">
            <Text fz={15}>
              Баллы = вес напитка × (объём порции / стандартная порция) × количество. Это игра, а не
              измерение.
            </Text>
          </Spec>

          <Group gap="xl" align="flex-start">
            <Spec label="label-lg · Inter 600 · 16px">
              <Text fz={16} fw={600}>
                Что будет утром?
              </Text>
            </Spec>
            <Spec label="label-md · Inter 600 · 14px">
              <Text fz={14} fw={600}>
                Пиво
              </Text>
            </Spec>
            <Spec label="label-sm · Inter 600 · 12px">
              <Text fz={12} fw={600}>
                прогноз на утро
              </Text>
            </Spec>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  ),
}
