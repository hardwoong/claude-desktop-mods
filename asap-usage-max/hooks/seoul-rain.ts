// 서울 셰이더(12-01 낮·밤 v5): 그림은 hook 이 사용량에 따라 낮·노을·밤 중 하나로 바꿔 넣고(seoul_day/dusk/scene.ts),
//   이 셰이더는 그 위에 옅은 사선 비만 얹는다. 비는 밤(85%~)에만. 월식 버전은 _old/seoul-eclipse.ts.
import { clamp, dot, floor, fract, mix, picture, range, scene, shader, sin, smoothstep, still, time, values, vec2, vec3, vec4 } from 'claude-code/shader'

const { week } = values({ week: [0, 1] })
const hash = (q: vec2) => fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453)
const RCELL = [16, 26]
const RFALL = [480, 700]
const RALPHA = [0.07, 0.12]

const look = picture(p => {
  const t = time * (1 - still)
  let col = vec3(scene.sample(p.uv).rgb)
  let rain = 0
  for (const L of range(2)) {
    const s = RCELL[L]!
    const q = vec2(vec2(p.point.x + p.point.y * 0.1, p.point.y + t * RFALL[L]!) / vec2(s, s * 6))
    const cell = floor(q)
    const f = fract(q)
    const h = hash(vec2(cell + L * 31.7))
    const ox = 0.2 + 0.6 * hash(vec2(cell + 5.3))
    const dx = (f.x - ox) * s
    const streak = smoothstep(0.8, 0, dx < 0 ? -dx : dx) * smoothstep(0, 0.3, f.y) * smoothstep(1, 0.6, f.y)
    rain = rain + streak * RALPHA[L]! * (h > 0.6 ? 1 : 0)
  }
  col = vec3(mix(col, vec3(0.95, 0.88, 0.74), clamp(rain, 0, 1) * smoothstep(0.85, 0.95, week)))
  return vec4(col, 1)
})

export default shader({ fps: 30, passes: [look] })
