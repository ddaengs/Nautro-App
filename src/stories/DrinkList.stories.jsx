import { useState } from 'react'
import { Group, Text } from '@mantine/core'
import { fn } from 'storybook/test'
import DrinkList from '../components/DrinkList.jsx'
import { DRINKS, entriesLabel } from './fixtures.js'

function ListStory({ drinks: initialDrinks, onRemove }) {
  const [drinks, setDrinks] = useState(initialDrinks)

  return (
    <section className="section-block" aria-labelledby="story-drinks">
      <Group justify="space-between" align="center" className="section-head" wrap="nowrap">
        <Text id="story-drinks" className="section-label">
          За вечер
        </Text>
        <Text className="section-meta">{entriesLabel(drinks.length)}</Text>
      </Group>

      {drinks.length > 0 ? (
        <DrinkList
          drinks={drinks}
          onRemove={(drinkId) => {
            setDrinks((prev) => prev.filter((item) => item.id !== drinkId))
            onRemove?.(drinkId)
          }}
        />
      ) : (
        <Text fz={13} c="ink.5">
          Все записи удалены — можно добавить новые в форме.
        </Text>
      )}
    </section>
  )
}

const meta = {
  title: 'Компоненты/Список напитков',
  component: DrinkList,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Белые карточки с эмодзи, названием, временем и баллами. Кнопка удаления — круглая иконка 44px.',
      },
    },
  },
  args: {
    onRemove: fn(),
  },
  render: (args) => <ListStory {...args} />,
  tags: ['autodocs'],
}

export default meta

export const ThreeDrinks = {
  name: 'Три напитка',
  args: {
    drinks: DRINKS.level5,
  },
}

export const OneDrink = {
  name: 'Один напиток',
  args: {
    drinks: DRINKS.level1,
  },
}
