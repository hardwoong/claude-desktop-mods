import type { Register, ThemeSetArgs, ThemeStyle } from 'claude-code'

// 12-01 사용량 연동(0.6.0): 테마마다 Claude 사용량을 장면으로 보여 줘요(사용자 "우리 asap theme들이랑 연계해서, theme 디벨롭하는 삘링으로").
//   snow  지금 눈 테마 그대로, 쌓인 눈 높이 = 주간 사용량 · seoul 아침 → 노을 → 밤(원래 서울 그림 기준)
//   xmas 사용량 4단계 그림: 트리 전구가 아래부터 켜지고 선물이 쌓이고 눈사람이 녹음
//   kakao 입력창 위 카톡 공지 줄 · apple 입력창 위 아이폰 배터리(남은 양, 20% 아래면 저전력 노랑)
//   /asap-usage <이름> <0~100> = 그 퍼센트로 미리 보기, /asap-usage tour = 다섯 테마를 20초씩(4단계 × 5초) 돌려 보기

import { makeColors } from './make-colors.js'
import { CHAT_LOOKS, CHAT_STYLES, type ChatName } from './chat'
import { APPLE_H, APPLE_W, KAKAO_H, KAKAO_W, appleBattery, kakaoNotice } from './bands'
import { seoulAt } from './seoul_orb'
import { STAGES as WATER_STAGES } from './water_stages'
import { STAGES as XMAS_STAGES } from './xmas_stages'

// ASAP 사용량 테마(12-01, asap-theme 에서 갈라져 나옴: 사용자 "asaptheme 이랑 별개로, 캐러셀 올렸던 버전은 theme 으로 두고 이건 usage 로").
// 원래 ASAP 테마 모음(11-28). /asap-usage <이름> 으로 바꾸고, 고른 테마는 다음 세션부터 이어진다. /asap-usage off = 기본 화면.
// 장면 테마:
//   seoul  서울 밤(기본): Codex 로 뽑은 그림을 파란 기를 빼고 벡터로 옮긴 장면 + 옅은 비(seoul-rain.ts). 사용자 "web-city 정도는 우리도", "푸른기 빼고 담백하게"
//   snow   눈: 어두운 밤하늘에 눈이 내리고 아래에 쌓인다(snow-shader.ts). 사용자 "눈 내리고 눈 쌓이는 정도로만"
//   xmas   크리스마스: Codex 그림을 벡터로 옮긴 장면 + 내리고 쌓이는 눈(xmas-snow.ts)
// 메신저 테마(chat.ts): kakao · slack · dm · apple(맥 메시지 앱 다크)
// 아래 설명은 snow 기준.
// 어두운 밤하늘에 눈이 내리고 화면 아래에 눈이 쌓인다(GPU 셰이더, snow-shader.ts). 말풍선·장식 없이 앱 기본 모양 그대로.
// 셰이더를 못 그리는 곳(모바일·동작 줄이기·옛 앱)에서는 아래 SVG 정지 그림이 보인다.
// 소스: github.com/aiasapkr/ASAP-Lab

const COLORS = makeColors({
  label: 'Snowfall', only: 'dark',
  dark: { roles: { accent: '#9cc8ff', danger: '#ff6b6b', success: '#6fd38c', warning: '#f2c14e', pro: '#b9a2ff' }, gray: { anchors: {
    'surface-0': '#0f1428', 'surface-1': '#141a33', 'surface-2': '#1a213d', 'surface-3': '#1f2747',
    'text-primary': '#f2f5ff', 'text-secondary': '#cdd4ea', 'text-muted': '#a7b0cc',
  } } },
})

