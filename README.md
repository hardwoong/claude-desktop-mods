# claude-mods

Claude 데스크탑(Code 탭)용 mod 모음.

| mod | 하는 일 |
| --- | --- |
| `memo-pane` | `/memo` 로 채팅 옆 메모 패널을 연다. 오늘 날짜 파일 `C:/workdocs/memo/YY/MM/YYMMDD.txt` 를 열고, 쓰면 자동 저장. ◀ ▶ 로 날짜 이동 |
| `night-owl-look` | 앱 색을 Night Owl 배색으로 바꾼다 (라이트 모드는 Light Owl 계열) |
| `cat-status` | 입력창 위에 고양이, 컨텍스트 %, 하루 진행률(평일 08~17시), 5h/1w 사용량을 보여 준다 |

## 설치

비공개 저장소라서, 설치할 PC에 GitHub 인증이 먼저 있어야 한다 (`gh auth login` 후 `gh auth setup-git`, 또는 SSH 키).

터미널의 Claude Code 프롬프트에서:

```
/plugin install memo-pane --marketplace <owner>/claude-mods
/plugin install night-owl-look --marketplace <owner>/claude-mods
/plugin install cat-status --marketplace <owner>/claude-mods
```

셸에서:

```
claude plugin install memo-pane --marketplace <owner>/claude-mods
claude plugin install night-owl-look --marketplace <owner>/claude-mods
claude plugin install cat-status --marketplace <owner>/claude-mods
```

데스크탑 앱에서는: 입력창 옆 + → Plugins → Add marketplace 에 `<owner>/claude-mods` → Add plugin.

`<owner>` 는 이 저장소를 올린 GitHub 계정 이름.
