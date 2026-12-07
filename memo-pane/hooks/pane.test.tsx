import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

const PANE = {
  plugin: 'memo-pane',
  component: 'Pane',
  requestId: 'memo',
  surface: 'desktop',
  props: {
    title: '메모',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

// 2026-11-24(화) 10:40 KST
const NOW = Date.parse('2026-11-24T01:40:00Z')

// session.start 를 돌려 홈 폴더와 기억해 둔 폴더를 읽게 한다
async function start(
  $: Parameters<TestBody>[0],
  on: Parameters<TestBody>[1],
  env: { USERPROFILE?: string; HOME?: string },
  saved?: string,
) {
  on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? env.USERPROFILE : e.name === 'HOME' ? env.HOME : undefined }))
  on('store.get', () => ({ value: saved }))
  on('store.set', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'memo' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
}

test('with no folder set, the pane asks for one and suggests ~/memo', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  await start($, on, { USERPROFILE: 'C:\\Users\\me' })
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /메모 폴더를 정해/ })) !== undefined).toBe(true)
  expect(String((await ui.find({ key: 'memo-root' }))?.props.value)).toBe('C:/Users/me/memo')
  await ui.unmount()
})

test("choosing a folder opens today's file under it", async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  await start($, on, { HOME: '/Users/me' })
  const ui = await $.ui.mount(PANE)
  await ui.input({ key: 'memo-root', text: '~/notes/' })
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('/Users/me/notes/26/11/261124.txt')
  await ui.unmount()
})

test('a folder chosen in an earlier session is remembered', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  await start($, on, { HOME: '/Users/me' }, 'D:/memo')
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('D:/memo/26/11/261124.txt')
  await ui.unmount()
})

test('a folder from the settings, written with backslashes, is used as given', { options: { memoRoot: 'D:\\notes\\daily\\' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('D:/notes/daily/26/11/261124.txt')
  expect((await ui.find({ key: 'change-root' })) === undefined).toBe(true)
  await ui.unmount()
})

test('~ in the settings is the home folder', { options: { memoRoot: '~/memo' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  await start($, on, { USERPROFILE: 'C:\\Users\\me' })
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('C:/Users/me/memo/26/11/261124.txt')
  await ui.unmount()
})

test('another time zone can make it a different day', { options: { memoRoot: 'D:/memo', utcOffset: -5 } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  const ui = await $.ui.mount(PANE)
  // UTC 01:40 은 미국 동부(-5)로 전날 20:40
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('261123.txt')
  await ui.unmount()
})

test('locale: en renders English setup prompt and weekday label', { options: { locale: 'en' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  await start($, on, { HOME: '/Users/me' })
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /Choose your memo folder/ })) !== undefined).toBe(true)
  await ui.input({ key: 'memo-root', text: '~/notes' })
  expect((await ui.find({ type: 'Text', text: /2026-11-24 \(Tue\)/ })) !== undefined).toBe(true)
  await ui.unmount()
})
