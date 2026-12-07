import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { CatMode, CatSize, Catch, Coat, Limit, Pace, Usage } from '../types'
import { HOME_TRACK, HOME_W, SCENE_H, SCENE_W, sceneSvg } from './scene'
import type { Look, Scene } from './scene'

// 입력창 위 상태줄: 고양이와 쥐 + 컨텍스트, 하루 진행률, 5h/1w 사용량. 색은 Night Owl.
// /cat home 퇴근 모드에서는 컨텍스트도 막대로 그리고, 하루 진행률 대신 퇴근까지 남은 시간을 보여 준다.
// Claude 가 일하는 동안 쥐가 도망가고 고양이가 쫓는다. 최근 도구 호출이 많을수록 빨라진다.
// 일을 마치면 고양이가 쥐를 덮친다: 답을 마쳤으면 잡고, 멈추거나 오류로 끝나면 놓친다.
// 쉬는 동안은 고양이는 식빵, 쥐는 치즈를 먹는다. 점심시간엔 고양이가 생선을 먹고, 겨울엔 눈이 온다.
// /cat 치즈·고등어·턱시도·까망·흰둥이·삼색이 로 털색을 고른다.
// 터미널에서는 statusline.js 가 같은 일을 하므로 그리지 않는다.
const C = {
  blue: '#82aaff',
  green: '#22da6e',
  yellow: '#ffeb95',
  red: '#ef5350',
  dim: '#5f7e97',
}

type Locale = 'ko' | 'en'

const DAYS = '일월화수목금토'
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const DAY_TOKEN = new Map<string, number>([
  ['sun', 0], ['sunday', 0],
  ['mon', 1], ['monday', 1],
  ['tue', 2], ['tues', 2], ['tuesday', 2],
  ['wed', 3], ['weds', 3], ['wednesday', 3],
  ['thu', 4], ['thur', 4], ['thurs', 4], ['thursday', 4],
  ['fri', 5], ['friday', 5],
  ['sat', 6], ['saturday', 6],
])
const EN_DAY_RE = /sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?/gi

// 사람마다 다른 값은 plugin.json 의 userConfig 로 뺐다: register 가 options 를 읽어 채운다
let OFFSET = 9 * 60 * 60 * 1000 // 시간대 (UTC 기준 시차)
let WORK_START = 8 * 60 // 근무 시작 (분)
let WORK_END = 17 * 60 // 근무 끝 (분)
let WORK_DAYS = new Set([1, 2, 3, 4, 5]) // 0=일 … 6=토
let LUNCH: [number, number] | undefined = [12 * 60, 13 * 60] // 점심시간 (분). 설정을 비우면 끈다
let SEASONAL = true // 12~2월에 눈
let LOCALE: Locale = 'ko' // 언어 ('ko' | 'en')

const localeOf = (v: unknown): Locale => (String(v ?? '').trim().toLowerCase().startsWith('en') ? 'en' : 'ko')
const dayLabel = (d: number) => (LOCALE === 'en' ? DAYS_EN[d] : DAYS[d])

