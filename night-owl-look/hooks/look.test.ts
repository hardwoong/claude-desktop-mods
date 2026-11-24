import { expect, test } from 'claude-code/testing'

type Look = { colors?: { label?: string; inputs?: { light?: Record<string, string>; dark?: Record<string, string> }; codeTheme?: { dark?: string } } }

test('session start sets the Night Owl look in both modes, with no contrast warning', async ($, on) => {
  let look: Look | undefined
  const toasts: string[] = []
  on('theme.set', (_, e) => {
    look = e as Look
    return { value: { isDrawn: true, requestId: 'r1' } }
  })
  on('ui.toast', (_, e) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(look?.colors?.label).toBe('Night Owl')
  expect(look?.colors?.codeTheme?.dark).toBe('night-owl')
  // 밤(Night Owl)과 낮(Light Owl) 두 모드 모두 색이 채워져 있다
  expect(Object.keys(look?.colors?.inputs?.dark ?? {}).length).toBeGreaterThan(20)
  expect(Object.keys(look?.colors?.inputs?.light ?? {}).length).toBeGreaterThan(20)
  // 데스크탑이 테마를 통째로 무시할 만한 대비 문제가 없다
  expect(toasts).toEqual([])
})

test('a surface that draws no look says why in the log, and the session goes on', async ($, on) => {
  const logs: string[] = []
  let started = false
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'this surface draws no look' } }))
  on('ui.log', (_, e) => {
    logs.push(e.text)
    return { value: undefined }
  })
  on('session.start', (_, e) => {
    started = true
    return { cwd: e.cwd }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect(started).toBe(true)
  expect(logs.some(l => l.includes('this surface draws no look'))).toBe(true)
})
