import { useState } from 'react'
import { Group, Paper, Stack, Text, Title } from '@mantine/core'
import { fn } from 'storybook/test'
import DrinkForm from '../components/DrinkForm.jsx'
import { drinkLabel } from './fixtures.js'

function FormStory({ onAdd }) {
  const [last, setLast] = useState(null)

  return (
    <Paper className="tile tile-add" bg="sky.5" p={24} radius="xl">
      <Stack gap={16}>
        <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
          <div>
            <Title order={3}>Добавить напиток</Title>
            <Text className="tile-phrase" fz={15} mt={4}>
              Что ещё было? Считаем по-честному, по вайбам.
            </Text>
          </div>
          <Text className="level-emoji" aria-hidden="true">
            🍸
          </Text>
        </Group>

        <DrinkForm
          onAdd={(item) => {
            setLast(item)
            onAdd?.(item)
          }}
        />

        {last ? (
          <Paper bg="sage.5" p={14} radius="xl" role="status">
            <Text fz={13} fw={600}>
              Добавлено: {drinkLabel(last)}
            </Text>
          </Paper>
        ) : (
          <Text fz={13} c="ink.5">
            Выбери напиток, порцию и количество — запись появится здесь.
          </Text>
        )}
      </Stack>
    </Paper>
  )
}

const meta = {
  title: 'Компоненты/Форма напитка',
  component: DrinkForm,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Чипы типа и порции, степпер количества и кнопка «Добавить». Форма живёт на голубой плитке, как в вечере.',
      },
    },
  },
  args: {
    onAdd: fn(),
  },
  render: (args) => <FormStory {...args} />,
  tags: ['autodocs'],
}

export default meta

export const Default = {
  name: 'Форма',
}