// 'HH:MM' → 분. 잘못된 값이면 기본값
const minutesOf = (v: unknown, fallback: number) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v ?? '').trim())
  if (!m) return fallback
  const h = Number(m[1])
  const mi = Number(m[2])
  return h < 24 && mi < 60 ? h * 60 + mi : fallback
}
const parseDayToken = (raw: string): number | undefined => {
  const t = raw.trim().toLowerCase()
  if (t.length === 1) {
    const ko = DAYS.indexOf(t)
    if (ko >= 0) return ko
  }
  return DAY_TOKEN.get(t)
}
// '월화수목금', 'Mon-Fri', 'Mon,Wed,Fri' 등 → 요일 집합. 알아볼 글자가 없으면 평일
const daysOf = (v: unknown) => {
  const set = new Set<number>()
  const raw = String(v ?? '').trim()
  for (const part of raw.split(/[\s,/]+/)) {
    if (!part) continue
    if (part.includes('-') || part.includes('~')) {
      const bounds = part.split(/[-~]/)
      if (bounds.length === 2) {
        const a = parseDayToken(bounds[0] ?? '')
        const b = parseDayToken(bounds[1] ?? '')
        if (a !== undefined && b !== undefined) {
          for (let d = a; ; d = (d + 1) % 7) {
            set.add(d)
            if (d === b) break
          }
          continue
        }
      }
    }
    const single = parseDayToken(part)
    if (single !== undefined) {
      set.add(single)
      continue
    }
    const enMatches = part.match(EN_DAY_RE)
    if (enMatches) {
      for (const m of enMatches) {
        const d = DAY_TOKEN.get(m.toLowerCase())
        if (d !== undefined) set.add(d)
      }
      continue
    }
    for (const ch of part) {
      const i = DAYS.indexOf(ch)
      if (i >= 0) set.add(i)
    }
  }
  return set.size > 0 ? set : new Set([1, 2, 3, 4, 5])
}
const blank = (v: unknown) => typeof v === 'string' && v.trim() === ''
const SIZES: CatSize[] = ['normal', 'big', 'off']
const SIZE_NAME: Record<Locale, Record<CatSize, string>> = {
  ko: { normal: '보통', big: '크게', off: '숨김' },
  en: { normal: 'normal', big: 'big', off: 'off' },
}
const MODE_NAME: Record<Locale, Record<CatMode, string>> = {
  ko: { classic: '기본 표시', home: '퇴근 모드' },
  en: { classic: 'classic', home: 'home commute' },
}
const COATS: Coat[] = ['cheese', 'tabby', 'tuxedo', 'black', 'white', 'calico']
const COAT_NAME: Record<Locale, Record<Coat, string>> = {
  ko: {
    cheese: '치즈',
    tabby: '고등어',
    tuxedo: '턱시도',
    black: '까망',
    white: '흰둥이',
    calico: '삼색이',
  },
  en: {
    cheese: 'cheese (orange)',
    tabby: 'tabby (silver)',
    tuxedo: 'tuxedo',
    black: 'black',
    white: 'white',
    calico: 'calico',
  },
}
// /cat 뒤에 쓰는 털색 이름 (한글, 영어)
const COAT_WORD = new Map<string, Coat>([
  ['cheese', 'cheese'], ['orange', 'cheese'], ['치즈', 'cheese'],
  ['tabby', 'tabby'], ['silver', 'tabby'], ['고등어', 'tabby'],
  ['tuxedo', 'tuxedo'], ['턱시도', 'tuxedo'],
  ['black', 'black'], ['까망', 'black'], ['검정', 'black'],
  ['white', 'white'], ['흰둥이', 'white'], ['하양', 'white'],
  ['calico', 'calico'], ['삼색', 'calico'], ['삼색이', 'calico'],
])
const SCALE: Record<CatSize, number> = { normal: 2, big: 3, off: 0 } // 픽셀 아트라 정수 배율
const PX_PER_CELL = 9 // 데스크탑 상태줄 한 칸 ≈ 9px (너비 계산용 어림값, 실제 화면에 맞춤)
const PACE_WINDOW = 20_000 // 최근 20초 동안의 도구 호출 수로 빠르기를 정한다
const POUNCE_MS = 4_000 // 턴이 끝나고 덮치기 장면을 보여 주는 시간 (장면 3초 + 여유)

const usage = atom({ plugin: 'cat-status', key: 'usage' } as const, { limits: [] } as Usage, { shape: 'usage-1' })
// 1분마다, 그리고 턴이 끝날 때 올라간다: 하루 진행률(퇴근 모드에선 남은 시간)과 고양이 자세를 다시 그리게
const tick = atom({ plugin: 'cat-status', key: 'tick' } as const, 0, { shape: 'tick-1' })
const size = atom({ plugin: 'cat-status', key: 'size' } as const, 'normal' as CatSize, { shape: 'size-1' })
const pace = atom({ plugin: 'cat-status', key: 'pace' } as const, 'trot' as Pace, { shape: 'pace-1' })
// 상태줄 표시: 기본(classic) 또는 퇴근 모드(home). /cat home, /cat classic 으로 바꾸고 저장한다
const mode = atom({ plugin: 'cat-status', key: 'mode' } as const, 'classic' as CatMode, { shape: 'mode-1' })
// 털색: /cat 치즈, 고등어, 턱시도, 까망, 흰둥이 로 바꾸고 저장한다
const coat = atom({ plugin: 'cat-status', key: 'coat' } as const, 'cheese' as Coat, { shape: 'coat-1' })
// 마지막으로 끝난 턴. 끝나고 몇 초 동안 고양이가 쥐를 덮친다
const caught = atom({ plugin: 'cat-status', key: 'caught' } as const, { at: 0, ok: true } as Catch, { shape: 'caught-1' })

