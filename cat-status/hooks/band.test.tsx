import { expect, mock, test } from 'claude-code/testing'

const band = (bodyColumns: number, isWorking: boolean) =>
  ({
    plugin: 'cat-status',
    component: 'AbovePrompt',
    surface: 'desktop',
    props: {
      hasSurvey: false,
      isCollapsed: false,
      isWorking,
      maxRows: 12,
      bodyColumns,
      scroll: { offset: 0, bodyRows: 12 },
      view: {},
    },
  }) as const

// atom 이 { shape } 로 저장한 모양 그대로 넣는다
const usage = (ctx: number) => ({
  shape: 'usage-1',
  value: { ctx, limits: [{ kind: 'seven_day', percentUsed: 44, resetsAt: '2026-11-25T23:00:00Z' }] },
})

// 2026-11-24(화) 10:40 KST
const NOW = Date.parse('2026-11-24T01:40:00Z')

test('idle: the cat loafs and the mouse nibbles beside the numbers', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))

  const ui = await $.ui.mount(band(120, false))
  const svgs = await ui.findAll({ type: 'Svg' })
  expect(String(svgs[0]?.props.alt)).toBe('고양이와 쥐: 쉬는 중')
  expect(String(svgs[0]?.props.source).includes('@keyframes')).toBe(true)
  expect(svgs.length).toBe(3) // 고양이 + 하루 막대 + 1w 막대
  expect((await ui.find({ type: 'Text', text: /ctx 21%/ }))?.text).toBe('ctx 21%')
  await ui.unmount()
})

test('working: the cat chases the mouse, faster with more tool calls', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))
  on('tool.call', () => ({ result: {} }))

  let ui = await $.ui.mount(band(120, true))
  expect(String((await ui.findAll({ type: 'Svg' }))[0]?.props.alt)).toBe('고양이와 쥐: 살금살금 쫓는 중')
  await ui.unmount()

  await $.tool.call({ tool: 'Bash', command: 'ls' })
  ui = await $.ui.mount(band(120, true))
  expect(String((await ui.findAll({ type: 'Svg' }))[0]?.props.alt)).toBe('고양이와 쥐: 쫓는 중')
  await ui.unmount()

  for (let i = 0; i < 3; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })
  ui = await $.ui.mount(band(120, true))
  const cat = (await ui.findAll({ type: 'Svg' }))[0]
  expect(String(cat?.props.alt)).toBe('고양이와 쥐: 전력 질주')
  expect(String(cat?.props.source).includes('class="ln"')).toBe(true)
  await ui.unmount()
})

test('a full context makes the idle cat doze and the working cat sweat', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(86), version: 1 } } : next(e)))

  let ui = await $.ui.mount(band(120, false))
  expect(String((await ui.findAll({ type: 'Svg' }))[0]?.props.alt)).toBe('고양이와 쥐: 둘 다 자는 중')
  await ui.unmount()

  ui = await $.ui.mount(band(120, true))
  expect(String((await ui.findAll({ type: 'Svg' }))[0]?.props.source).includes('class="sw"')).toBe(true)
  await ui.unmount()
})

test('a narrow band drops the bars and keeps the numbers', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))

  const ui = await $.ui.mount(band(34, false))
  const svgs = await ui.findAll({ type: 'Svg' })
  expect(svgs.every(s => String(s.props.alt).startsWith('고양이와 쥐'))).toBe(true)
  expect((await ui.find({ type: 'Text', text: /44%/ }))?.text).toContain('44%')
  await ui.unmount()
})

test('the terminal keeps its own status line', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const ui = await $.ui.mount({ ...band(120, false), surface: 'terminal' })
  expect((await ui.find({ type: 'Svg' })) === undefined).toBe(true)
  await ui.unmount()
})

// ---- 설정(userConfig): 근무 시간, 요일, 시간대 ----

const dayText = async (ui: { findAll: (q: { type: string }) => Promise<{ text: string }[]> }) =>
  (await ui.findAll({ type: 'Text' })).map(t => t.text)

