import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Night Owl: Windows Terminal 스킴, Oh My Posh night-owl-soft 와 같은 색.
// 다크 모드는 Night Owl, 라이트 모드는 그 짝인 Light Owl 계열.
const { theme, problems } = makeColors({
  label: 'Night Owl',
  codeTheme: { dark: 'night-owl' },
  roles: { accent: '#82aaff', danger: '#ef5350', success: '#22da6e', warning: '#ffeb95', pro: '#c792ea' },
  light: {
    roles: { accent: '#4876d6', danger: '#de3d3b', success: '#08916a', warning: '#c96765', pro: '#994cc3' },
    gray: {
      anchors: {
        'surface-0': '#f0f0f0',
        'surface-1': '#f6f6f6',
        'surface-2': '#fbfbfb',
        'text-primary': '#403f53',
        'text-secondary': '#4f5d78',
        'text-muted': '#5f6b80',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#011627',
        'surface-1': '#071e31',
        'surface-2': '#0b2539',
        'surface-3': '#0e293f',
        'text-primary': '#d6deeb',
        'text-secondary': '#a7b5c9',
        'text-muted': '#8aa0b8',
      },
    },
  },
})

const LOOK: ThemeSetArgs = { colors: theme }

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)

    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) $.ui.log(`night-owl-look: ${set.reason}`)

    return next(e)
  })
}
