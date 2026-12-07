import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

const PANE = 'memo'
const DAY = 24 * 60 * 60 * 1000
const SAVE_DELAY = 700
const BACKSLASH = String.fromCharCode(92)

type Locale = 'ko' | 'en'
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

// 사람마다 다른 값은 plugin.json 의 userConfig 로 뺐다: register 가 options 를 읽어 채운다.
// 메모 폴더(memoRoot)가 비어 있으면, /memo 를 처음 열 때 패널에서 폴더를 묻고 $.store 에 기억한다.
let FIXED_ROOT = '' // 설정에서 정한 메모 폴더 (원문 그대로, 비면 패널에서 고른 폴더를 쓴다)
let OFFSET = 9 * 60 * 60 * 1000 // 시간대 (UTC 기준 시차)
let HOME = '' // 홈 폴더 (session.start 에서 USERPROFILE 또는 HOME)
let LOCALE: Locale = 'ko' // 언어 ('ko' | 'en')

const localeOf = (v: unknown): Locale => (String(v ?? '').trim().toLowerCase().startsWith('en') ? 'en' : 'ko')

// 오늘 기준 며칠 앞/뒤 파일을 보고 있는지
const offset = atom({ plugin: 'memo-pane', key: 'offset' } as const, 0, { shape: 'offset-1' })
// 새로고침 버튼이 올리는 값: 바뀌면 파일을 다시 읽어 그린다
const reloads = atom({ plugin: 'memo-pane', key: 'reloads' } as const, 0, { shape: 'reloads-1' })
// 패널에서 고른 메모 폴더 (다음 세션에도 쓰도록 $.store 'root' 에도 둔다)
const chosen = atom({ plugin: 'memo-pane', key: 'root' } as const, '', { shape: 'root-1' })
// 폴더 정하기 화면을 보여 주는 중인지
const editing = atom({ plugin: 'memo-pane', key: 'editing' } as const, false, { shape: 'editing-1' })

const pad = (n: number) => String(n).padStart(2, '0')

// 'C:\notes\' → 'C:/notes', '~/memo' → '<홈>/memo'
function normalize(raw: string): string {
  let p = raw.trim().split(BACKSLASH).join('/').replace(/\/+$/, '')
  if (HOME !== '' && (p === '~' || p.startsWith('~/'))) p = HOME + p.slice(1)
  return p
}

const fileFor = (root: string, nowMs: number, days: number) => {
  const d = new Date(nowMs + OFFSET + days * DAY)
  const yy = pad(d.getUTCFullYear() % 100)
  const mm = pad(d.getUTCMonth() + 1)
  const dd = pad(d.getUTCDate())
  const weekday = LOCALE === 'en' ? DAYS_EN[d.getUTCDay()] : '일월화수목금토'[d.getUTCDay()]
  return {
    path: `${root}/${yy}/${mm}/${yy}${mm}${dd}.txt`,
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
    // $.fs.write 는 없는 상위 폴더(YY/MM)를 만들어 가며 쓴다
    await $.fs.write(job.path, toFile(job.text))
    if (pending === job) pending = undefined
    const t = new Date(Date.now() + OFFSET)
    const ts = `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`
    $.ui.status(LOCALE === 'en' ? `Memo saved ${ts}` : `메모 저장됨 ${ts}`)
  } catch (err) {
    $.ui.toast(LOCALE === 'en' ? `Failed to save memo: ${String(err)}` : `메모 저장 실패: ${String(err)}`)
  }
}

async function choose($: EngineInterface, raw: string, fallback: string) {
  const p = normalize(raw.trim() === '' ? fallback : raw)
  if (p === '') return
  await flush($)
  await $.store.set('root', p)
  await update($, chosen, () => p)
  await update($, editing, () => false)
}