test('default hours: 08:00-17:00 KST, 10:40 on a Tuesday is 29% of the day', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('29%')).toBe(true)
  await ui.unmount()
})

test('custom hours 09:00-18:00 make 10:40 only 18% of the day', { options: { workStart: '09:00', workEnd: '18:00' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('18%')).toBe(true)
  await ui.unmount()
})

test('a day off hides the day bar', { options: { workDays: '월수금' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('⏳')).toBe(false)
  await ui.unmount()
})

test('another time zone moves the clock: UTC 01:40 is before work', { options: { utcOffset: 0 } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('0%')).toBe(true)
  await ui.unmount()
})

test('30 minutes before the custom end, the idle cat is happy', { options: { workEnd: '11:00' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))
  const ui = await $.ui.mount(band(120, false))
  expect(String((await ui.findAll({ type: 'Svg' }))[0]?.props.alt)).toBe('고양이와 쥐: 퇴근 직전')
  await ui.unmount()
})

test('nonsense settings fall back to the defaults', { options: { workStart: 'soon', workEnd: '25:99', workDays: 'xyz', utcOffset: 99 } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('29%')).toBe(true)
  await ui.unmount()
})

// ---- /cat home: 퇴근 모드 ----

const cat = (args: string) =>
  ({ command: 'cat', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } }) as const

test('/cat home: ctx gets a bar and the day shows the time left until home', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))
  await $.command.run(cat('home'))
  const ui = await $.ui.mount(band(120, false))
  const texts = await dayText(ui)
  expect(texts.includes('🏠') && texts.includes('6h 20m') && texts.includes('21%')).toBe(true)
  expect(texts.includes('⏳')).toBe(false)
  expect((await ui.findAll({ type: 'Svg' })).some(s => String(s.props.alt) === '컨텍스트 21%')).toBe(true)
  await ui.unmount()
})

test('/cat home counts minutes in the last hour', { options: { workEnd: '11:00' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  await $.command.run(cat('home'))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('20m')).toBe(true)
  await ui.unmount()
})

test('/cat home says 퇴근 after the end of the day, /cat classic goes back', { options: { workEnd: '10:00' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  await $.command.run(cat('home'))
  let ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('퇴근')).toBe(true)
  await ui.unmount()

  await $.command.run(cat('classic'))
  ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('100%')).toBe(true)
  await ui.unmount()
})

test('/cat home: the cat and mouse walk to the house over the day', async ($, on) => {
  let now = NOW
  on('clock.now', () => ({ value: now }))
  on('store.set', () => ({ value: undefined }))
  await $.command.run(cat('home'))
  const sceneAt = async (iso: string) => {
    now = Date.parse(iso)
    const ui = await $.ui.mount(band(120, false))
    const svg = (await ui.findAll({ type: 'Svg' }))[0]
    await ui.unmount()
    return `${String(svg?.props.alt)} @${String(svg?.props.source).match(/translate\((\d+) 0\)/)?.[1]}`
  }
  expect(await sceneAt('2026-11-23T23:00:00Z')).toBe('고양이와 쥐: 쉬는 중, 집까지 9h 00m @0') // 08:00
  expect(await sceneAt('2026-11-24T01:40:00Z')).toBe('고양이와 쥐: 쉬는 중, 집까지 6h 20m @7') // 10:40
  expect(await sceneAt('2026-11-24T08:10:00Z')).toBe('고양이와 쥐: 쉬는 중, 집에 도착 @24') // 17:10
})

test('/cat home keeps the cat in place when the way home does not fit', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))
  await $.command.run(cat('home'))
  const ui = await $.ui.mount(band(52, false))
  const first = (await ui.findAll({ type: 'Svg' }))[0]
  expect(String(first?.props.alt)).toBe('고양이와 쥐: 쉬는 중')
  expect(first?.props.width).toBe(116)
  await ui.unmount()
})

// ---- 털색 ----

