import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

const PANE = 'memo'
// 사람마다 다른 값은 plugin.json 의 userConfig 로 뺐다: register 가 options 를 읽어 채운다
let ROOT = 'C:/workdocs/memo' // 메모 폴더 (그 아래 YY/MM/YYMMDD.txt)
let OFFSET = 9 * 60 * 60 * 1000 // 시간대 (UTC 기준 시차)
const DAY = 24 * 60 * 60 * 1000
const SAVE_DELAY = 700

// 오늘 기준 며칠 앞/뒤 파일을 보고 있는지
const offset = atom({ plugin: 'memo-pane', key: 'offset' } as const, 0, { shape: 'offset-1' })
// 새로고침 버튼이 올리는 값: 바뀌면 파일을 다시 읽어 그린다
const reloads = atom({ plugin: 'memo-pane', key: 'reloads' } as const, 0, { shape: 'reloads-1' })

const pad = (n: number) => String(n).padStart(2, '0')

const fileFor = (nowMs: number, days: number) => {
  const d = new Date(nowMs + OFFSET + days * DAY)
  const yy = pad(d.getUTCFullYear() % 100)
  const mm = pad(d.getUTCMonth() + 1)
  const dd = pad(d.getUTCDate())
  const weekday = '일월화수목금토'[d.getUTCDay()]
  return {
    path: `${ROOT}/${yy}/${mm}/${yy}${mm}${dd}.txt`,
    label: `20${yy}-${mm}-${dd} (${weekday})`,
  }
}

const toPane = (text: string) => text.replace(/\r\n/g, '\n')
const toFile = (text: string) => text.replace(/\r?\n/g, '\r\n')

// 아직 저장 안 된 내용: 경로별로 하나
let pending: { path: string; text: string } | undefined
let saveTimer: Timer | undefined

async function flush($: EngineInterface) {
  saveTimer?.cancel()
  saveTimer = undefined
  const job = pending
  if (!job) return
  try {
    await $.fs.write(job.path, toFile(job.text))
    if (pending === job) pending = undefined
    const t = new Date(Date.now() + OFFSET)
    $.ui.status(`메모 저장됨 ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`)
  } catch (err) {
    $.ui.toast(`메모 저장 실패: ${String(err)}`)
  }
}

export const register: Register = (on, options) => {
  // 역슬래시는 슬래시로, 끝의 슬래시는 뗀다 (C:\notes\ → C:/notes)
  const root = String(options.memoRoot ?? '')
    .trim()
    .split(String.fromCharCode(92))
    .join('/')
    .replace(/\/+$/, '')
  ROOT = root !== '' ? root : 'C:/workdocs/memo'
  const tz = Number(options.utcOffset)
  OFFSET = (Number.isFinite(tz) && tz >= -12 && tz <= 14 ? tz : 9) * 60 * 60 * 1000

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'memo', description: '오늘 날짜 메모 패널 열기' })
    return next(e)
  })

  on('command.run', { command: 'memo' }, async $ => {
    await flush($)
    await update($, offset, () => 0)
    await $.ui.open({ id: PANE, title: '메모', focus: true })
    return { text: '메모 패널을 열었어요.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input } = $.ui.resolve(e)
    const days = await read($, offset)
    await read($, reloads)
    const now = await $.clock.now()
    const { path, label } = fileFor(now, days)

    let text = ''
    let isNew = false
    if (pending?.path === path) {
      text = pending.text
    } else if (await $.fs.exists(path)) {
      text = toPane(await $.fs.read(path))
    } else {
      isNew = true
    }

    const rows = Math.max(8, (e.viewport?.rows ?? 30) - 5)

    const go = async (to: number | ((n: number) => number)) => {
      await flush($)
      await update($, offset, n => (typeof to === 'number' ? to : to(n)))
    }

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" gap={1}>
          <Button key="prev" onPress={() => go(n => n - 1)}>◀</Button>
          <Text bold>{label}</Text>
          <Button key="next" onPress={() => go(n => n + 1)}>▶</Button>
          {days !== 0 && <Button key="today" onPress={() => go(0)}>오늘</Button>}
          <Button
            key="reload"
            onPress={async () => {
              await flush($)
              await update($, reloads, n => n + 1)
            }}
          >
            새로고침
          </Button>
        </Box>
        <Text dimColor>
          {path}
          {isNew ? '  (새 파일: 쓰면 만들어져요)' : ''}
        </Text>
        <Input
          key={`memo-${path}`}
          value={text}
          rows={rows}
          placeholder="여기에 메모… (Shift+Enter 줄바꿈, Enter 저장)"
          submitLabel="저장"
          autoFocus
          onInput={value => {
            pending = { path, text: value }
            saveTimer?.cancel()
            saveTimer = $.clock.after(SAVE_DELAY, () => void flush($))
          }}
          onSubmit={value => {
            pending = { path, text: value }
            void flush($)
          }}
        />
      </Box>
    )
  })
}
