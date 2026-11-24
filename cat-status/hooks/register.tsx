import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { CatSize, Limit, Pace, Usage } from '../types'
import { SCENE_H, SCENE_W, sceneSvg } from './scene'
import type { Scene } from './scene'

// 입력창 위 상태줄: 고양이와 쥐 + 컨텍스트, 하루 진행률, 5h/1w 사용량. 색은 Night Owl.
// Claude 가 일하는 동안 쥐가 도망가고 고양이가 쫓는다. 최근 도구 호출이 많을수록 빨라진다.
// 쉬는 동안은 고양이는 식빵, 쥐는 치즈를 먹는다.
// 터미널에서는 statusline.js 가 같은 일을 하므로 그리지 않는다.
const C = {
  blue: '#82aaff',
  green: '#22da6e',
  yellow: '#ffeb95',
  red: '#ef5350',
  dim: '#5f7e97',
}

const DAYS = '일월화수목금토'

// 사람마다 다른 값은 plugin.json 의 userConfig 로 뺐다: register 가 options 를 읽어 채운다
let OFFSET = 9 * 60 * 60 * 1000 // 시간대 (UTC 기준 시차)
let WORK_START = 8 * 60 // 근무 시작 (분)
let WORK_END = 17 * 60 // 근무 끝 (분)
let WORK_DAYS = new Set([1, 2, 3, 4, 5]) // 0=일 … 6=토

// 'HH:MM' → 분. 잘못된 값이면 기본값
const minutesOf = (v: unknown, fallback: number) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v ?? '').trim())
  if (!m) return fallback
  const h = Number(m[1])
  const mi = Number(m[2])
  return h < 24 && mi < 60 ? h * 60 + mi : fallback
}
// '월화수목금' → {1,2,3,4,5}. 알아볼 글자가 없으면 평일
const daysOf = (v: unknown) => {
  const set = new Set<number>()
  for (const ch of String(v ?? '')) {
    const i = DAYS.indexOf(ch)
    if (i >= 0) set.add(i)
  }
  return set.size > 0 ? set : new Set([1, 2, 3, 4, 5])
}
const SIZES: CatSize[] = ['normal', 'big', 'off']
const SIZE_NAME: Record<CatSize, string> = { normal: '보통', big: '크게', off: '숨김' }
const SCALE: Record<CatSize, number> = { normal: 2, big: 3, off: 0 } // 픽셀 아트라 정수 배율
const PX_PER_CELL = 8.4 // 데스크탑 상태줄 한 칸 ≈ 8.4px (너비 계산용 어림값)
const PACE_WINDOW = 20_000 // 최근 20초 동안의 도구 호출 수로 빠르기를 정한다

const usage = atom({ plugin: 'cat-status', key: 'usage' } as const, { limits: [] } as Usage, { shape: 'usage-1' })
// 1분마다, 그리고 턴이 끝날 때 올라간다: 하루 진행률과 고양이 자세를 다시 그리게
const tick = atom({ plugin: 'cat-status', key: 'tick' } as const, 0, { shape: 'tick-1' })
const size = atom({ plugin: 'cat-status', key: 'size' } as const, 'normal' as CatSize, { shape: 'size-1' })
const pace = atom({ plugin: 'cat-status', key: 'pace' } as const, 'trot' as Pace, { shape: 'pace-1' })

const two = (n: number) => String(n).padStart(2, '0')
const local = (ms: number) => new Date(ms + OFFSET)
const level = (p: number) => (p >= 80 ? C.red : p >= 50 ? C.yellow : C.green)
const isSize = (v: unknown): v is CatSize => v === 'normal' || v === 'big' || v === 'off'

// 최근 도구 호출 시각들 (모듈 변수: 다시 불러오면 비워진다)
let calls: number[] = []

function paceAt(now: number): Pace {
  calls = calls.filter(t => now - t < PACE_WINDOW)
  return calls.length >= 4 ? 'sprint' : calls.length >= 1 ? 'run' : 'trot'
}

async function setPace($: EngineInterface, next: Pace) {
  if ((await read($, pace)) !== next) await update($, pace, () => next)
}

// 같은 자세·크기면 같은 SVG 문자열을 돌려줘서 다시 그려도 애니메이션이 끊기지 않게
const arts = new Map<string, string>()
const art = (scene: Scene, scale: number, sweat: boolean) => {
  const key = `${scene}:${scale}:${sweat}`
  let s = arts.get(key)
  if (s === undefined) {
    s = sceneSvg(scene, scale, sweat)
    arts.set(key, s)
  }
  return s
}

async function measure($: EngineInterface) {
  const u = await $.session.usage()
  const next: Usage = {
    ctx: u.context.percent,
    limits: u.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
  }
  await update($, usage, () => next)
}