export const register: Register = (on, options) => {
  FIXED_ROOT = String(options.memoRoot ?? '').trim()
  const tz = Number(options.utcOffset)
  OFFSET = (Number.isFinite(tz) && tz >= -12 && tz <= 14 ? tz : 9) * 60 * 60 * 1000
  LOCALE = localeOf(options.locale)

  on('session.start', async ($, e, next) => {
    const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? ''
    HOME = home.split(BACKSLASH).join('/').replace(/\/+$/, '')
    const saved = await $.store.get('root')
    if (typeof saved === 'string' && saved !== '') await update($, chosen, () => saved)
    await $.command.register({
      name: 'memo',
      description: LOCALE === 'en' ? "Open today's daily memo side pane" : '오늘 날짜 메모 패널 열기',
    })
    return next(e)
  })

  on('command.run', { command: 'memo' }, async $ => {
    await flush($)
    await update($, offset, () => 0)
    await $.ui.open({ id: PANE, title: LOCALE === 'en' ? 'Memo' : '메모', focus: true })
    return { text: LOCALE === 'en' ? 'Opened the memo pane.' : '메모 패널을 열었어요.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input } = $.ui.resolve(e)
    const picked = await read($, chosen)
    const isEditing = await read($, editing)
    const root = FIXED_ROOT !== '' ? normalize(FIXED_ROOT) : picked

    // 메모 폴더가 아직 없으면 (또는 폴더 바꾸기를 눌렀으면) 먼저 묻는다
    if (root === '' || (isEditing && FIXED_ROOT === '')) {
      const suggestion = HOME !== '' ? `${HOME}/memo` : '~/memo'
      const en = LOCALE === 'en'
      return (
        <Box flexDirection="column" gap={1}>
          <Text bold>{en ? 'Choose your memo folder' : '메모 폴더를 정해 주세요'}</Text>
          <Text dimColor>
            {en
              ? 'Daily notes are saved under YY/MM/YYMMDD.txt in this folder. Missing folders are created on first save.'
              : '날짜별 메모가 이 폴더 아래 YY/MM/YYMMDD.txt 로 저장돼요. 없는 폴더는 처음 저장할 때 만들어져요.'}
          </Text>
          <Input
            key="memo-root"
            label={en ? 'Folder' : '폴더'}
            value={root !== '' ? root : suggestion}
            placeholder={suggestion}
            submitLabel={en ? 'Set' : '정하기'}
            autoFocus
            onSubmit={value => void choose($, value, suggestion)}
          />
          {root !== '' && (
            <Button key="cancel-root" onPress={() => update($, editing, () => false)}>
              {en ? 'Cancel' : '취소'}
            </Button>
          )}
        </Box>
      )
    }

    const days = await read($, offset)
    await read($, reloads)
    const now = await $.clock.now()
    const { path, label } = fileFor(root, now, days)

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

    const en = LOCALE === 'en'
    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" gap={1}>
          <Button key="prev" onPress={() => go(n => n - 1)}>◀</Button>
          <Text bold>{label}</Text>
          <Button key="next" onPress={() => go(n => n + 1)}>▶</Button>
          {days !== 0 && <Button key="today" onPress={() => go(0)}>{en ? 'Today' : '오늘'}</Button>}
          <Button
            key="reload"
            onPress={async () => {
              await flush($)
              await update($, reloads, n => n + 1)
            }}
          >
            {en ? 'Reload' : '새로고침'}
          </Button>
          {FIXED_ROOT === '' && (
            <Button
              key="change-root"
              onPress={async () => {
                await flush($)
                await update($, editing, () => true)
              }}
            >
              {en ? 'Folder' : '폴더'}
            </Button>
          )}
        </Box>
        <Text dimColor>
          {path}
          {isNew ? (en ? '  (new file: created on save)' : '  (새 파일: 쓰면 만들어져요)') : ''}
        </Text>
        <Input
          key={`memo-${path}`}
          value={text}
          rows={rows}
          placeholder={en ? 'Write your note… (Shift+Enter newline, Enter save)' : '여기에 메모… (Shift+Enter 줄바꿈, Enter 저장)'}
          submitLabel={en ? 'Save' : '저장'}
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