const two = (n: number) => String(n).padStart(2, '0')
const local = (ms: number) => new Date(ms + OFFSET)
const level = (p: number) => (p >= 80 ? C.red : p >= 50 ? C.yellow : C.green)
const isSize = (v: unknown): v is CatSize => v === 'normal' || v === 'big' || v === 'off'
const isMode = (v: unknown): v is CatMode => v === 'classic' || v === 'home'
const isCoat = (v: unknown): v is Coat => COATS.includes(v as Coat)

// 한도 한 줄: 5h 23% ↻화 14:00, 1w 44% ↻수 08:00 (다른 창은 이름 그대로)
const LIMIT_NAME = new Map([
  ['five_hour', '5h'],
  ['seven_day', '1w'],
])
const limitText = (ls: readonly Limit[]) =>
  ls.length === 0
    ? LOCALE === 'en' ? 'none' : '없음'
    : ls
        .map(l => {
          const t = l.resetsAt ? local(Date.parse(l.resetsAt)) : undefined
          const reset = t ? ` ↻${dayLabel(t.getUTCDay())} ${two(t.getUTCHours())}:${two(t.getUTCMinutes())}` : ''
          return `${LIMIT_NAME.get(l.kind) ?? l.kind} ${Math.round(l.percentUsed)}%${reset}`
        })
        .join(', ')

// 최근 도구 호출 시각들 (모듈 변수: 다시 불러오면 비워진다)
let calls: number[] = []

function paceAt(now: number): Pace {
  calls = calls.filter(t => now - t < PACE_WINDOW)
  return calls.length >= 4 ? 'sprint' : calls.length >= 1 ? 'run' : 'trot'
}

async function setPace($: EngineInterface, next: Pace) {
  if ((await read($, pace)) !== next) await update($, pace, () => next)
}

