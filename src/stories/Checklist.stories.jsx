import { useState } from 'react'
import { fn } from 'storybook/test'
import Checklist from '../components/Checklist.jsx'
import { getChecklist } from '../config/checklist.js'

function toggleChecked(state, itemId) {
  const next = { ...state }
  if (next[itemId]) delete next[itemId]
  else next[itemId] = true
  return next
}

function ChecklistStory({ level, initialChecked, onToggle }) {
  const items = getChecklist(level)
  const [checked, setChecked] = useState(initialChecked)

  return (
    <Checklist
      items={items}
      checked={checked}
      onToggle={(itemId) => {
        setChecked((prev) => toggleChecked(prev, itemId))
        onToggle?.(itemId)
      }}
    />
  )
}

const meta = {
  title: 'Компоненты/Чек-лист',
  component: Checklist,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Крупный счётчик «N из M», полоса прогресса и белые плитки пунктов. Длинная реплика прогресса не рвётся на две строки.',
      },
    },
  },
  args: {
    onToggle: fn(),
  },
  render: (args) => <ChecklistStory {...args} />,
  tags: ['autodocs'],
}

export default meta

export const Level1Start = {
  name: 'Уровень 1 · начало',
  args: {
    level: 1,
    initialChecked: {},
  },
}

export const Level2Almost = {
  name: 'Уровень 2 · 3 из 4',
  args: {
    level: 2,
    initialChecked: { water: true, coffee: true, breakfast: true },
  },
}

export const Level5Half = {
  name: 'Уровень 5 · половина',
  args: {
    level: 5,
    initialChecked: { water: true, coffee: true, breakfast: true },
  },
}

export const AllDone = {
  name: 'Всё выполнено',
  args: {
    level: 1,
    initialChecked: { water: true, coffee: true, breakfast: true },
  },
}

export const Interactive = {
  name: 'Интерактивный',
  args: {
    level: 3,
    initialChecked: { water: true },
  },
  parameters: {
    docs: {
      description: {
        story: 'Чек-лист уровня 3: можно отмечать и снимать пункты прямо в истории.',
      },
    },
  },
}
