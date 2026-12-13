import { userEvent, within } from 'storybook/test'
import DrinkSummary from '../components/DrinkSummary.jsx'
import { DRINKS } from './fixtures.js'

const meta = {
  title: 'Компоненты/Сводка напитков',
  component: DrinkSummary,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Компактная сводка вечера для экрана «Утро»: эмодзи и количество порций. По «Подробнее» раскрывается полный список с временем и баллами.',
      },
    },
  },
  args: {
    drinks: DRINKS.level5,
  },
  tags: ['autodocs'],
}

export default meta

export const Collapsed = {
  name: 'Свёрнуто',
}

export const Expanded = {
  name: 'Развёрнуто',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Подробнее' }))
    await new Promise((resolve) => setTimeout(resolve, 250))
  },
}
