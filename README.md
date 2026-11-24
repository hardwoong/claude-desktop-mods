# claude-mods

Claude 데스크탑(Code 탭)용 mod 모음.

| mod | 하는 일 |
| --- | --- |
| `memo-pane` | `/memo` 로 채팅 옆 메모 패널을 연다. 오늘 날짜 파일 `<메모 폴더>/YY/MM/YYMMDD.txt` 를 열고, 쓰면 자동 저장. ◀ ▶ 로 날짜 이동 |
| `night-owl-look` | 앱 색을 Night Owl 배색으로 바꾼다 (라이트 모드는 Light Owl 계열) |
| `cat-status` | 입력창 위 한 줄에 도트 고양이와 쥐, 컨텍스트 %, 하루 진행률, 5h/1w 사용량을 보여 준다. Claude 가 일하는 동안 쥐가 도망가고 고양이가 쫓으며, 최근 20초 동안 도구를 많이 부를수록 빨라진다(살금살금 → 쫓기 → 전력 질주). 쉬는 동안은 고양이는 식빵, 쥐는 치즈를 오물오물. 컨텍스트 50% 이상이면 둘 다 졸고(zZ), 퇴근 30분 전엔 음표(♪), 컨텍스트 80% 이상에서 일하면 고양이가 땀을 흘린다. 고양이 질주 7프레임은 머이브리지 Plate 720(1887, 퍼블릭 도메인) 자세를 따랐고, 캐릭터는 새로 그린 것. `/cat` 으로 크기 보통 → 크게 → 숨김 (`/cat big`, `/cat normal`, `/cat off`). 터미널에서는 그리지 않는다 |

## 설치

비공개 저장소라서, 설치할 PC에 GitHub 인증이 먼저 있어야 한다 (`gh auth login` 후 `gh auth setup-git`, 또는 SSH 키). 저장소에 초대도 받아야 한다.

터미널의 Claude Code 프롬프트에서:

```
/plugin install memo-pane --marketplace hardwoong/claude-mods
/plugin install night-owl-look --marketplace hardwoong/claude-mods
/plugin install cat-status --marketplace hardwoong/claude-mods
```

셸에서:

```
claude plugin install memo-pane --marketplace hardwoong/claude-mods
claude plugin install night-owl-look --marketplace hardwoong/claude-mods
claude plugin install cat-status --marketplace hardwoong/claude-mods
```

데스크탑 앱에서는: 입력창 옆 + → Plugins → Add marketplace 에 `hardwoong/claude-mods` → Add plugin.

## 설정

설치할 때 설정 화면이 뜬다. 나중에 바꾸려면 터미널 Claude Code 의 `/config` 에서 고치거나, `~/.claude/settings.json` 의 `pluginConfigs` 에 적는다 (키는 `/plugin` 목록에 보이는 플러그인 이름, 예: `cat-status@claude-mods`). 바꾸면 mod 가 새 값으로 다시 불러와진다.

| mod | 설정 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `cat-status` | `workStart` | `08:00` | 근무 시작 시각 (HH:MM, 24시간제). 하루 진행률 0% |
| `cat-status` | `workEnd` | `17:00` | 근무 끝 시각. 하루 진행률 100%, 30분 전부터 고양이가 신나 함 |
| `cat-status` | `workDays` | `월화수목금` | 하루 진행률을 보여 줄 요일 (예: `월수금`) |
| `cat-status` | `utcOffset` | `9` | 시간대 (UTC 기준 시차). 한국 9, 영국 0, 미국 동부 -5 |
| `memo-pane` | `memoRoot` | `C:/workdocs/memo` | 메모 폴더. 그 아래 `YY/MM/YYMMDD.txt` 로 저장 |
| `memo-pane` | `utcOffset` | `9` | 오늘 날짜를 정하는 시간대 |

예:

```json
"pluginConfigs": {
  "cat-status@claude-mods": { "options": { "workStart": "09:00", "workEnd": "18:00" } },
  "memo-pane@claude-mods": { "options": { "memoRoot": "D:/notes" } }
}
```

잘못된 값(예: `25:99`)은 기본값으로 돌아간다. 근무 끝이 시작보다 빠른 밤샘 근무는 아직 지원하지 않는다.
