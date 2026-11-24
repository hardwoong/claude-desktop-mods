import { expect, test } from 'claude-code/testing'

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
