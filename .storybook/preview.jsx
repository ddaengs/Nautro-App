import { MantineProvider } from '@mantine/core'
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import '@mantine/core/styles.css'
import '../src/index.css'
import './preview.css'
import { theme } from '../src/theme.js'

const preview = {
  parameters: {
    layout: 'fullscreen',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'cream',
      values: [{ name: 'cream', value: '#FBF4E6' }],
    },
    viewport: {
      viewports: {
        mobile: {
          name: 'Мобильный · 375',
          styles: { width: '375px', height: '812px' },
        },
        tablet: {
          name: 'Планшет · 768',
          styles: { width: '768px', height: '1024px' },
        },
        desktop: {
          name: 'Десктоп · 1280',
          styles: { width: '1280px', height: '900px' },
        },
      },
    },
    options: {
      storySort: {
        order: ['Знакомство', 'Основа', 'Компоненты', 'Экраны'],
      },
    },
  },

  decorators: [
    (Story, context) => {
      const width = context.parameters.canvasWidth ?? 480
      return (
        <MantineProvider theme={theme} forceColorScheme="light">
          <div className="app-shell">
            <div className="app-column" style={{ maxWidth: width }}>
              <Story />
            </div>
          </div>
        </MantineProvider>
      )
    },
  ],
}

export default preview
