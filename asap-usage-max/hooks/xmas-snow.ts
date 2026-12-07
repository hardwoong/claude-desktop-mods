// 크리스마스 셰이더(12-01 v3): 배경은 GPT 그림 4장(xmas_stages.ts: 트리 전구가 아래부터 켜지고 선물이 쌓이고 눈사람이 녹는 장면)을
//   hook 이 사용량에 따라 골라 넣고, 이 셰이더는 그 위에 잔잔히 내리는 눈만 얹는다. v2(그림 위 전구·선물 직접 그리기)는 _old/xmas-snow.v2.ts.
import { clamp, dot, floor, fract, length, max, mix, picture, range, scene, shader, sin, smoothstep, still, time, values, vec2, vec3, vec4 } from 'claude-code/shader'

const { week } = values({ week: [0, 1] })
const hash = (q: vec2) => fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453)
const CELL = [30, 48, 80]
const FALL = [20, 34, 58]
const RAD = [1, 1.7, 2.8]
const BLUR = [0.8, 1, 1.5]
const ALPHA = [0.4, 0.6, 0.8]

const look = picture(p => {
  const at = p.point
  const t = time * (1 - still)
  let col = vec3(scene.sample(p.uv).rgb)
  let snow = 0
  for (const L of range(3)) {
    const s = CELL[L]!
    const drift = sin(t * 0.2 + L * 1.9) * 14
    const q = vec2(vec2(at.x + drift, at.y + t * FALL[L]!) / s)
    const cell = floor(q)
    const f = fract(q)
    const h = hash(vec2(cell + L * 17.3))
    const o = vec2(0.15 + 0.7 * hash(vec2(cell + 3.1 + L)) + 0.07 * sin(t * 0.9 + h * 6.283), 0.15 + 0.7 * hash(vec2(cell + 7.7 + L)))
    const d = length(vec2(vec2(f - o) * s))
    const r = RAD[L]!
    const b = BLUR[L]!
    snow = snow + smoothstep(r + b, max(r - b * 0.5, 0), d) * ALPHA[L]! * (h > 0.5 - 0.0 * week ? 1 : 0)
  }
  col = vec3(mix(col, vec3(0.95, 0.97, 1), clamp(snow, 0, 1)))
  return vec4(col, 1)
})

export default shader({ fps: 30, passes: [look] })
