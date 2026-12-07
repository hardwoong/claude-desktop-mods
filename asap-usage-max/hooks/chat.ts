import type { ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

// 메신저 느낌 테마 4종: kakao(카톡) · slack(슬랙) · dm(인스타 DM) · apple(맥 메시지 앱 iMessage 다크, 11-28 추가).
// 원래 tools/chat-themes 플러그인이었는데 테마 플러그인 둘을 같이 켜면 서로 덮어써서(11-28 깜빡임) 이 플러그인으로 합쳤다. 로고·전용 글꼴 없음.
export type ChatName = 'kakao' | 'slack' | 'dm' | 'apple'

const CHAT_COLORS = {
  kakao: makeColors({
    label: 'Kakao-ish',
    light: { roles: { accent: { seed: '#3a2a1a', fillShade: 800 }, danger: '#b3261e', success: '#1f6e3a', warning: '#7a4d00', pro: '#5a3bb0' }, gray: { anchors: {
      'surface-0': '#acbfce', 'surface-1': '#b9cad8', 'surface-2': '#ffffff', 'surface-3': '#ffffff',
      'text-primary': '#191919', 'text-secondary': '#262a30', 'text-muted': '#353a42',
    } } },
    dark: { roles: { accent: '#fee500', danger: '#ff7b72', success: '#6fd38c', warning: '#f2c14e', pro: '#b9a2ff' }, gray: { anchors: {
      'surface-0': '#1f2226', 'surface-1': '#262a2f', 'surface-2': '#34393f', 'surface-3': '#3b4047',
      'text-primary': '#f3f4f6', 'text-secondary': '#d3d7dc', 'text-muted': '#aeb4bc',
    } } },
  }),
  // 사이드바(surface-0·1) = 가지색, 입력창(surface-2) = 한 톤 밝은 가지색. 메시지 창은 배경(#1a1d21)이 따로 칠한다.
  slack: makeColors({
    label: 'Slack-ish', only: 'dark',
    dark: { roles: { accent: '#2bac76', danger: '#e8605b', success: '#2bac76', warning: '#ecb22e', pro: '#36c5f0' }, gray: { anchors: {
      'surface-0': '#3f0e40', 'surface-1': '#481a49', 'surface-2': '#522653', 'surface-3': '#5c315d',
      'text-primary': '#ffffff', 'text-secondary': '#e7d9e7', 'text-muted': '#cdb8cd',
    } } },
  }),
  dm: makeColors({
    label: 'DM-ish',
    light: { roles: { accent: '#3a5bd9', danger: '#c8283c', success: '#1f7a45', warning: '#8a5c00', pro: '#8a3ab9' }, gray: { anchors: {
      'surface-0': '#ffffff',
      'text-primary': '#000000', 'text-secondary': '#262626', 'text-muted': '#555555',
    } } },
    dark: { roles: { accent: '#4a8df8', danger: '#ff5a6e', success: '#58c27d', warning: '#f2c14e', pro: '#b57bff' }, gray: { anchors: {
      'surface-0': '#000000', 'surface-1': '#0c0c0c', 'surface-2': '#262626', 'surface-3': '#303030',
      'text-primary': '#f5f5f5', 'text-secondary': '#dbdbdb', 'text-muted': '#a8a8a8',
    } } },
  }),
  // 애플: 맥 메시지 앱 다크 모드(11-28 사용자 스크린샷에서 뽑은 색). 배경 #1E1E1E
  apple: makeColors({
    label: 'Apple Messages', only: 'dark',
    dark: { roles: { accent: '#2f87f6', danger: '#ff453a', success: '#30d158', warning: '#ff9f0a', pro: '#bf5af2' }, gray: { anchors: {
      'surface-0': '#1e1e1e', 'surface-1': '#252526', 'surface-2': '#2c2c2e', 'surface-3': '#3b3b3d',
      'text-primary': '#f5f5f7', 'text-secondary': '#d1d1d6', 'text-muted': '#a1a1a6',
    } } },
  }),
}

// 카톡 말풍선: 48 단위 그림을 16 단위로 잘라(slice) 어떤 길이의 말에도 맞춘다. 꼬리는 위쪽 모서리 칸 안에만.
const MINE = 'M10 0H48L42 9V38Q42 48 32 48H10Q0 48 0 38V10Q0 0 10 0Z'
const THEIRS = 'M0 0H38Q48 0 48 10V38Q48 48 38 48H16Q6 48 6 38V9Z'
// iMessage 꼬리: 오른쪽 아래(보낸 말) / 왼쪽 아래(받은 말)로 살짝 말려 나온다
const IMSG_SENT = 'M16 0H26C35 0 42 7 42 16V34C42 40 44 45 48 48C42 48 37 47 34 44.5C31.5 47 28.5 48 26 48H16C7 48 0 41 0 32V16C0 7 7 0 16 0Z'
const IMSG_RECV = 'M32 0H22C13 0 6 7 6 16V34C6 40 4 45 0 48C6 48 11 47 14 44.5C16.5 47 19.5 48 22 48H32C41 48 48 41 48 32V16C48 7 41 0 32 0Z'

export const CHAT_STYLES: Record<ChatName, ThemeStyle> = {
  kakao: {
    Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 22 },
    UserMessage: {
      color: '#191919', backgroundColor: '#fee500',
      fill: { vector: { viewBox: 48, slice: 16, paths: [{ d: MINE, color: '#fee500' }] } },
      paddingY: 9, paddingLeft: 13, paddingRight: 19, shadow: 'none',
    },
    AssistantMessage: {
      color: 'text-primary', backgroundColor: 'surface-2',
      fill: { vector: { viewBox: 48, slice: 16, paths: [{ d: THEIRS, color: 'surface-2' }] } },
      paddingY: 10, paddingLeft: 19, paddingRight: 14, shadow: 'none',
    },
    ToolUse: { color: 'surface-2', backgroundColor: 'text-muted', radius: 14, paddingX: 12, paddingY: 3 },
  },
  // 슬랙은 말풍선이 없다: 메시지 창과 같은 색 상자에 납작한 줄. 내 말만 아주 옅게 띄우고, 도구 줄은 첨부 카드처럼 테두리 상자.
  slack: {
    Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 22, color: '#d1d2d3' },
    Heading: { color: '#f8f8f8', fontWeight: 'bold' },
    UserMessage: { color: '#f8f8f8', backgroundColor: '#222529', radius: 6, paddingX: 14, paddingY: 8, shadow: 'none' },
    AssistantMessage: { color: '#d1d2d3', backgroundColor: '#1a1d21', radius: 0, paddingX: 14, paddingY: 6, shadow: 'none' },
    ToolUse: { color: '#ababad', backgroundColor: '#1f2226', borderColor: '#3a3d42', borderWidth: 1, radius: 8, paddingX: 12, paddingY: 4 },
  },
  // 인스타 DM: 내 말 = 보라→파랑 그라데이션, 답 = 회색(라이트 #efefef / 다크 #262626), 아주 둥근 알약.
  dm: {
    Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 21 },
    UserMessage: {
      color: '#ffffff', backgroundColor: '#5b51d8',
      fill: { gradient: { stops: ['#9b36f5', '#5b51d8', '#2f73f2'], angle: 170 } },
      radius: 22, paddingX: 15, paddingY: 9, shadow: 'none',
    },
    AssistantMessage: { color: 'text-assistant-message', backgroundColor: 'bg-assistant-message', radius: 22, paddingX: 15, paddingY: 9, shadow: 'none' },
    ToolUse: { color: 'text-muted', backgroundColor: 'surface-0', borderColor: 'surface-3', borderWidth: 1, radius: 16, paddingX: 12, paddingY: 3 },
  },
  // 애플: 맥 메시지 앱(iMessage) 다크. 받은 말 #3B3B3D, 보낸 말 #2F87F6(스크린샷 #4994F7 은 흰 글자 대비 3.06:1이라 앱이 기본 회색으로 바꿔 그림 → 3.6:1로 살짝 진하게), 아래 모서리에 말려 나온 꼬리.
  apple: {
    Text: { fontFamily: ['sans'], fontSize: 16, lineHeight: 22 },
    UserMessage: {
      color: '#ffffff', backgroundColor: '#2f87f6',
      fill: { vector: { viewBox: 48, slice: 16, paths: [{ d: IMSG_SENT, color: '#2f87f6' }] } },
      paddingY: 8, paddingLeft: 13, paddingRight: 18, shadow: 'none',
    },
    AssistantMessage: {
      color: '#ffffff', backgroundColor: '#3b3b3d',
      fill: { vector: { viewBox: 48, slice: 16, paths: [{ d: IMSG_RECV, color: '#3b3b3d' }] } },
      paddingY: 8, paddingLeft: 18, paddingRight: 13, shadow: 'none',
    },
    ToolUse: { color: '#a1a1a6', backgroundColor: '#2c2c2e', radius: 10, paddingX: 10, paddingY: 3 },
  },
}

