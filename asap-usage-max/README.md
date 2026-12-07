# asap-usage-max

Usage-reactive backdrop themes for Claude Desktop (Code tab), adapted from [`aiasapkr/ASAP-Lab/claude-code-asap-usage`](https://github.com/aiasapkr/ASAP-Lab/tree/main/claude-code-asap-usage) (MIT License) to pair cleanly with `cat-status`.

## Changes from Upstream `asap-usage`

- **Max of 5h & weekly usage**: `water`, `xmas`, and `seoul` scenes react to `Math.max(five_hour, seven_day)` instead of weekly usage alone, so heavy 5-hour sessions visibly fill the aquarium, melt the snowman, or turn Seoul into night. (`snow` keeps weekly pile height + 5h snowfall density + `max` storm.)
- **No duplicate status bar**: Removes the `AbovePrompt` usage bar for scene themes (`water`, `seoul`, `xmas`, `snow`) so it does not stack on top of `cat-status`. (`kakao` notice and `apple` battery bars remain active.)
- **Default to `water`**: Starts with the `water` aquarium theme automatically unless turned off with `/asap-usage off`.

## Install

```bash
claude plugin install asap-usage-max --marketplace hardwoong/claude-desktop-mods
```

If you have `night-owl-look` or upstream `asap-usage` enabled, disable them first so themes do not overwrite each other:

```bash
claude plugin disable night-owl-look@claude-desktop-mods
```

## Commands

- `/asap-usage water` · `seoul` · `xmas` · `snow` · `kakao` · `apple` — switch theme
- `/asap-usage <theme> <0-100>` — preview at a given percentage
- `/asap-usage tour` — preview all themes
- `/asap-usage off` — turn off backdrop theme

## License

MIT — Original work Copyright (c) 2026 ASAP (`@ai.asap.kr`), see [LICENSE](LICENSE). `hooks/make-colors.js` and `hooks/make-colors.d.ts` are helper utilities from Claude Code's `plugin-authoring` tooling.
