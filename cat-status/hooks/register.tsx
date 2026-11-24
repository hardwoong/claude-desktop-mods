import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { Limit, Usage } from '../types'

// statusline.js 를 데스크탑 입력창 위 줄로 옮긴 것. 색은 Night Owl.
const C = {
  teal: '#7fdbca',
  blue: '#82aaff',
  purple: '#c792ea',
  green: '#22da6e',
  yellow: '#ffeb95',
  red: '#ef5350',
  orange: '#f78c6c',
  dim: '#5f7e97',
}

const KST = 9 * 60 * 60 * 1000
const WORK_START = 8 * 60
const WORK_END = 17 * 60
const DAYS = '일월화수목금토'

const usage = atom({ plugin: 'cat-status', key: 'usage' } as const, { limits: [] } as Usage, { shape: 'usage-1' })
// 1분마다 올라간다: 하루 진행률과 고양이를 다시 그리게
const tick = atom({ plugin: 'cat-status', key: 'tick' } as const, 0, { shape: 'tick-1' })

const two = (n: number) => String(n).padStart(2, '0')
const kst = (ms: number) => new Date(ms + KST)
const level = (p: number) => (p >= 80 ? C.red : p >= 50 ? C.yellow : C.green)

async function measure($: EngineInterface) {
  const u = await $.session.usage()
  const next: Usage = {
    ctx: u.context.percent,
    limits: u.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
  }
  await update($, usage, () => next)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await measure($)
    $.clock.every(60_000, () => void update($, tick, n => n + 1))
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, usage, () => ({
      ctx: e.context.percent,
      limits: e.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
    }))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const u = await read($, usage)
    await read($, tick)

    const now = kst(await $.clock.now())
    const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes()
    const isWeekday = now.getUTCDay() >= 1 && now.getUTCDay() <= 5
    const dayPct = Math.max(0, Math.min(100, ((nowMin - WORK_START) / (WORK_END - WORK_START)) * 100))
    const almostDone = isWeekday && nowMin >= WORK_END - 30 && nowMin < WORK_END
    const pct = u.ctx

    const cat =
      pct !== undefined && pct >= 80 ? { face: '(=ﾟДﾟ=)!', color: C.red }
      : pct !== undefined && pct >= 50 ? { face: '(=-ω-=)zZ', color: C.yellow }
      : almostDone ? { face: '(=^▽^=)♪', color: C.orange }
      : { face: '(=^･ω･^=)', color: C.orange }

    // 얇은 SVG 막대 (60x6px). SVG가 없는 터미널에서는 글자 막대
    const Bar = (props: { label: string; p: number; color: string }) => {
      const p = Math.max(0, Math.min(100, props.p))
      if (e.surface === 'terminal') {
        const filled = Math.round(p / 10)
        return (
          <Text>
            <Text color={props.color}>{'▰'.repeat(filled)}</Text>
            <Text color={C.dim}>{'▱'.repeat(10 - filled)}</Text>
          </Text>
        )
      }
      const { Svg } = $.ui.resolve({ ...e, surface: e.surface })
      const w = Math.round((60 * p) / 100)
      const source =
        `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="6" viewBox="0 0 60 6">` +
        `<rect width="60" height="6" rx="3" fill="#1d3b53"/>` +
        (w > 0 ? `<rect width="${Math.max(w, 6)}" height="6" rx="3" fill="${props.color}"/>` : '') +
        `</svg>`
      return <Svg source={source} alt={`${props.label} ${Math.round(p)}%`} width={60} height={6} />
    }

    const Seg = (props: { children: RenderChildren }) => (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {props.children}
      </Box>
    )

    const limit = (label: string, l: Limit | undefined, withDay: boolean) => {
      if (!l) return null
      let reset = ''
      if (l.resetsAt && fit.reset) {
        const t = kst(Date.parse(l.resetsAt))
        const day = withDay ? `${DAYS[t.getUTCDay()]} ` : ''
        reset = `↻${day}${two(t.getUTCHours())}:${two(t.getUTCMinutes())}`
      }
      return (
        <Seg>
          <Text color={C.dim}>{label}</Text>
          {fit.bars && <Bar label={`${label} 사용량`} p={l.percentUsed} color={level(l.percentUsed)} />}
          <Text color={level(l.percentUsed)}>{Math.round(l.percentUsed)}%</Text>
          {reset !== '' && <Text color={C.dim}>{reset}</Text>}
        </Seg>
      )
    }

    // 좁아지면 덜 중요한 것부터 뺀다: 초기화 시각 → 고양이 → 막대 → 간격
    const five = u.limits.find(l => l.kind === 'five_hour')
    const week = u.limits.find(l => l.kind === 'seven_day')
    const steps = [
      { reset: true, cat: true, bars: true, gap: 3 },
      { reset: false, cat: true, bars: true, gap: 3 },
      { reset: false, cat: false, bars: true, gap: 3 },
    ]
    const need = (f: { reset: boolean; cat: boolean; bars: boolean; gap: number }) => {
      const BAR = 8 // 60px 막대 ≈ 8칸
      const items: number[] = []
      if (f.cat) items.push(10)
      if (pct !== undefined) items.push(8)
      if (isWeekday) items.push(2 + 1 + (f.bars ? BAR + 1 : 0) + 4)
      if (five) items.push(2 + 1 + (f.bars ? BAR + 1 : 0) + 4 + (f.reset && five.resetsAt ? 7 : 0))
      if (week) items.push(2 + 1 + (f.bars ? BAR + 1 : 0) + 4 + (f.reset && week.resetsAt ? 9 : 0))
      return items.reduce((a, b) => a + b, 0) + f.gap * Math.max(0, items.length - 1)
    }
    const room = e.props.bodyColumns
    const tightest = { reset: false, cat: false, bars: false, gap: 2 }
    const fit = steps.find(f => need(f) <= room) ?? tightest

    const dayColor = dayPct >= 100 ? C.green : C.blue

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={fit.gap} rowGap={0}>
        {fit.cat && <Text color={cat.color}>{cat.face}</Text>}
        {pct !== undefined && <Text color={level(pct)}>ctx {Math.round(pct)}%</Text>}
        {isWeekday && (
          <Seg>
            <Text color={C.dim}>⏳</Text>
            {fit.bars && <Bar label="하루 진행률" p={dayPct} color={dayColor} />}
            <Text color={dayColor}>{Math.floor(dayPct)}%</Text>
          </Seg>
        )}
        {limit('5h', five, false)}
        {limit('1w', week, true)}
      </Box>
    )
  })
}