export const register: Register = (on, options) => {
  const offset = Number(options.utcOffset)
  OFFSET = (Number.isFinite(offset) && offset >= -12 && offset <= 14 ? offset : 9) * 60 * 60 * 1000
  const start = minutesOf(options.workStart, 8 * 60)
  const end = minutesOf(options.workEnd, 17 * 60)
  // 끝이 시작보다 빠르면(밤샘 근무 등) 기본값으로
  ;[WORK_START, WORK_END] = end > start ? [start, end] : [8 * 60, 17 * 60]
  WORK_DAYS = daysOf(options.workDays)

  on('session.start', async ($, e, next) => {
    const saved = await $.store.get('size')
    if (isSize(saved)) await update($, size, () => saved)
    await $.command.register({
      name: 'cat',
      description: '상태줄 고양이 크기: 보통 → 크게 → 숨김 (/cat big, /cat normal, /cat off 로 바로 지정)',
    })
    await measure($)
    $.clock.every(60_000, () => void update($, tick, n => n + 1))
    // 도구 호출이 뜸해지면 천천히 속도를 줄인다
    $.clock.every(5_000, () => {
      if (calls.length === 0) return
      void $.clock.now().then(now => setPace($, paceAt(now)))
    })
    return next(e)
  })

  on('command.run', { command: 'cat' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    const now = await read($, size)
    const pick: CatSize | undefined =
      arg === '' ? SIZES[(SIZES.indexOf(now) + 1) % SIZES.length]
      : arg === 'big' || arg === '크게' ? 'big'
      : arg === 'normal' || arg === '보통' ? 'normal'
      : arg === 'off' || arg === '숨김' ? 'off'
      : undefined
    if (!pick) return { text: '쓰는 법: /cat (돌아가며 바꾸기), /cat big, /cat normal, /cat off' }
    await update($, size, () => pick)
    await $.store.set('size', pick)
    return { text: `고양이 크기: ${SIZE_NAME[pick]}` }
  })

  // 도구 호출을 세기만 한다. 고양이 쪽에서 무슨 일이 있어도 도구 호출은 그대로 진행
  on('tool.call', async ($, e, next) => {
    try {
      const now = await $.clock.now()
      calls.push(now)
      await setPace($, paceAt(now))
    } catch {
      // 무시: 속도 표시가 한 번 늦을 뿐
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    calls = []
    await setPace($, 'trot')
    await update($, tick, n => n + 1)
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
    if (e.props.hasSurvey || e.surface === 'terminal') return next(e)
    const { Box, Text, Svg } = $.ui.resolve({ ...e, surface: e.surface })
    const u = await read($, usage)
    const catSize = await read($, size)
    const running = await read($, pace)
    await read($, tick)

    const now = local(await $.clock.now())
    const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes()
    const isWeekday = WORK_DAYS.has(now.getUTCDay())
    const dayPct = Math.max(0, Math.min(100, ((nowMin - WORK_START) / (WORK_END - WORK_START)) * 100))
    const almostDone = isWeekday && nowMin >= WORK_END - 30 && nowMin < WORK_END
    const pct = u.ctx
    const five = u.limits.find(l => l.kind === 'five_hour')
    const week = u.limits.find(l => l.kind === 'seven_day')

    // 일하는 중이면 달리기, 쉬는 중이면 식빵. 컨텍스트 50% 이상이면 졸고, 퇴근 30분 전엔 신나 한다
    const pose: Scene = e.props.isWorking
      ? running
      : pct !== undefined && pct >= 50 ? 'sleep' : almostDone ? 'happy' : 'rest'
    const sweat = e.props.isWorking && pct !== undefined && pct >= 80

    // 좁아지면 덜 중요한 것부터 뺀다: 초기화 시각 → 막대 → 고양이
    type Fit = { reset: boolean; bars: boolean; cat: boolean }
    const scale = SCALE[catSize]
    const catCells = Math.ceil((SCENE_W * scale) / PX_PER_CELL) + 1
    const BAR = 9
    const need = (f: Fit) => {
      const items: number[] = []
      if (f.cat) items.push(catCells)
      if (pct !== undefined) items.push(8)
      if (isWeekday) items.push(2 + (f.bars ? BAR : 0) + 4)
      if (five) items.push(2 + 1 + (f.bars ? BAR : 0) + 4 + (f.reset && five.resetsAt ? 7 : 0))
      if (week) items.push(2 + 1 + (f.bars ? BAR : 0) + 4 + (f.reset && week.resetsAt ? 10 : 0))
      return items.reduce((a, b) => a + b, 0) + 3 * Math.max(0, items.length - 1)
    }
    const hasCat = catSize !== 'off'
    const steps: Fit[] = [
      { reset: true, bars: true, cat: hasCat },
      { reset: false, bars: true, cat: hasCat },
      { reset: false, bars: false, cat: hasCat },
    ]
    const fit = steps.find(f => need(f) <= e.props.bodyColumns) ?? { reset: false, bars: false, cat: false }

    // 얇은 SVG 막대 (60x6px)
    const Bar = (props: { label: string; p: number; color: string }) => {
      const p = Math.max(0, Math.min(100, props.p))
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
        const t = local(Date.parse(l.resetsAt))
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

    const dayColor = dayPct >= 100 ? C.green : C.blue
    const word: Record<Scene, string> = {
      rest: '쉬는 중',
      sleep: '둘 다 자는 중',
      happy: '퇴근 직전',
      trot: '살금살금 쫓는 중',
      run: '쫓는 중',
      sprint: '전력 질주',
    }

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={3} rowGap={0}>
        {fit.cat && (
          <Svg
            source={art(pose, scale, sweat)}
            alt={`고양이와 쥐: ${word[pose]}`}
            width={SCENE_W * scale}
            height={SCENE_H * scale}
          />
        )}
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
