import { useEffect, useRef } from 'react'

// Только визуальное состояние темы: вечер тёмный, утро и история — светлые.
// Классы включают CSS-переход «ночь → рассвет» без изменений данных приложения.
export function useNightTheme(view) {
  const previousView = useRef(null)

  useEffect(() => {
    const root = document.documentElement
    // StrictMode вызывает эффект дважды с тем же view — это не переход.
    const changed = previousView.current !== null && previousView.current !== view
    const light = view === 'morning' || view === 'history'

    if (changed) root.classList.add('dawn-ready')
    root.classList.toggle(
      'dawn-quick',
      changed && (view === 'history' || previousView.current === 'history'),
    )
    root.classList.toggle('theme-light', light)
    root.classList.toggle('theme-morning', view === 'morning')
    root.classList.toggle('theme-night', !light)

    previousView.current = view
  }, [view])

  useEffect(
    () => () => {
      const root = document.documentElement
      // После выхода из аккаунта возвращаем тёмную тему: экран входа
      // должен оставаться «ночным», иначе тёмный заголовок теряется на фоне.
      root.classList.remove('theme-light', 'theme-morning', 'dawn-ready', 'dawn-quick')
      root.classList.add('theme-night')
    },
    [],
  )
}