test('/cat 턱시도 paints only the cat: the house door keeps its color', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  const said = await $.command.run(cat('턱시도'))
  expect(said.text).toBe('고양이 털색: 턱시도')
  await $.command.run(cat('home'))
  const ui = await $.ui.mount(band(120, false))
  const source = String((await ui.findAll({ type: 'Svg' }))[0]?.props.source)
  expect(source.includes('#30344a')).toBe(true) // 턱시도 털
  expect(source.includes('#f2895e')).toBe(false) // 치즈 털은 없다
  expect(source.includes('#c25a37')).toBe(true) // 집 문 색은 그대로
  await ui.unmount()
})

// ---- 일을 마치면 덮치기 ----

const done = (reason: 'answer' | 'aborted' | 'error', agentId?: string) => ({
  answer: '',
  durationMs: 5_000,
  isAborted: reason === 'aborted',
  turnId: 't1',
  reason,
  ...(agentId === undefined ? {} : { agentId }),
})
const sceneOf = async (ui: { findAll: (q: { type: string }) => Promise<{ props: Record<string, unknown> }[]> }) => {
  const svg = (await ui.findAll({ type: 'Svg' }))[0]
  return { alt: String(svg?.props.alt), source: String(svg?.props.source) }
}

test('when Claude finishes, the cat pounces and catches the mouse, then rests again', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  on('turn.complete', () => ({ text: '' }))
  await $.turn.complete(done('answer'))
  let ui = await $.ui.mount(band(120, false))
  const caught = await sceneOf(ui)
  expect(caught.alt).toBe('고양이와 쥐: 잡았다!')
  expect(caught.source.includes('forwards')).toBe(true) // 한 번만 돌고 멈추는 장면
  await ui.unmount()

  await clock.advance(4_000)
  ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).alt).toBe('고양이와 쥐: 쉬는 중')
  await ui.unmount()
})

test('an interrupted turn lets the mouse get away; a subagent finishing changes nothing', async ($, on) => {
  mock.clock(on, { now: NOW })
  on('turn.complete', () => ({ text: '' }))
  await $.turn.complete(done('answer', 'agent-1'))
  let ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).alt).toBe('고양이와 쥐: 쉬는 중')
  await ui.unmount()

  await $.turn.complete(done('aborted'))
  ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).alt).toBe('고양이와 쥐: 놓쳤다')
  await ui.unmount()
})

test('every pounce is a fresh picture, so it plays from the start again', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  on('turn.complete', () => ({ text: '' }))
  const pounce = async () => {
    await $.turn.complete(done('answer'))
    const ui = await $.ui.mount(band(120, false))
    const s = await sceneOf(ui)
    await ui.unmount()
    return s.source
  }
  const first = await pounce()
  await clock.advance(60_000)
  const second = await pounce()
  expect(first === second).toBe(false)
})

// ---- 점심 ----

test('at lunch the idle cat eats a fish that shrinks to bones; working still means chasing', async ($, on) => {
  let now = Date.parse('2026-11-24T03:10:00Z') // 12:10 KST
  on('clock.now', () => ({ value: now }))
  let ui = await $.ui.mount(band(120, false))
  let s = await sceneOf(ui)
  expect(s.alt).toBe('고양이와 쥐: 점심 먹는 중')
  expect(s.source.includes('#8fc1e3') && !s.source.includes('#e6dfcc')).toBe(true) // 통째 생선
  await ui.unmount()

  now = Date.parse('2026-11-24T03:55:00Z') // 12:55
  ui = await $.ui.mount(band(120, false))
  s = await sceneOf(ui)
  expect(s.source.includes('#e6dfcc') && !s.source.includes('#8fc1e3')).toBe(true) // 뼈만
  await ui.unmount()

  ui = await $.ui.mount(band(120, true))
  expect((await sceneOf(ui)).alt).toBe('고양이와 쥐: 살금살금 쫓는 중')
  await ui.unmount()
})

test('an empty lunch setting turns the lunch scene off', { options: { lunchStart: '' } }, async ($, on) => {
  on('clock.now', () => ({ value: Date.parse('2026-11-24T03:10:00Z') }))
  const ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).alt).toBe('고양이와 쥐: 쉬는 중')
  await ui.unmount()
})

