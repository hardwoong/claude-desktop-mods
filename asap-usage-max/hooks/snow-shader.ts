// 눈 테마 셰이더(12-01 사용량 연동): 어두운 밤하늘에 눈이 세 겹으로 내리고, 화면 아래에 쌓인 눈 높이가 곧 이번 주 사용량이에요.
//   week(주간 사용률 0~1) = 쌓인 높이(100%면 화면의 45%) · five(5시간 사용률) = 눈발 굵기와 양 · 90% 넘으면 바람 부는 눈보라
import {
  clamp, dot, floor, fract, length, max, min, mix, picture, range, shader, sin, size, smoothstep,
  still, time, values, vec2, vec3, vec4,
} from 'claude-code/shader'

const { week, five } = values({ week: [0, 1], five: [0, 1] })
const hash = (q: vec2) => fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453)
const noise1 = (x: number) => {
  const i = floor(x)
  const f = fract(x)
  const u = f * f * (3 - 2 * f)
  return mix(hash(vec2(i, 0)), hash(vec2(i + 1, 0)), u)
}

// 겹마다: 칸 크기(pt) · 떨어지는 속도(pt/s) · 반지름 · 흐림 · 진하기
const CELL = [30, 48, 80]
const FALL = [20, 34, 58]
const RAD = [1, 1.7, 2.8]
const BLUR = [0.8, 1, 1.5]
const ALPHA = [0.45, 0.65, 0.85]

const look = picture(p => {
  const uv = p.uv
  const at = p.point
  const t = time * (1 - still)
  let col = vec3(mix(vec3(0.106, 0.137, 0.235), vec3(0.047, 0.063, 0.125), uv.y))
  const storm = smoothstep(0.85, 0.95, max(week, five))

  // 쌓인 눈 윗면: 사용량 높이 + 느린 굴곡 + 잔물결(0%여도 얇게 한 줄)
  const pile = size.y * 0.45 * week
  const top = pile * (0.86 + 0.14 * noise1(at.x * 0.006)) + 5 * noise1(at.x * 0.05 + 3) + 4

  // 내리는 눈: 5시간 한도가 찰수록 더 많고 굵게, 눈보라 땐 옆으로 날려요
  const keep = 0.7 - 0.45 * five
  let snow = 0
  for (const L of range(3)) {
    const s = CELL[L]!
    const drift = sin(t * 0.2 + L * 1.9) * 14 + t * storm * (60 + L * 40)
    const q = vec2(vec2(at.x + drift, at.y + t * FALL[L]! * (1 + storm)) / s)
    const cell = floor(q)
    const f = fract(q)
    const h = hash(vec2(cell + L * 17.3))
    const o = vec2(
      0.15 + 0.7 * hash(vec2(cell + 3.1 + L)) + 0.07 * sin(t * 0.9 + h * 6.283),
      0.15 + 0.7 * hash(vec2(cell + 7.7 + L)),
    )
    const d = length(vec2(vec2(f - o) * s))
    const r = RAD[L]! * (1 + 0.35 * five)
    const b = BLUR[L]!
    snow = snow + smoothstep(r + b, max(r - b * 0.5, 0), d) * ALPHA[L]! * (h > keep ? 1 : 0)
  }
  col = vec3(mix(col, vec3(0.95, 0.97, 1), clamp(snow, 0, 1) * smoothstep(top, top + 4, at.y)))

  // 쌓인 눈: 윗면은 밝고 아래로 갈수록 푸른 그늘 + 느린 반짝임
  const inside = smoothstep(top + 1, top - 1, at.y)
  const lit = smoothstep(top - 26, top, at.y)
  const pile3 = vec3(mix(vec3(0.7, 0.77, 0.9), vec3(0.94, 0.96, 1), lit))
  const g = vec2(floor(vec2(at / 6)))
  const gh = hash(g)
  const glint = (gh > 0.985 ? 1 : 0) * lit * (0.5 + 0.5 * sin(t * 1.2 + gh * 40)) * 0.35
  col = vec3(mix(col, vec3(pile3 + glint), inside))
  return vec4(min(col, vec3(1)), 1)
})

export default shader({ fps: 30, passes: [look] })
