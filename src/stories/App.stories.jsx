import AppDemo from './demo/AppDemo.jsx'
import { DRINKS } from './fixtures.js'

const meta = {
  title: 'Экраны/Приложение',
  component: AppDemo,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Полный экран «Наутро» с шапкой, вкладками и футером. Вечер — тёмная «ночь», утро — кремовый «рассвет». Данные не сохраняются в localStorage — можно смело добавлять и удалять напитки, отмечать чек-лист и переключать вкладки.',
      },
    },
  },
  argTypes: {
    initialView: {
      control: 'inline-radio',
      options: ['evening', 'morning'],
    },
    initialDrinks: { control: 'object' },
    initialChecklist: { control: 'object' },
    initialFinished: { control: 'boolean' },
  },
  tags: ['autodocs'],
}

export default meta

export const EmptyEvening = {
  name: 'Пустой вечер',
  args: {
    initialDrinks: DRINKS.empty,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Стартовое состояние на тёмном вечере: «Пока трезво. Подозрительно». Вкладка «Утро» доступна всегда, но чек-лист появится только после завершения вечера.',
      },
    },
  },
}

export const EveningLevel1 = {
  name: 'Вечер · Огурчик',
  args: {
    initialDrinks: DRINKS.level1,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Два пива по 0,5 л — два балла, первый уровень. Плитка прогноза — шалфейная, как цвет уровня.',
      },
    },
  },
}

export const EveningLevel5 = {
  name: 'Вечер · Отмени всё',
  args: {
    initialDrinks: DRINKS.level5,
    initialChecklist: { water: true },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Тяжёлый вечер: смешанные напитки, 16,33 балла, пятый уровень. Плитка прогноза — розовая по цвету пятой ступени.',
      },
    },
  },
}

export const MorningLevel2 = {
  name: 'Утро · 3 из 4',
  args: {
    initialDrinks: DRINKS.level2,
    initialChecklist: { water: true, coffee: true, breakfast: true },
    initialFinished: true,
    initialView: 'morning',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Вечер завершён, поэтому на кремовом утре виден чек-лист. Четыре порции пива, второй уровень, три пункта из четырёх выполнены — реплика «остался последний пункт.» держится в одну строку.',
      },
    },
  },
}

export const MorningAllDone = {
  name: 'Утро · всё выполнено',
  args: {
    initialDrinks: DRINKS.level1,
    initialChecklist: { water: true, coffee: true, breakfast: true },
    initialFinished: true,
    initialView: 'morning',
  },
  parameters: {
    docs: {
      description: {
        story: 'Вечер завершён, все пункты чек-листа закрыты: остаются солнце, фраза «Утро спасено. Ты молодец» и предложение заглянуть в историю вечеров.',
      },
    },
  },
}

export const FinishedEvening = {
  name: 'Вечер · завершён',
  args: {
    initialDrinks: DRINKS.level2,
    initialFinished: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'После завершения вечер остаётся на экране без прогноза и «пока трезво»: в историю не перебрасывает, запись просто появляется в истории по кнопке 📅, чек-лист доступен на утре, а кнопка начинает новый вечер.',
      },
    },
  },
}