// ---- 겨울 눈 ----

test('snow falls from December to February', async ($, on) => {
  let now = Date.parse('2026-12-15T01:40:00Z') // 12월 15일(화) 10:40
  on('clock.now', () => ({ value: now }))
  let ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).source.includes('class="sn"')).toBe(true)
  await ui.unmount()

  now = NOW // 11월
  ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).source.includes('class="sn"')).toBe(false)
  await ui.unmount()
})

test('seasonal: false keeps the snow away', { options: { seasonal: false } }, async ($, on) => {
  on('clock.now', () => ({ value: Date.parse('2026-12-15T01:40:00Z') }))
  const ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).source.includes('class="sn"')).toBe(false)
  await ui.unmount()
})

test('/cat 삼색이: white with orange and black patches', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  const said = await $.command.run(cat('삼색이'))
  expect(said.text).toBe('고양이 털색: 삼색이')
  const ui = await $.ui.mount(band(120, false))
  const source = (await sceneOf(ui)).source
  expect(source.includes('#f3efe8')).toBe(true) // 흰 바탕
  expect(source.includes('#f2895e')).toBe(true) // 주황 얼룩
  expect(source.includes('#30344a')).toBe(true) // 검정 얼룩
  await ui.unmount()
})

// ---- 5h/1w 한도 ----

test('/cat 한도 reads the 5h and weekly windows, and says why when there are none', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  let windows = [{ kind: 'five_hour', percentUsed: 23, resetsAt: '2026-11-24T05:00:00Z' }]
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200_000 }, rateLimits: windows } }))
  let said = await $.command.run(cat('한도'))
  expect(said.text).toBe('한도: 5h 23% ↻화 14:00 (상태줄: 없음)')
  windows = []
  said = await $.command.run(cat('한도'))
  expect(said.text.includes('한도 정보가 아직 없어요')).toBe(true)
})

test('a reading without windows keeps the last 5h and weekly numbers until they reset', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  const context = { window: 200_000, percent: 21 }
  const week = { kind: 'seven_day', percentUsed: 44, resetsAt: '2026-11-25T23:00:00Z' }
  await $.session.measure({ context, rateLimits: [week], changed: ['context', 'rateLimits'] })
  await $.session.measure({ context, rateLimits: [], changed: ['rateLimits'] })
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('44%')).toBe(true)
  await ui.unmount()
})

// ---- English locale & English workDays ----

test('English workDays (Mon,Wed,Fri and Mon-Fri) parse properly', { options: { workDays: 'Mon,Wed,Fri' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW })) // Tuesday
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('⏳')).toBe(false)
  await ui.unmount()
})

test('English workDays range Mon-Fri includes Tuesday', { options: { workDays: 'Mon-Fri', locale: 'en' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW })) // Tuesday
  on('state.get', (_, e, next) => (e.key === 'usage' ? { value: { value: usage(21), version: 1 } } : next(e)))
  const ui = await $.ui.mount(band(120, false))
  expect((await sceneOf(ui)).alt).toBe('Cat & mouse: resting')
  expect((await dayText(ui)).includes('29%')).toBe(true)
  await ui.unmount()
})

test('locale: en renders English commands, Off label, and limits summary', { options: { locale: 'en', workEnd: '10:00' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('store.set', () => ({ value: undefined }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 23, resetsAt: '2026-11-24T05:00:00Z' }],
    },
  }))
  const coatReply = await $.command.run(cat('tuxedo'))
  expect(coatReply.text).toBe('Cat coat: tuxedo')
  const limitReply = await $.command.run(cat('limits'))
  expect(limitReply.text).toBe('Limits: 5h 23% ↻Tue 14:00 (bar: none)')
  await $.command.run(cat('home'))
  const ui = await $.ui.mount(band(120, false))
  expect((await dayText(ui)).includes('Off')).toBe(true)
  await ui.unmount()
})
