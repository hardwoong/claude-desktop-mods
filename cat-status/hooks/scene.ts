// 고양이와 쥐 장면을 SVG 로 조립한다. 프레임은 <g> 로 겹쳐 두고 CSS steps 로 하나씩 보여 준다.
// 일할 때: 쥐가 도망가고 고양이가 쫓는다 (둘의 간격이 좁혀졌다 벌어졌다).
// 일을 마치면: 고양이가 덮쳐서 쥐를 잡는다(하트). 멈추거나 오류로 끝나면 쥐가 뛰어올라 피한다(땀).
//   그러고는 뒤돌아 제자리로 와서 쉰다. 끝 모습이 '쉬는 중' 장면과 같아서 넘어갈 때 끊기지 않는다.
// 쉴 때: 고양이는 식빵, 쥐는 치즈를 오물오물. 졸릴 땐 둘 다 잔다. 점심시간엔 고양이가 생선을 먹는다.
// 퇴근 모드: 둘이 하루 동안 오른쪽 끝 집으로 가고, 퇴근하면 집 창문에 불이 켜진다.
// 겨울(12~2월)엔 눈이 내리고, 퇴근 모드면 집 지붕에도 눈이 쌓인다.
import type { Coat } from '../types'
import { CAT_LOAF, CAT_RUN, FISH, FX, HOUSE, MOUSE_RUN, MOUSE_SIT, MOUSE_SLEEP, PALETTE } from './sprites'

export type Scene = 'rest' | 'sleep' | 'happy' | 'lunch' | 'trot' | 'run' | 'sprint' | 'catch' | 'miss'

// 장면 위에 더하는 것들
export type Look = {
  sweat?: boolean // 일하면서 흘리는 땀 (컨텍스트 80% 이상)
  home?: { at: number; lit: boolean } // 퇴근 모드: 집 쪽으로 간 거리, 창문 불
  coat?: Coat // 털색
  snow?: boolean // 눈 오는 날
  meal?: 0 | 1 | 2 // 점심 생선: 통째, 반, 뼈
  token?: string // 덮치기 장면마다 다른 이름. 같은 그림을 다시 받으면 한 번만 도는 애니메이션이 처음부터 안 돌 수 있다
}

export const SCENE_W = 58
export const SCENE_H = 15
const MOUSE_X = 42
// 퇴근 모드: 근무 시작부터 끝까지 고양이와 쥐가 오른쪽으로 가는 거리. 다 오면 쥐(14칸) 바로 앞이 집이다
export const HOME_TRACK = 24
const HOUSE_X = MOUSE_X + 15 + HOME_TRACK
export const HOME_W = HOUSE_X + 13
const DUR: Record<'trot' | 'run' | 'sprint', number> = { trot: 0.95, run: 0.62, sprint: 0.42 }

// 털색: 고양이 칸에만 덮어쓴다 (L 밝은 털, B 기본 털, D 줄무늬와 그늘, C 배와 발, E 눈).
// 집 문도 D 를 쓰므로 PALETTE 자체는 바꾸지 않는다. 어두운 털은 눈이 묻히지 않게 노란 눈
const COATS: Record<Coat, Record<string, string>> = {
  cheese: {},
  tabby: { L: '#c9d1dc', B: '#8d98a8', D: '#4f5a6b', C: '#eef1f6' },
  tuxedo: { L: '#4d5370', B: '#30344a', D: '#1d2030', C: '#eef1f6', E: '#ffd166' },
  black: { L: '#4d5370', B: '#30344a', D: '#1d2030', C: '#3b4058', E: '#ffd166' },
  white: { L: '#ffffff', B: '#edf0f5', D: '#b3bccb', C: '#ffffff' },
  // 삼색이: 주황 얼룩은 원래 L B D, 흰 바탕은 1 2 3, 검정 얼룩은 4 5 6 (calico() 가 칸마다 키를 바꾼다)
  calico: { 1: '#ffffff', 2: '#f3efe8', 3: '#c8c1b6', 4: '#4d5370', 5: '#30344a', 6: '#1d2030', C: '#ffffff' },
}

// 삼색이 얼룩: 프레임 안 상대 위치(u 가로, v 세로)로 칸마다 정해서 자세가 바뀌어도 같은 자리에 붙어 있다.
// 흰 바탕에 엉덩이와 꼬리는 주황, 등은 큰 검정 얼룩 옆에 작은 주황, 머리는 주황에 귀 하나가 검정
const blob = (u: number, v: number, cx: number, cy: number, rx: number, ry: number) =>
  ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1
