// 메신저 테마의 사용량 줄(12-01 v2): 상자·글자 조합이 엉성하다는 피드백("디자인이 slop")으로 앱 실물에 가깝게 SVG 한 장으로 그린다.
//   kakao = 카톡 채팅방 위 공지 바(확성기 · 한 줄 공지 · 꺾쇠) · apple = iOS 16 배터리 글리프(숫자가 배터리 안에) + Claude
const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Apple SD Gothic Neo', sans-serif"
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export const KAKAO_W = 520
export const KAKAO_H = 46
export const kakaoNotice = (used: number, when: string) => {
  const hot = used >= 90
  const main = hot ? `Claude 이번 주 ${used}% 썼어요 · 곧 한도예요` : `Claude 이번 주 사용량 ${used}%`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${KAKAO_W}" height="${KAKAO_H}" viewBox="0 0 ${KAKAO_W} ${KAKAO_H}">
<defs><filter id="s" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity=".12"/></filter></defs>
<rect x="2" y="3" width="${KAKAO_W - 4}" height="${KAKAO_H - 7}" rx="10" fill="#fff" filter="url(#s)"/>
<g transform="translate(16 13.5)" fill="none" stroke="#191919" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
<path d="M2 6.5h3.2L12 2.5v13L5.2 11.5H2z"/><path d="M5.2 11.5l1.3 4.5h2.2"/><path d="M14.8 6.3q1.6 2.7 0 5.4"/></g>
<text x="44" y="28.5" font-family="${FONT}" font-size="14" font-weight="500" fill="${hot ? '#e5332a' : '#191919'}">${esc(main)}</text>
${when ? `<text x="${KAKAO_W - 40}" y="28.5" text-anchor="end" font-family="${FONT}" font-size="12.5" fill="#9a9a9a">${esc(when)}</text>` : ''}
<path d="M${KAKAO_W - 28} 20l5 5 5-5" fill="none" stroke="#9a9a9a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`
}

export const APPLE_W = 330
export const APPLE_H = 30
export const appleBattery = (left: number, when: string) => {
  const low = left <= 20
  const crit = left <= 10
  const fill = crit ? '#ff453a' : low ? '#ffd60a' : '#ffffff'
  const num = crit ? '#ffffff' : '#000000'
  const W = 34
  const H = 16
  const x0 = 62
  const y0 = 7
  const cw = Math.max(2, (W - 3) * left / 100)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${APPLE_W}" height="${APPLE_H}" viewBox="0 0 ${APPLE_W} ${APPLE_H}">
<text x="2" y="20" font-family="${FONT}" font-size="15" font-weight="600" fill="#f5f5f7" letter-spacing="-.2">Claude</text>
<defs><clipPath id="b"><rect x="${x0}" y="${y0}" width="${W}" height="${H}" rx="5"/></clipPath></defs>
<rect x="${x0}" y="${y0}" width="${W}" height="${H}" rx="5" fill="#ffffff" fill-opacity=".32"/>
<rect x="${x0}" y="${y0}" width="${cw + 1.5}" height="${H}" fill="${fill}" clip-path="url(#b)"/>
<path d="M${x0 + W + 1.5} ${y0 + 5.2}q2.6 .6 2.6 2.8t-2.6 2.8z" fill="#ffffff" fill-opacity=".4"/>
<text x="${x0 + W / 2}" y="${y0 + 12}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="${num}" letter-spacing="-.3">${left}</text>
${low ? `<text x="${x0 + W + 12}" y="20" font-family="${FONT}" font-size="12.5" font-weight="500" fill="#ffd60a">저전력 모드</text>` : ''}
${when ? `<text x="${x0 + W + (low ? 88 : 12)}" y="20" font-family="${FONT}" font-size="12.5" fill="#8e8e93">${esc(when)}</text>` : ''}
</svg>`
}
