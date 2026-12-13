import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming/create'
import '@fontsource-variable/inter'

const nautroTheme = create({
  base: 'light',
  brandTitle: 'Наутро · Storybook',
  brandUrl: './',
  colorPrimary: '#1b1b1f',
  colorSecondary: '#1b1b1f',
  appBg: '#fbf4e6',
  appContentBg: '#fffdf8',
  appPreviewBg: '#fbf4e6',
  appBorderColor: '#ece5d8',
  appBorderRadius: 12,
  fontBase: "'Inter Variable', Inter, -apple-system, sans-serif",
  fontCode: "'SFMono-Regular', ui-monospace, Menlo, monospace",
  textColor: '#1b1b1f',
  textInverseColor: '#ffffff',
  barTextColor: '#6b6670',
  barSelectedColor: '#1b1b1f',
  barHoverColor: '#1b1b1f',
  barBg: '#fbf4e6',
  inputBg: '#ffffff',
  inputBorder: '#ece5d8',
  inputTextColor: '#1b1b1f',
  inputBorderRadius: 10,
})

addons.setConfig({ theme: nautroTheme })