const PATCH_KEY = {
  white: { L: '1', B: '2', D: '3' },
  black: { L: '4', B: '5', D: '6' },
  orange: { L: 'L', B: 'B', D: 'D' },
} as const
function calico(f: string[]): string[] {
  let x0 = Infinity
  let x1 = -1
  let y0 = Infinity
  let y1 = -1
  f.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      if (r.charAt(x) === '.') continue
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  })
  return f.map((r, y) =>
    [...r]
      .map((k, x) => {
        if (k !== 'L' && k !== 'B' && k !== 'D') return k
        const u = (x - x0) / Math.max(1, x1 - x0)
        const v = (y - y0) / Math.max(1, y1 - y0)
        const patch = blob(u, v, 0.14, 0.02, 0.2, 0.75)
          ? 'orange'
          : blob(u, v, 0.47, 0, 0.17, 0.7)
            ? 'black'
            : blob(u, v, 0.63, 0.04, 0.07, 0.45)
              ? 'orange'
              : blob(u, v, 0.84, 0, 0.06, 0.22)
                ? 'black'
                : blob(u, v, 0.93, 0, 0.14, 0.42)
                  ? 'orange'
                  : 'white'
        return PATCH_KEY[patch][k]
      })
      .join(''),
  )
}

// 털색을 입힌 고양이 프레임들
type Cat = { run: string[][]; loaf: { open: string[][]; closed: string[][]; happy: string[][] } }
const furOf = (coat: Coat): Cat => {
  const fur = (frames: string[][]) => (coat === 'calico' ? frames.map(calico) : frames)
  return { run: fur(CAT_RUN), loaf: { open: fur(CAT_LOAF.open), closed: fur(CAT_LOAF.closed), happy: fur(CAT_LOAF.happy) } }
}

// 가로로 이어진 같은 색 칸을 사각형 하나로 묶어 색마다 path 하나
function paths(rows: string[], dx: number, pal: Record<string, string> = PALETTE): string {
  const byKey = new Map<string, string>()
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const k = row.charAt(x)
      if (k === '.') {
        x++
        continue
      }
      let w = 1
      while (row.charAt(x + w) === k) w++
      byKey.set(k, (byKey.get(k) ?? '') + `M${x + dx} ${y}h${w}v1h-${w}z`)
      x += w
    }
  })
  let out = ''
  for (const [k, d] of byKey) {
    const fill = pal[k]
    if (fill) out += `<path fill="${fill}" d="${d}"/>`
  }
  return out
}

function fx(name: string, x: number, y: number, color: string, cls: string, style = ''): string {
  let d = ''
  ;(FX[name] ?? []).forEach((r, yy) => {
    for (let xx = 0; xx < r.length; xx++) if (r.charAt(xx) === '#') d += `M${x + xx} ${y + yy}h1v1h-1z`
  })
  return `<path class="${cls}"${style ? ` style="${style}"` : ''} fill="${color}" d="${d}"/>`
}

// N 프레임을 T 초에 한 바퀴: 각 프레임이 1/N 동안만 보인다
function cycle(
  frames: string[][],
  T: number,
  dx: number,
  name: string,
  pal: Record<string, string> = PALETTE,
): { css: string; gs: string } {
  const N = frames.length
  const css =
    `.${name}{opacity:0;animation:${name} ${T}s steps(1,end) infinite}` +
    `@keyframes ${name}{0%{opacity:1}${(100 / N).toFixed(2)}%{opacity:0}100%{opacity:0}}`
  const gs = frames
    .map((f, i) => `<g class="${name}" style="animation-delay:${((i * T) / N - T).toFixed(3)}s">${paths(f, dx, pal)}</g>`)
    .join('')
  return { css, gs }
}

// 작은 그림(생선)을 장면 바닥에 붙인다
const ground = (rows: string[]) => [...Array<string>(SCENE_H - rows.length).fill(''), ...rows]

