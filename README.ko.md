# claude-desktop-mods

Claude 데스크탑(Code 탭)용 mod 모음.

[English](README.md) · [한국어](README.ko.md)

<p align="center">
  <img src="docs/previews/hero-sprint.svg" alt="cat-status 상태줄 프리뷰" />
  <br />
  <img src="docs/previews/hero-home-snow.svg" alt="cat-status 퇴근 모드 및 겨울 눈 프리뷰" />
</p>

| mod | 하는 일 |
| --- | --- |
| `memo-pane` | `/memo` 로 채팅 옆 메모 패널을 연다. 오늘 날짜 파일 `<메모 폴더>/YY/MM/YYMMDD.txt` 를 열고, 쓰면 자동 저장. ◀ ▶ 로 날짜 이동 |
| `night-owl-look` | 앱 색을 Night Owl 배색으로 바꾼다 (라이트 모드는 Light Owl 계열) |
| `asap-usage-max` | [`aiasapkr/ASAP-Lab`](https://github.com/aiasapkr/ASAP-Lab/tree/main/claude-code-asap-usage)(MIT)의 `asap-usage`를 `cat-status`와 함께 쓰기 좋게 다듬은 버전. 어항(`water`)·서울(`seoul`)·크리스마스(`xmas`)·눈(`snow`) 배경이 **5시간·주간 중 더 많이 찬 값**에 맞춰 바뀌고, 기본 테마는 `water`, 중복 인포바는 숨긴다 (`/asap-usage`) |
| `cat-status` | 입력창 위 한 줄에 도트 고양이와 쥐, 컨텍스트 %, 하루 진행률, 5h/1w 사용량을 보여 준다. Claude 가 일하는 동안 쥐가 도망가고 고양이가 쫓으며, 최근 20초 동안 도구를 많이 부를수록 빨라진다(살금살금 → 쫓기 → 전력 질주). 쉬는 동안은 고양이는 식빵, 쥐는 치즈를 오물오물. 컨텍스트 50% 이상이면 둘 다 졸고(zZ), 퇴근 30분 전엔 음표(♪), 컨텍스트 80% 이상에서 일하면 고양이가 땀을 흘린다. 고양이 질주 7프레임은 머이브리지 Plate 720(1887, 퍼블릭 도메인) 자세를 따랐고, 캐릭터는 새로 그린 것. `/cat` 으로 크기 보통 → 크게 → 숨김 (`/cat big`, `/cat normal`, `/cat off`). `/cat home` 으로 퇴근 모드를 켜면 컨텍스트도 막대로 보이고, 하루 진행률(⏳ %) 대신 🏠 퇴근까지 남은 시간(`6h 20m`, 한 시간 안쪽은 `20m`, 근무가 끝나면 `퇴근`)을 보여 준다. 근무일엔 고양이와 쥐가 하루 동안 오른쪽 끝 집으로 가고, 퇴근하면 집 창문에 불이 켜진다. `/cat classic` 으로 기본 표시로 돌아간다. Claude 가 일을 마치면 고양이가 쥐를 덮쳐 잡고(하트), Esc 로 멈추거나 오류로 끝나면 쥐가 뛰어올라 피한다(땀). 그러고는 뒤돌아 제자리로 와서 쉰다. 점심시간(기본 12~13시)엔 고양이가 생선을 먹고(통째 → 반 → 뼈), 12~2월엔 눈이 내린다(퇴근 모드면 집 지붕에도). `/cat 치즈`, `/cat 고등어`, `/cat 턱시도`, `/cat 까망`, `/cat 흰둥이`, `/cat 삼색이` 로 털색을 고른다 (영어 `cheese`, `tabby`, `tuxedo`, `black`, `white`, `calico` 도 된다). `/cat 한도` 는 5h·1w 사용량과 초기화 시각을 글로 알려 주고, 바가 좁으면 막대부터 빼고 초기화 시각(↻)을 남긴다. 터미널에서는 그리지 않는다 |

### 장면 & 털색 미리보기

| 전력 질주 + 컨텍스트 80% 땀 | 점심시간 생선 (12~13시) | 컨텍스트 50%+ 졸기 | 퇴근 30분 전 (♪) |
| :---: | :---: | :---: | :---: |
| <img src="docs/previews/scene-sprint.svg" alt="전력 질주" /> | <img src="docs/previews/scene-lunch.svg" alt="점심 생선" /> | <img src="docs/previews/scene-sleep.svg" alt="졸기" /> | <img src="docs/previews/scene-happy.svg" alt="퇴근 직전" /> |

| 치즈 (`/cat 치즈`) | 고등어 (`/cat 고등어`) | 턱시도 (`/cat 턱시도`) |
| :---: | :---: | :---: |
| <img src="docs/previews/coat-cheese.svg" alt="치즈" /> | <img src="docs/previews/coat-tabby.svg" alt="고등어" /> | <img src="docs/previews/coat-tuxedo.svg" alt="턱시도" /> |
| **까망 (`/cat 까망`)** | **흰둥이 (`/cat 흰둥이`)** | **삼색이 (`/cat 삼색이`)** |
| <img src="docs/previews/coat-black.svg" alt="까망" /> | <img src="docs/previews/coat-white.svg" alt="흰둥이" /> | <img src="docs/previews/coat-calico.svg" alt="삼색이" /> |

## 설치

터미널의 Claude Code 프롬프트에서:

```text
/plugin install memo-pane --marketplace hardwoong/claude-desktop-mods
/plugin install night-owl-look --marketplace hardwoong/claude-desktop-mods
/plugin install asap-usage-max --marketplace hardwoong/claude-desktop-mods
/plugin install cat-status --marketplace hardwoong/claude-desktop-mods
```

셸에서:

```bash
claude plugin install memo-pane --marketplace hardwoong/claude-desktop-mods
claude plugin install night-owl-look --marketplace hardwoong/claude-desktop-mods
claude plugin install asap-usage-max --marketplace hardwoong/claude-desktop-mods
claude plugin install cat-status --marketplace hardwoong/claude-desktop-mods
```

데스크탑 앱에서는: 입력창 옆 `+` → **Plugins** → **Add marketplace** 에 `hardwoong/claude-desktop-mods` → **Add plugin**.

## 설정

설치 직후에는 설정을 묻지 않을 수 있다 ("userConfig options not yet set"). 그대로 두면 아래 기본값으로 동작한다. 바꾸려면 터미널 Claude Code 의 `/config` 에서 고치거나, `~/.claude/settings.json` 의 `pluginConfigs` 에 적는다 (키는 `/plugin` 목록에 보이는 플러그인 이름, 예: `cat-status@claude-desktop-mods`. 마켓플레이스 대신 폴더 경로로 불러왔다면 `cat-status` 처럼 이름만). 바꾸면 mod 가 새 값으로 다시 불러와진다.

| mod | 설정 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `cat-status` | `workStart` | `08:00` | 근무 시작 시각 (HH:MM, 24시간제). 하루 진행률 0% |
| `cat-status` | `workEnd` | `17:00` | 근무 끝 시각. 하루 진행률 100%, 30분 전부터 고양이가 신나 함 |
| `cat-status` | `workDays` | `월화수목금` | 하루 진행률을 보여 줄 요일 (예: `월수금`, `Mon-Fri`, `Mon,Wed,Fri`) |
| `cat-status` | `utcOffset` | `9` | 시간대 (UTC 기준 시차). 한국 9, 영국 0, 미국 동부 -5 |
| `cat-status` | `lunchStart` | `12:00` | 점심 시작 시각. 근무일 이때부터 쉬는 고양이가 생선을 먹는다. 비우면 점심 장면을 끈다 |
| `cat-status` | `lunchEnd` | `13:00` | 점심 끝 시각. 그동안 생선이 통째 → 반 → 뼈로 줄어든다 |
| `cat-status` | `seasonal` | `true` | 12~2월엔 눈이 내린다 (퇴근 모드면 집 지붕에도 쌓인다). `false` 면 끈다 |
| `cat-status` | `locale` | `ko` | UI 및 명령어 언어 (`ko` 또는 `en`) |
| `memo-pane` | `memoRoot` | (비어 있음) | 메모 폴더. 비워 두면 `/memo` 를 처음 열 때 패널에서 묻는다 (아래) |
| `memo-pane` | `utcOffset` | `9` | 오늘 날짜를 정하는 시간대 |
| `memo-pane` | `locale` | `ko` | UI 언어 (`ko` 또는 `en`) |

예:

```json
"pluginConfigs": {
  "cat-status@claude-desktop-mods": { "options": { "workStart": "09:00", "workEnd": "18:00" } },
  "memo-pane@claude-desktop-mods": { "options": { "memoRoot": "~/notes" } }
}
```

잘못된 값(예: `25:99`)은 기본값으로 돌아간다. 근무 끝이 시작보다 빠른 밤샘 근무는 아직 지원하지 않는다.

### 메모 폴더

- `memoRoot` 를 비워 두면 `/memo` 를 처음 열 때 패널이 "메모 폴더를 정해 주세요" 하고 묻는다. 홈 폴더 아래 `memo` 가 제안값으로 들어 있고, Enter 로 정한다. 고른 폴더는 기억해 두었다가 다음 세션에도 쓴다. 패널 위쪽의 **폴더** 버튼으로 언제든 바꿀 수 있다.
- `memoRoot` 를 설정했으면 그 폴더를 쓰고, 패널에서는 묻지 않는다.
- `~` 는 홈 폴더 (Windows 는 `USERPROFILE`, macOS/Linux 는 `HOME`). `D:\notes\` 처럼 역슬래시로 적어도 된다.
- 메모는 `<메모 폴더>/YY/MM/YYMMDD.txt` (예: `26/11/261124.txt`) 에 UTF-8, CRLF 줄바꿈으로 저장된다. 메모 폴더나 `YY/MM` 폴더가 없으면 처음 저장할 때 만들어진다.

## 테스트 & 기여

```bash
claude plugin validate .
claude plugin test ./cat-status
claude plugin test ./memo-pane
claude plugin test ./night-owl-look
```

새 고양이 털색, 테마, 또는 새로운 Claude Desktop 모드 기여를 환영합니다! 자세한 방법은 [CONTRIBUTING.md](CONTRIBUTING.md) 를 참고해 주세요.

## 라이선스

[MIT](LICENSE). 단 `night-owl-look/hooks/make-colors.js`, `asap-usage-max/hooks/make-colors.js` 와 각각의 `make-colors.d.ts` 는 Claude Code 의 mod 제작 도구(plugin-authoring)가 테마용으로 제공하는 파일을 그대로 복사한 것으로, 이 저장소의 MIT 라이선스 대상이 아니다. `asap-usage-max` 는 [`aiasapkr/ASAP-Lab`](https://github.com/aiasapkr/ASAP-Lab)(Copyright (c) 2026 ASAP, MIT; [`asap-usage-max/LICENSE`](asap-usage-max/LICENSE) 참고)을 바탕으로 수정했다.
