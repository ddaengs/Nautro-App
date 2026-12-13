import { useState } from 'react'
import { Button, Paper, Stack, Text } from '@mantine/core'
import { fn } from 'storybook/test'
import CustomDrinkModal from '../components/CustomDrinkModal.jsx'

const CUSTOMS = [
  { id: 'custom-1', label: 'Морс', emoji: '🫐', standardVolume: 250, weight: 1 },
]

function ModalStory({ onSave, onClose, customs, editing }) {
  const [opened, setOpened] = useState(false)
  const [list, setList] = useState(customs)
  const [last, setLast] = useState(null)

  return (
    <Paper className="tile tile-add" bg="sky.5" p={24} radius="xl" maw={480} mx="auto">
      <Stack gap={16}>
        <Text fw={700}>Свой напиток</Text>
        <Button
          onClick={() => {
            setOpened(true)
            onClose?.()
          }}
        >
          Открыть окно
        </Button>
        {last && (
          <Text fz={13} role="status">
            Сохранено: {last.label} · {last.standardVolume} мл · {last.weight} б.
          </Text>
        )}
      </Stack>

      <CustomDrinkModal
        opened={opened}
        onClose={() => setOpened(false)}
        customs={list}
        editing={editing}
        onSave={(draft) => {
          setLast(draft)
          setList((prev) =>
            draft.id
              ? prev.map((item) => (item.id === draft.id ? draft : item))
              : [...prev, { ...draft, id: `custom-${prev.length + 2}` }],
          )
          setOpened(false)
          onSave?.(draft)
        }}
      />
    </Paper>
  )
}

const meta = {
  title: 'Компоненты/Свой напиток',
  component: CustomDrinkModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Окно создания и редактирования своего напитка: название, эмодзи из набора, стандартная порция и тяжесть. Валидация дружелюбная, фокус сразу в названии.',
      },
    },
  },
  args: {
    onSave: fn(),
    onClose: fn(),
    customs: CUSTOMS,
    editing: null,
  },
  render: (args) => <ModalStory {...args} />,
  tags: ['autodocs'],
}

export default meta

export const Create = {
  name: 'Создание',
}

export const Edit = {
  name: 'Редактирование',
  args: {
    editing: CUSTOMS[0],
  },
}