// 정지 그림: 같은 밤하늘 + 얇게 쌓인 눈 + 멈춘 눈송이 몇 개
const STILL = (() => {
  let flakes = ''
  for (let i = 0; i < 70; i++) {
    const x = Math.round(((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 1600)
    const y = Math.round(((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1 * 900)
    flakes += `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.8}" fill="#f2f6ff" opacity="${0.4 + (i % 3) * 0.2}"/>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1020"/><stop offset="1" stop-color="#1b233c"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#sky)"/>${flakes}<path d="M0 960Q200 945 400 955T800 950T1200 958T1600 948V1000H0Z" fill="#e8eefc"/></svg>`
})()

// 서울 밤: 먹색 바탕에 크림·주황 강조, 파란 기 없는 회색
const SEOUL_COLORS = makeColors({
  label: 'Seoul Night', only: 'dark',
  dark: { roles: { accent: '#f2b04c', danger: '#e8705b', success: '#8cc58f', warning: '#f2c14e', pro: '#e0c08a' }, gray: { anchors: {
    'surface-0': '#1c1c1a', 'surface-1': '#22211f', 'surface-2': '#292825', 'surface-3': '#2f2e2a',
    'text-primary': '#f6efe2', 'text-secondary': '#dbd0bd', 'text-muted': '#b8ad99',
  } } },
})

type Window = { kind: string; percentUsed: number; resetsAt?: string }
let windows: Window[] = []
let demo = -1
let demoFive = -1   // 미리 보기의 5시간 한도(안 주면 주간과 같게)
let current: string | undefined
const pct = (kind: string) => windows.find(w => w.kind === kind)?.percentUsed
const usage = () => {
  const wk = demo >= 0 ? demo : (pct('seven_day') ?? pct('five_hour') ?? 0)
  const fv = demo >= 0 ? (demoFive >= 0 ? demoFive : demo) : (pct('five_hour') ?? wk)
  return { week: Math.max(0, Math.min(1, wk / 100)), five: Math.max(0, Math.min(1, fv / 100)) }
}
const resetIn = (now: number) => {
  const w = windows.find(x => x.kind === 'seven_day') ?? windows[0]
  if (demo >= 0 || !w?.resetsAt) return ''
  const m = Math.round((Date.parse(w.resetsAt) - now) / 60000)
  if (!(m > 0)) return '곧 초기화'
  if (m < 60) return `${m}분 뒤 초기화`
  const h = Math.floor(m / 60)
  return h < 24 ? `${h}시간 뒤 초기화` : `${Math.floor(h / 24)}일 ${h % 24}시간 뒤 초기화`
}
const TOUR: SceneOrChat[] = ['snow', 'seoul', 'xmas', 'water', 'kakao', 'apple']
const TOUR_STEPS = [12, 38, 62, 88]   // 12-01 "투어 너무 빨리 바껴서" → 단계 그림 4장에 하나씩, TOUR_MS 마다
const TOUR_MS = 5000   // 12-01 "각 단계별로 5초씩"
const TOUR_FIVE = [20, 50, 70, 95]   // 투어 때 5시간 한도(주간과 따로 움직여 두 줄이 다르게 보이게)
let tour: { cancel(): unknown } | undefined
type SceneOrChat = Name

type SceneName = 'seoul' | 'snow' | 'xmas' | 'water'
type Name = SceneName | ChatName
const NAMES: Name[] = ['seoul', 'xmas', 'water', 'snow', 'kakao', 'slack', 'dm', 'apple']
const TITLES: Record<Name, string> = { seoul: '서울 밤', xmas: '크리스마스', water: '어항', snow: '눈', kakao: '카톡', slack: '슬랙', dm: '인스타 DM', apple: '애플' }
const XMAS_COLORS = makeColors({
  label: 'Christmas', only: 'dark',
  dark: { roles: { accent: '#f2b25a', danger: '#e8605b', success: '#6fbf7f', warning: '#f2c14e', pro: '#d9a7c7' }, gray: { anchors: {
    'surface-0': '#252427', 'surface-1': '#2b2a2d', 'surface-2': '#323134', 'surface-3': '#38373a',
    'text-primary': '#f6f1e8', 'text-secondary': '#d9d1c4', 'text-muted': '#b5ada1',
  } } },
})
// 어항: 짙은 청록 바탕에 물빛 강조
const WATER_COLORS = makeColors({
  label: 'Aquarium', only: 'dark',
  dark: { roles: { accent: '#5fd0d8', danger: '#ff6b6b', success: '#6fd38c', warning: '#f2c14e', pro: '#9cb8ff' }, gray: { anchors: {
    'surface-0': '#0f1e24', 'surface-1': '#13262d', 'surface-2': '#183039', 'surface-3': '#1d3842',
    'text-primary': '#eef8fa', 'text-secondary': '#cde3e8', 'text-muted': '#a3bfc6',
  } } },
})
const STYLES: Partial<Record<Name, ThemeStyle>> = CHAT_STYLES
const LOOKS: Record<Name, ThemeSetArgs> = {
  ...CHAT_LOOKS,
  xmas: { overrideColorScheme: 'dark', colors: XMAS_COLORS.theme, backdrop: { scene: 'usage-xmas', glass: { blur: 14, opacity: 0.5 } } },
  seoul: { overrideColorScheme: 'dark', colors: SEOUL_COLORS.theme, backdrop: { scene: 'usage-seoul', glass: { blur: 14, opacity: 0.5 } } },
  snow: { overrideColorScheme: 'dark', colors: COLORS.theme, backdrop: { scene: 'usage-snow', glass: { blur: 12, opacity: 0.5 } } },
  water: { overrideColorScheme: 'dark', colors: WATER_COLORS.theme, backdrop: { scene: 'usage-water', glass: { blur: 12, opacity: 0.5 } } },
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function apply($: any, name: Name) {
  const style = STYLES[name]
  let set
  try {
    set = await $.theme.set(style ? { ...LOOKS[name], style } : LOOKS[name])
  } catch (error) {
    $.ui.log(String(error)) // 말풍선(style)을 못 받는 빌드: 빼고 다시
    set = await $.theme.set(LOOKS[name])
  }
  // 안 그려진 이유를 상태 줄에 띄우지 않는다(다른 창·터미널 몫까지 떠서 화면 아래에 남음, 11-28)

  current = name
  return set
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'asap-usage', description: `테마 바꾸기: ${NAMES.join(' · ')} · off · tour` })
    try {
      const u = await $.session.usage()
      const saved = ((await $.store.get('windows')) ?? []) as Window[]
      windows = u.rateLimits.length ? u.rateLimits.map(w => ({ ...w })) : saved
    } catch (error) {
      $.ui.log(String(error))
    }
    $.clock.every(60000, () => $.ui.invalidate('ui.render'))
    const saved = (await $.store.get('theme')) as string | undefined
    if (saved !== 'off') {
      await apply($, saved && NAMES.includes(saved as Name) ? (saved as Name) : 'water')
    }

    return next(e)
  })

  // 사용량이 바뀌면 장면 값만 바꿔요(셰이더는 계속 돌고 새 값으로 부드럽게 옮겨 가요)
  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits') && e.rateLimits.length) {
      windows = e.rateLimits.map(w => ({ ...w }))
      await $.store.set('windows', windows)
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  // 명령은 무슨 일이 있어도 답한다: 안에서 던지면 앱이 원인 없이 "no command.run hook answered" 만 띄운다.
  on('command.run', { command: 'asap-usage' }, async ($, e) => {
    const [want = '', num, num5] = String(e.args ?? '').trim().toLowerCase().split(/\s+/)
    try {
      tour?.cancel()
      tour = undefined
      if (want === 'tour') {
        const back = current
        let i = 0
        demo = TOUR_STEPS[0]!
        demoFive = TOUR_FIVE[0]!
        await apply($, TOUR[0]!)
        $.ui.invalidate('ui.render')
        tour = $.clock.every(TOUR_MS, async () => {
          i += 1
          const k = Math.floor(i / TOUR_STEPS.length)
          if (k >= TOUR.length) {
            tour?.cancel()
            tour = undefined
            demo = -1
            demoFive = -1
            if (back && NAMES.includes(back as Name)) await apply($, back as Name)
            $.ui.invalidate('ui.render')
            return
          }
          if (i % TOUR_STEPS.length === 0) await apply($, TOUR[k]!)
          demo = TOUR_STEPS[i % TOUR_STEPS.length]!
          demoFive = TOUR_FIVE[i % TOUR_FIVE.length]!
          $.ui.invalidate('ui.render')
        })
        return { text: '' }
      }
      const n = num === undefined ? -1 : Number(num)
      demo = Number.isFinite(n) && n >= 0 ? Math.min(100, n) : -1
      const n5 = num5 === undefined ? -1 : Number(num5)
      demoFive = demo >= 0 && Number.isFinite(n5) && n5 >= 0 ? Math.min(100, n5) : -1
      if (want === 'off') {
        current = undefined
        await $.store.set('theme', 'off')
        // 빈 테마({})는 이 앱 버전이 거절할 수 있어서, 앱 기본 색 단색 바탕(색·말풍선 없음)으로 되돌린다(11-28 host check 오류)
        try {
          await $.theme.set({})
        } catch {
          await $.theme.set({ backdrop: { color: 'surface-0' } })
        }

        return { text: '테마를 껐어요. 다시 켜려면 /asap-usage seoul' }
      }
      if (!NAMES.includes(want as Name)) {
        return { text: `쓸 수 있는 테마: ${NAMES.map(n => `${n}(${TITLES[n]})`).join(' · ')} · off(끄기)` }
      }
      await $.store.set('theme', want)
      const set = await apply($, want as Name)
      $.ui.invalidate('ui.render')
      if (demo >= 0 && set.isDrawn) return { text: `미리 보기: 주간 ${demo}% · 5시간 ${demoFive >= 0 ? demoFive : demo}%일 때예요. /asap-usage ${want} 로 실제 값으로 돌아가요.` }

      // 성공하면 대화에 줄을 남기지 않는다(장표 녹화 때 위쪽 대화가 밀려나지 않게, 11-28). 안 그려질 때만 알린다.
      return { text: set.isDrawn ? '' : `${TITLES[want as Name]} 테마를 골랐지만 이 창은 아직 테마를 그리지 않아요` }
    } catch (error) {
      return { text: `테마를 바꾸지 못했어요: ${String(error)}` }
    }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const raw = (e.props as { scene?: string; plugin?: string })
    if (raw.plugin !== undefined && raw.plugin !== $.plugin.name) return next(e)
    const scene = (raw.scene ?? '').replace(/^usage-/, '')
    if (scene !== 'snow' && scene !== 'seoul' && scene !== 'xmas' && scene !== 'water') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    const u = usage()
    const lv = Math.max(u.week, u.five)
    if (scene === 'xmas') {
      // 사용량 3단계 그림(지금 크리스마스 그림의 GPT 변주): 전구 꺼짐 → 선물 늘고 눈사람 녹기 시작 → 선물 가득·눈사람 다 녹음. vector_stages.py
      const xi = Math.min(XMAS_STAGES.length - 1, Math.floor(lv * XMAS_STAGES.length))
      const XALT = ['전구가 꺼진 크리스마스 트리와 눈사람', '선물이 쌓이고 눈사람이 녹기 시작', '선물이 가득, 눈사람은 녹아 모자와 목도리만']
      const card = <Svg source={XMAS_STAGES[xi]!} alt={XALT[xi]!} />

      return Shader === undefined ? card : <Shader module="./xmas-snow.ts" values={{ week: lv }}>{card}</Shader>
    }
    if (scene === 'water') {
      // 어항: 사용량 4단계(물 18·45·70·95%), 물고기 1·3·5·9마리가 SVG 안 CSS 로 헤엄친다. 셰이더 없이 그림만(water_build.py)
      const wi = Math.min(3, Math.floor(lv * 4))
      return <Svg source={WATER_STAGES[wi]!} alt={`물이 ${['조금', '절반쯤', '많이', '가득'][wi]} 찬 어항과 헤엄치는 물고기`} />
    }
    if (scene === 'seoul') {
      // 사용량 → 아침(~33%) → 노을(~66%) → 밤(지금 서울 그림). seoul_orb.ts · vector_stages.py
      const at = seoulAt(lv)
      const ALT = { day: '아침의 서울, 남산타워와 한강', dusk: '노을 지는 서울 한강', night: '보름달 뜬 서울 밤' }
      const city = <Svg source={at.svg} alt={ALT[at.stage]} />

      return Shader === undefined ? city : <Shader module="./seoul-rain.ts" values={{ week: lv }}>{city}</Shader>
    }
    // 눈: 지금 눈 테마 그대로(밤하늘 + 눈발), 쌓인 눈 높이만 사용량을 따라간다(snow-shader.ts). 12-01 "눈도 지금 기준으로 쌓이게"
    const still = <Svg source={STILL} alt="눈 내리는 밤하늘" />
    if (Shader === undefined) {
      return still
    }

    return <Shader module="./snow-shader.ts" values={u}>{still}</Shader>
  })

  // 메신저 테마의 사용량: 입력창 위 한 줄. 카톡 = 공지 줄, 애플 = 아이폰 배터리(남은 양)
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface === 'terminal' || e.props.hasSurvey || !current) return next(e)
    if (current !== 'kakao' && current !== 'apple') return next(e)
    if (demo < 0 && windows.length === 0) return next(e)
    const used = Math.round(usage().week * 100)
    const now = await $.clock.now()
    const when = resetIn(now)
    const { Svg } = $.ui.resolve(e)
    if (current === 'kakao') {
      return <Svg source={kakaoNotice(used, when)} width={KAKAO_W} height={KAKAO_H} alt={`공지: Claude 이번 주 사용량 ${used}%${when ? `, ${when}` : ''}`} />
    }
    const left = 100 - used
    return <Svg source={appleBattery(left, when)} width={APPLE_W} height={APPLE_H} alt={`Claude 남은 사용량 ${left}%${when ? `, ${when}` : ''}`} />
  })
}