// 같은 장면·크기·모습이면 같은 SVG 문자열을 돌려줘서 다시 그려도 애니메이션이 끊기지 않게.
// 덮치기 장면은 턴마다 이름(token)이 달라서 쌓아 두지 않고 마지막 하나만 기억한다
const arts = new Map<string, string>()
let lastPounce = { key: '', svg: '' }
const art = (scene: Scene, scale: number, look: Look) => {
  const home = look.home ? `${look.home.at}/${look.home.lit}` : ''
  const key = [scene, scale, look.sweat ?? false, home, look.coat ?? 'cheese', look.snow ?? false, look.meal ?? '', look.token ?? ''].join(':')
  if (look.token !== undefined) {
    if (lastPounce.key !== key) lastPounce = { key, svg: sceneSvg(scene, scale, look) }
    return lastPounce.svg
  }
  let s = arts.get(key)
  if (s === undefined) {
    s = sceneSvg(scene, scale, look)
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
  // 점심시간: 하나라도 비우면 끈다. 잘못된 값이거나 끝이 시작보다 빠르면 12:00~13:00
  const lunchStart = minutesOf(options.lunchStart, 12 * 60)
  const lunchEnd = minutesOf(options.lunchEnd, 13 * 60)
  LUNCH =
    blank(options.lunchStart) || blank(options.lunchEnd)
      ? undefined
      : lunchEnd > lunchStart ? [lunchStart, lunchEnd] : [12 * 60, 13 * 60]
  SEASONAL = options.seasonal !== false
  LOCALE = localeOf(options.locale)

  on('session.start', async ($, e, next) => {
    const saved = await $.store.get('size')
    if (isSize(saved)) await update($, size, () => saved)
    const savedMode = await $.store.get('mode')
    if (isMode(savedMode)) await update($, mode, () => savedMode)
    const savedCoat = await $.store.get('coat')
    if (isCoat(savedCoat)) await update($, coat, () => savedCoat)
    await $.command.register({
      name: 'cat',
      description:
        LOCALE === 'en'
          ? 'Status bar cat: cycle size (/cat big, normal, off), pick coat (/cat cheese|tabby|tuxedo|black|white|calico), switch mode (/cat home, /cat classic), or check limits (/cat limits)'
          : '상태줄 고양이: 크기 보통 → 크게 → 숨김 (/cat big, /cat normal, /cat off). /cat 치즈·고등어·턱시도·까망·흰둥이·삼색이 는 털색, /cat home 은 퇴근 모드, /cat classic 은 기본 표시, /cat 한도 는 5h·1w 한도 확인',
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
    if (arg === '한도' || arg === 'usage' || arg === 'limits' || arg === 'limit') {
      // 상태줄에 5h/1w 가 안 보일 때 확인용: 지금 읽은 한도와 상태줄이 쓰고 있는 한도
      const fresh = (await $.session.usage()).rateLimits
      const shown = (await read($, usage)).limits
      const why =
        fresh.length === 0 && shown.length === 0
          ? LOCALE === 'en'
            ? '. No rate-limit data yet: requires a Pro/Max subscription and at least one Claude reply in this session'
            : '. 한도 정보가 아직 없어요: 구독(Pro, Max) 계정이 아니거나, 이 세션에서 Claude 의 첫 답을 받기 전이면 비어 있어요'
          : ''
      return {
        text:
          LOCALE === 'en'
            ? `Limits: ${limitText(fresh)} (bar: ${limitText(shown)})${why}`
            : `한도: ${limitText(fresh)} (상태줄: ${limitText(shown)})${why}`,
      }
    }
    const look: CatMode | undefined =
      arg === 'home' || arg === '퇴근' ? 'home' : arg === 'classic' || arg === '기본' ? 'classic' : undefined
    if (look) {
      await update($, mode, () => look)
      await $.store.set('mode', look)
      return {
        text: LOCALE === 'en' ? `Status bar mode: ${MODE_NAME.en[look]}` : `상태줄 표시: ${MODE_NAME.ko[look]}`,
      }
    }
    const fur = COAT_WORD.get(arg)
    if (fur) {
      await update($, coat, () => fur)
      await $.store.set('coat', fur)
      return {
        text: LOCALE === 'en' ? `Cat coat: ${COAT_NAME.en[fur]}` : `고양이 털색: ${COAT_NAME.ko[fur]}`,
      }
    }
    const now = await read($, size)
    const pick: CatSize | undefined =
      arg === '' ? SIZES[(SIZES.indexOf(now) + 1) % SIZES.length]
      : arg === 'big' || arg === '크게' ? 'big'
      : arg === 'normal' || arg === '보통' ? 'normal'
      : arg === 'off' || arg === '숨김' ? 'off'
      : undefined
    if (!pick) {
      return {
        text:
          LOCALE === 'en'
            ? 'Usage: /cat (cycle size), /cat big|normal|off, /cat cheese|tabby|tuxedo|black|white|calico (coat), /cat home (commute mode), /cat classic, /cat limits (5h & 1w usage)'
            : '쓰는 법: /cat (크기 돌아가며 바꾸기), /cat big, /cat normal, /cat off, /cat 치즈·고등어·턱시도·까망·흰둥이·삼색이 (털색), /cat home (퇴근 모드), /cat classic (기본 표시), /cat 한도 (5h·1w 한도 확인)',
      }
    }
    await update($, size, () => pick)
    await $.store.set('size', pick)
    return {
      text: LOCALE === 'en' ? `Cat size: ${SIZE_NAME.en[pick]}` : `고양이 크기: ${SIZE_NAME.ko[pick]}`,
    }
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
    // 서브에이전트의 턴이 끝난 건 메인 작업이 끝난 게 아니다
    if (e.agentId === undefined) {
      try {
        calls = []
        await setPace($, 'trot')
        // 일을 마치면 고양이가 쥐를 덮친다: 답을 마쳤으면 잡고, 멈추거나 오류로 끝나면 놓친다
        const at = await $.clock.now()
        await update($, caught, () => ({ at, ok: e.reason === 'answer' }))
        // 덮치기 장면이 끝나면 다시 그리게
        $.clock.after(POUNCE_MS, () => void update($, tick, n => n + 1))
      } catch {
        // 무시: 고양이 장면이 한 번 빠질 뿐
      }
    }
    await update($, tick, n => n + 1)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('session.measure', async ($, e, next) => {
    const now = await $.clock.now()
    await update($, usage, prev => ({
      ctx: e.context.percent,
      // 한도를 알려 주지 않은 응답 뒤엔 창이 비어서 올 수 있다: 초기화 시각 전까지는 마지막으로 읽은 값을 둔다
      limits:
        e.rateLimits.length > 0
          ? e.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt }))
          : prev.limits.filter(l => l.resetsAt !== undefined && Date.parse(l.resetsAt) > now),
    }))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.surface === 'terminal') return next(e)
    const { Box, Text, Svg } = $.ui.resolve({ ...e, surface: e.surface })
    const u = await read($, usage)
    const catSize = await read($, size)
    const running = await read($, pace)
    const homeMode = (await read($, mode)) === 'home'
    const fur = await read($, coat)
    const got = await read($, caught)
    await read($, tick)

    const nowMs = await $.clock.now()
    const now = local(nowMs)
    const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes()
    const isWeekday = WORK_DAYS.has(now.getUTCDay())
    const dayPct = Math.max(0, Math.min(100, ((nowMin - WORK_START) / (WORK_END - WORK_START)) * 100))
    const almostDone = isWeekday && nowMin >= WORK_END - 30 && nowMin < WORK_END
    // 퇴근 모드에서 보여 줄 남은 시간: 6h 20m, 한 시간 안쪽은 25m, 근무 끝 뒤로는 '퇴근'/'Off'
    const left = Math.max(0, WORK_END - nowMin)
    const doneLabel = LOCALE === 'en' ? 'Off' : '퇴근'
    const leftText = left === 0 ? doneLabel : left >= 60 ? `${Math.floor(left / 60)}h ${two(left % 60)}m` : `${left}m`
    // 퇴근 모드 근무일엔 고양이와 쥐가 하루 동안 집으로 간다
    const onTrack = homeMode && isWeekday
    const home = { at: Math.round((dayPct / 100) * HOME_TRACK), lit: left === 0 }
    // 점심시간(근무일): 한 시간 동안 생선이 통째 → 반 → 뼈
    const lunch = LUNCH
    const lunchNow = lunch !== undefined && isWeekday && nowMin >= lunch[0] && nowMin < lunch[1]
    const meal = lunchNow ? (Math.min(2, Math.floor(((nowMin - lunch[0]) / (lunch[1] - lunch[0])) * 2.5)) as 0 | 1 | 2) : 0
    // 겨울(12~2월)엔 눈
    const month = now.getUTCMonth() + 1
    const snow = SEASONAL && (month === 12 || month <= 2)
    // 턴이 막 끝났으면 덮치기
    const since = nowMs - got.at
    const pouncing = got.at > 0 && since >= 0 && since < POUNCE_MS
    const pct = u.ctx
    const five = u.limits.find(l => l.kind === 'five_hour')
    const week = u.limits.find(l => l.kind === 'seven_day')

    // 일하는 중이면 달리기, 막 끝냈으면 덮치기, 쉬는 중이면 식빵(점심엔 생선).
    // 컨텍스트 50% 이상이면 졸고, 퇴근 30분 전엔 신나 한다
    const pose: Scene = e.props.isWorking
      ? running
      : pouncing ? (got.ok ? 'catch' : 'miss')
      : lunchNow ? 'lunch'
      : pct !== undefined && pct >= 50 ? 'sleep' : almostDone ? 'happy' : 'rest'
    const sweat = e.props.isWorking && pct !== undefined && pct >= 80

    // 좁아지면 덜 중요한 것부터 뺀다: 막대 → (퇴근 모드의) 집까지 가는 길 → 초기화 시각 → 고양이
    type Fit = { reset: boolean; bars: boolean; cat: boolean; track: boolean }
    const scale = SCALE[catSize]
    const cells = (w: number) => Math.ceil((w * scale) / PX_PER_CELL) + 1
    const BAR = 8 // 60px 막대 + 사이 한 칸
    const need = (f: Fit) => {
      const items: number[] = []
      if (f.cat) items.push(cells(f.track ? HOME_W : SCENE_W))
      if (pct !== undefined) items.push(homeMode ? 3 + 1 + (f.bars ? BAR : 0) + 4 : 8)
      if (isWeekday) items.push(2 + (f.bars ? BAR : 0) + (homeMode ? 7 : 4)) // 남은 시간은 길어야 '15h 20m'
      if (five) items.push(2 + 1 + (f.bars ? BAR : 0) + 4 + (f.reset && five.resetsAt ? 7 : 0))
      if (week) items.push(2 + 1 + (f.bars ? BAR : 0) + 4 + (f.reset && week.resetsAt ? (LOCALE === 'en' ? 12 : 10) : 0))
      return items.reduce((a, b) => a + b, 0) + 3 * Math.max(0, items.length - 1)
    }
    const hasCat = catSize !== 'off'
    const steps: Fit[] = [
      { reset: true, bars: true, cat: hasCat, track: onTrack },
      { reset: true, bars: false, cat: hasCat, track: onTrack },
      { reset: true, bars: false, cat: hasCat, track: false },
      { reset: false, bars: false, cat: hasCat, track: onTrack },
      { reset: false, bars: false, cat: hasCat, track: false },
    ]
    const fit = steps.find(f => need(f) <= e.props.bodyColumns) ?? { reset: false, bars: false, cat: false, track: false }
    const look: Look = {
      sweat,
      home: fit.track ? home : undefined,
      coat: fur,
      snow,
      meal: pose === 'lunch' ? meal : undefined,
      token: pose === 'catch' || pose === 'miss' ? `k${got.at.toString(36)}` : undefined,
    }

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
        const day = withDay ? `${dayLabel(t.getUTCDay())} ` : ''
        reset = `↻${day}${two(t.getUTCHours())}:${two(t.getUTCMinutes())}`
      }
      return (
        <Seg>
          <Text color={C.dim}>{label}</Text>
          {fit.bars && <Bar label={LOCALE === 'en' ? `${label} usage` : `${label} 사용량`} p={l.percentUsed} color={level(l.percentUsed)} />}
          <Text color={level(l.percentUsed)}>{Math.round(l.percentUsed)}%</Text>
          {reset !== '' && <Text color={C.dim}>{reset}</Text>}
        </Seg>
      )
    }

    const dayColor = dayPct >= 100 ? C.green : C.blue
    const word: Record<Scene, string> =
      LOCALE === 'en'
        ? {
            rest: 'resting',
            sleep: 'sleeping',
            happy: 'almost off work',
            lunch: 'eating lunch',
            trot: 'prowling',
            run: 'chasing',
            sprint: 'sprinting',
            catch: 'caught!',
            miss: 'missed',
          }
        : {
            rest: '쉬는 중',
            sleep: '둘 다 자는 중',
            happy: '퇴근 직전',
            lunch: '점심 먹는 중',
            trot: '살금살금 쫓는 중',
            run: '쫓는 중',
            sprint: '전력 질주',
            catch: '잡았다!',
            miss: '놓쳤다',
          }
    const catAlt =
      LOCALE === 'en'
        ? `Cat & mouse: ${word[pose]}${fit.track ? (left === 0 ? ', arrived home' : `, ${leftText} to home`) : ''}`
        : `고양이와 쥐: ${word[pose]}${fit.track ? (left === 0 ? ', 집에 도착' : `, 집까지 ${leftText}`) : ''}`

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={3} rowGap={0}>
        {fit.cat && (
          <Svg
            source={art(pose, scale, look)}
            alt={catAlt}
            width={(fit.track ? HOME_W : SCENE_W) * scale}
            height={SCENE_H * scale}
          />
        )}
        {pct !== undefined &&
          (homeMode ? (
            <Seg>
              <Text color={C.dim}>ctx</Text>
              {fit.bars && <Bar label={LOCALE === 'en' ? 'context' : '컨텍스트'} p={pct} color={level(pct)} />}
              <Text color={level(pct)}>{Math.round(pct)}%</Text>
            </Seg>
          ) : (
            <Text color={level(pct)}>ctx {Math.round(pct)}%</Text>
          ))}
        {isWeekday && (
          <Seg>
            <Text color={C.dim}>{homeMode ? '🏠' : '⏳'}</Text>
            {fit.bars && <Bar label={LOCALE === 'en' ? 'workday' : '하루 진행률'} p={dayPct} color={dayColor} />}
            <Text color={dayColor}>{homeMode ? leftText : `${Math.floor(dayPct)}%`}</Text>
          </Seg>
        )}
        {limit('5h', five, false)}
        {limit('1w', week, true)}
      </Box>
    )
  })
}