// 쥐가 치즈를 오물오물: 몇 번 씹고 잠깐 쉰다
const NIBBLE =
  `.ma{animation:ma 2.8s steps(1,end) infinite}.mb{opacity:0;animation:mb 2.8s steps(1,end) infinite}` +
  `@keyframes ma{0%{opacity:0}8%{opacity:1}16%{opacity:0}24%{opacity:1}32%{opacity:0}40%,100%{opacity:1}}` +
  `@keyframes mb{0%{opacity:1}8%{opacity:0}16%{opacity:1}24%{opacity:0}32%{opacity:1}40%,100%{opacity:0}}`
const nibbler = () =>
  `<g class="ma">${paths(MOUSE_SIT[0] ?? [], MOUSE_X)}</g><g class="mb">${paths(MOUSE_SIT[1] ?? [], MOUSE_X)}</g>`

// ---- 일을 마친 순간: 덮치기 ----
const TL = 3 // 장면 길이(초). 한 번만 돌고 마지막 모습(쉬는 중)에서 멈춘다
const LEAP = 11 // 덮치는 거리: 고양이 머리가 쥐 꼬리 앞에 닿는다
const pc = (t: number) => `${((t / TL) * 100).toFixed(2)}%`
const tr = (x: number, y: number) => `transform:translate(${x}px,${y}px)`
// from 초부터 to 초까지만 보이게 (to 가 없으면 끝까지)
const showing = (from: number, to?: number) =>
  (from <= 0 ? '0%{opacity:1}' : `0%{opacity:0}${pc(from)}{opacity:0}${pc(from + 0.005)}{opacity:1}`) +
  (to === undefined ? '100%{opacity:1}' : `${pc(to)}{opacity:1}${pc(to + 0.005)}{opacity:0}100%{opacity:0}`)

function pounce(ok: boolean, k: string, cat: Cat, pal: Record<string, string>): { css: string; body: string } {
  const once = (name: string, frames: string) =>
    `.${k}${name}{animation:${k}${name} ${TL}s linear 1 forwards}@keyframes ${k}${name}{${frames}}`
  const g = (name: string, inner: string) => `<g class="${k}${name}">${inner}</g>`
  let css = ''
  let body = ''

  // 고양이 1: 뛰어올라 덮친다 (0 ~ 0.4초)
  css += once(
    'a',
    `0%{opacity:1;${tr(0, 0)}}${pc(0.1)}{${tr(3, -2)}}${pc(0.2)}{${tr(6, -3)}}${pc(0.3)}{${tr(9, -2)}}` +
      `${pc(0.4)}{opacity:1;${tr(LEAP, 0)}}${pc(0.405)}{opacity:0}100%{opacity:0;${tr(LEAP, 0)}}`,
  )
  body += g('a', paths(cat.run[0] ?? [], 0, pal))

  // 고양이 2: 내려앉아 식빵 (0.4 ~ 1.9초). 잡았으면 웃는 눈, 놓쳤으면 땀
  const sit = cycle(ok ? cat.loaf.happy : cat.loaf.open, 1.6, LEAP, `${k}s`, pal)
  css += sit.css + once('b', showing(0.4, 1.9))
  body += g('b', sit.gs)

  // 고양이 3: 뒤돌아 제자리로 (1.9 ~ 2.6초). 좌우를 뒤집은 달리기
  const back = cycle(cat.run, DUR.run, 0, `${k}w`, pal)
  css +=
    back.css +
    once(
      'c',
      `0%{opacity:0;${tr(LEAP, 0)}}${pc(1.9)}{opacity:0;${tr(LEAP, 0)}}${pc(1.905)}{opacity:1}` +
        `${pc(2.6)}{opacity:1;${tr(0, 0)}}${pc(2.605)}{opacity:0}100%{opacity:0;${tr(0, 0)}}`,
    )
  body += g('c', `<g transform="translate(32 0) scale(-1 1)">${back.gs}</g>`)

  // 고양이 4: 쉬는 식빵 (2.6초부터). '쉬는 중' 장면과 똑같다
  const rest = cycle(cat.loaf.open, 3, 0, 'c', pal)
  css += rest.css + once('d', showing(2.6))
  body += g('d', rest.gs)

  // 쥐: 달리다가, 잡히면 놀라서 폴짝 / 놓치면 높이 뛰어 피한다. 앉았다가 다시 치즈
  if (ok) {
    css += once('m', showing(0, 0.4))
    css += once(
      'n',
      `0%{opacity:0;${tr(0, 0)}}${pc(0.4)}{opacity:0;${tr(0, 0)}}${pc(0.405)}{opacity:1}${pc(0.5)}{${tr(0, -2)}}` +
        `${pc(0.62)}{${tr(0, 0)}}${pc(2.6)}{opacity:1}${pc(2.605)}{opacity:0}100%{opacity:0;${tr(0, 0)}}`,
    )
  } else {
    css += once(
      'm',
      `0%{opacity:1;${tr(0, 0)}}${pc(0.15)}{${tr(0, 0)}}${pc(0.3)}{${tr(0, -6)}}` +
        `${pc(0.5)}{opacity:1;${tr(0, 0)}}${pc(0.505)}{opacity:0}100%{opacity:0;${tr(0, 0)}}`,
    )
    css += once('n', showing(0.5, 2.6))
  }
  body += g('m', paths(MOUSE_RUN[ok ? 0 : 1] ?? [], MOUSE_X))
  body += g('n', paths(MOUSE_SIT[0] ?? [], MOUSE_X))
  css += NIBBLE + once('o', showing(2.6))
  body += g('o', nibbler())

  // 효과: 잡으면 쥐 머리 위 '!' 와 고양이 위 하트, 놓치면 고양이 땀
  if (ok) {
    css += once(
      'x',
      `0%{opacity:0;${tr(0, 1)}}${pc(0.4)}{opacity:0;${tr(0, 1)}}${pc(0.405)}{opacity:1}${pc(0.5)}{${tr(0, 0)}}` +
        `${pc(1.4)}{opacity:1}${pc(1.405)}{opacity:0}100%{opacity:0;${tr(0, 0)}}`,
    )
    body += fx('bang', MOUSE_X + 10, 1, '#ffeb95', `${k}x`)
    css += once(
      'h',
      `0%{opacity:0;${tr(0, 1)}}${pc(0.6)}{opacity:0;${tr(0, 1)}}${pc(0.7)}{opacity:1;${tr(0, 0)}}` +
        `${pc(1.7)}{opacity:1;${tr(0, -1)}}${pc(1.8)}{opacity:0}100%{opacity:0;${tr(0, -1)}}`,
    )
    body += fx('heart', LEAP + 18, 1, '#ff8fa8', `${k}h`)
  } else {
    css += once('x', showing(0.45, 1.9))
    body += fx('drop', LEAP + 26, 1, '#7fdbca', `${k}x`)
  }
  return { css, body }
}

