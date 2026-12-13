// Чек-лист восстановления по уровням: чем тяжелее утро, тем длиннее список.
// id — стабильный slug пункта: одинаковые пункты на разных уровнях делят одну отметку.

const ITEMS = {
  water: { slug: 'water', text: 'Стакан воды перед сном' },
  coffee: { slug: 'coffee', text: 'Не пить кофе натощак' },
  breakfast: { slug: 'breakfast', text: 'Нормальный завтрак' },
  electrolytes: { slug: 'electrolytes', text: 'Электролиты утром' },
  walk: { slug: 'walk', text: 'Прогулка 15 минут' },
  decisions: { slug: 'decisions', text: 'Не принимать решений до 14:00' },
  messages: { slug: 'messages', text: 'Не отвечать на сообщения, написанные ночью' },
}

const build = (keys) =>
  keys.map((key) => ({ id: ITEMS[key].slug, text: ITEMS[key].text }))

export const CHECKLIST = {
  1: build(['water', 'coffee', 'breakfast']),
  2: build(['water', 'coffee', 'breakfast', 'electrolytes']),
  3: build(['water', 'coffee', 'breakfast', 'electrolytes', 'walk']),
  4: build(['water', 'coffee', 'breakfast', 'electrolytes', 'walk', 'decisions']),
  5: build(['water', 'coffee', 'breakfast', 'electrolytes', 'walk', 'decisions', 'messages']),
}

export const getChecklist = (level) => CHECKLIST[level] ?? CHECKLIST[1]

// Текст пункта по стабильному slug — для подробного просмотра истории.
export const CHECKLIST_TEXT = Object.fromEntries(
  Object.values(ITEMS).map(({ slug, text }) => [slug, text])
)