// DM 답장 말풍선 회색은 모드마다 달라 메시지 색 이름으로 준다(makeColors 는 이 이름을 받지 않아 뒤에 붙인다).
const DM_COLORS = CHAT_COLORS.dm.theme as unknown as { inputs: Record<'light' | 'dark', Record<string, string>> }
Object.assign(DM_COLORS.inputs.light, { 'bg-assistant-message': '#efefef', 'text-assistant-message': '#000000' })
Object.assign(DM_COLORS.inputs.dark, { 'bg-assistant-message': '#262626', 'text-assistant-message': '#f5f5f5' })

export const CHAT_LOOKS: Record<ChatName, ThemeSetArgs> = {
  kakao: { colors: CHAT_COLORS.kakao.theme, backdrop: { color: 'surface-0' } },
  slack: { overrideColorScheme: 'dark', colors: CHAT_COLORS.slack.theme, backdrop: { color: '#1a1d21' } },
  dm: { colors: CHAT_COLORS.dm.theme, backdrop: { color: 'surface-0' } },
  apple: { overrideColorScheme: 'dark', colors: CHAT_COLORS.apple.theme, backdrop: { color: '#1e1e1e' } },
}


// 애플 배경: macOS 기본 배경화면처럼 경계 없이 번지는 물결 그라데이션(물결 띠를 크게 흐림)이 천천히 흐른다. 라이트/다크는 장면 안 @media 로 바꾼다.
const wave = (cls: string, d: string, id: string) => `<path class="${cls}" d="${d}" fill="url(#${id})"/>`
const grad = (id: string, a: string, b: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="${a}"/><stop offset="1" class="${b}"/></linearGradient>`
export const APPLE_SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>
.bg{fill:#f1f2f8}.c1{stop-color:#b8c8ff}.c2{stop-color:#e4c6f6}.c3{stop-color:#ffcfba}.c4{stop-color:#f3dcff}.c5{stop-color:#a9d4ff}.c6{stop-color:#d6e2ff}
@media (prefers-color-scheme: dark){.bg{fill:#0c0d16}.c1{stop-color:#28306e}.c2{stop-color:#4a2a6e}.c3{stop-color:#6b3552}.c4{stop-color:#20244d}.c5{stop-color:#1d4a7a}.c6{stop-color:#2b2550}}
.w1{animation:w1 44s ease-in-out infinite alternate}.w2{animation:w2 56s ease-in-out infinite alternate}.w3{animation:w3 64s ease-in-out infinite alternate}
@keyframes w1{to{transform:translate(-120px,30px)}}@keyframes w2{to{transform:translate(140px,-24px)}}@keyframes w3{to{transform:translate(-90px,-30px)}}
</style><defs>${grad('a', 'c1', 'c2')}${grad('b', 'c3', 'c4')}${grad('c', 'c5', 'c6')}<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="70"/></filter></defs><rect class="bg" width="1600" height="1000"/><g filter="url(#soft)">
${wave('w1', 'M-200 420C120 300 420 520 760 430S1360 260 1800 380V1100H-200Z', 'a')}
${wave('w2', 'M-200 620C200 520 520 720 900 620S1460 480 1800 600V1100H-200Z', 'b')}
${wave('w3', 'M-200 820C260 720 620 900 1000 800S1500 700 1800 790V1100H-200Z', 'c')}</g></svg>`
