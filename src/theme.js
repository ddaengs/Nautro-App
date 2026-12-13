import { createTheme } from '@mantine/core'

// Палитра из DESIGN.md. Базовый оттенок каждого цвета — индекс 5,
// у чернил — 9 (главный чёрный). Оттенки нужны Mantine для
// состояний наведения, фокуса и заливок.
const ink = [
  '#F5F4F6',
  '#EAE8EC',
  '#D9D7DD',
  '#B9B7BF',
  '#908E97',
  '#6B6670',
  '#4B474F',
  '#34343B',
  '#26262B',
  '#1B1B1F',
]

const coral = [
  '#FEF3EF',
  '#FCE4DC',
  '#F9CDBF',
  '#F6B49F',
  '#F19278',
  '#EE7B5E',
  '#DB6244',
  '#BF4C31',
  '#9E3C26',
  '#82301E',
]

const sage = [
  '#F5FAF6',
  '#EBF5EE',
  '#DDEEE2',
  '#D4E9DA',
  '#CEE6D6',
  '#C9E4D2',
  '#B4D6C0',
  '#9FC8AD',
  '#89BA99',
  '#74AC86',
]

const butter = [
  '#FEF9E6',
  '#FDF3C9',
  '#FBEBA4',
  '#F9E486',
  '#F8DE75',
  '#F7D96A',
  '#E5C64B',
  '#CCA931',
  '#B08F22',
  '#947616',
]

const peach = [
  '#FEF5F0',
  '#FDEDE4',
  '#FBDFD0',
  '#F8D5C2',
  '#F7CEB9',
  '#F6C9B0',
  '#EFA985',
  '#E58D63',
  '#D97549',
  '#C05F36',
]

const pink = [
  '#FDF2F7',
  '#FBE6EF',
  '#F8D7E4',
  '#F6C7D9',
  '#F4BFD5',
  '#F3B8D2',
  '#E99BBF',
  '#DC7DA8',
  '#C9628F',
  '#AD4C77',
]

const lavender = [
  '#F6F5FE',
  '#EDECFE',
  '#E3E1FB',
  '#D9D7F9',
  '#D4D2F8',
  '#CFCDF7',
  '#B5B2EF',
  '#9C98E4',
  '#827DD6',
  '#6964C4',
]

const sky = [
  '#F2F7FD',
  '#E7F0FB',
  '#DAE7F7',
  '#CBE0F5',
  '#C2DAF3',
  '#BBD3F2',
  '#9DBCE6',
  '#7FA4D9',
  '#638BC7',
  '#4C74B2',
]

// Цвет плитки по уровню тяжести утра (DESIGN.md → Colors).
export const levelTones = {
  1: 'sage.5',
  2: 'butter.5',
  3: 'peach.5',
  4: 'coral.5',
  5: 'pink.5',
}

const bodyFont = "'Inter Variable', Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const displayFont = "'Manrope Variable', Manrope, 'Inter Variable', sans-serif"

export const theme = createTheme({
  primaryColor: 'ink',
  primaryShade: 9,
  defaultRadius: 'xl',
  fontFamily: bodyFont,
  fontFamilyMonospace: "'SFMono-Regular', ui-monospace, Menlo, monospace",

  colors: { ink, coral, sage, butter, peach, pink, lavender, sky },

  fontSizes: {
    xs: '12px',
    sm: '13px',
    md: '15px',
    lg: '17px',
    xl: '20px',
  },

  lineHeights: {
    xs: '1.4',
    sm: '1.5',
    md: '1.5',
    lg: '1.45',
    xl: '1.3',
  },

  radius: {
    xs: '6px',
    sm: '10px',
    md: '20px',
    lg: '28px',
    xl: '36px',
  },

  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
  },

  headings: {
    fontFamily: displayFont,
    fontWeight: '800',
    sizes: {
      h1: { fontSize: '36px', lineHeight: '1.05', fontWeight: '800' },
      h2: { fontSize: '28px', lineHeight: '1.15', fontWeight: '800' },
      h3: { fontSize: '20px', lineHeight: '1.25', fontWeight: '700' },
      h4: { fontSize: '17px', lineHeight: '1.3', fontWeight: '700' },
      h5: { fontSize: '15px', lineHeight: '1.35', fontWeight: '700' },
      h6: { fontSize: '13px', lineHeight: '1.4', fontWeight: '700' },
    },
  },

  components: {
    Button: {
      defaultProps: {
        radius: 'xl',
      },
      styles: {
        root: {
          height: 52,
          paddingInline: 24,
          fontFamily: bodyFont,
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: '-0.01em',
        },
        section: {
          fontSize: 17,
        },
      },
    },
    ActionIcon: {
      defaultProps: {
        radius: 'xl',
      },
    },
    SegmentedControl: {
      defaultProps: {
        radius: 'xl',
        color: 'ink',
        size: 'md',
      },
    },
    Chip: {
      defaultProps: {
        radius: 'xl',
        icon: null,
      },
    },
    Checkbox: {
      defaultProps: {
        radius: 'sm',
        color: 'ink',
        size: 28,
      },
      styles: {
        input: {
          '--checkbox-radius': '10px',
        },
        label: {
          fontFamily: bodyFont,
          fontSize: 15,
          lineHeight: 1.4,
        },
      },
    },
    Progress: {
      defaultProps: {
        size: 12,
        radius: 'xl',
      },
      styles: {
        root: {
          background: 'var(--nt-outline)',
        },
      },
    },
    NumberInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    Table: {
      defaultProps: {
        verticalSpacing: 'xs',
        horizontalSpacing: 'sm',
      },
    },
  },
})
