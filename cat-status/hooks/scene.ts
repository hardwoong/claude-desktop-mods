// 고양이와 쥐 장면을 SVG 로 조립한다. 프레임은 <g> 로 겹쳐 두고 CSS steps 로 하나씩 보여 준다.
// 일할 때: 쥐가 도망가고 고양이가 쫓는다 (둘의 간격이 좁혀졌다 벌어졌다).
// 쉴 때: 고양이는 식빵, 쥐는 치즈를 오물오물. 졸릴 땐 둘 다 잔다.
// 퇴근 모드: 둘이 하루 동안 오른쪽 끝 집으로 가고, 퇴근하면 집 창문에 불이 켜진다.
import { CAT_LOAF, CAT_RUN, FX, HOUSE, MOUSE_RUN, MOUSE_SIT, MOUSE_SLEEP, PALETTE } from './sprites'

export type Scene = 'rest' | 'sleep' | 'happy' | 'trot' | 'run' | 'sprint'

export const SCENE_W = 58
export const SCENE_H = 15
const MOUSE_X = 42
// 퇴근 모드: 근무 시작부터 끝까지 고양이와 쥐가 오른쪽으로 가는 거리. 다 오면 쥐(14칸) 바로 앞이 집이다
export const HOME_TRACK = 24
const HOUSE_X = MOUSE_X + 15 + HOME_TRACK
export const HOME_W = HOUSE_X + 13
const DUR: Record<'trot' | 'run' | 'sprint', number> = { trot: 0.95, run: 0.62, sprint: 0.42 }

// 가로로 이어진 같은 색 칸을 사각형 하나로 묶어 색마다 path 하나
function paths(rows: string[], dx: number): string {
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
    const fill = PALETTE[k]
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
function cycle(frames: string[][], T: number, dx: number, name: string): { css: string; gs: string } {
  const N = frames.length
  const css =
    `.${name}{opacity:0;animation:${name} ${T}s steps(1,end) infinite}` +
    `@keyframes ${name}{0%{opacity:1}${(100 / N).toFixed(2)}%{opacity:0}100%{opacity:0}}`
  const gs = frames
    .map((f, i) => `<g class="${name}" style="animation-delay:${((i * T) / N - T).toFixed(3)}s">${paths(f, dx)}</g>`)
    .join('')
  return { css, gs }
}

export function sceneSvg(scene: Scene, scale: number, sweat: boolean, home?: { at: number; lit: boolean }): string {
  let css = ''
  let body = ''
  if (scene === 'trot' || scene === 'run' || scene === 'sprint') {
    const T = DUR[scene]
    const cat = cycle(CAT_RUN, T, 0, 'c')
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
    const drop = sweat ? fx('drop', 21, 0, '#7fdbca', 'sw') : ''
    body = lines + puffs + `<g class="cc">${cat.gs}${drop}</g><g class="mm">${mouse.gs}</g>`
  } else {
    const eyes = scene === 'sleep' ? 'closed' : scene === 'happy' ? 'happy' : 'open'
    const loaf = cycle(CAT_LOAF[eyes], scene === 'sleep' ? 4 : 3, 0, 'c')
    css += loaf.css
    let mouse: string
    if (scene === 'sleep') {
      mouse = paths(MOUSE_SLEEP, MOUSE_X)
    } else {
      // 오물오물: 몇 번 씹고 잠깐 쉰다
      css +=
        `.ma{animation:ma 2.8s steps(1,end) infinite}.mb{opacity:0;animation:mb 2.8s steps(1,end) infinite}` +
        `@keyframes ma{0%{opacity:0}8%{opacity:1}16%{opacity:0}24%{opacity:1}32%{opacity:0}40%,100%{opacity:1}}` +
        `@keyframes mb{0%{opacity:1}8%{opacity:0}16%{opacity:1}24%{opacity:0}32%{opacity:1}40%,100%{opacity:0}}`
      mouse = `<g class="ma">${paths(MOUSE_SIT[0] ?? [], MOUSE_X)}</g><g class="mb">${paths(MOUSE_SIT[1] ?? [], MOUSE_X)}</g>`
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
  const w = home ? HOME_W : SCENE_W
  if (home) {
    const house = paths(home.lit ? HOUSE.map(r => r.replaceAll('G', 'y')) : HOUSE, HOUSE_X)
    body = house + `<g transform="translate(${home.at} 0)">${body}</g>`
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${SCENE_H * scale}" viewBox="0 0 ${w} ${SCENE_H}" shape-rendering="crispEdges">` +
    `<style>${css}</style>${body}</svg>`
  )
}
