import { expect, test } from 'claude-code/testing'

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

test("the pane opens today's file under the default folder", async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('C:/workdocs/memo/26/11/261124.txt')
  await ui.unmount()
})

test('a folder from the settings, written with backslashes, is used as given', { options: { memoRoot: 'D:\\notes\\daily\\' } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('D:/notes/daily/26/11/261124.txt')
  await ui.unmount()
})

test('another time zone can make it a different day', { options: { utcOffset: -5 } }, async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('fs.exists', () => ({ value: false }))
  const ui = await $.ui.mount(PANE)
  // UTC 01:40 은 미국 동부(-5)로 전날 20:40
  expect((await ui.find({ type: 'Text', text: /\.txt/ }))?.text).toContain('261123.txt')
  await ui.unmount()
})