// ---- 겨울 눈 ----
function snowfall(w: number): { css: string; body: string } {
  const n = Math.round(w / 6.5)
  let body = ''
  for (let i = 0; i < n; i++) {
    const x = Math.round(((i * 5 + 2) % n) * (w / n)) + 2
    const dur = 2.6 + (i % 3) * 0.6
    const delay = -((i * 1.37) % dur)
    body += `<path class="sn" style="animation-duration:${dur.toFixed(1)}s;animation-delay:${delay.toFixed(2)}s" fill="#eef2f8" d="M${x} -1h1v1h-1z"/>`
  }
  const css = `.sn{animation:sn 3s linear infinite}@keyframes sn{0%{opacity:0;${tr(0, 0)}}10%{opacity:.9}85%{opacity:.9}100%{opacity:0;${tr(-3, 16)}}}`
  return { css, body }
}

// 지붕 양쪽 비탈 맨 위 칸에 눈
const snowyRoof = (rows: string[]) =>
  rows.map(r => {
    const a = r.indexOf('R')
    if (a < 0) return r
    const b = r.lastIndexOf('R')
    return [...r].map((c, x) => (x === a || x === b ? 'w' : c)).join('')
  })

export function sceneSvg(scene: Scene, scale: number, look: Look = {}): string {
  const coat = look.coat ?? 'cheese'
  const pal = { ...PALETTE, ...COATS[coat] }
  const furred = furOf(coat)
  let css = ''
  let body = ''
  if (scene === 'trot' || scene === 'run' || scene === 'sprint') {
    const T = DUR[scene]
    const cat = cycle(furred.run, T, 0, 'c', pal)
    const mouse = cycle(MOUSE_RUN, T * 0.5, MOUSE_X, 'm')
    css +=
      cat.css +
      mouse.css +
      `.cc{animation:cc 2.6s ease-in-out infinite}@keyframes cc{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}` +
      `.mm{animation:mm 1.9s ease-in-out infinite}@keyframes mm{0%,100%{transform:translateX(0)}50%{transform:translateX(-2px)}}` +
      `.pf{animation:pf ${T}s linear infinite}@keyframes pf{0%{opacity:.8;transform:translateX(0)}100%{opacity:0;transform:translateX(-4px)}}` +
      `.ln{animation:ln ${(T * 1.5).toFixed(2)}s linear infinite}@keyframes ln{0%{opacity:0;transform:translateX(2px)}30%{opacity:.7}100%{opacity:0;transform:translateX(-4px)}}` +
      `.sw{animation:sw .8s ease-out infinite}@keyframes sw{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}100%{opacity:0;transform:translate(-4px,-1px)}}`
    // 달릴 때 발밑 먼지, 전력 질주 땐 속도선
    const puffs = scene === 'trot' ? '' : fx('puff', 1, 13, '#5f7e97', 'pf') + fx('puff', 37, 13, '#5f7e97', 'pf', 'animation-delay:-.2s')
    const lines =
      scene === 'sprint'
        ? `<g fill="#5f7e97"><path class="ln" d="M0 5h3v1h-3z"/><path class="ln" style="animation-delay:-.3s" d="M1 9h4v1h-4z"/><path class="ln" style="animation-delay:-.15s" d="M36 9h3v1h-3z"/></g>`
        : ''
    const drop = look.sweat ? fx('drop', 21, 0, '#7fdbca', 'sw') : ''
    body = lines + puffs + `<g class="cc">${cat.gs}${drop}</g><g class="mm">${mouse.gs}</g>`
  } else if (scene === 'catch' || scene === 'miss') {
    const p = pounce(scene === 'catch', look.token ?? 'k', furred, pal)
    css += p.css
    body = p.body
  } else if (scene === 'lunch') {
    // 점심: 고양이는 웃는 눈으로 생선을 냠냠(숨이 빨라진다), 쥐는 치즈
    const loaf = cycle(furred.loaf.happy, 1.2, 0, 'c', pal)
    const fish = FISH[(['full', 'half', 'bone'] as const)[look.meal ?? 0]]
    css += loaf.css + NIBBLE
    body = loaf.gs + paths(ground(fish), 28) + nibbler()
  } else {
    const eyes = scene === 'sleep' ? 'closed' : scene === 'happy' ? 'happy' : 'open'
    const loaf = cycle(furred.loaf[eyes], scene === 'sleep' ? 4 : 3, 0, 'c', pal)
    css += loaf.css
    let mouse: string
    if (scene === 'sleep') {
      mouse = paths(MOUSE_SLEEP, MOUSE_X)
    } else {
      css += NIBBLE
      mouse = nibbler()
    }
    const extra =
      scene === 'sleep'
        ? fx('z', 29, 2, '#82aaff', 'zz') +
          fx('zSmall', 34, 0, '#82aaff', 'zz', 'animation-delay:-1.5s') +
          fx('zSmall', 53, 7, '#82aaff', 'zz', 'animation-delay:-.8s')
        : scene === 'happy'
          ? fx('note', 31, 3, '#ffeb95', 'nt') + fx('note', 36, 1, '#c792ea', 'nt', 'animation-delay:-1.2s')
          : ''
    css +=
      `.zz{animation:zz 3s ease-out infinite}@keyframes zz{0%{opacity:0;transform:translate(-1px,2px)}30%{opacity:1}100%{opacity:0;transform:translate(1px,-2px)}}` +
      `.nt{animation:nt 2.4s ease-in-out infinite}@keyframes nt{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}`
    body = loaf.gs + mouse + extra
  }
  // 퇴근 모드: 장면을 통째로 at 만큼 오른쪽으로 옮기고 끝에 집을 그린다
  const w = look.home ? HOME_W : SCENE_W
  if (look.home) {
    let house = look.home.lit ? HOUSE.map(r => r.replaceAll('G', 'y')) : HOUSE
    if (look.snow) house = snowyRoof(house)
    body = paths(house, HOUSE_X) + `<g transform="translate(${look.home.at} 0)">${body}</g>`
  }
  // 눈은 맨 뒤에 깔아서 고양이와 쥐를 가리지 않게
  if (look.snow) {
    const s = snowfall(w)
    css += s.css
    body = s.body + body
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${SCENE_H * scale}" viewBox="0 0 ${w} ${SCENE_H}" shape-rendering="crispEdges">` +
    `<style>${css}</style>${body}</svg>`
  )
}
